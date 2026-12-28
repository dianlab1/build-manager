---
name: pwa-for-shops
description: PWA plan for online shops and marketplaces, such as WooCommerce, Shopify, Magento or custom stores, covering cart, checkout, prices, stock, offline catalog and order messages. Use when the project sells products and should be installable, faster or work offline.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for Shops

Goal: fast product pages, a cart that never lies, and people who come back. Level 2 of `pwa-start` is enough for most shops.

## What to save

| Part | Rule |
|---|---|
| Category and product pages | Network first, saved copy when offline, with "Prices from your last visit" |
| Product pictures | Save when seen, with a limit |
| Search | Network only, with a clear message offline |
| Prices and stock at checkout | Always from the server |
| Cart, checkout, account, orders, payment pages | Never. Put them all into `PRIVATE` |
| Pages for signed-in customers | Never. Prices, name and cart are personal |

Hosted platforms: Shopify serves a worker only from its own app proxy paths, so check what the platform allows before you promise offline pages. On WooCommerce read `pwa-frameworks`, file `servers.md`.

## Worth adding

- **Wishlist and recently seen** on the device, readable offline (`pwa-offline-data`).
- **Install offer after an order**: "Track your order in the app". Not during checkout.
- **Push for one order**: shipped, ready for pickup. Marketing messages only with a separate yes.
- **Shortcuts**: search, cart, orders.
- **Passkeys and wallet payment**. They save more sales than any animation.

## Never

- Never take an order offline as if it were placed. Offer "Send when I am online", and confirm only after the server's answer.
- Never let a repeated request make a second order. Use one key per checkout attempt.
- Never show "in stock" from a saved copy without its date.

## Check

1. Put something into the cart, go offline, open the cart: no old total, a clear message.
2. Sign out on a shared phone: no name, no orders, no address.
3. Change a price on the server, and open the product again: the new price.
4. Pay on a real iPhone inside the installed app, with the bank's confirmation page and the way back.

Look at real ones: [Shopping apps on pwa.live](https://www.pwa.live/directory/apps/shopping/)
