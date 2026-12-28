---
name: pwa-app-features
description: Adds app-like features to a PWA, such as sharing, share target, opening files, shortcuts, badges, screen wake lock, window title bar, passkeys and payments, with a fallback for each. Use when a web app should feel like a native app or needs device features.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: engage
---

# App Features

Pick at most three that help the main task. Each one needs a fallback, because support differs.

## Support, December 2026

| Feature | Chrome, Edge on computers | Chrome on Android | iPhone, iPad | Safari on Mac | Firefox |
|---|---|---|---|---|---|
| Share from the app | Partly | Yes | Yes | Yes | Android |
| Receive shares (`share_target`) | Partly | Yes | No | No | No |
| Open files from the system (`file_handlers`) | Yes | No | No | No | No |
| Edit and save the same file | Yes | No | No | No | No |
| Shortcuts on the icon | Yes | Yes | No | No | No |
| Number on the icon | Yes | No | With push permission | In the Dock | No |
| Keep the screen on | Yes | Yes | Yes | Yes | Yes |
| Own title bar | Yes | No | No | No | No |
| Passkeys | Yes | Yes | Yes | Yes | Yes |
| Bluetooth, USB | Yes | Yes | No | No | No |

The current table: https://www.pwa.live/browser-support/ (as data: https://www.pwa.live/data/support.json). Always test for the feature, never for the browser's name.

## Share from the app

```js
async function share(data) {
  if (!navigator.share || (navigator.canShare && !navigator.canShare(data))) return copyLink(data.url);
  try { await navigator.share(data); } catch (error) { if (error.name !== 'AbortError') throw error; }  // closing the sheet is no error
}
```

Call it from a click. Without `navigator.share`, name the button "Copy Link".

## Receive shares

Add `share_target` to the manifest and `assets/share-target-sw.js` to the worker, before its general `fetch` event. Many Android apps put the link into `text` and leave `url` empty: look in both. Treat everything received as untrusted text.

## Files

- Everywhere: `<input type="file">` and a download.
- Chrome and Edge on computers: `showOpenFilePicker()` and `createWritable()`. Then "Save" changes the same file. In the fallback, name it "Download".
- Drafts: the private file system, `navigator.storage.getDirectory()`, works in all current browsers.

## Number on the icon

`navigator.setAppBadge(3)` and `navigator.clearAppBadge()`, only for things that need the person. Send the real number from the server with each push. Counting on the device goes wrong after the first missed push.

## Keep the screen on

For recipes, tickets, workouts and maps. Ask for it after a click, and again when the page becomes visible, because the lock ends when the tab is hidden.

```js
let lock = null;
const keepOn = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } };
document.addEventListener('visibilitychange', () => { if (lock && document.visibilityState === 'visible') keepOn(); });
```

## Own title bar

`"display_override": ["window-controls-overlay"]` with `standalone` as `display`. Keep the controls free with `env(titlebar-area-x)`, `env(titlebar-area-width)` and `env(titlebar-area-height)`, and make the empty part movable with `app-region: drag`.

## Afterwards

Manifest features work only in the installed app, and an installed app reads a new manifest late. Reinstall it while testing.

Guides: [Sharing](https://www.pwa.live/learn/share-target-and-web-share/) · [Files](https://www.pwa.live/learn/file-handling/) · [Badges](https://www.pwa.live/learn/badging-api/) · [Desktop](https://www.pwa.live/learn/desktop-integration/) · [Device features](https://www.pwa.live/learn/device-apis/) · Free tool: [Feature detector](https://www.pwa.live/tools/feature-detector/)
