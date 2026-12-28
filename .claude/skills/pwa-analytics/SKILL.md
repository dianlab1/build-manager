---
name: pwa-analytics
description: Measures what a PWA brings, such as installs, starts from the icon, offline use, push results and old versions, with respect for privacy. Use for PWA analytics, tracking installs or display mode, or the question how many people use the installed app.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: publish
---

# Measure a PWA

Use the analytics the project already has. Ask before you add another service, and keep the consent rules that are in place.

## What to measure

| Question | Event |
|---|---|
| Is the install button seen, used, accepted? | `install_available`, `install_click`, `install_accepted`, `install_dismissed` |
| Do people install? | `app_installed` from `appinstalled` (Chromium only) |
| Do they come back through the icon? | Page views with the display mode `standalone` |
| Do they use it offline? | `offline_page`, saved and sent later |
| Do updates arrive? | App version with every start |
| Do notifications help? | `push_on`, `push_off`, `push_click`. A sent message is no result |

`install.js` from `pwa-install-prompt` reports the first two through `onEvent`.

```js
const mode = navigator.standalone ? 'standalone'
  : ['window-controls-overlay', 'fullscreen', 'standalone', 'minimal-ui'].find((m) => matchMedia(`(display-mode: ${m})`).matches) || 'browser';
```

Send `mode` with each page view. It is the most useful number of all.

## Read the numbers honestly

- iPhone has no install event. Count the first start in app mode, once per device.
- `start_url` with `?source=pwa` counts starts, not people. Remove the tag from the address bar with `history.replaceState`, or it is shared along.
- Installed users visit more often **because they were already fans**. Do not claim that the install caused it. For that you need a comparison group.
- Uninstalls are invisible.
- Page views from the cache count as well. Server logs do not see them.

## Privacy

- No analytics request may be saved by the service worker, and none may run before consent where consent is needed.
- Do not send endpoint addresses of push subscriptions, tokens or typed text.
- Offline events: store the least possible, delete them after sending, and drop them when consent is withdrawn.

## Result

Suggest three numbers to watch, not thirty: share of visits in app mode, share of accepted install offers, and return after 30 days.

Guide: [PWA analytics](https://www.pwa.live/learn/pwa-analytics/)
