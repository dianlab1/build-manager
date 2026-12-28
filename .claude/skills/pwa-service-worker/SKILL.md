---
name: pwa-service-worker
description: Adds a safe service worker with an offline page and picks the right caching strategy for pages, files, images and API answers. Use for offline support, sw.js, caching, cache-first, network-first, stale-while-revalidate, Workbox questions or an app that shows a browser error offline.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: offline
---

# Service Worker and Caching

## Steps

1. Check for an existing worker and a framework tool first (`pwa-frameworks`).
2. Copy `assets/sw.js` to the web root as `/sw.js`, and `assets/offline.html` next to it.
3. Fill in the settings at the top:
   - `PRIVATE`: every address that shows one person's data. Read the routes, do not guess.
   - `HASHED`: folders where file names contain a hash. Wrong folders here mean old files forever.
   - `PRECACHE`: the offline page and the start page, plus what those two need. Not the whole site.
4. Adapt `offline.html` to the app's look and language. It must not load anything that is not precached.
5. Register it with `register.js` from `pwa-updates`.
6. Send `/sw.js` with `Cache-Control: no-cache`, on the server and at the CDN.
7. Prove it: run the offline check of `pwa-test`.

## Choose per kind of request

| Request | Strategy | Reason |
|---|---|---|
| Pages | Network first, 4 seconds, then the saved copy, then the offline page | Fresh when online, never a dead end |
| Files with a hash in the name | Cache first | The content never changes |
| Other CSS, JS, fonts, images | Saved copy first, refreshed in the background | Fast, at most one visit old |
| Public data, such as opening hours | Network first, or saved copy first if a bit old is fine | |
| Private data, sign-in, payment, anything but GET | Do not touch | A cache does not know who is signed in |

For data that people must read or change offline, use a database, not the cache: `pwa-offline-data`.

## Rules the template already follows

Keep these when you change it:

- Only complete answers (status 200) from the own domain are saved. An opaque answer from another domain can be an error, and Chrome counts it as several megabytes.
- Nothing marked `private` or `no-store` is saved.
- Answers that came through a redirect are not saved. Browsers refuse them for page loads.
- Range requests go to the network, or audio and video cannot seek.
- Only caches with the app's own prefix are deleted. Another app may live on the same domain.
- A new version waits until the person agrees. See `pwa-updates`.
- Built files stay in one cache across versions, because a tab opened earlier still asks for its old files.

## Single-page apps

If the server answers every address with the same `index.html`, change `page()` so that it falls back to the saved `/` instead of the offline page. Then the app itself must say that it is offline, and what still works.

## Do not

- Do not write `cache.addAll()` with a long list. One missing file stops the whole install.
- Do not save every answer "to be safe".
- Do not load code from another domain with `importScripts`.
- Do not put a version or hash into the worker's file name. Old visitors would never find the new one.

Guides: [Caching strategies](https://www.pwa.live/learn/caching-strategies/) · [Offline page](https://www.pwa.live/learn/offline-fallback-page/) · [Workbox and Serwist](https://www.pwa.live/learn/workbox-and-serwist/) · Free tools: [Strategy picker](https://www.pwa.live/tools/caching-strategy-picker/) · [Service worker generator](https://www.pwa.live/tools/service-worker-generator/)
