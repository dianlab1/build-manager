---
name: pwa-install-prompt
description: Builds an own install button and decides when to show it, with help for iPhone. Use for beforeinstallprompt, add to home screen, an install banner or button, a missing browser prompt, detecting an installed app, or when too few people install the app.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: install
---

# Install Button

## Steps

1. Check the basics with `pwa-audit`. Without a valid manifest and icons no browser offers the app.
2. Copy `assets/install.js` into the project and connect it to a button that is `hidden` in the HTML.
3. Load it early, not in a lazy chunk. The event comes once, shortly after the page loads.
4. Add one line of help for iPhone and iPad, see `pwa-ios`.
5. Test in Chrome. In DevTools, Application > Manifest lists every reason why the app is not installable.

## Which browsers have the event

| Browser | Own button | What people do instead |
|---|---|---|
| Chrome, Edge, Samsung Internet, Opera | Yes | Also in the browser menu |
| Safari on iPhone and iPad | No | Share, then Add to Home Screen |
| Safari on Mac | No | File, then Add to Dock |
| Firefox on Android | No | Menu, then Add to Home screen |
| Firefox on Windows | No | Button in the address bar (version 143 or newer) |

So the button must stay hidden until `beforeinstallprompt` arrives. A button that does nothing is worse than none.

Chrome is testing newer ways to install, `navigator.install()` and an `<install>` element. In 2026 both were trials. Look up their state before you use them, and keep this event as the fallback.

## Where and when

- Good: after a finished task, on the second or third visit, next to a feature that is better in the app, and always in the menu or settings.
- Bad: on the first page view, over the content, during checkout, or again right after a "no".
- Say what the person gets: "Install the app to read offline", not "Install our PWA".
- After a "no", wait. Chrome also stops sending the event for a while.

## Is it installed?

- `isInstalledApp()` in the file tells whether this page runs in the app window. Hide install offers there.
- A browser tab can only ask with `navigator.getInstalledRelatedApps()`, mainly in Chrome on Android. Treat it as a bonus.
- iPhone has no install event. Count the first start in app mode.

## Common mistakes

- Calling `prompt()` outside a click, or twice with the same event.
- Waiting for the event in a component that appears late. Save it globally, early.
- Testing where the app is already installed: the event does not come. Uninstall first.
- Expecting it within the first seconds. Chrome also wants a click and some time on the page.

Guides: [Custom install button](https://www.pwa.live/learn/custom-install-button/) · [Detect an installed app](https://www.pwa.live/learn/detect-installed-pwa/) · [Install rules](https://www.pwa.live/learn/install-criteria/) · Free tool: [Install button generator](https://www.pwa.live/tools/install-button-generator/)
