import { Prisma } from "@/generated/prisma/client";
import {
  NotificationType,
  UserRole,
  UserStatus,
  type UserRole as UserRoleValue,
} from "@/generated/prisma/enums";
import type { UserNotificationInput } from "@/lib/notification-content";
import {
  CAMPUS_TIME_ZONE,
  databaseTimeKey,
  findActiveLiveClasses,
  getCampusClock,
} from "@/lib/live-class";
import { prisma } from "@/lib/prisma";

const liveClassSelect = {
  id: true,
  dayOfWeek: true,
  startTime: true,
  endTime: true,
  course: { select: { code: true, name: true } },
  section: {
    select: {
      name: true,
      enrollments: {
        where: {
          student: {
            role: UserRole.STUDENT,
            status: UserStatus.APPROVED,
          },
        },
        select: { studentId: true },
      },
    },
  },
  room: { select: { name: true } },
  teacher: {
    select: { id: true, name: true, role: true, status: true },
  },
  teachers: {
    where: { role: UserRole.TEACHER, status: UserStatus.APPROVED },
    select: { id: true, name: true, role: true, status: true },
  },
} satisfies Prisma.TimetableSlotSelect;

export type LiveClassRecord = Prisma.TimetableSlotGetPayload<{
  select: typeof liveClassSelect;
}> & {
  sessionId: string;
  dateKey: string;
};

export type LiveClassRecipient = {
  userId: string;
  role: UserRoleValue;
};

function activeForCampusDate(now: Date) {
  return getCampusClock(now, CAMPUS_TIME_ZONE);
}

export async function getActiveLiveClassesForUser(
  userId: string,
  role: UserRoleValue,
  now = new Date(),
): Promise<LiveClassRecord[]> {
  if (role !== UserRole.STUDENT && role !== UserRole.TEACHER) return [];

  const clock = activeForCampusDate(now);
  const slots = await prisma.timetableSlot.findMany({
    where: {
      dayOfWeek: clock.dayOfWeek,
      ...(role === UserRole.TEACHER
        ? {
            OR: [
              { teacherId: userId },
              { teachers: { some: { id: userId } } },
            ],
          }
        : {
            section: {
              enrollments: { some: { studentId: userId } },
            },
          }),
    },
    select: liveClassSelect,
  });

  return findActiveLiveClasses(slots, now, CAMPUS_TIME_ZONE);
}

export async function getAllActiveLiveClasses(
  now = new Date(),
): Promise<LiveClassRecord[]> {
  const clock = activeForCampusDate(now);
  const slots = await prisma.timetableSlot.findMany({
    where: { dayOfWeek: clock.dayOfWeek },
    select: liveClassSelect,
  });

  return findActiveLiveClasses(slots, now, CAMPUS_TIME_ZONE);
}

export function getLiveClassRecipients(
  liveClass: LiveClassRecord,
): LiveClassRecipient[] {
  const recipients = new Map<string, UserRoleValue>();
  for (const enrollment of liveClass.section.enrollments) {
    recipients.set(enrollment.studentId, UserRole.STUDENT);
  }
  if (
    liveClass.teacher.role === UserRole.TEACHER &&
    liveClass.teacher.status === UserStatus.APPROVED
  ) {
    recipients.set(liveClass.teacher.id, UserRole.TEACHER);
  }
  for (const teacher of liveClass.teachers) {
    recipients.set(teacher.id, UserRole.TEACHER);
  }

  return Array.from(recipients, ([userId, recipientRole]) => ({
    userId,
    role: recipientRole,
  }));
}

export function buildLiveClassNotificationInputs(
  liveClasses: readonly LiveClassRecord[],
): UserNotificationInput[] {
  return liveClasses.flatMap((liveClass) => {
    const startTime = databaseTimeKey(liveClass.startTime).slice(0, 5);
    const endTime = databaseTimeKey(liveClass.endTime).slice(0, 5);
    const message =
      `${liveClass.course.code} - ${liveClass.course.name} is in progress ` +
      `in ${liveClass.section.name} (${liveClass.room.name}), ` +
      `${startTime}-${endTime}.`;

    return getLiveClassRecipients(liveClass).map(({ userId, role }) => ({
      userId,
      title: "Live class now",
      message,
      type: NotificationType.SCHEDULE,
      link: role === UserRole.TEACHER
        ? "/teacher/timetable"
        : "/student/timetable",
      dedupeKey: `live-class:${liveClass.sessionId}`,
    }));
  });
}
