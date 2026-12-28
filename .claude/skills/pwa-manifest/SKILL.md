---
name: pwa-manifest
description: Creates, fixes and explains the web app manifest, with name, id, start_url, scope, display, colors, screenshots and shortcuts. Use for manifest.json or manifest.webmanifest work, when the install button is missing, or when the installed app has the wrong name, address bar or start page.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: install
---

# Web App Manifest

## Steps

1. Look for an existing manifest and for a framework that writes one (`pwa-frameworks`). Never create a second one.
2. Copy `assets/manifest.webmanifest` into the public folder and fill it in with real values from the project. Do not leave example text.
3. Link it on **every** page: `<link rel="manifest" href="/manifest.webmanifest">`.
4. Add to the HTML head: `<meta name="theme-color" content="#1d4ed8">` and `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`.
5. Make the icons with `pwa-icons`.
6. Run `pwa-audit`. It opens every picture and compares its real size with `sizes`.

## The three fields that are hard to change later

| Field | Rule |
|---|---|
| `id` | The app's identity. Set it before launch and never change it. If the app is already live without one, use the current `start_url` exactly, or people get a second app |
| `start_url` | Must be inside `scope`, open for everyone and work offline. A tag such as `?source=pwa` is fine for counting launches |
| `scope` | Links inside stay in the app window, links outside open in the browser. End a folder with a slash: `/app` also matches `/apple` |

One app for the whole site: `"id": "/", "scope": "/"`. An app in a folder: `"id": "/app/", "scope": "/app/"`. Two apps on one domain need different ids and scopes that do not overlap.

## Display

Use `standalone`. Choose `fullscreen` only for games and kiosks, `minimal-ui` when people need a back button. `window-controls-overlay` goes into `display_override`, with `standalone` as the fallback in `display`.

In a standalone window there is no back button on iPhone and on computers. Check that every screen has a way back.

## A better install window

Chrome and Edge show a large install window when there is a `description` and screenshots:

- `form_factor: "narrow"` for phones and `"wide"` for computers. One type alone helps only one of them.
- Each side 320 to 3840 pixels, the long side at most 2.3 times the short one, the same shape within one form factor.
- `sizes` is the real size of the file. Real screens of the app, no marketing pictures.

## Shortcuts

Two to four, for the most common tasks, each with a 96 x 96 icon and an address inside `scope`. Safari and Firefox ignore them.

## Common mistakes

- `"purpose": "any maskable"` on one file. Make two files.
- A manifest behind a sign-in wall or HTTP password: add `crossorigin="use-credentials"` to the link.
- Relative addresses count from the manifest's own address, not from the page.
- `prefer_related_applications: true` stops the install offer.
- After a change, installed apps update late, often a day or more. A changed name or icon may ask the person first. Reinstall while testing.

Guides: [Manifest](https://www.pwa.live/learn/web-app-manifest/) · [id, scope and start_url](https://www.pwa.live/learn/manifest-id-scope-start-url/) · [Install rules](https://www.pwa.live/learn/install-criteria/) · Free tools: [Manifest generator](https://www.pwa.live/tools/manifest-generator/) · [Validator](https://www.pwa.live/tools/manifest-validator/)
