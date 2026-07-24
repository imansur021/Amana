/**
 * amana-sw.js — service worker for web push notifications.
 *
 * Shared by rider.html (rider assignments, buyer messages) and status.html
 * (rider assigned, rider status updates, rider messages) — one file, one
 * registration path (root-scoped so either page can register it and both
 * end up sharing the same worker/subscription), same "don't duplicate
 * logic across pages" reasoning as amana-shared.js.
 *
 * Deliberately minimal: no caching/offline strategy here, this worker
 * exists only to receive pushes while the page isn't in the foreground and
 * turn them into a system notification, then route a tap back into the
 * app at the right URL.
 */

self.addEventListener('push', function (event) {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch (e) {
    payload = { title: 'Amana', body: event.data.text() };
  }

  const title = payload.title || 'Amana';
  const options = {
    body: payload.body || '',
    icon: 'assets/favicon.svg',
    badge: 'assets/favicon.svg',
    tag: payload.tag || 'amana-notification',
    data: { url: payload.url || './' },
    // Replacing same-tag notifications (e.g. repeated rider-status pings
    // on the same order) instead of stacking them is deliberate — a buyer
    // doesn't need three separate "your delivery is on the way" toasts.
    renotify: true,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Tapping the notification focuses an already-open Amana tab if there is
// one (rather than opening a duplicate), navigating it to the relevant
// order; otherwise opens a fresh tab at that URL.
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
