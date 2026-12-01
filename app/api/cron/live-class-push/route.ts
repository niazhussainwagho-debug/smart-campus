import { timingSafeEqual } from "node:crypto";
import {
  createLiveClassEndedMessage,
  createLiveClassPushMessage,
} from "@/lib/live-class-push";
import {
  buildLiveClassNotificationInputs,
  getAllActiveLiveClasses,
  getLiveClassRecipients,
} from "@/lib/live-class-service";
import { createUserNotifications } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import {
  isExpiredPushSubscriptionError,
  isWebPushConfigured,
  sendWebPush,
} from "@/lib/web-push";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function forEachConcurrent<T>(
  items: readonly T[],
  concurrency: number,
  callback: (item: T) => Promise<void>,
): Promise<void> {
  let nextIndex = 0;
  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex;
        nextIndex += 1;
        const item = items[index];
        if (item !== undefined) await callback(item);
      }
    }),
  );
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  const expected = Buffer.from(secret);
  const provided = Buffer.from(token);
  return (
    expected.length === provided.length &&
    timingSafeEqual(expected, provided)
  );
}

async function deliverScheduledPush(
  subscription: {
    id: string;
    endpoint: string;
    p256dh: string;
    auth: string;
  },
  sessionId: string,
  tag: string,
  message: ReturnType<typeof createLiveClassPushMessage>,
): Promise<"sent" | "already-sent" | "expired" | "failed"> {
  const exists = await prisma.liveClassPushDelivery.findUnique({
    where: {
      pushSubscriptionId_sessionId: {
        pushSubscriptionId: subscription.id,
        sessionId,
      },
    },
    select: { id: true },
  });
  if (exists) return "already-sent";

  try {
    await sendWebPush(subscription, message);
    await prisma.liveClassPushDelivery.createMany({
      data: [{ pushSubscriptionId: subscription.id, sessionId, tag }],
      skipDuplicates: true,
    });
    return "sent";
  } catch (error) {
    if (isExpiredPushSubscriptionError(error)) {
      await prisma.pushSubscription.deleteMany({
        where: { id: subscription.id },
      });
      return "expired";
    }
    console.error(
      "Scheduled live-class push delivery failed.",
      error instanceof Error ? error.message : "Unknown error.",
    );
    return "failed";
  }
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json(
      {
        error: process.env.CRON_SECRET
          ? "Unauthorized scheduled request."
          : "The scheduled push endpoint is not configured.",
      },
      {
        status: process.env.CRON_SECRET ? 401 : 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
  if (!isWebPushConfigured()) {
    return Response.json(
      { error: "Web Push VAPID configuration is incomplete." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const activeClasses = await getAllActiveLiveClasses();
    await createUserNotifications(
      buildLiveClassNotificationInputs(activeClasses),
      prisma,
      { skipDuplicates: true },
    );

    const activeSessionIds = activeClasses.map(({ sessionId }) => sessionId);
    const activeRecipients = new Map(
      activeClasses.map((liveClass) => [
        liveClass.sessionId,
        getLiveClassRecipients(liveClass),
      ]),
    );
    const recipientIds = Array.from(
      new Set(
        Array.from(activeRecipients.values()).flatMap((recipients) =>
          recipients.map(({ userId }) => userId),
        ),
      ),
    );
    const subscriptions = recipientIds.length
      ? await prisma.pushSubscription.findMany({
          where: { userId: { in: recipientIds } },
          select: {
            id: true,
            userId: true,
            endpoint: true,
            p256dh: true,
            auth: true,
          },
        })
      : [];
    const subscriptionsByUser = new Map<
      string,
      typeof subscriptions
    >();
    for (const subscription of subscriptions) {
      const current = subscriptionsByUser.get(subscription.userId) ?? [];
      current.push(subscription);
      subscriptionsByUser.set(subscription.userId, current);
    }

    let sent = 0;
    let failures = 0;
    const pendingPushes: Array<{
      subscription: (typeof subscriptions)[number];
      sessionId: string;
      tag: string;
      message: ReturnType<typeof createLiveClassPushMessage>;
    }> = [];
    for (const liveClass of activeClasses) {
      for (const recipient of activeRecipients.get(liveClass.sessionId) ?? []) {
        for (const subscription of subscriptionsByUser.get(recipient.userId) ?? []) {
          const message = createLiveClassPushMessage(liveClass, recipient.role);
          pendingPushes.push({
            subscription,
            sessionId: liveClass.sessionId,
            tag: message.tag,
            message,
          });
        }
      }
    }
    await forEachConcurrent(pendingPushes, 10, async (pending) => {
      const result = await deliverScheduledPush(
        pending.subscription,
        pending.sessionId,
        pending.tag,
        pending.message,
      );
      if (result === "sent") sent += 1;
      if (result === "failed") failures += 1;
    });

    const staleDeliveries = await prisma.liveClassPushDelivery.findMany({
      where: activeSessionIds.length
        ? { sessionId: { notIn: activeSessionIds } }
        : {},
      include: {
        pushSubscription: {
          select: {
            id: true,
            endpoint: true,
            p256dh: true,
            auth: true,
          },
        },
      },
    });
    let cleared = 0;
    await forEachConcurrent(staleDeliveries, 10, async (delivery) => {
      try {
        await sendWebPush(
          delivery.pushSubscription,
          createLiveClassEndedMessage(delivery.tag),
        );
        await prisma.liveClassPushDelivery.delete({
          where: { id: delivery.id },
        });
        cleared += 1;
      } catch (error) {
        if (isExpiredPushSubscriptionError(error)) {
          await prisma.pushSubscription.deleteMany({
            where: { id: delivery.pushSubscription.id },
          });
        } else {
          console.error(
            "Could not clear an ended live-class notification.",
            error instanceof Error ? error.message : "Unknown error.",
          );
          failures += 1;
        }
      }
    });

    if (failures > 0) {
      return Response.json(
        { error: "Some push notifications could not be delivered.", sent, failures },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(
      {
        activeClasses: activeClasses.length,
        subscriptions: subscriptions.length,
        sent,
        cleared,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "Scheduled live-class push run failed.",
      error instanceof Error ? error.message : "Unknown error.",
    );
    return Response.json(
      { error: "Unable to process scheduled live-class alerts." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
