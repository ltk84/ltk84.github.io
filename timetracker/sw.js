// Service worker: makes the app installable and shows push reminders.
// It caches nothing on purpose — the app always loads fresh from the network,
// so a deploy can never be hidden behind a stale copy.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// a reminder from the `send-reminders` Edge Function: { title, body, tag, taskId }
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  const icon = new URL('icons/icon-192.png', self.registration.scope).href;
  event.waitUntil(self.registration.showNotification(data.title || 'timetracker', {
    body: data.body || '',
    tag: data.tag,
    icon,
    badge: icon,
    data: { taskId: data.taskId || null },
  }));
});

// tapping a reminder brings the app forward (or opens it)
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const scope = self.registration.scope;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = wins.find((w) => w.url.startsWith(scope));
    if (open) return open.focus();
    return self.clients.openWindow(scope);
  })());
});
