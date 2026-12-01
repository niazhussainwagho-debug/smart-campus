import { auth } from "@/auth";
import { UserRole, UserStatus } from "@/generated/prisma/enums";
import { createUserNotifications } from "@/lib/notifications";
import { databaseTimeKey } from "@/lib/live-class";
import {
  buildLiveClassNotificationInputs,
  getActiveLiveClassesForUser,
} from "@/lib/live-class-service";
import { liveClassNotificationTag } from "@/lib/live-class-push";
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

    const activeClasses = await getActiveLiveClassesForUser(
      account.id,
      account.role,
    );
    const notificationInputs = buildLiveClassNotificationInputs(activeClasses);
    await createUserNotifications(notificationInputs, prisma, {
      skipDuplicates: true,
    });

    return Response.json(
      {
        classes: activeClasses.map((liveClass) => ({
          slotId: liveClass.id,
          sessionId: liveClass.sessionId,
          dateKey: liveClass.dateKey,
          notificationTag: liveClassNotificationTag(
            liveClass.id,
            liveClass.dateKey,
          ),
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
