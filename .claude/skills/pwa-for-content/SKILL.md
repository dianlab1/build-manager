---
name: pwa-for-content
description: PWA plan for news sites, blogs, magazines, documentation and recipe sites, covering offline reading, saved articles, new article alerts, ads and search engines. Use when the project mainly publishes text and should be readable offline or installable.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for News, Blogs and Documentation

Goal: people can read on the train, and search engines see the same pages as before.

## What to save

| Part | Rule |
|---|---|
| Articles | Network first with 3 to 4 seconds, then the saved copy |
| Front page and lists | The same, and show the time of the saved copy |
| Pictures | When seen, with a limit |
| Subscriber articles | Only on request, removed at sign-out and at the end of the subscription |
| Comments, ads, analytics, live tickers | Never |

Documentation with a few hundred small pages may be saved completely, on request: "Save all for offline (4 MB)".

## Worth adding

- **"Save for Offline" button.** Store the page and its pictures in an own cache that is never trimmed, for example `saved-articles`. Give it no `app-` prefix, or the next update deletes it. Show the list, and a way to remove entries.
- **An offline page with the saved articles** and their titles, not only an apology.
- **Push by topic**, a few per week. Breaking news as a separate choice.
- **Listening**: see `pwa-for-media`.
- Periodic Sync for the morning issue is a bonus in Chrome. Refresh at the start of the app for everybody else.

## Search and ads

- The worker changes nothing for search engines. They need normal HTML and links.
- `?source=pwa` needs a canonical link.
- An install banner over the text on the first visit costs readers and can harm the ranking.
- Ad and consent scripts stay outside the worker.
- A corrected article must reach readers. That is why pages are never cache first.

## Check

1. Read two articles, go offline: both open, with pictures. A third shows the offline page with the two.
2. Save one, release a new version, go offline: still there.
3. Correct a text on the server: visible on the next visit.
4. Print and share still work inside the app.

Look at real ones: [News apps on pwa.live](https://www.pwa.live/directory/apps/news/)
