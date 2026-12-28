---
name: pwa-store
description: Puts a web app on the PWA Store, the free listing of web apps on pwa.live, from the readiness check to the finished form. Use when someone wants their app on the PWA Store or on pwa.live, or in an app store without naming one, or asks for a free store listing without a package.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: publish
---

# PWA Store

The [PWA Store](https://www.pwa.live/pwa-store/) is a free listing of web apps, run by pwa.live. People open and install the app from its own website. It needs no package, no signing key and no developer account.

If the person named another store, use that skill: `pwa-google-play`, `pwa-microsoft-store` or `pwa-apple-app-store`. If they only said "a store", show them the comparison in `pwa-start` and let them choose.

## 1. Is the app ready?

- It is public on https, it belongs to the person, or they have the owner's permission.
- It has a manifest and can be installed. Run `pwa-audit` and the offline check of `pwa-test`, and fix errors first.
- It does what it says without a private invitation. If it needs an account, a demo login made only for this helps the reviewers.

Not finished yet? It can be sent too, and the team may list it in the [Launchpad](https://www.pwa.live/launchpad/).

## 2. Read the current steps

Open https://www.pwa.live/list-your-app.md. It has the questions of today and wins over this file.

## 3. Prepare the answers

Take them from the project: manifest, start page, privacy page, `package.json`.

- Name and full address
- What it does for people, in one or two plain sentences, without advertising
- Category, price, main language, country of the team
- Account needed, age rating, ads, purchases, use of AI
- Devices it was really tried on, and what it does as a PWA
- Support address, privacy policy, terms, code repository if it is open

Mark everything you are not sure about. Never invent facts, numbers or reviews.

**Show all answers to the person and let them correct them.**

## 4. Send it

The form: https://www.pwa.live/directory/submit/

They send it themselves, or you do it after a clear yes to these answers and to their email address. Send each app once.

## 5. What only the person does

1. Open the link in the email.
2. Read and accept the terms, and confirm that the app is theirs.
3. Choose a password if they want to follow the review.

After the link, the details form opens. Fill it in with the answers from step 3, and let them look before you save. The review can only start when the details are saved.

## Tell the person

What was sent, what is still open, and that a person reviews the app, usually within 4 days, and answers by email. Never promise that it will be accepted.

Do not add links or badges to their project unless they ask.

Guides: [List your app](https://www.pwa.live/list-your-app/) · [Listing rules](https://www.pwa.live/listing-rules/)
