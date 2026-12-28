---
name: pwa-apple-app-store
description: Plans the way of a web app into the Apple App Store, with Capacitor, real extra features and the review rules, or says why Add to Home Screen is enough. Use for the App Store, an iPhone or iPad app from a website, Capacitor, TestFlight, or a rejection under guideline 4.2.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: publish
---

# Apple App Store

Apple does not take a website in a shell. Review guideline 4.2 asks for more than a website. This is the most work of all stores: plan weeks, not days.

## Is it needed?

A PWA works on iPhone without the store: Add to Home Screen, its own window, offline use and push. Read `pwa-ios` first. Good reasons for the store: people search there, a customer requires it, or a feature is missing on the web. Tell the person the cost before you start.

**What the person must do:** open the developer account, pay if there is a fee, accept agreements, upload, submit. Prepare everything for them. Never handle their passwords, and keep certificates and keys out of git and out of the chat.

Fees, target versions and rules change every year. Read the store's current page before you state them.

They need a Mac with Xcode, or a build service with one, and a paid membership.

## Build

1. Use Capacitor. Put the main screens **into** the app, so that it opens without a connection.
2. Add at least two real extras: native push, widgets, camera, sharing into the app, Face ID.
3. Hide web-only parts inside the app: the install button, a cookie bar for things that are not there, links to other app stores.
4. Keep one code base. Check in the app whether the native part is too old for the web part.

## Rules that stop most apps

- Digital goods follow the in-app purchase rules, which differ by country. Read the current text.
- A sign-in with other providers can require Sign in with Apple or an equal choice.
- An app with accounts needs account deletion inside the app.
- The privacy answers must match what the app and its analytics really collect.

## Before the review

Use TestFlight on a real iPhone, also without a connection. Give reviewers a test account and notes that name the native extras. Real screenshots, a support address and a privacy policy are required.

**Rejected under 4.2?** Do not send the same app again with a longer text. Add something that only an app can do, and say in the notes where to find it.

## Later

The web part may update from the server within Apple's rules. The native part changes only through the store.

Guides: [App Store](https://www.pwa.live/learn/apple-app-store/) · [PWAs in app stores](https://www.pwa.live/learn/pwas-in-app-stores/)
