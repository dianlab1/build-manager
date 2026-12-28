/*! pwa-skills: pwa-push/push-sw.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * Add this to your service worker. From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 * Message format: { "title": "", "body": "", "url": "/path", "tag": "", "unread": 0 }
 */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data.text() }; }
  const jobs = [self.registration.showNotification(data.title || 'New message', {   // always show one: browsers require it
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',              // Android status bar: white shape on transparent
    tag: data.tag,                             // a new message replaces the old one with the same tag
    data: { url: data.url || '/' },
  })];
  if (typeof data.unread === 'number' && 'setAppBadge' in navigator) {
    jobs.push((data.unread > 0 ? navigator.setAppBadge(data.unread) : navigator.clearAppBadge()).catch(() => {}));
  }
  event.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;                                  // never open another site
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = tabs.find((tab) => tab.url === url.href);
    return open ? open.focus() : self.clients.openWindow(url.href);
  })());
});
