function notificationUrl(value) {
  try {
    const url = new URL(value || "/", self.location.origin);
    return url.origin === self.location.origin ? url.href : self.location.origin;
  } catch {
    return self.location.origin;
  }
}

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    return;
  }

  if (!payload || typeof payload !== "object" || typeof payload.tag !== "string") {
    return;
  }

  event.waitUntil((async () => {
    if (payload.type === "live-class-ended") {
      const notifications = await self.registration.getNotifications({
        tag: payload.tag,
      });
      notifications.forEach((notification) => notification.close());
      return;
    }

    if (
      (payload.type !== "live-class" && payload.type !== "test") ||
      typeof payload.title !== "string" ||
      typeof payload.body !== "string"
    ) {
      return;
    }

    await self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icon.png",
      badge: "/icons/smart-campus-192.png",
      tag: payload.tag,
      renotify: false,
      requireInteraction: true,
      timestamp: Date.now(),
      data: { url: notificationUrl(payload.url) },
      actions: [
        { action: "open-timetable", title: "Open Timetable" },
        { action: "dismiss", title: "Dismiss" },
      ],
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "dismiss") return;

  const destination = notificationUrl(event.notification.data?.url);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      (clients) => {
        const existing = clients.find((client) =>
          client.url.startsWith(self.location.origin),
        );
        if (!existing) return self.clients.openWindow(destination);
        return existing.navigate(destination).then(() => existing.focus());
      },
    ),
  );
});
