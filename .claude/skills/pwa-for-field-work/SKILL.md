---
name: pwa-for-field-work
description: PWA plan for field work and inspections, such as checklists, deliveries, maintenance, farming, warehouses and surveys, covering long offline use, photos, location, scanning and safe sync. Use when people work with bad or no connection and must not lose what they record.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for Field Work

Goal: a full day without a connection, and nothing is lost. This is level 3 of `pwa-start`. Start with `pwa-offline-data`.

## Before leaving

A clear **"Prepare for Today"** button that loads jobs, forms, lists, maps and manuals, shows progress and ends with "Ready for offline work, 48 MB". Do not rely on pages that were seen by chance. Then ask for lasting storage with `navigator.storage.persist()`, and show it when the answer is no.

## Recording

- Save each field as it changes. No "Save" at the end of a long form.
- Give each record its id on the device: `crypto.randomUUID()`.
- Store the time of the device **and** the time the server received it. Device clocks are wrong more often than expected.
- Form versions: a record keeps the version of the form it was filled in with.

## Photos

- Make them smaller before saving, about 2000 pixels on the long side. Keep the original only when it is evidence.
- Store them as files (Blob) in the database or the private file system, never as base64 text.
- Send texts first, photos after, one by one, so that a weak signal is enough for the important part.
- Photos contain the location. Keep or remove it on purpose.

## Device features

| Need | Use | Note |
|---|---|---|
| Barcode or QR | `BarcodeDetector` where it exists, otherwise a library in the app's own files | Load it before going offline |
| Location | `navigator.geolocation` on a tap | No tracking while the app is closed. Say so early |
| Camera | `<input type="file" accept="image/*" capture="environment">` | Works everywhere |
| Signature | Canvas, plus the typed name | |
| Maps | Own map package for the area | Most map services forbid bulk saving of tiles |

## Sending

Show a list: waiting, sent, refused with the reason. Never delete on the device before the server has confirmed. No Background Sync on iPhone: the person must open the app when there is a connection. Say this in the app.

## Check

1. Flight mode for the whole job with 50 records and 50 photos. Close the app in between, restart the phone.
2. Lose the connection in the middle of sending. Nothing twice, nothing missing.
3. A full storage: a clear message, and the text still saved.
4. Gloves, sun, one hand: large buttons, strong contrast.
5. Two people change the same job.

More: [Offline-first data](https://www.pwa.live/learn/offline-first-data/) · [Storage limits](https://www.pwa.live/learn/storage-quota-and-eviction/) · [Device features](https://www.pwa.live/learn/device-apis/)
