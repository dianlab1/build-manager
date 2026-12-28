# SvelteKit, Angular and Flutter

## SvelteKit

The service worker is built in. Create the file and SvelteKit bundles and registers it.

- SvelteKit 3: `src/service-worker/index.ts` with imports from `$app/service-worker`, `$app/env`, `$app/manifest` and `$app/paths`.
- SvelteKit 2: `src/service-worker.ts` with `build`, `files`, `prerendered` and `version` from `$service-worker`.

Precache `build` and `files`, use network first for pages, and skip `/api/` and answers marked `private` or `no-store`. The manifest goes into `static/`, its link into `src/app.html`.

SvelteKit's own navigation never makes the browser look for a new worker. Call `registration.update()` now and then, for example when the tab becomes visible.

## Angular

```bash
ng add @angular/pwa
```

You describe the caching in `ngsw-config.json`. There is no worker code to write.

- `assetGroups`: `prefetch` for the app itself, `lazy` for pictures.
- `dataGroups`: `freshness` (network first) for data that people change, `performance` (cache first) for data that may be days old. Leave private endpoints out.
- The first matching group wins. Put exact patterns before broad ones.
- Exclude real server pages in `navigationUrls` with a leading `!`.
- Replace the Angular icons that the command adds.
- Use `SwUpdate.versionUpdates` for the update message, and reload on `unrecoverable`.
- Emergency exit: serve the package's `safety-worker.js` at the address of `ngsw-worker.js`.

`/ngsw/state` on the site shows what the worker thinks.

## Flutter web

Newer Flutter versions create no service worker of their own. Run `flutter build web --help` in the project and look at the options before you decide anything.

- **With `--web-content-hash`** (checked in Flutter 3.50): file names contain a hash and the build writes `precache_manifest.json`. Let your worker read that list. Files marked `"urlHashed": false` may change, so never treat them as permanent.
- **Without it:** `main.dart.js` has no hash in its name. Use network first for it, never cache first.
- An offline start needs all of these saved: `index.html`, `flutter_bootstrap.js`, `main.dart.js` (or the Wasm files), the renderer files, `assets/` and the fonts.
- By default the renderer comes from Google's CDN. Build with `--no-web-resources-cdn`, so that everything is on your own domain.
- Flutter downloads a font when a letter is missing. That also needs the network. Bundle the fonts for the languages you support.
- Send `index.html` and `flutter_bootstrap.js` with `Cache-Control: no-cache`.
- Old projects registered `flutter_service_worker.js`. Keep that address answering with the worker from `pwa-rescue` for some months.

Guides: [SvelteKit](https://www.pwa.live/learn/sveltekit-pwa/) · [Angular](https://www.pwa.live/learn/angular-pwa/)
