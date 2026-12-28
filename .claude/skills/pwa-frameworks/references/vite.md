# Vite, Nuxt and Astro

`vite-plugin-pwa` writes the manifest and a Workbox service worker. Checked in December 2026: version 2 works with Vite 3 to 8.

```bash
npm install -D vite-plugin-pwa
```

```js
// vite.config.js
import { VitePWA } from 'vite-plugin-pwa';

VitePWA({
  registerType: 'prompt',            // autoUpdate reloads pages, also in the middle of a form
  includeAssets: ['apple-touch-icon.png'],
  manifest: { id: '/', name: 'My App', short_name: 'MyApp', start_url: '/?source=pwa', display: 'standalone', icons: [/* from pwa-icons */] },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,woff2}'],
    navigateFallbackDenylist: [/^\/api\//, /^\/admin/],
  },
})
```

## Update message

Import `useRegisterSW` from `virtual:pwa-register/react` (or `/vue`, `/svelte`, `/solid`, `/preact`). Show a bar while `needRefresh` is true and call `updateServiceWorker(true)` from its button. Without a framework, use `registerSW` from `virtual:pwa-register`.

## Own code in the worker

For push or background sync, set `strategies: 'injectManifest'`, `srcDir: 'src'` and `filename: 'sw.js'`. Your file must contain `precacheAndRoute(self.__WB_MANIFEST)` once. With `registerType: 'prompt'` it must also answer the `SKIP_WAITING` message, or the update button does nothing:

```js
self.addEventListener('message', (event) => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
```

## Common mistakes

- Files over 2 MB are left out of the precache, with a warning in the build output. Split the file before you raise the limit.
- The worker is off in `vite dev`. Use `vite build` and `vite preview`.
- Precaching every image makes the first visit heavy. Save images when they are used.
- Lazy chunks: people with an open tab still ask for old chunks after a deploy. Keep old files on the server for a while.

## Nuxt

Use `@vite-pwa/nuxt` with the same options under `pwa` in `nuxt.config`, and put `<NuxtPwaManifest />` in `app.vue`. On a server-rendered site set `workbox.navigateFallback: null` and add a `NetworkFirst` rule for navigations. Otherwise people get a saved home page instead of the page they opened. Anything that uses `$pwa` belongs inside `<ClientOnly>`.

## Astro

Use `@vite-pwa/astro` as an integration. Astro adds nothing to your pages by itself: put the manifest link and the registration into the shared layout. `virtual:pwa-info` provides both. For a blog, prefer an offline page plus saved visited pages over precaching every page.

Guides: [Vite](https://www.pwa.live/learn/vite-pwa/) · [Nuxt](https://www.pwa.live/learn/nuxt-pwa/) · [Astro](https://www.pwa.live/learn/astro-pwa/)
