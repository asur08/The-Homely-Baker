// Order alerts for the kitchen (improvement plan C3): shows a phone notification when the server
// sends a push for a new order or cake enquiry, and opens the kitchen when it is tapped.
self.addEventListener('push', (event) => {
  let message = { title: 'New order', body: 'Open your kitchen to see it.', url: '/' };
  try {
    if (event.data) message = { ...message, ...event.data.json() };
  } catch {
    // A message we cannot read still rings with the default words.
  }
  event.waitUntil(
    self.registration.showNotification(message.title, {
      body: message.body,
      icon: '/icons/kitchen-192.png',
      badge: '/icons/kitchen-192.png',
      tag: message.title,
      data: { url: message.url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (w.url.startsWith(url) && 'focus' in w) return w.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
