/*! pwa-skills: pwa-updates/register.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * Registers the service worker and tells people when a new version is ready.
 * From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 *
 *   import { registerServiceWorker } from './register.js';
 *   registerServiceWorker({ onUpdate: (apply) => showBar('A new version is ready.', apply) });
 *
 * Call apply() only after the person agrees: it reloads every open tab of the app.
 */
export async function registerServiceWorker({ url = '/sw.js', scope, onUpdate = () => {}, checkEvery = 60 * 60 * 1000 } = {}) {
  if (!('serviceWorker' in navigator)) return null;
  if (document.readyState !== 'complete') await new Promise((done) => addEventListener('load', done, { once: true }));

  let asked = false;
  let reloading = false;
  // The first install also changes the controller. Reload only when an older worker was in charge.
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloading) { reloading = true; location.reload(); }
    hadController = true;
  });

  let registration;
  try {
    registration = await navigator.serviceWorker.register(url, scope ? { scope } : undefined);
  } catch (error) {
    console.error('The service worker did not register.', error);   // the site itself keeps working
    return null;
  }

  const offer = (worker) => {
    if (asked || !navigator.serviceWorker.controller) return;
    asked = true;
    onUpdate(() => worker.postMessage({ type: 'SKIP_WAITING' }));
  };
  const watch = (worker) => {
    if (!worker) return;
    worker.addEventListener('statechange', () => { if (worker.state === 'installed') { asked = false; offer(worker); } });
  };
  if (registration.waiting) offer(registration.waiting);
  watch(registration.installing);
  registration.addEventListener('updatefound', () => watch(registration.installing));

  // An installed app can stay open for days without loading a page. Look for updates on return.
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - last < checkEvery) return;
    last = Date.now();
    registration.update().catch(() => {});
  });
  return registration;
}
