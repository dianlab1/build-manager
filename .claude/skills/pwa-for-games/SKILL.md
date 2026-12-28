---
name: pwa-for-games
description: PWA plan for browser games and puzzles, covering full screen, offline play, save games, asset loading, touch, sound and scores. Use when the project is a web game that should install, play offline or feel like a native game.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for Games

Goal: tap the icon, play at once, anywhere, and never lose a save game.

## Manifest

- `"display": "fullscreen"` with `"display_override": ["fullscreen", "standalone"]`. iPhone uses `standalone`.
- `"orientation": "landscape"` only when the game needs it. iPhone ignores it: show "Please turn your phone" there.
- `"categories": ["games"]`, and screenshots of real play.

## Loading

| Part | Rule |
|---|---|
| Start screen and first level | Precache, a few megabytes at most |
| Further levels, music | Load while playing, or "Download all levels (80 MB)" |
| Engine files (Wasm, data) | Hash in the name, cache first |

Engines write very large files. Workbox leaves out everything over 2 MB without failing the build, so read the warnings. Compress Wasm on the server and send it as `application/wasm`. Threads need the headers `Cross-Origin-Opener-Policy` and `Cross-Origin-Embedder-Policy`, and these can break ads and sign-in windows.

## Save games

- Save in the database at every checkpoint, and at `visibilitychange` when the game is hidden. Phones close games without a warning, and `beforeunload` does not come.
- Keep the last save as well, and write the new one in one step.
- Put a version into the save and test old saves with each release.
- Offer an account or an export. Storage of a website can be deleted, on iPhone after seven days without a visit unless the game is installed.

## Play

- Stop the loop, the sound and the timers when the page is hidden.
- `touch-action: none` on the playing field only, so that menus still scroll and zoom.
- Sound starts after the first tap. Call `audioContext.resume()` there, and again after a phone call.
- Keep important buttons out of the safe areas and away from the lower edge.
- Use the time between frames, not the number of frames. Many screens have 120 per second.
- Keep the screen on only while playing without touching.

## Scores

Scores sent later can be invented. Mark them, or check them on the server. Send each one once, with a key.

## Check

1. Flight mode, start from the icon, finish a level, close, start again.
2. A call during the game.
3. A phone from four years ago: still smooth, not hot.
4. Update in the middle of a level: no reload without asking.

A game that is ready can be listed for free: `pwa-store`.

More: [Display modes](https://www.pwa.live/learn/display-modes/) · [Storage limits](https://www.pwa.live/learn/storage-quota-and-eviction/)
