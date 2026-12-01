export function getPreloaderContextLabel(pathname: string | null): string {
  const path = (pathname ?? "/").replace(/\/+$/, "").toLowerCase() || "/";
  const isRoute = (route: string) => path === route || path.startsWith(`${route}/`);

  if (path.includes("timetable")) return "Loading Timetable...";
  if (path.includes("notification")) return "Loading Notifications...";
  if (path.includes("announcement")) return "Loading Announcements...";
  if (path.includes("appointment")) return "Loading Appointments...";
  if (path.includes("attendance")) return "Loading Attendance...";
  if (path.includes("availability")) return "Loading Office Hours...";
  if (isRoute("/admin/requests") || path === "/admin-request") {
    return "Loading Account Requests...";
  }
  if (isRoute("/admin/teachers")) return "Loading Faculty...";
  if (path === "/campus-status") return "Loading Campus Status...";
  if (path === "/profile") return "Loading Profile...";
  if (path === "/forgot-password" || path === "/reset-password") {
    return "Loading Account Recovery...";
  }
  if (path === "/verification") return "Loading Account Verification...";
  if (path === "/results") return "Loading Results...";
  if (isRoute("/demo")) return "Loading Demo Portal...";
  if (path === "/login") return "Loading Secure Sign In...";
  if (path === "/signup") return "Loading Create Account...";
  if (isRoute("/student")) return "Loading Student Portal...";
  if (isRoute("/teacher")) return "Loading Teacher Workspace...";
  if (isRoute("/admin")) return "Loading Admin Workspace...";

  return "Loading Smart Campus...";
}
