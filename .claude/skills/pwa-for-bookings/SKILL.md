---
name: pwa-for-bookings
description: PWA plan for restaurants, salons, clinics, hotels, events, travel and local businesses, covering menus, opening hours, appointments, tickets offline and reminders. Use when people book, order a table, make an appointment or need a ticket or address on the phone.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for Bookings and Local Businesses

Goal: the ticket, the address and the time are there, also in a basement without a signal.

## What to save

| Part | Rule |
|---|---|
| Opening hours, address, phone, menu | Always, with the date of the menu |
| The person's own bookings and tickets | In the database, right after booking, removed at sign-out |
| Free times and prices | Never. Always ask the server |
| Health details, passport data | Not on the device, unless the person agrees and it is needed |
| Payment | Never |

## Worth adding

- **Ticket view**: large code, screen kept on, works offline. Raise no hopes about brightness: websites cannot change it.
- **Calendar file** (`.ics`) with the time zone. It works on every phone, without any permission.
- **Reminder by push** only with a yes, and email or text for everyone else. Do not write the treatment into the message: "Reminder: Tuesday, 10:00".
- **Call and route** as normal links: `tel:` and a map link.
- **Install offer after the booking**: "Keep your ticket in the app".

A small business often needs only level 1 or 2 from `pwa-start`: icon, fast pages, hours and menu offline. Say so.

## Bookings need care

- A booking exists when the server says so. Offline, offer "Send request when online" and call it a request.
- One key per attempt, or a double tap books two tables.
- The time may be gone meanwhile. Show the next free ones and keep what the person typed.
- Always show the time zone of the place.

## Check

1. Book, go into flight mode, start from the icon: the ticket is there and the code can be scanned.
2. Two phones book the last table at the same time.
3. Travel to another time zone (change it on the phone): the time stays right.
4. Cancel on the website: the saved ticket shows it after the next connection.

Look at real ones: [Travel apps on pwa.live](https://www.pwa.live/directory/apps/travel/)
