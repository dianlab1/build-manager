---
name: pwa-for-saas
description: PWA plan for SaaS products, dashboards, CRMs, admin panels and internal company tools, covering sign-in, roles, teams, updates, desktop install and offline drafts. Use when the project is a web app behind a login that should install like a desktop or phone app.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for SaaS and Dashboards

Goal: feels like a desktop app, never mixes up accounts, never loses typed text.

## Shape

- The app itself, for example `/app/`, gets `id` and `scope` of its own. The marketing pages stay outside.
- `start_url` opens the app and leads to the sign-in inside the same scope.
- A sign-in page of a company (SSO) on another domain opens in a bar inside the window. Test the whole way back.

## What to save

| Part | Rule |
|---|---|
| The program files | Precache the frame, load the rest when used |
| Lists and records | In the database, per account, with the time of the last refresh |
| Numbers on dashboards | Network. Offline: the last ones with "As of 9:40" |
| Files and exports | On request |
| Answers of the API | Never in the shared cache |

Name databases and caches with the account's id, and clear them at sign-out and when someone switches the account or team. Use `session.js` from `pwa-security`.

## Worth adding

- **Drafts** for every long form, saved while typing.
- **The update bar** (`pwa-updates`). People leave the tab open for weeks. Without it they run last month's version against today's API.
- **Badge** with the number of open tasks, **push** for mentions and approvals.
- **Shortcuts**: new record, search, inbox.
- **Own title bar** and **file handlers** for tools that open documents (`pwa-app-features`).

## API and versions

Old clients exist for days. Keep the API compatible with the previous version, or answer with a clear code that makes the app offer a reload.

## Check

1. Two accounts, one browser: sign out of A, sign in to B, go offline. Nothing of A.
2. A role is taken away while the app is open: the next action is refused, saved data disappears.
3. Two tabs: sign out in one. The other one stops.
4. Deploy while a form is half full.
5. The session ends while offline: changes wait, and are sent after the new sign-in, only for the same account.

Look at real ones: [Productivity apps on pwa.live](https://www.pwa.live/directory/apps/productivity/)
