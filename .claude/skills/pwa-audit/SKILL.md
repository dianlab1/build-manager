---
name: pwa-audit
description: Checks a PWA, live or as a finished build, and lists what to fix for manifest, icons, screenshots, service worker, iPhone, security and private pages, with a score. Use for a PWA audit, review or check before launch, for a replacement of the old Lighthouse PWA score, or as a check in CI.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: quality
---

# PWA Audit

Lighthouse has had no PWA category since version 12. This check looks at the files and headers directly.

## Run it

```bash
node scripts/pwa-audit.mjs https://example.com/     # a live site
node scripts/pwa-audit.mjs ./dist --source ./src    # a finished build, with the file and line in the code
node scripts/pwa-audit.mjs https://example.com/ --private account,orders
```

The path starts at this skill's folder. It needs Node 20 and no packages. Exit code 1 means errors, 2 means that the check could not run.

| Option | Use it when |
|---|---|
| `--source ./src` | You have the code. Hints then become real findings, and each one names the file and line. Nothing of the code leaves the computer |
| `--private account,orders` | The app has accounts. Name the pages and the API addresses that belong to one person, without the first slash |
| `--strict` | Warnings must fail too, in CI |
| `--markdown`, `--json` | You need a report or the data |

Check only sites that belong to the person or that they may test. The script loads the page, its scripts and pictures, like a normal visit.

## Then

1. Fix every **error** first. They stop the install or break the app.
2. Go through the **warnings** with the person. Some may be fine for their case. Say which ones you leave and why.
3. **Tips** are hints from the code. Open the place that is named and decide yourself. Do not change code only to make a tip go away.
4. For **skipped** checks, run it again on the live site.
5. Run it again after the fixes, and show the new result.

| Area | Skill for the fix |
|---|---|
| Manifest, Screenshots | `pwa-manifest` |
| Icons | `pwa-icons` |
| Service worker | `pwa-service-worker`, `pwa-updates` |
| iPhone | `pwa-ios` |
| Security, Private pages | `pwa-security` |
| App | `pwa-install-prompt`, `pwa-updates`, `pwa-app-features` |

## The score

0 to 100, in total and for each area. It counts only what the script can prove and what applies to this site. Tips and skipped checks do not change it. With an error it never goes above 70.

It is a way to compare before and after, not a goal. Never add a feature that the app does not need, only for points.

## Private pages

With `--private` the script opens the pages like a visitor without an account. "Opens without a sign-in" is an error: fix it on the server, not in the page. When the server sends the same empty app for every address, check the address that sends the data.

It has no account, so it cannot see what a signed-in person gets. Look at one signed-in answer by hand: it needs `Cache-Control: private, no-store`. Then use `pwa-test` with `--private` to see whether the app saves such a page on the device.

## Files copied from these skills

Files from the `assets/` folders, such as `sw.js`, start with a mark that names their version. The audit says when there is a newer one. To see all of them, together with the installed skills:

```bash
npx github:pwalive/pwa-skills outdated   # compares with the newest release, needs the internet
node scripts/copies.mjs                  # the same for copied files, compares with this skill's version
```

Both only read. For each old file:

- "You did not change it": replace it with the new one. Keep the first line.
- "You changed it": open both addresses that are named, carry over only what is new, and keep the person's changes. Then write the new version in the first line.

Afterwards test the app offline and after an update, because most of these files are part of the service worker.

## What it cannot see

It does not run the page. So it cannot prove that the app works offline, looks right or can be used with a keyboard. Continue with:

- `pwa-test`: a real offline test in a real browser
- `pwa-accessibility` and `pwa-performance`
- One install on a real phone

Never report "the PWA is fine" from this script alone.

## Report

```markdown
## PWA Check: example.com, 28 December 2026
Result: 70 of 100, 1 error, 3 warnings
1. [Error] What is wrong, with the file and line. Who notices it. How to fix it.
Not checked: offline use, real devices
```

## In GitHub Actions

```yaml
- run: npm run build
- uses: pwalive/pwa-skills@v1
  with:
    target: ./dist
    source: ./src       # optional, for the file and line
```

Second opinion in the browser: [PWA checker](https://www.pwa.live/tools/pwa-checker/) · [Security scanner](https://www.pwa.live/tools/pwa-security-scanner/) · Guide: [PWA checklist](https://www.pwa.live/learn/pwa-checklist/)
