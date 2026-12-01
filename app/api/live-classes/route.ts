import { auth } from "@/auth";
import {
  NotificationType,
  UserRole,
  UserStatus,
} from "@/generated/prisma/enums";
import { createUserNotifications } from "@/lib/notifications";
import {
  CAMPUS_TIME_ZONE,
  databaseTimeKey,
  findActiveLiveClasses,
  getCampusClock,
} from "@/lib/live-class";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json(
        { error: "Authentication is required." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const account = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true, status: true },
    });
    if (
      !account ||
      account.status !== UserStatus.APPROVED ||
      (account.role !== UserRole.STUDENT && account.role !== UserRole.TEACHER)
    ) {
      return Response.json(
        { error: "An approved student or teacher account is required." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    const now = new Date();
    const clock = getCampusClock(now, CAMPUS_TIME_ZONE);
    const slots = await prisma.timetableSlot.findMany({
      where: {
        dayOfWeek: clock.dayOfWeek,
        ...(account.role === UserRole.TEACHER
          ? {
              OR: [
                { teacherId: account.id },
                { teachers: { some: { id: account.id } } },
              ],
            }
          : {
              section: {
                enrollments: { some: { studentId: account.id } },
              },
            }),
      },
      select: {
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
      },
    });

    const activeClasses = findActiveLiveClasses(slots, now, CAMPUS_TIME_ZONE);
    const notificationInputs = activeClasses.flatMap((liveClass) => {
      const recipients = new Map<string, UserRole>();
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

      const startTime = databaseTimeKey(liveClass.startTime).slice(0, 5);
      const endTime = databaseTimeKey(liveClass.endTime).slice(0, 5);
      const message =
        `${liveClass.course.code} - ${liveClass.course.name} is in progress ` +
        `in ${liveClass.section.name} (${liveClass.room.name}), ` +
        `${startTime}-${endTime}.`;

      return Array.from(recipients, ([userId, recipientRole]) => ({
        userId,
        title: "Live class now",
        message,
        type: NotificationType.SCHEDULE,
        link:
          recipientRole === UserRole.TEACHER
            ? "/teacher/timetable"
            : "/student/timetable",
        dedupeKey: `live-class:${liveClass.sessionId}`,
      }));
    });

    await createUserNotifications(notificationInputs, prisma, {
      skipDuplicates: true,
    });

    return Response.json(
      {
        classes: activeClasses.map((liveClass) => ({
          sessionId: liveClass.sessionId,
          subjectCode: liveClass.course.code,
          subjectName: liveClass.course.name,
          sectionName: liveClass.section.name,
          teacherName: [
            ...new Set([
              liveClass.teacher.name,
              ...liveClass.teachers.map(({ name }) => name),
            ]),
          ].join(", "),
          roomName: liveClass.room.name,
          startTime: databaseTimeKey(liveClass.startTime).slice(0, 5),
          endTime: databaseTimeKey(liveClass.endTime).slice(0, 5),
          href:
            account.role === UserRole.TEACHER
              ? "/teacher/timetable"
              : "/student/timetable",
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Live class alert check failed.", error);
    return Response.json(
      { error: "Unable to check live classes right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
