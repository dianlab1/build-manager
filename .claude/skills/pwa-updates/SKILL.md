---
name: pwa-updates
description: Delivers new versions of a PWA safely, with a new version message, no lost work and no broken old tabs. Use when users see an old version, changes do not show up, skipWaiting or clients.claim questions, chunk load errors after a deploy, or when a service worker is registered.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: offline
---

# Updates

## Steps

1. Copy `assets/register.js` and call `registerServiceWorker()` from the app's entry file.
2. Pass `onUpdate`. Show a small bar with a button, and call the function you receive when the person presses it.
3. Change something in `sw.js` with every release. The browser compares only that file. Let the build write a version or commit id into `VERSION`.
4. Check that `/sw.js` is sent with `Cache-Control: no-cache`, also at the CDN.
5. Keep the previous release's files on the server for some days.

```js
registerServiceWorker({
  onUpdate: (apply) => {
    const bar = document.querySelector('#update-bar');      // <div id="update-bar" role="status" hidden>
    bar.hidden = false;
    bar.querySelector('button').onclick = apply;
  },
});
```

## Why the new version waits

Two versions would otherwise run at the same time: an old page with new caches. The person presses the button, the waiting worker takes over, and every open tab reloads once.

`skipWaiting()` without asking is acceptable only if there are no forms, no lazy-loaded files and nothing to lose.

## The problem nobody sees while testing

An open tab still belongs to the old release. When someone opens a part of the app that loads later, the tab asks for an old file. If the update deleted it from the cache and the deploy deleted it from the server, that part fails. In [our tests](https://www.pwa.live/research/service-worker-updates/) this happened in 12 of 12 runs, while new pages worked every time.

So test each release like this:

1. Open the old version and leave one lazy part unopened.
2. Deploy.
3. Open that part in the old tab.
4. Press the update button, and check that typed text is not lost without a warning.

Also catch the error: when a dynamic `import()` fails, offer a reload instead of an empty screen.

## "My change does not show up"

| Check | Fix |
|---|---|
| A worker is "waiting to activate" in DevTools | Normal. Press the update button or close all tabs |
| `sw.js` is still the old text when you open it in the browser | A CDN or server keeps it. Send `no-cache` and purge once |
| `sw.js` did not change in this release | Raise the version |
| The file is in the `HASHED` folder but has no hash | Fix the setting |
| It works in a private window | The old worker is still active. Same fixes as above |
| Everyone is stuck | `pwa-rescue` |

Do not tell users to clear their browser data. That also deletes their unsent work.

Guides: [Service worker lifecycle](https://www.pwa.live/learn/service-worker-lifecycle/) · Study: [The Hidden Risks of Service Worker Updates](https://www.pwa.live/research/service-worker-updates/)
