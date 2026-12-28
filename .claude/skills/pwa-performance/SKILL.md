---
name: pwa-performance
description: Makes a PWA start and react faster, on the first visit and from the icon, without a service worker that slows it down. Use for slow loading, Core Web Vitals, a white screen at start, a heavy precache or a slow service worker.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: quality
---

# Speed

Measure first, change one thing, measure again. A service worker speeds up the second visit. The first one is up to the site.

| Measure | Good |
|---|---|
| Largest Contentful Paint | 2.5 seconds or less |
| Interaction to Next Paint | 200 milliseconds or less |
| Cumulative Layout Shift | 0.1 or less |

Use real numbers from visitors when the project has them. Otherwise Lighthouse with a phone profile, three runs, the middle one. Say which of the two it was.

## The PWA parts

1. **Precache size.** Add up the files. More than about 1 MB needs a reason. Everybody downloads it on the first visit, also people who never return. Move pictures, rare pages and large fonts to "when used".
2. **Register after the page has loaded.** `register.js` from `pwa-updates` does that.
3. **Turn on navigation preload** when pages come from the network. Otherwise each page waits until the worker has started. The template in `pwa-service-worker` does it. If you write your own, use `event.preloadResponse`, or every page is requested twice.
4. **Do not answer what you do not change.** A `fetch` event that only calls `fetch(event.request)` costs time and gives nothing.
5. **Start from the icon.** `start_url` must not redirect. Set `background_color` to the first color the page really shows, or the start flickers.
6. **Limits on caches.** Thousands of entries make them slow and fill the device.

## The page

- Send HTML with the main content. Do not wait for JavaScript to draw it.
- Split code by page. Look for large packages used once.
- Pictures: AVIF or WebP, the right size, `width` and `height` set, `loading="lazy"` below the first screen and **never** for the main picture.
- Fonts: two files at most, `font-display: swap`, on your own domain.
- Break up tasks over 50 milliseconds. Show a reaction to a tap at once.

## Do not

- Do not serve old pages from the cache just to get a better number.
- Do not precache more to "make it faster".
- Do not report a better score without the before and after.

Guides: [PWA performance](https://www.pwa.live/learn/pwa-performance/) · [Service worker performance](https://www.pwa.live/learn/service-worker-performance/)
