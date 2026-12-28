---
name: pwa-rescue
description: Repairs a live site that a broken or forgotten service worker keeps old, blank or stuck, and removes a service worker for good. Use in an emergency when returning visitors see an old site, a blank page or endless reloads, or when an old PWA or service worker must be removed.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: offline
---

# Rescue a Stuck Site

New visitors are fine, returning visitors see something old or nothing. A private window works. That is a service worker problem.

## Do this now

1. **Do not delete the worker file.** Then the browser gets a 404 and, depending on the browser and the moment, the old worker can stay in charge. Replace the file.
2. Find the exact address of the active worker. In the affected browser's console:

   ```js
   (await navigator.serviceWorker.getRegistrations()).map((r) => [r.scope, r.active?.scriptURL])
   ```

   It may be an address that no longer exists in the project, left by an earlier site or plugin.
3. Put `assets/sw.js` at **that** address. Send it as JavaScript with `Cache-Control: no-cache` and status 200, without a redirect.
4. Purge that address at the CDN.
5. Stop registering the old worker in the pages, or it comes straight back.
6. Ask before you deploy to a live site. Then check with a browser that has the problem.

The file removes the caches, unregisters itself and reloads the open tabs. It leaves IndexedDB, localStorage and cookies alone, so drafts and sign-ins survive.

Browsers look for a new worker on the next page load. People who do not come back today get the repair when they do. **Leave the file in place for at least several months.**

## Do not

- Do not send `Clear-Site-Data: "storage"` as the first step. It also deletes unsent work and signs people out.
- Do not rename the worker as a fix. The old one stays active for everyone who has it.
- Do not ship a new clever worker in the emergency. First remove, then find the cause.

## Endless reloads

Usually the page reloads on `controllerchange` without checking that an older worker was in charge, or the worker calls `skipWaiting()` on every start. Remove the reload first, then use `register.js` from `pwa-updates`.

## Afterwards

Find out what was saved that should not have been: often an error page, a page for a signed-in person, or `index.html` under the address of a script. Then set up the worker again with `pwa-service-worker`, and practice this rescue once on a test site.

Guides: [Debugging service workers](https://www.pwa.live/learn/debugging-service-workers/) · [Service worker lifecycle](https://www.pwa.live/learn/service-worker-lifecycle/)
