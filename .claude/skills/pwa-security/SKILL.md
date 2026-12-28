---
name: pwa-security
description: Protects a PWA against leaked private pages, data that survives sign-out, unsafe service workers and weak headers. Use for a PWA security review, shared devices, sign-out, Content Security Policy, caching with accounts, or before launching an app with user accounts.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: quality
---

# PWA Security

A service worker can change every answer of the site and stays after the page is closed. Check these five things in this order.

## 1. Private data in caches

Read the worker and list everything it can save. For each address ask: would every visitor get the same answer?

- Pages and API answers for one person: never in a shared cache.
- The server sends `Cache-Control: private` (or `no-store`) for them, **and** the worker respects it.
- An address can look public and still be personal: a home page with a name, a menu with a cart.

Test it: run the `pwa-audit` and `pwa-test` scripts with `--private account,orders`. They have no account, so then sign in, open private pages and look into Application > Cache storage. There must be nothing personal.

## 2. Sign-out

Deleting data is not enough. A request that was already running, perhaps in another tab, can put the data back. In [our tests](https://www.pwa.live/research/signing-out/) this happened in 108 of 144 runs while a request was still open.

`assets/session.js` solves it: every save checks the session in the same database transaction. Use it, or the same idea in the project's own code. At sign-out:

1. End the session on the server.
2. Call `endSession()`.
3. Turn off push for this device (`pwa-push`).
4. Tell the other tabs with a `BroadcastChannel`, and reload them.
5. Load the public start page.

The header `Clear-Site-Data: "cache", "storage"` on the answer helps too, but it also deletes unsent work. Warn the person when changes are waiting.

## 3. The worker itself

- Own domain, own code. No `importScripts` from a CDN: that code would control the whole site.
- No uploads in a folder from which a script could be served. Serve uploads from another domain, or as downloads with `nosniff`.
- `Cache-Control: no-cache`, so that a fix reaches people.
- Check data that arrives through `message`, `push` and shares. Open only addresses of the own site from a notification.
- Keep `pwa-rescue` ready.

## 4. Headers

```
Strict-Transport-Security: max-age=31536000
Content-Security-Policy: default-src 'self'; img-src 'self' data:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

This is a start, not a finished policy. List what the site really loads, first send it as `Content-Security-Policy-Report-Only`, and turn it on when the reports are quiet. Add `includeSubDomains` to HSTS only when every subdomain has HTTPS. Ask before you change headers on a live site.

## 5. Secrets

- VAPID private key, API secrets and admin tokens: only on the server. Search the finished build for them, not only the source.
- Tokens in `localStorage` can be read by every script on the page. Prefer cookies with `HttpOnly`, `Secure` and `SameSite`.
- Nothing secret in notification texts, addresses or `start_url`.

## Report

List what you found with the file and line, who could be harmed and how to fix it. Say what you did not check. This is a review of the PWA parts, not a full security test.

Guides: [PWA security](https://www.pwa.live/learn/pwa-security/) · Study: [Signing Out on Shared Devices](https://www.pwa.live/research/signing-out/) · Free tool: [Security scanner](https://www.pwa.live/tools/pwa-security-scanner/)
