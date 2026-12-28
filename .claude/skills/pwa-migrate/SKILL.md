---
name: pwa-migrate
description: Moves an installed PWA to a new domain, folder or start page, or replaces an old app, without losing installs, data or push subscribers. Use when a domain, manifest id, start_url or scope changes, on a relaunch, or when two installed copies of an app appear.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: publish
---

# Move an App

The browser knows an app by its domain and its `id`. Storage, permissions and push belong to the domain. So sort the change first:

| Change | What happens to people who installed it |
|---|---|
| `start_url`, `id` stays | Nothing. They get the new page after the next manifest update |
| `id`, or `start_url` without an `id` | A **second app**. Do not do it. Set `id` to the old value |
| `scope` smaller | Links open outside the app |
| Folder, same domain | Data stays. The worker's scope and the manifest addresses change |
| Domain, also `www` to no `www` | A new app: new install, sign-in, permission and storage |

## Same domain

1. Find the current identity: Chrome DevTools, Application > Manifest, "App Id".
2. Write exactly that into `id`. Now `start_url` may change.
3. Keep the old worker's address alive. If the new worker has another address, put the file from `pwa-rescue` at the old one.
4. Keep the addresses that old shortcuts, notifications and `start_url` use, with redirects inside the scope.

## New domain

Nothing moves by itself. Plan it with the person, weeks ahead:

1. **Unsent changes.** Bring the old app online and send everything (`pwa-offline-data`). This comes first.
2. **Data.** Move it through the account on the server. Without accounts, offer an export and import.
3. **Tell people inside the old app**, with a link to the new address and one line on how to install it.
4. **Push.** Subscriptions belong to the old domain. Keep the old worker alive and use a last push for the news. People must agree again on the new domain.
5. **Do not redirect the whole old domain at once.** A redirect to another domain breaks out of the app window, and a redirected `/sw.js` can never be updated. Exclude `/sw.js`, the manifest and the icons.
6. **Stores.** The Android package needs `assetlinks.json` on the new domain and an update of the app.
7. Then redirect the pages with 301, and keep the old domain for at least a year.

Some Chromium versions test ways to move an app between addresses. Look up the current state, and do not plan on it.

## Test

Install the old version on a phone **before** the change. Then deploy to a test domain and look at that phone: one app or two, right start page, still signed in, push still arrives.

Guides: [id, scope and start_url](https://www.pwa.live/learn/manifest-id-scope-start-url/) · [Service worker lifecycle](https://www.pwa.live/learn/service-worker-lifecycle/)
