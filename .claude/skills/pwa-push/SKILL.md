---
name: pwa-push
description: Adds web push notifications from permission to delivery, with VAPID keys, subscriptions, the service worker, a server sender and iPhone rules. Use for push notifications, VAPID, web-push, notification permission, badges on messages, or pushes that are sent but never arrive.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: engage
---

# Push Notifications

## First: is it wanted?

Name one message that a person would be glad to get, such as "Your order is ready". If there is none, do not add push. Never ask for permission when the page loads.

## Steps

1. **Service worker.** One must exist (`pwa-service-worker`). Add `assets/push-sw.js` to it and set the two icon addresses.
2. **Keys.** Make them once, on the computer or the server:

   ```bash
   node scripts/make-keys.mjs --subject mailto:support@their-domain.com --file .env
   ```

   The script prints only the public key. Never print, log or commit the private one. Keep existing keys: new ones cut off everybody who subscribed before.
3. **Page.** Copy `assets/push-client.js`. Explain in the page what will come and how often. Call `turnOn()` from the click on that button.
4. **Server.** Save each subscription with the person's account: endpoint, both keys, device, date. The endpoint is unique and secret.
5. **Send** with `assets/send.mjs` (Node), or the same steps with `web-push` for PHP, `pywebpush` for Python, `webpush-go` for Go. Delete a subscription when the push service answers 404 or 410.
6. **Turn off.** Offer it in the settings, and call `turnOff()` at sign-out.

## States the page must handle

`pushState()` returns one of these:

| State | Show |
|---|---|
| `off` | The button |
| `on` | A way to turn it off |
| `blocked` | How to allow it in the browser's settings. Asking again does nothing |
| `install-first` | iPhone and iPad: install the app first, then turn it on inside the app (`pwa-ios`) |
| `unsupported` | Nothing, or email instead |

## Rules

- Show a notification for **every** push. Browsers take the permission away otherwise.
- No private content in the text. It is readable on the lock screen: "You have a new message", not the message.
- Keep the message under about 3 KB, and load details after the click.
- Use `tag`, so that a new state replaces the old one.
- Respect the night in the person's time zone, and send nothing twice.
- `VAPID_SUBJECT` must be a real address. Apple refuses `localhost`.

## It was sent but does not arrive

Go from left to right and stop at the first "no":

1. **Did the push service take it?** 201 is yes. 400 or 403: wrong key, or a subscription made with another key. 404 or 410: expired, delete it. 413: too large. 429: too fast.
2. **Did the worker run?** DevTools, Application > Background services > Push messaging, start recording, send again.
3. **Did `showNotification` finish?** Look for an error in the worker's console. A wrong `waitUntil` ends the worker early.
4. **Does the system show it?** Focus mode, battery saver, and the notification settings of the browser and the operating system.

Accepted by the push service does not mean seen by a person.

Guides: [Web push notifications](https://www.pwa.live/learn/web-push-notifications/) · [Badges](https://www.pwa.live/learn/badging-api/) · Free tools: [VAPID keys](https://www.pwa.live/tools/vapid-keys/) · [Notification tester](https://www.pwa.live/tools/notification-tester/)
