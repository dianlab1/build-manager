---
name: pwa-accessibility
description: Makes the app parts of a PWA usable for everyone, with keyboard, screen reader, zoom, large text and clear offline and update messages. Use for accessibility reviews of a web app, app-like navigation, update bars, install dialogs or offline states.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: quality
---

# Accessibility of App Features

Normal web rules apply. These are the places where web apps fail most often.

## App window

- **A way back.** An installed app may have no back button. Give each screen one, as a real link or button.
- **Zoom stays on.** No `user-scalable=no`, no `maximum-scale=1`. Use 16 px or more in form fields instead.
- **Rotation.** Do not lock `orientation` in the manifest, except when the app makes no sense otherwise.
- **Large text and 400% zoom.** Fixed bars must not cover the content.

## Changing screens without a page load

After each change: set `document.title`, move the focus to the new heading (`tabindex="-1"`), and restore the scroll position when going back. Without this, a screen reader user does not notice that anything happened.

## Messages

| Message | How |
|---|---|
| New version, saved, sent | `role="status"`. Do not move the focus |
| Could not save, signed out | `role="alert"` |
| Offline | Text that stays visible, not only a color or an icon |

The region must be in the page before the text changes. Do not remove a message with a button after a few seconds. Announce "offline" once, not at every change of a weak signal.

## Dialogs

Use `<dialog>` with `showModal()`. It keeps the focus inside, closes with Escape and returns the focus. An install or notification offer must be easy to refuse, with a button of the same size.

## Gestures

Every swipe, long press and drag needs a visible button that does the same. Touch targets: 24 x 24 pixels at least, 44 x 44 is better.

## Settings of the person

Respect `prefers-reduced-motion`, `prefers-color-scheme` and `forced-colors`. Check the contrast of `theme_color` with the system's text in the title bar.

## Offline page

Its own `<title>`, one `<h1>`, the page language, and a link that works with the keyboard.

## Test

1. Put the mouse away: install offer, menu, form, update bar, back.
2. A screen reader for the main task: VoiceOver on iPhone, TalkBack on Android or NVDA on Windows.
3. An automatic check such as axe. It finds only part of the problems. No errors does not mean accessible.

Say which of the three you did.

Guides: [Display modes](https://www.pwa.live/learn/display-modes/) · [Offline page](https://www.pwa.live/learn/offline-fallback-page/)
