---
name: pwa-icons
description: Makes and checks every icon an installable web app needs, including maskable, apple-touch-icon and favicon, from one logo. Use when app icons are missing, blurry, cut off, on a white circle or have the wrong size, or when a logo must become app icons.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: install
---

# App Icons

## Make them

Find the logo in the project, SVG if there is one. Ask for it if there is none: do not invent a logo.

```bash
node scripts/make-icons.mjs path/to/logo.svg --background "#1d4ed8" --out public/icons
```

It uses the Chrome or Edge on the computer and needs Node 22. The path to the script starts at this skill's folder. It writes:

| File | For |
|---|---|
| `icon-192.png`, `icon-512.png` | Manifest, purpose `any`, transparent |
| `maskable-192.png`, `maskable-512.png` | Manifest, purpose `maskable`, full background |
| `apple-touch-icon.png` (180) | iPhone and iPad, never transparent |
| `favicon-32.png` | Browser tabs |

Pick the background from the brand colors and check the contrast with the logo. A white logo needs a dark background.

**Then look at the pictures.** Is the logo complete, centered and readable at a small size? A wide word logo is unreadable as an icon: use only its symbol.

## Rules

- A maskable icon is cut into a circle, a square with round corners or another shape. Only a circle with 80% of the width is safe.
- Never use one file for `any` and `maskable`.
- iPhone and iPad use `apple-touch-icon` from the HTML. Transparent parts turn black there.
- `sizes` must be the real pixel size of the file.
- Give a changed icon a new file name, or caches keep the old one.
- The small `badge` icon of a notification is something else: 96 x 96, a white shape on transparent. A colored picture becomes a white square on Android.

## No Node or browser on the computer

Use the free [icon generator](https://www.pwa.live/tools/icon-generator/). It works in the browser and uploads nothing. Check the crop with the [maskable icon preview](https://www.pwa.live/tools/maskable-icon-preview/).

Guide: [Icons and maskable icons](https://www.pwa.live/learn/icons-and-maskable-icons/)
