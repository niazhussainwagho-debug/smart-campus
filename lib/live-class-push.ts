import type { UserRole } from "@/generated/prisma/enums";
import { databaseTimeKey } from "@/lib/live-class";
import type { LiveClassRecord } from "@/lib/live-class-service";

export type PushMessage = {
  type: "live-class" | "live-class-ended" | "test";
  title?: string;
  body?: string;
  tag: string;
  sessionId?: string;
  url: string;
};

export function liveClassNotificationTag(slotId: string, dateKey: string) {
  return `live-class-${slotId}-${dateKey}`;
}

export function createLiveClassPushMessage(
  liveClass: LiveClassRecord,
  role: UserRole,
): PushMessage {
  const startTime = databaseTimeKey(liveClass.startTime).slice(0, 5);
  const endTime = databaseTimeKey(liveClass.endTime).slice(0, 5);
  const teachers = [
    ...new Set([
      liveClass.teacher.name,
      ...liveClass.teachers.map(({ name }) => name),
    ]),
  ].join(", ");

  return {
    type: "live-class",
    title: `${liveClass.course.name} • Class in Progress`,
    body:
      `${liveClass.section.name} • Room ${liveClass.room.name} • ` +
      `${teachers} (${startTime} - ${endTime})`,
    tag: liveClassNotificationTag(liveClass.id, liveClass.dateKey),
    sessionId: liveClass.sessionId,
    url: role === "TEACHER" ? "/teacher/timetable" : "/student/timetable",
  };
}

export function createPushTestMessage(): PushMessage {
  return {
    type: "test",
    title: "Smart Campus • Alerts enabled",
    body: "This device is ready to receive live class notifications.",
    tag: "smart-campus-push-test",
    url: "/",
  };
}

export function createLiveClassEndedMessage(tag: string): PushMessage {
  return {
    type: "live-class-ended",
    tag,
    url: "/",
  };
}

const allowedPushHosts = [
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "notify.windows.com",
];

export function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      (url.port && url.port !== "443")
    ) {
      return false;
    }

    return (
      allowedPushHosts.includes(url.hostname) ||
      url.hostname.endsWith(".fcm.googleapis.com") ||
      url.hostname.endsWith(".push.apple.com") ||
      url.hostname.endsWith(".push.services.mozilla.com") ||
      url.hostname.endsWith(".notify.windows.com")
    );
  } catch {
    return false;
  }
}
