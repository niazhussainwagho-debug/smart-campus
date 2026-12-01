import { describe, expect, it } from "vitest";
import { getPreloaderContextLabel } from "@/lib/preloader-context";

describe("getPreloaderContextLabel", () => {
  it.each([
    ["/student", "Loading Student Portal..."],
    ["/teacher/appointments", "Loading Appointments..."],
    ["/admin/timetable/", "Loading Timetable..."],
    ["/admin/requests", "Loading Account Requests..."],
    ["/notifications", "Loading Notifications..."],
    ["/campus-status", "Loading Campus Status..."],
    ["/profile", "Loading Profile..."],
    ["/", "Loading Smart Campus..."],
  ])("returns the route context for %s", (pathname, expected) => {
    expect(getPreloaderContextLabel(pathname)).toBe(expected);
  });
});
