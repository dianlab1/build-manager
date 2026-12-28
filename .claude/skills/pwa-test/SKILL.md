---
name: pwa-test
description: Tests a PWA in a real browser, offline, after an update, on install and at sign-out, with a ready script and Playwright tests. Use when someone asks whether the app really works offline, wants automated PWA tests or CI, or before a release.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: quality
---

# PWA Tests

## 1. Does it work offline? Find out in a minute

```bash
node scripts/offline-check.mjs https://example.com/ --visit about,help/faq --private account,orders
node scripts/offline-check.mjs http://localhost:4173/
```

The path starts at this skill's folder. It needs Node 22 and an installed Chrome or Edge, no packages. The script opens the site, waits for the service worker, visits the pages, then cuts **all** connections, also those of the worker. Then it reports which pages still open, and what an unknown address shows.

`--visit` names pages that people need again offline. They must exist, and they must open themselves: the offline page in their place counts as a failure. `--private` names pages that must never be saved on the device. The script has no account, so repeat this part by hand: sign in, open the pages, look into Application > Cache storage.

This is stricter than the "Offline" switch in some tools, which can leave the worker connected.

Test a **production build**. Most frameworks have no worker in development.

## 2. Tests that stay in the project

If the project uses Playwright, copy `assets/pwa.spec.js` and set `VISITED`. If it does not, ask before you add it.

It checks the manifest, all icons, the start page, a visited page offline, the offline page and the worker's cache header. Playwright's WebKit is not Safari on an iPhone, and its offline mode with service workers is not reliable there. The tests skip it.

## 3. By hand, before a release

| Do this | Expect |
|---|---|
| Install in Chrome on a computer and on Android | Right icon, name and start screen |
| Add to the Home Screen on a real iPhone | Right icon, nothing under the notch, a way back on every screen |
| Flight mode, then start from the icon | The app opens |
| Keep a tab of the old version open, deploy, use a part you had not opened | It works, or offers a reload |
| Press the update button with text typed in a form | The text survives, or there is a warning |
| Sign out, go offline, press Back | No name, no private page |
| Sign out in one tab while another tab is loading | No private data comes back |
| Send a push with the app closed, tap it | The right screen opens |

## Rules

- Fix the app, not the test. If a test is wrong, say why before you change it.
- Do not send real orders, messages or sign-ups to a live site.
- Report what you ran, where, and what you did not test. "Works offline" needs the result of step 1.

Guides: [Testing PWAs](https://www.pwa.live/learn/testing-pwas/) · [Debugging service workers](https://www.pwa.live/learn/debugging-service-workers/)
