---
name: pwa-convert
description: Turns an existing website or web app into an installable PWA with an offline page, without breaking it. Use when someone says make my site a PWA, add app install, convert this website to an app, or add offline support to an existing project.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: start
---

# Turn an Existing Site into a PWA

The site already works. The biggest risk is a service worker that shows old or private pages, so add things in this order and check after each step.

## Steps

1. **Find what is there.** Search the project for `manifest`, `serviceWorker`, `workbox`, `serwist` and `apple-touch-icon`. If a worker exists, extend it. Two workers for the same scope replace each other on every visit.
2. **List the private addresses.** Look at routes, middleware and templates: account, cart, checkout, admin, API, sign-in, sign-out, previews. You need this list in step 5.
3. **Icons and manifest.** Follow `pwa-icons` and `pwa-manifest`. Link the manifest from the shared layout, so it is on every page.
4. **Deploy and stop here if installing is all they need.** Chrome and Edge do not require a service worker to install an app.
5. **Service worker.** In a framework, follow `pwa-frameworks`. Otherwise use the template in `pwa-service-worker` and put the private addresses into `PRIVATE`.
6. **Updates.** Register the worker with the file from `pwa-updates`, so people get a "new version" message.
7. **Server settings.** Send the worker file with `Cache-Control: no-cache` and a JavaScript type. Do the same at the CDN.
8. **Check.** Run `pwa-audit` on the build and on the live site, then the offline check of `pwa-test`.

## Things that go wrong on existing sites

- **A worker from years ago is still active.** Open the live site, not only the code. If `navigator.serviceWorker.getRegistrations()` shows a worker you cannot find in the project, its address must keep answering with either your new worker or the one from `pwa-rescue`.
- **Pages with a name or a cart in the header.** The HTML is personal even when the address looks public. Send `Cache-Control: private` for signed-in visitors. The template then does not save it.
- **`start_url` redirects to the sign-in page.** That is fine inside the app's scope. A sign-in on another domain is not: point `start_url` at a page that opens for everyone.
- **A strict Content Security Policy.** Add `worker-src 'self'` and `manifest-src 'self'`.
- **A sub-folder.** A worker at `/shop/sw.js` can only look after `/shop/`. Put it in the root folder or send `Service-Worker-Allowed: /`.
- **Bundlers rename files.** The worker must keep the same address forever, so keep it out of file name hashing.

## Do not

- Do not precache the whole site.
- Do not hide the browser's zoom, back button or links to look "more like an app".
- Do not ask for notifications as part of the conversion.

More: [Build a PWA from scratch](https://www.pwa.live/learn/build-a-pwa-from-scratch/) · [PWA checklist](https://www.pwa.live/learn/pwa-checklist/)
