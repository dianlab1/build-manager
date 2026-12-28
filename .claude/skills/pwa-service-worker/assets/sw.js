/*! pwa-skills: pwa-service-worker/sw.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * Service worker template from PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 *
 * Pages: network first with a time limit, then the saved copy, then the offline page.
 * Built files with a hash in the name: cache first. Other CSS, JS, fonts and images: saved copy
 * first, refreshed in the background. Everything private: never touched.
 *
 * Change the settings below, then raise VERSION with every release (or let your build do it).
 */
const VERSION = '1';
const PREFIX = 'app-';                       // only caches with this prefix are ever deleted
const OFFLINE_URL = '/offline.html';
const PRECACHE = [OFFLINE_URL, '/'];         // keep this list small: every visitor downloads it
const PAGE_TIMEOUT = 4000;                   // milliseconds before a saved page is used instead
const MAX_PAGES = 50;
const MAX_ASSETS = 200;
// Folders in which every file name carries a content hash, so a file never changes.
const HASHED = /^\/(assets|_next\/static|_astro|_nuxt|_app\/immutable)\//;
// Never read from or written to a cache. Add every address that shows one person's data.
const PRIVATE = /^\/(api|account|admin|auth|cart|checkout|login|logout)(\/|$)/;

const SHELL = `${PREFIX}shell-${VERSION}`;
const PAGES = `${PREFIX}pages-${VERSION}`;
// Not versioned on purpose. A tab opened before an update may still ask for its old files.
const ASSETS = `${PREFIX}assets`;

self.addEventListener('install', (event) => {
  // `reload` skips the browser's HTTP cache, so a new version never saves an old file.
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))));
  // No skipWaiting() here. The page asks first, see the message event below.
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [SHELL, PAGES, ASSETS];
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(PREFIX) && !keep.includes(name)).map((name) => caches.delete(name)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return;                 // audio and video seek with ranges
  if (PRIVATE.test(url.pathname)) {
    // The network decides. Offline, a private page shows the offline page, never a saved copy.
    if (request.mode === 'navigate') event.respondWith(fromNetwork(event).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  if (request.mode === 'navigate') event.respondWith(page(event));
  else if (HASHED.test(url.pathname)) event.respondWith(cacheFirst(event));
  else if (['style', 'script', 'font', 'image'].includes(request.destination)) event.respondWith(refreshLater(event));
});

/** The page itself: navigation preload when the browser has started it, otherwise a request. */
async function fromNetwork(event) {
  return (await event.preloadResponse) || fetch(event.request);
}

/** A response may be kept only if every visitor could have received the same one. */
function mayStore(response) {
  const rules = (response.headers.get('cache-control') || '').toLowerCase();
  return response.status === 200 && response.type === 'basic' && !response.redirected && !/no-store|private/.test(rules);
}

async function store(name, request, response, max) {
  try {
    const cache = await caches.open(name);
    await cache.put(request, response);
    const keys = await cache.keys();                         // oldest first
    await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
  } catch { /* storage is full or blocked: the visitor still gets the response */ }
}

async function page(event) {
  const network = fromNetwork(event).then((response) => {
    if (mayStore(response)) event.waitUntil(store(PAGES, event.request, response.clone(), MAX_PAGES));
    return response;
  });
  event.waitUntil(network.catch(() => {}));
  const saved = async () => (await match(PAGES, event.request)) || match(SHELL, event.request);
  let timer;
  const slow = new Promise((resolve) => { timer = setTimeout(resolve, PAGE_TIMEOUT); });
  try {
    const first = await Promise.race([network, slow]);
    if (first) return first;
    return (await saved()) || await network;                 // slow and nothing saved: keep waiting
  } catch {
    return (await saved()) || (await caches.match(OFFLINE_URL)) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

async function match(name, request) {
  return (await caches.open(name)).match(request);
}

async function cacheFirst(event) {
  const saved = await match(ASSETS, event.request);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (mayStore(response)) event.waitUntil(store(ASSETS, event.request, response.clone(), MAX_ASSETS));
  return response;
}

async function refreshLater(event) {
  const saved = await match(ASSETS, event.request);
  const fresh = fetch(event.request).then((response) => {
    if (mayStore(response)) event.waitUntil(store(ASSETS, event.request, response.clone(), MAX_ASSETS));
    return response;
  });
  if (!saved) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return saved;
}
