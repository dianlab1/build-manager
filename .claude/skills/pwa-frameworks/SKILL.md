---
name: pwa-frameworks
description: Sets up a PWA in a specific framework or site builder, such as Vite, React, Vue, Next.js, Nuxt, SvelteKit, Angular, Astro, WordPress, Laravel, Django, Rails or Flutter web. Use when a project uses a framework and needs a manifest, service worker or offline support.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: start
---

# PWA Setup by Framework

Frameworks build their own file lists. Use their tool where it is good, and a small own worker where it is not.

## Find the framework and read its file

| In the project | Default choice | Read |
|---|---|---|
| `vite` (React, Vue, Svelte, Solid, plain) | `vite-plugin-pwa` | `references/vite.md` |
| `next` | Built-in manifest, small own worker. Serwist for full offline use | `references/nextjs.md` |
| `nuxt` | `@vite-pwa/nuxt` | `references/vite.md` |
| `@sveltejs/kit` | Built-in service worker | `references/other-frameworks.md` |
| `@angular/core` | `ng add @angular/pwa` | `references/other-frameworks.md` |
| `astro` | `@vite-pwa/astro` | `references/vite.md` |
| Remix, React Router, Laravel, Django, Rails, plain HTML | Template from `pwa-service-worker` | `references/servers.md` |
| WordPress, WooCommerce | One maintained plugin | `references/servers.md` |
| Flutter web | Own worker, not the generated one | `references/other-frameworks.md` |

## Rules for all of them

1. **Check versions first.** Read the lock file, then the tool's current documentation for that version. Option names change between major versions. Do not trust old tutorials, and do not add `next-pwa`: it is not maintained.
2. **Ask before you add a package.** Say what it does and what the choice without a package would be.
3. **Test a production build.** Most frameworks have no service worker in development.
4. **Choose "prompt" for updates**, not automatic updates, when the app has forms.
5. **Server-rendered pages are not an app shell.** Use network first for them. A saved shell can answer with the wrong page or another person's page.
6. **Keep API routes out** of navigation fallbacks and caches.

## Check

Build, serve the build, run `pwa-audit` on it, then the offline check of `pwa-test`. Look for the plugin's own warnings in the build output, such as files that were too large to precache.
