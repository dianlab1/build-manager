---
name: pwa-for-learning
description: PWA plan for courses, quizzes, language trainers, schools and exam apps, covering lessons offline, progress, reminders, children's data and shared devices. Use when the project teaches something and learners need it on phones, offline or with reminders.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for Learning

Goal: a lesson fits into ten minutes without a connection, and progress is right on every device.

## What to save

| Part | Rule |
|---|---|
| Lessons of the current unit | On request or after joining, with the size shown |
| Videos | Only on request, in a small version. See `pwa-for-media` |
| Answers and progress | In the database first, sent later (`pwa-offline-data`) |
| Exams and their solutions | Never before the exam. Everything on the device can be read |
| Certificates | From the server |

## Progress on several devices

Store single events, such as "Card 17, right, 10:42", not only the total. Totals of two devices cannot be joined, events can. Each event has an id, so that it counts once. Streaks: count the day in the learner's time zone, and accept events that arrive late.

## Shared devices

Schools share tablets. Give each learner an own database name, sign out at the end of the lesson, and use `session.js` from `pwa-security`. Unsent answers must be sent before the next learner starts: warn when some are waiting.

## Reminders

- Let learners choose the day and time. One message a day at most, none when today's lesson is done.
- Kind words, no guilt.
- iPhone needs the installed app for push. Email or a calendar entry works for everybody.

## Children

Collect as little as possible. No ads by profile, no push without the parents' consent where the law asks for it. Name the laws that may apply and tell the person to have them checked. Do not decide it yourself.

## For everybody

Text next to audio, captions, no answer by color alone, time limits that can be longer, and keyboard use for every quiz type. Many schools require this by law.

## Check

1. Load a unit, flight mode, finish two lessons, close the app, go online: progress is right, once.
2. Phone and tablet offline at the same time, then both online.
3. Two learners on one tablet.
4. An old phone with little storage.

More: [Offline-first data](https://www.pwa.live/learn/offline-first-data/) · [PWA apps by category](https://www.pwa.live/directory/apps/)
