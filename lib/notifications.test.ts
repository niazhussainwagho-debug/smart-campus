import { AttendanceStatus, NotificationType } from "@/generated/prisma/enums";
import { attendanceNotificationInputs } from "@/lib/notification-content";
import { describe, expect, it } from "vitest";

describe("attendanceNotificationInputs", () => {
  it("notifies students when attendance is first marked or changes", () => {
    const notifications = attendanceNotificationInputs(
      [
        { studentId: "new-student", status: AttendanceStatus.PRESENT },
        { studentId: "updated-student", status: AttendanceStatus.ABSENT },
        { studentId: "unchanged-student", status: AttendanceStatus.LATE },
      ],
      [
        { studentId: "updated-student", status: AttendanceStatus.PRESENT },
        { studentId: "unchanged-student", status: AttendanceStatus.LATE },
      ],
      "CS101",
      "2026-12-02",
    );

    expect(notifications).toEqual([
      {
        userId: "new-student",
        title: "Attendance marked",
        message: "Your attendance for CS101 on 2026-12-02 was marked present.",
        type: NotificationType.ATTENDANCE,
        link: "/student/attendance",
      },
      {
        userId: "updated-student",
        title: "Attendance updated",
        message: "Your attendance for CS101 on 2026-12-02 was marked absent.",
        type: NotificationType.ATTENDANCE,
        link: "/student/attendance",
      },
    ]);
  });
});
