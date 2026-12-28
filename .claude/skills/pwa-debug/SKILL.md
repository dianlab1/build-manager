---
name: pwa-debug
description: Finds out why a PWA misbehaves, by symptom, such as no install button, not working offline, old content, failed registration, wrong page or blank screen. Use for any PWA, manifest or service worker error or odd behavior whose cause is unknown.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: quality
---

# Find the Cause

Do not guess and do not rewrite the worker. Find the first wrong thing.

## Look at the facts

1. The exact address, browser, device, and whether it happens in the browser, in the installed app or both.
2. A private window. If it works there, the cause is something saved: worker, cache or storage.
3. Run `pwa-audit` on the live site. It finds most causes from outside.
4. In the console:

```js
const regs = await navigator.serviceWorker.getRegistrations();
({
  secure: isSecureContext,
  controlled: navigator.serviceWorker.controller?.scriptURL ?? 'no',
  workers: regs.map((r) => ({ scope: r.scope, active: r.active?.scriptURL, waiting: !!r.waiting })),
  caches: await caches.keys(),
  storage: await navigator.storage.estimate(),
})
```

## By symptom

| Symptom | Usual cause | Go to |
|---|---|---|
| No install offer | Manifest missing on this page, icon not found, already installed, not HTTPS, or a browser without that event | `pwa-manifest`, `pwa-install-prompt` |
| "Failed to register: MIME type text/html" | The server answers `/sw.js` with `index.html` | Serve the real file |
| "The path of the provided scope is not under the max scope" | The worker is in a sub-folder | Move it to the root |
| "Failed to register: SSL certificate error" | Self-signed certificate | Use `localhost` for tests |
| Install event fails | One file in the precache list is missing or redirects | Open every address on the list |
| Works offline in one tab, not after the first visit | The worker takes charge only from the next page load | Reload once before testing, or use `clients.claim()` |
| Old content | The update waits, or the CDN keeps `sw.js` | `pwa-updates` |
| Blank page after a deploy | An old page asks for deleted files | `pwa-updates` |
| Returning visitors are stuck | Broken or forgotten worker | `pwa-rescue` |
| Reloads without end | Reload on `controllerchange` without a check | `pwa-updates` |
| "Response served by service worker has redirections" | A redirected answer was saved for a page | Do not save it, see the template |
| Audio or video does not seek | The worker answers range requests from the cache | Leave them to the network |
| Signed-in page shown to someone else | Private HTML in a shared cache | `pwa-security`, today |
| Push does not arrive | See the four questions there | `pwa-push` |
| Only on iPhone | Different storage, no push in tabs, no background sync | `pwa-ios` |

## Where to look in Chrome and Edge

- **Application > Manifest**: every reason why the app cannot be installed
- **Application > Service workers**: active and waiting version, errors, "Update on reload" for development
- **Network**: "(ServiceWorker)" in the size column shows what the worker answered
- **`chrome://serviceworker-internals`**: every worker in this browser profile

Turn "Bypass for network" and "Update on reload" off again before you trust a test.

## Finish

Name the cause in one sentence and show the proof: the header, the saved file or the message. Fix that one thing. Repeat the steps that failed, in the same browser that failed.

Guide: [Debugging service workers](https://www.pwa.live/learn/debugging-service-workers/)
