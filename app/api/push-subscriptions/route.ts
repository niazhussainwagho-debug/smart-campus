import { auth } from "@/auth";
import { UserRole, UserStatus } from "@/generated/prisma/enums";
import { getActiveLiveClassesForUser } from "@/lib/live-class-service";
import {
  createLiveClassPushMessage,
  createPushTestMessage,
  isAllowedPushEndpoint,
} from "@/lib/live-class-push";
import { isExpiredPushSubscriptionError, isWebPushConfigured, sendWebPush } from "@/lib/web-push";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseSubscription(value: unknown): SubscriptionInput | null {
  if (!isRecord(value) || !isRecord(value.keys)) return null;
  const { endpoint } = value;
  const { p256dh, auth } = value.keys;
  if (
    typeof endpoint !== "string" ||
    endpoint.length > 2048 ||
    !isAllowedPushEndpoint(endpoint) ||
    typeof p256dh !== "string" ||
    !/^[A-Za-z0-9_-]{20,200}$/.test(p256dh) ||
    typeof auth !== "string" ||
    !/^[A-Za-z0-9_-]{16,100}$/.test(auth)
  ) {
    return null;
  }
  return { endpoint, p256dh, auth };
}

async function getApprovedAccount() {
  const session = await auth();
  if (!session?.user?.id) return { response: Response.json(
    { error: "Authentication is required." },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  ) };

  const account = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, status: true },
  });
  if (
    !account ||
    account.status !== UserStatus.APPROVED ||
    (account.role !== UserRole.STUDENT && account.role !== UserRole.TEACHER)
  ) {
    return { response: Response.json(
      { error: "An approved student or teacher account is required." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    ) };
  }
  return { account };
}

export async function GET() {
  try {
    const result = await getApprovedAccount();
    if ("response" in result) return result.response;
    return Response.json(
      {
        vapidConfigured: isWebPushConfigured(),
        schedulerConfigured: Boolean(process.env.CRON_SECRET),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not check mobile push configuration.", error);
    return Response.json(
      { error: "Unable to check mobile alert setup." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  try {
    const result = await getApprovedAccount();
    if ("response" in result) return result.response;
    if (!isWebPushConfigured()) {
      return Response.json(
        { error: "Mobile alerts are not configured on the server yet." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "A valid push subscription is required." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const subscription = parseSubscription(
      isRecord(body) ? body.subscription : undefined,
    );
    if (!subscription) {
      return Response.json(
        { error: "The push subscription was invalid." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const existing = await prisma.pushSubscription.findUnique({
      where: { endpoint: subscription.endpoint },
      select: { id: true, userId: true },
    });
    if (existing && existing.userId !== result.account.id) {
      return Response.json(
        { error: "This device subscription belongs to a different account." },
        { status: 409, headers: { "Cache-Control": "no-store" } },
      );
    }

    const savedSubscription = await prisma.pushSubscription.upsert({
      where: { endpoint: subscription.endpoint },
      create: { userId: result.account.id, ...subscription },
      update: { p256dh: subscription.p256dh, auth: subscription.auth },
      select: { id: true },
    });

    const activeClasses = await getActiveLiveClassesForUser(
      result.account.id,
      result.account.role,
    );
    if (activeClasses.length === 0) {
      await sendWebPush(subscription, createPushTestMessage());
    } else {
      for (const liveClass of activeClasses) {
        const alreadyDelivered = await prisma.liveClassPushDelivery.findUnique({
          where: {
            pushSubscriptionId_sessionId: {
              pushSubscriptionId: savedSubscription.id,
              sessionId: liveClass.sessionId,
            },
          },
          select: { id: true },
        });
        if (alreadyDelivered) continue;

        const message = createLiveClassPushMessage(
          liveClass,
          result.account.role,
        );
        await sendWebPush(subscription, message);
        await prisma.liveClassPushDelivery.createMany({
          data: [{
            pushSubscriptionId: savedSubscription.id,
            sessionId: liveClass.sessionId,
            tag: message.tag,
          }],
          skipDuplicates: true,
        });
      }
    }

    return Response.json(
      {
        subscribed: true,
        activeClasses: activeClasses.length,
        schedulerConfigured: Boolean(process.env.CRON_SECRET),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (isExpiredPushSubscriptionError(error)) {
      console.error("The browser rejected a saved push subscription.");
      return Response.json(
        { error: "This browser subscription has expired. Please enable alerts again." },
        { status: 410, headers: { "Cache-Control": "no-store" } },
      );
    }
    console.error(
      "Could not save the mobile push subscription.",
      error instanceof Error ? error.message : "Unknown error.",
    );
    return Response.json(
      { error: "Unable to enable mobile alerts right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const result = await getApprovedAccount();
    if ("response" in result) return result.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "A valid subscription endpoint is required." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const endpoint = isRecord(body) ? body.endpoint : undefined;
    if (
      typeof endpoint !== "string" ||
      endpoint.length > 2048 ||
      !isAllowedPushEndpoint(endpoint)
    ) {
      return Response.json(
        { error: "The subscription endpoint was invalid." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    await prisma.pushSubscription.deleteMany({
      where: { userId: result.account.id, endpoint },
    });
    return Response.json(
      { unsubscribed: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not remove the mobile push subscription.", error);
    return Response.json(
      { error: "Unable to disable mobile alerts right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
