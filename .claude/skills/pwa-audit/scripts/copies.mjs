#!/usr/bin/env node
/*
 * Finds files that were copied from PWA Skills into a project, and says which ones are out of date.
 *   node copies.mjs [folder] [--json]      default: the folder you are in
 * It only reads. No packages, no network, Node 20 or newer.
 * Exit code: 0 all current, 1 something is out of date, 2 the check could not run.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = /^\s+version:\s*"([\d.]+)"/m.exec(readFileSync(new URL('../SKILL.md', import.meta.url), 'utf8'))?.[1];
const REPO = 'https://github.com/pwalive/pwa-skills/blob';

/*
 * Every file that people copy. `versions` lists the releases that changed it, the oldest first, with a
 * fingerprint and, from the second one on, what changed. `important: true` is for errors that can hurt people.
 * `sign` recognizes copies from before 1.2.0, which have no mark.
 */
export const TEMPLATES = {
  'pwa-app-features/share-target-sw.js': { sign: 'Receives files shared to the installed app.', versions: [{ version: '1.0.0', hash: 'dedd2a09ec2b75e4' }] },
  'pwa-install-prompt/install.js': { sign: 'An install button that appears only when it can do something.', versions: [{ version: '1.0.0', hash: '836671a4efcaab60' }] },
  'pwa-offline-data/live-connection.js': { sign: 'A WebSocket that comes back by itself, for chats, live orders and shared documents.', versions: [{ version: '1.1.0', hash: 'd9b871e30a0d5dce' }] },
  'pwa-offline-data/outbox.js': { sign: 'Saves changes on the device first and sends them when it can. No packages needed.', versions: [{ version: '1.0.0', hash: 'ff10629073a8b8f2' }] },
  'pwa-push/push-client.js': { sign: 'The page\'s side of web push. From PWA Skills (MIT).', versions: [{ version: '1.0.0', hash: '7a28189cecff999f' }] },
  'pwa-push/push-sw.js': { sign: 'Add this to your service worker. From PWA Skills (MIT).', versions: [{ version: '1.0.0', hash: '13e45bd865ded44a' }] },
  'pwa-push/send.mjs': { sign: 'The server\'s side of web push for Node 20 or newer: npm install web-push', versions: [{ version: '1.0.0', hash: 'cecd055d52e4092a' }] },
  'pwa-rescue/sw.js': { sign: 'Emergency service worker from PWA Skills (MIT).', versions: [{ version: '1.0.0', hash: '7f3e6f58232e5498' }] },
  'pwa-security/session.js': { sign: 'Private data that stays gone after sign-out, also when another tab is still working.', versions: [{ version: '1.0.0', hash: 'a265ab72c447324d' }] },
  'pwa-service-worker/offline.html': { versions: [{ version: '1.0.0', hash: 'bdca09318c730275' }] },
  'pwa-service-worker/sw.js': { sign: 'Service worker template from PWA Skills (MIT).', versions: [{ version: '1.0.0', hash: 'bc867ead578073c5' }] },
  'pwa-test/pwa.spec.js': { sign: 'Playwright tests for a PWA. From PWA Skills (MIT).', versions: [{ version: '1.0.0', hash: '77640b1f8fbdfa56' }] },
  'pwa-updates/register.js': { sign: 'Registers the service worker and tells people when a new version is ready.', versions: [{ version: '1.0.0', hash: '9304b056bbf3a8d6' }] },
};

const MARK = /pwa-skills: ([\w-]+\/[\w.-]+) (\d+\.\d+\.\d+)/g;
const lines = (text) => text.replace(/\r\n/g, '\n');
/** The same for a copy with other line ends or without its mark. */
export const fingerprint = (text) => createHash('sha256').update(lines(text).split('\n').filter((line) => !/pwa-skills: [\w-]+\/[\w.-]+ \d/.test(line)).join('\n').trim()).digest('hex').slice(0, 16);
export const newer = (a, b) => { const [x, y] = [a, b].map((version) => version.split('.').map(Number)); for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const address = (id, version) => { const [skill, file] = id.split('/'); return `${REPO}/v${version}/skills/${skill}/assets/${file}`; };

/** Looks at one file. One worker can hold several of our files, so the answer is a list. */
export function copiesIn(text, templates = TEMPLATES) {
  const found = new Map();
  for (const mark of text.matchAll(MARK)) if (templates[mark[1]] && !found.has(mark[1])) found.set(mark[1], { version: mark[2], at: mark.index });
  for (const [id, { sign, versions }] of Object.entries(templates)) if (sign && !found.has(id) && text.includes(sign)) found.set(id, { version: versions[0].version, at: text.indexOf(sign) });
  const print = found.size === 1 ? fingerprint(text) : '';
  return [...found].map(([id, { version, at }]) => {
    const { versions } = templates[id];
    const latest = versions.at(-1).version;
    const news = versions.filter((item) => newer(item.version, version));
    return {
      id, version, latest, line: text.slice(0, at).split('\n').length,
      old: news.length > 0, important: news.some((item) => item.important), news: news.filter(({ what }) => what).map(({ version: from, what }) => ({ version: from, what })),
      changed: !versions.some((item) => item.hash === print),            // by the person, or it is one part of a larger file
      before: address(id, version), now: address(id, latest),
    };
  });
}

const SKIP = new Set(['node_modules', 'dist', 'build', 'out', 'coverage']);
/** All copies in a project. Finished builds, packages and the installed skills themselves are left out. */
export function copiesInFolder(root, templates = TEMPLATES) {
  const all = [];
  let count = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) { if (!entry.name.startsWith('.') && !SKIP.has(entry.name) && !existsSync(join(path, 'SKILL.md'))) walk(path); continue; }
      if (!entry.isFile() || !/\.(m?[jt]sx?|cjs|vue|svelte|astro|html)$/.test(entry.name) || count >= 20000 || statSync(path).size > 1e6) continue;
      count += 1;
      const text = readFileSync(path, 'utf8');
      if (/pwa-skills|PWA Skills/.test(text)) for (const copy of copiesIn(text, templates)) all.push({ file: relative(root, path).split(sep).join('/'), ...copy });
    }
  };
  walk(root);
  return all;
}

/** The answer in words, for this script and for the pwa-skills command. */
export function describe(copies) {
  if (!copies.length) return 'None were found.';
  const width = Math.max(...copies.map(({ file, line }) => `${file}:${line}`.length));
  return copies.map(({ file, line, id, version, latest, old, changed, news, before, now }) => [
    `${old ? 'OLD ' : 'OK  '}  ${`${file}:${line}`.padEnd(width)}  ${id} ${version}${old ? `, now ${latest}` : ''}`,
    ...(old ? [...news.map((item) => `      ${item.version}: ${item.what}`), changed ? '      You changed it, or it is part of a larger file. Compare these two and carry over only what is new:' : '      You did not change it, so you can replace it with this one:', ...(changed ? [`      ${before}`] : []), `      ${now}`] : []),
  ].join('\n')).join('\n');
}

const run = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (run) {
  const args = process.argv.slice(2);
  const root = args.find((arg) => !arg.startsWith('--')) || '.';
  const unknown = args.find((arg) => arg.startsWith('--') && arg !== '--json');
  try {
    if (unknown) throw new Error(`I do not know "${unknown}".`);
    if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`${root} is not a folder.`);
    const copies = copiesInFolder(root);
    console.log(args.includes('--json') ? JSON.stringify({ version: VERSION, copies }, null, 2) : `${describe(copies)}\n\nCompared with PWA Skills ${VERSION}. For the newest one: npx github:pwalive/pwa-skills outdated`);
    process.exitCode = copies.some(({ old }) => old) ? 1 : 0;
  } catch (error) { console.error(error.message); process.exitCode = 2; }
}
