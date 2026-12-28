/*! pwa-skills: pwa-app-features/share-target-sw.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * Receives files shared to the installed app. Add it to your service worker BEFORE the general fetch event.
 * From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 *
 * Manifest: "share_target": { "action": "/share", "method": "POST", "enctype": "multipart/form-data",
 *   "params": { "title": "title", "text": "text", "url": "url", "files": [{ "name": "files", "accept": ["image/*"] }] } }
 *
 * The page /share reads the result with: (await caches.open('shared')).match('/shared/meta.json')
 */
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'POST' || url.origin !== self.location.origin || url.pathname !== '/share') return;
  event.respondWith((async () => {
    const form = await event.request.formData();
    await caches.delete('shared');
    const cache = await caches.open('shared');
    const files = form.getAll('files').filter((file) => file instanceof File && file.size);
    await Promise.all(files.map((file, i) => cache.put(`/shared/${i}`, new Response(file, { headers: { 'Content-Type': file.type || 'application/octet-stream' } }))));
    const meta = { title: form.get('title'), text: form.get('text'), url: form.get('url'), files: files.map((file, i) => ({ name: file.name, type: file.type, at: `/shared/${i}` })) };
    await cache.put('/shared/meta.json', Response.json(meta));
    return Response.redirect('/share?ready=1', 303);          // a GET, so reloading does not share twice
  })());
});
