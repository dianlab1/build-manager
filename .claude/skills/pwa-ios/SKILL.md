---
name: pwa-ios
description: Makes a web app work well on iPhone and iPad, with Add to Home Screen, safe areas, status bar, push, storage and sign-in. Use when a PWA behaves differently on iOS or Safari, content hides under the notch, push does not work on iPhone, or people are signed out in the app.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: install
---

# iPhone and iPad

Test on a real device. The simulator has no push, and a small Chrome window is not Safari.

## Install

People install by hand: Share, then Add to Home Screen. No code can open that window. Show one line of help, only on iPhone and iPad, only outside the app, and let people close it for good:

> To install: tap Share, then Add to Home Screen.

Since iOS 26 every site added this way opens as an app, unless the person turns off "Open as Web App". Older versions need `"display": "standalone"` in the manifest. Always set it.

`apple-touch-icon` (180 x 180, opaque) is the icon. Use `pwa-icons`.

## Layout in the app window

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

```css
.top-bar    { padding-top: env(safe-area-inset-top); }
.bottom-bar { padding-bottom: env(safe-area-inset-bottom); }
.page       { min-height: 100dvh; padding-inline: env(safe-area-inset-left) env(safe-area-inset-right); }
input, select, textarea { font-size: 16px; }  /* smaller text makes Safari zoom in */
```

There is no back button in the app window. Give every screen a visible way back.

## What is missing on iOS

| Not available | Do this instead |
|---|---|
| `beforeinstallprompt` | The line of help above |
| Background Sync, Periodic Sync, Background Fetch | Send waiting work on start, on `online` and when the app becomes visible (`pwa-offline-data`) |
| Share target, file handlers, protocol handlers | A paste field or an upload button |
| Manifest shortcuts and screenshots | Nothing. They are ignored without harm |
| Bluetooth, USB, NFC, Serial | A native app, if the feature is essential |

All of this is also true for Chrome, Edge and Firefox on iPhone. They use the same engine.

## Push

Works from iOS 16.4, **only in the app on the Home Screen**, and only when permission is asked from a tap. Every push must show a notification. In a Safari tab `PushManager` is missing: explain the install first. See `pwa-push`.

## Storage and sign-in

- The installed app has its **own storage**. A sign-in, cart or draft from Safari is not there. Let people sign in again easily, and never promise that data moves along.
- Safari deletes script storage of a **website** after seven days of browser use without a visit. Apps on the Home Screen are exempt. Keep important data on the server anyway.
- Sign-in with another provider: use a redirect, not a popup. Popups lose their connection to the app window. Test the whole way back into the app.
- Magic links in emails open in Safari, not in the app. Offer a code to type.

## Check on the device

1. Icon, name and start screen
2. Notch, home bar and rotation
3. Keyboard over the input fields
4. Sign-in and sign-out inside the app
5. Flight mode: start the app from the icon
6. Links to other sites and the way back
7. A push while the app is closed

Debug with a cable and a Mac: Web Inspector in Safari's Develop menu.

Guides: [PWAs on iPhone and iPad](https://www.pwa.live/learn/pwa-on-ios/) · [Install on iOS](https://www.pwa.live/learn/install-on-ios/) · Free tool: [iOS meta tags](https://www.pwa.live/tools/ios-meta-tags/)
