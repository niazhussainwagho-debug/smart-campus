import { Prisma } from "@/generated/prisma/client";
import type { UserNotificationInput } from "@/lib/notification-content";
import { prisma } from "@/lib/prisma";

export type { UserNotificationInput } from "@/lib/notification-content";

type NotificationClient = Pick<Prisma.TransactionClient, "notification">;

export async function createUserNotification(
  input: UserNotificationInput,
  client: NotificationClient = prisma,
): Promise<void> {
  await client.notification.create({ data: input });
}

export async function createUserNotifications(
  inputs: UserNotificationInput[],
  client: NotificationClient = prisma,
  options: { skipDuplicates?: boolean } = {},
): Promise<void> {
  if (!inputs.length) return;
  await client.notification.createMany({
    data: inputs,
    skipDuplicates: options.skipDuplicates ?? false,
  });
}
