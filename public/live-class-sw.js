self.addEventListener("notificationclick", (event) => {
  const destination = new URL(
    event.notification.data?.url || "/",
    self.location.origin,
  ).href;
  event.notification.close();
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
