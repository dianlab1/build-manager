---
name: pwa-google-play
description: Gets a PWA ready for Google Play as a Trusted Web Activity, with the Android package, Digital Asset Links, the signing key and the review rules. Use for Google Play, an Android app from a website, TWA, Bubblewrap, PWABuilder, assetlinks.json, or an address bar inside the Android app.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: publish
---

# Google Play

The Android app opens the live website in Chrome without an address bar. Storage, push and the service worker are those of the browser.

A PWA can be installed on Android without a store. Good reasons for Google Play: people search there, or a customer requires it. Plan a day, plus testing and review. First run `pwa-audit` and the offline check of `pwa-test`: the package shows the same faults, and reviewers see them.

**What the person must do:** open the developer account, pay if there is a fee, accept agreements, upload, submit. Prepare everything for them. Never handle their passwords, and keep the signing key out of git and out of the chat.

Fees, target versions and rules change every year. Read the store's current page before you state them.

## Build

```bash
npx @bubblewrap/cli init --manifest=https://example.com/manifest.webmanifest
npx @bubblewrap/cli build
```

Or use PWABuilder in the browser. The result: an `.aab` for Play, an `.apk` for tests, and a signing key.

- The package name is final. Agree on it with the person.
- The person keeps the signing key and its password in a safe place. Without it there are no updates.

## Remove the address bar

The website must confirm the app. Put this at `/.well-known/assetlinks.json`, as JSON, with status 200 and no redirect:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": { "namespace": "android_app", "package_name": "com.example.app", "sha256_cert_fingerprints": ["AA:BB:CC"] }
}]
```

**The most common mistake:** Play signs the app again with its own key. Use the fingerprint of the **app signing key** from the Play Console. Add the upload key as a second entry, so that test builds work too.

If the bar is still there: check the exact domain (`www` or not), open the file without being signed in, and reinstall the app. Android remembers the first answer.

## Before the review

- New personal accounts must run a closed test with real testers first. Look up the current number and days.
- The data safety form must match the website, including analytics.
- An app with accounts needs a way to delete the account, also on the web.
- Digital goods need Play's billing rules. Physical goods do not.
- Check a start without a connection. Without any saved page the app shows an error.

## Later

Changes to the website are live at once. A new package is needed only for name, icon, start screen, or the yearly target version. Raise the version code each time.

## Store page

Real screens of the app, a description that says what it does, a privacy policy that matches what the app and its analytics really collect, a support address, and a test account for reviewers when there is a sign-in.

Guides: [Google Play](https://www.pwa.live/learn/google-play-twa/) · [PWAs in app stores](https://www.pwa.live/learn/pwas-in-app-stores/)
