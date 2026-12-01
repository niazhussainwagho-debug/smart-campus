import { sendNotification, setVapidDetails } from "web-push";
import type { PushSubscription as WebPushSubscription } from "web-push";
import type { PushMessage } from "@/lib/live-class-push";

export type StoredPushSubscription = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT,
  );
}

export function isPushSchedulerConfigured(): boolean {
  return Boolean(process.env.CRON_SECRET);
}

export async function sendWebPush(
  subscription: StoredPushSubscription,
  message: PushMessage,
): Promise<void> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) {
    throw new Error("Web Push VAPID configuration is incomplete.");
  }

  setVapidDetails(subject, publicKey, privateKey);
  const pushSubscription: WebPushSubscription = {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: subscription.p256dh,
      auth: subscription.auth,
    },
  };

  await sendNotification(
    pushSubscription,
    JSON.stringify(message),
    { TTL: 60 * 60 },
  );
}

export function isExpiredPushSubscriptionError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    (error.statusCode === 404 || error.statusCode === 410)
  );
}
