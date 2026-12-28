---
name: pwa-microsoft-store
description: Gets a PWA ready for the Microsoft Store on Windows, with a package from PWABuilder, the product identity and notes for the reviewers. Use for the Microsoft Store, a Windows app from a website, MSIX or msixbundle, Partner Center, or how a web app should behave as a Windows app.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: publish
---

# Microsoft Store

Windows runs the package as a hosted PWA in Edge. It opens the live website in its own window. Of the big stores this one takes the least work, often an afternoon plus the review.

First run `pwa-audit` and the offline check of `pwa-test`. A package shows the same faults, and reviewers see them.

**What the person must do:** open the developer account, pay if there is a fee, accept agreements, upload, submit. Prepare everything for them. Never handle their passwords.

Fees, target versions and rules change every year. Read the store's current page before you state them.

## Build

1. The person opens a developer account in Partner Center and reserves the name.
2. From "Product identity" they give you three values: package ID, publisher ID, publisher display name. They must match exactly, or the upload fails.
3. Enter the address of the app at https://www.pwabuilder.com and make the Windows package with these values.
4. Test on a Windows computer with the `.sideload.msix`. It is only for tests.
5. The person uploads the `.msixbundle`.
6. The upload may show a note about restricted capabilities. Say in the notes for the reviewers that it is a hosted PWA.

## Make it feel at home on Windows

- It works in a wide and in a narrow window, with mouse and keyboard.
- Links to other websites open in the browser.
- Worth a look: shortcuts, `window-controls-overlay`, file handlers and badges (`pwa-app-features`).

## Store page

Screenshots from a computer, a description that says what the app does, a privacy policy, a support address, and a test account for reviewers when there is a sign-in.

## Later

Changes to the website are live at once. A new package with a higher version is needed only for the name, the icon or other values from the manifest.

Guides: [Microsoft Store](https://www.pwa.live/learn/microsoft-store/) · [PWAs in app stores](https://www.pwa.live/learn/pwas-in-app-stores/)
