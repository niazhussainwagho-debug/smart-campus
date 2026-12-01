import {
  AttendanceStatus,
  NotificationType,
  type NotificationType as NotificationTypeValue,
} from "@/generated/prisma/enums";

export type UserNotificationInput = {
  userId: string;
  title: string;
  message: string;
  type: NotificationTypeValue;
  link: string | null;
  dedupeKey?: string | null;
};

export function attendanceNotificationInputs(
  current: Array<{ studentId: string; status: AttendanceStatus }>,
  previous: Array<{ studentId: string; status: AttendanceStatus }>,
  courseCode: string,
  date: string,
): UserNotificationInput[] {
  const previousStatuses = new Map(
    previous.map(({ studentId, status }) => [studentId, status]),
  );

  return current
    .filter(({ studentId, status }) => previousStatuses.get(studentId) !== status)
    .map(({ studentId, status }) => ({
      userId: studentId,
      title: previousStatuses.has(studentId)
        ? "Attendance updated"
        : "Attendance marked",
      message: `Your attendance for ${courseCode} on ${date} was marked ${status.toLowerCase()}.`,
      type: NotificationType.ATTENDANCE,
      link: "/student/attendance",
    }));
}
