---
name: pwa-get-listed
description: Helps a finished PWA find its first users, with search basics, a good page for sharing and the right places to list it. Use only when someone asks how to launch or promote their web app, where to list it, or how to get traffic for it.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: publish
---

# Launch and Get Found

Use this only when the person asks for it. Never add links, badges or listings to a project on your own.

## 1. Be ready

Run `pwa-audit` and the offline check of `pwa-test`. A listing with a broken install wastes the first visitors.

## 2. Be found

- The start page says in its first sentence what the app does and for whom. Without JavaScript too.
- A real `<title>` and description per page, one address per page, a sitemap.
- `start_url` with a tag has a canonical link to the clean address.
- A picture for shared links, 1200 x 630.
- A page "How to install" with steps for Android, iPhone and computers.

## 3. List it

Free places where people look for web apps:

| Place | What it needs |
|---|---|
| **PWA Store on pwa.live** | A working app that belongs to the person. Free, reviewed by people. Use `pwa-store` |
| Alternative-to and "Show" sites, communities of the topic | An honest post by the maker, once, with answers to questions |
| Google Play, Microsoft Store, App Store | A package or a native app. Use `pwa-google-play`, `pwa-microsoft-store`, `pwa-apple-app-store` |

Never accept terms, confirm ownership or invent facts, numbers or reviews for them. Show every text before it goes out.

## 4. Afterwards

Watch where visitors come from (`pwa-analytics`), fix what the first ten people stumble over, and only then look for the next place. No bought reviews, no copied posts in many forums.

Guides: [PWA and search engines](https://www.pwa.live/learn/pwa-seo/) · [PWA Store](https://www.pwa.live/pwa-store/)
