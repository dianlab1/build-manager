#!/usr/bin/env node
/*
 * Checks a PWA from the outside and says what to fix. No packages, Node 20 or newer.
 *   node pwa-audit.mjs https://example.com/          a live site
 *   node pwa-audit.mjs ./dist                        a finished build on this computer
 *   Options: --source ./src                 also read the code, for the file and line of each problem
 *            --private account,orders       these pages must ask for a sign-in
 *            --json   --markdown   --strict (warnings fail too)
 * It reads files and headers. It does not run the site: use the pwa-test skill for real offline tests.
 * The score counts only what it can prove. Tips are hints from the code and do not lower it.
 * Exit code: 0 no errors, 1 errors found, 2 the check could not run.
 */
import { createServer } from 'node:http';
import { existsSync, readdirSync, realpathSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { copiesIn, copiesInFolder } from './copies.mjs';

const SWITCHES = ['json', 'markdown', 'strict'];
const options = {};
let target;
let wrong = '';
for (let i = 2; i < process.argv.length; i += 1) {
  const arg = process.argv[i];
  const name = arg.slice(2);
  if (!arg.startsWith('--')) { if (target) wrong ||= `Only one address or folder at a time, not also "${arg}".`; target ||= arg; }
  else if (SWITCHES.includes(name)) options[name] = true;
  else if (['source', 'private'].includes(name)) { i += 1; options[name] = process.argv[i]; if (!options[name] || options[name].startsWith('--')) wrong ||= `--${name} needs a value.`; }
  else wrong ||= `I do not know "${arg}".`;
}
const GUIDE = 'https://www.pwa.live/learn/';
const found = [];
const points = new Map();
/** level: error (breaks something), warning (should be better), tip (a hint from the code), ok, skipped (could not be checked) */
const add = (level, area, title, fix = '', guide = '', where = '') => found.push({ level, area, title, fix, guide: guide && `${GUIDE}${guide}/`, where });
/** One check that applies to this site. It earns its points, or it is reported and loses them. */
function check(good, worth, level, area, title, fix, guide, where) {
  const sum = points.get(area) || { got: 0, of: 0 };
  points.set(area, { got: sum.got + (good ? worth : 0), of: sum.of + worth });
  if (!good) add(level, area, title, fix, guide, where);
  return Boolean(good);
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };
async function serve(folder) {
  const root = realpathSync(folder);
  const server = createServer((request, response) => {
    let path;
    try { path = resolve(join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname))); } catch { response.writeHead(400).end(); return; }
    if (path !== root && !path.startsWith(root + sep)) { response.writeHead(403).end(); return; }
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
    else if (!existsSync(path) && existsSync(`${path}.html`)) path += '.html';         // most hosts open /about as about.html
    if (!existsSync(path)) { response.writeHead(404).end('Not found'); return; }
    response.writeHead(200, { 'Content-Type': MIME[extname(path).toLowerCase()] || 'application/octet-stream' }).end(readFileSync(path));
  });
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  return server;
}

const LIMIT = 8 * 1024 * 1024;
// Many sites send phones another page than unknown programs. The name at the end says who is asking.
const AGENT = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 pwa-skills-audit';
async function get(url, redirect = 'follow') {
  try {
    const response = await fetch(url, { redirect, signal: AbortSignal.timeout(15000), headers: { 'User-Agent': AGENT, Accept: '*/*' } });
    const parts = [];
    let size = 0;
    for await (const part of response.body ?? []) { size += part.length; if (size > LIMIT) break; parts.push(part); }
    const body = Buffer.concat(parts);
    return { ok: response.ok, status: response.status, url: response.url, headers: response.headers, body, text: body.toString('utf8') };
  } catch (error) { return { ok: false, status: 0, url: String(url), headers: new Headers(), body: Buffer.alloc(0), text: '', error: error.cause?.code || error.message }; }
}

const attributes = (tag) => Object.fromEntries([...tag.matchAll(/([a-z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)].map(([, name, a, b, c]) => [name.toLowerCase(), (a ?? b ?? c).replace(/&amp;/g, '&')]));
const blank = (text) => text.replace(/[^\n]/g, ' ');
const withoutComments = (html) => html.replace(/<!--[\s\S]*?-->/g, blank);
const tags = (html, name) => [...withoutComments(html).matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(([tag]) => attributes(tag));
const inside = (url, scope) => url.origin === scope.origin && url.pathname.startsWith(scope.pathname);

/** Comments become spaces, so that a line number stays right and a commented word does not count. In a minified line, // is part of a text. */
const code = (text) => text.replace(/(^|[\s;,{}()=])(\/\*[\s\S]*?\*\/)/g, (_, before, note) => before + blank(note)).replace(/(^|[\s;,{}()])(\/\/[^\n]{0,300})(?=\n|$)/g, (_, before, note) => before + blank(note));
let folder = '';
/** What a person can open: the file on this computer, or the path on the server. */
const nameOf = (url) => (folder ? join(folder, new URL(url).pathname.replace(/\/$/, '/index.html')).split(sep).join('/') : new URL(url).pathname);
const file = (url, text) => ({ name: nameOf(url), text, local: Boolean(folder) });
/** The place of the first match, such as src/app.js:14. Minified files get the column too. */
function place(files, pattern) {
  for (const { name, text, local } of files) {
    const at = typeof pattern === 'string' ? text.indexOf(pattern) : text.search(pattern);
    if (at < 0) continue;
    const before = text.slice(0, at).split('\n');
    const column = before.at(-1).length + 1;
    return local ? `${name}:${before.length}${column > 200 ? `:${column}` : ''}` : `${name}, line ${before.length}${column > 200 ? `, column ${column}` : ''}`;
  }
  return '';
}

const SKIP = new Set(['node_modules', 'dist', 'build', 'out', 'coverage', 'vendor', 'test', 'tests', '__tests__', 'e2e']);
/** Reads the code of a project. Nothing of it leaves this computer. */
function readFolder(root, all = false) {
  const files = [];
  let size = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) { if (!entry.name.startsWith('.') && (all || !SKIP.has(entry.name))) walk(path); continue; }
      if (!entry.isFile() || !/\.(m?[jt]sx?|cjs|vue|svelte|astro|s?css|less|html)$/.test(entry.name) || /\.(test|spec|stories|d)\.\w+$/.test(entry.name) || files.length >= 5000 || size > 60e6) continue;
      const { size: bytes } = statSync(path);
      if (bytes > 5e6) continue;
      size += bytes;
      files.push({ name: join(root, relative(root, path)).split(sep).join('/'), text: code(withoutComments(readFileSync(path, 'utf8'))), local: true });
    }
  };
  walk(root);
  return files;
}

/** Reads the real size from the file, because a wrong `sizes` value silently hides an icon. */
function picture(body) {
  if (body.length > 26 && body.readUInt32BE(0) === 0x89504e47) return { type: 'image/png', width: body.readUInt32BE(16), height: body.readUInt32BE(20), alpha: [4, 6].includes(body[25]) || body.includes('tRNS') };
  if (body.toString('latin1', 0, 4) === 'RIFF' && body.toString('latin1', 8, 12) === 'WEBP') {
    const kind = body.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { type: 'image/webp', width: 1 + body.readUIntLE(24, 3), height: 1 + body.readUIntLE(27, 3) };
    if (kind === 'VP8L') { const bits = body.readUInt32LE(21); return { type: 'image/webp', width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) }; }
    return { type: 'image/webp', width: body.readUInt16LE(26) & 0x3fff, height: body.readUInt16LE(28) & 0x3fff };
  }
  if (body.length > 4 && body.readUInt16BE(0) === 0xffd8) {
    for (let at = 2; at + 9 < body.length && body[at] === 0xff;) {
      const mark = body[at + 1];
      if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) return { type: 'image/jpeg', width: body.readUInt16BE(at + 7), height: body.readUInt16BE(at + 5) };
      at += 2 + body.readUInt16BE(at + 2);
    }
    return { type: 'image/jpeg' };
  }
  if (body.length > 22 && body.readUInt32LE(0) === 0x10000) {            // .ico holds several sizes, the largest one counts
    const sizes = Array.from({ length: Math.min(body.readUInt16LE(4), 20) }, (_, i) => body[6 + i * 16] || 256);
    return { type: 'image/x-icon', width: Math.max(...sizes), height: Math.max(...sizes), sizes: sizes.map((size) => `${size}x${size}`) };
  }
  if (/^GIF8/.test(body.toString('latin1', 0, 4))) return { type: 'image/gif', width: body.readUInt16LE(6), height: body.readUInt16LE(8) };
  if (/^ftypavi[fs]/.test(body.toString('latin1', 4, 12))) return { type: 'image/avif' };
  if (/<svg[\s>]/i.test(body.toString('utf8', 0, 2000))) return { type: 'image/svg+xml', any: true };
  return null;
}

async function checkImages(list, base, area, source) {
  return Promise.all(list.map(async (item) => {
    const response = await get(new URL(item.src, base));
    const real = response.ok ? picture(response.body) : null;
    const name = String(item.src).slice(0, 90);
    const where = place([source], `"${item.src}"`);
    if (!check(response.ok, 3, 'error', area, `${name} does not load (${response.status || response.error}).`, 'Fix the address or add the file.', '', where)) return null;
    if (!check(real, 3, 'error', area, `${name} is not a picture.`, 'The server probably answers with a web page. Check the address.', '', where)) return null;
    const sizes = String(item.sizes || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (real.width && sizes.length && !sizes.includes('any')) check((real.sizes || [`${real.width}x${real.height}`]).some((size) => sizes.includes(size)), 2, 'warning', area, `${name} says ${sizes.join(' ')} but is ${real.width}x${real.height}.`, 'Write the real size, or export the picture again.', 'icons-and-maskable-icons', where);
    if (item.type) check(item.type === real.type || (/icon/.test(item.type) && /icon/.test(real.type)), 1, 'warning', area, `${name} says ${item.type} but is ${real.type}.`, 'Write the real type.', '', where);
    return { ...item, real };
  }));
}

async function checkManifest(page, scopeOfPage, scripts) {
  const link = tags(page.text, 'link').find((tag) => /(^|\s)manifest(\s|$)/i.test(tag.rel || '') && tag.href);
  const none = (title, fix, where) => { check(false, 40, 'error', 'Manifest', title, fix, 'web-app-manifest', where); return null; };   // without it there is no app
  if (!link && [page, ...scripts].some(({ text }) => /rel\s*[=:]\s*["'`]?manifest\b/i.test(code(withoutComments(text))))) { add('skipped', 'Manifest', 'A script adds the manifest, so its content could not be checked.', 'Put the link into the HTML: not every browser and tool waits for a script. The offline check of the pwa-test skill asks a real browser.', 'web-app-manifest'); return null; }
  if (!link) return none('The page has no manifest link.', 'Add <link rel="manifest" href="/manifest.webmanifest"> to every page.');
  const response = await get(new URL(link.href, page.url));
  if (!response.ok) return none(`The manifest does not load (${response.status || response.error}).`, `Check ${response.url}. A sign-in wall in front of it needs crossorigin="use-credentials" on the link.`, place([file(page.url, page.text)], link.href));
  const source = file(response.url, response.text);
  const line = (key) => place([source], new RegExp(`"${key}"\\s*:`));
  let manifest;
  try { manifest = JSON.parse(response.text.replace(/^\uFEFF/, '')); if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error('it is not an object'); } catch (error) { return none(`The manifest is not valid JSON: ${error.message}`, 'Remove comments and trailing commas.', source.name); }
  add('ok', 'Manifest', 'The manifest loads.');
  const say = (good, worth, level, title, fix, guide, key) => check(good, worth, level, 'Manifest', title, fix, guide, line(key) || source.name);
  const type = (response.headers.get('content-type') || '').split(';')[0];
  say(/json/.test(type), 1, 'warning', `The manifest is sent as ${type || 'no type'}.`, 'Send it as application/manifest+json.');
  if (say(manifest.name || manifest.short_name, 5, 'error', 'The app has no name.', 'Add name, and short_name with 12 characters or fewer.', 'web-app-manifest')) say(String(manifest.short_name || manifest.name).length <= 12, 1, 'warning', `"${manifest.short_name || manifest.name}" may be cut under the icon.`, 'Use a short_name with 12 characters or fewer.', '', manifest.short_name ? 'short_name' : 'name');

  const ids = 'manifest-id-scope-start-url';
  let begin = null;
  try { begin = new URL(manifest.start_url || page.url, response.url); } catch { say(false, 5, 'error', 'start_url is not a valid address.', 'Use a path such as "/".', ids, 'start_url'); }
  let scope = null;
  if (begin) {
    say(manifest.start_url, 5, 'error', 'start_url is missing.', 'Add "start_url": "/".', ids);
    try { scope = new URL(manifest.scope || '.', manifest.scope ? response.url : begin); } catch { say(false, 5, 'error', 'scope is not a valid address.', 'Use a path such as "/".', ids, 'scope'); }
    if (say(begin.origin === scopeOfPage.origin, 5, 'error', 'start_url is on another domain, so the browser ignores it.', 'Use an address on this domain.', ids, 'start_url')) {
      if (scope) say(inside(begin, scope), 5, 'error', 'start_url is outside scope.', 'Make scope a folder that contains start_url.', ids, 'scope');
      const opened = await get(begin);
      if (say(opened.ok, 5, 'error', `The start page does not open (${opened.status || opened.error}).`, 'start_url must open for everyone, also signed out.', ids, 'start_url') && scope) say(inside(new URL(opened.url), scope), 5, 'error', `The start page redirects out of the app to ${opened.url}.`, 'Point start_url at a page inside scope that opens for everyone.', ids, 'start_url');
    }
    if (scope && scope.origin === scopeOfPage.origin) say(inside(new URL(page.url), scope), 2, 'warning', 'This page is outside the scope of its own app.', 'Check scope, or remove the manifest link here.', ids, 'scope');
  }
  say(manifest.id, 2, 'warning', 'id is missing, so changing start_url later creates a second app.', `Add "id": ${JSON.stringify(manifest.start_url || '/')} (the current start_url, so people who installed it keep their app).`, ids);
  const modes = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'];
  say([manifest.display, ...(Array.isArray(manifest.display_override) ? manifest.display_override : [])].some((mode) => modes.includes(mode)), 5, 'error', `display is ${manifest.display || 'missing'}, so the site opens as a normal tab.`, 'Add "display": "standalone".', 'display-modes', 'display');
  if (manifest.prefer_related_applications === true) say(false, 5, 'error', 'prefer_related_applications is true, so browsers do not offer the web app.', 'Remove it.', 'install-criteria', 'prefer_related_applications');
  say(manifest.description, 1, 'warning', 'description is missing.', 'Say in one or two sentences what the app does. The install window shows it.', 'richer-install-ui');
  for (const name of ['theme_color', 'background_color']) say(manifest[name], 1, 'warning', `${name} is missing.`, 'Add it: it colors the start screen and the title bar.', 'web-app-manifest');
  for (const item of Array.isArray(manifest.protocol_handlers) ? manifest.protocol_handlers : []) say(item?.protocol && String(item.url).includes('%s'), 1, 'warning', `The link type "${item?.protocol}" is ignored.`, 'It needs a protocol and an address with %s in it.', 'desktop-integration', 'protocol_handlers');

  const icons = Array.isArray(manifest.icons) ? manifest.icons.filter((icon) => icon && icon.src) : [];
  const checked = (await checkImages(icons, response.url, 'Icons', source)).filter(Boolean);
  const purpose = (icon) => String(icon.purpose || 'any').toLowerCase().split(/\s+/);
  const normal = checked.filter((icon) => purpose(icon).includes('any'));
  const list = line('icons') || source.name;
  const large = (size) => normal.some(({ real }) => real.any || (real.width >= size * 0.95 && real.width === real.height));      // a wrong size by a few pixels is reported once, above
  check(large(144), 5, 'error', 'Icons', 'There is no square icon of 144 pixels or more, so Chrome does not offer the install.', 'Add 192 x 192 and 512 x 512 PNG files with purpose "any".', 'icons-and-maskable-icons', list);
  if (large(144)) for (const size of [192, 512]) check(large(size), 2, 'warning', 'Icons', `There is no square ${size} x ${size} icon.`, `Add a ${size} x ${size} PNG with purpose "any". Start screens and stores use it.`, 'icons-and-maskable-icons', list);
  if (check(checked.some((icon) => purpose(icon).includes('maskable')), 2, 'warning', 'Icons', 'There is no maskable icon, so Android puts the logo on a white shape.', 'Add a 512 x 512 icon with purpose "maskable" and the logo inside the middle 80%.', 'icons-and-maskable-icons', list)) {
    const both = checked.find((icon) => purpose(icon).includes('any') && purpose(icon).includes('maskable'));
    check(!both, 1, 'warning', 'Icons', 'One icon is used for both "any" and "maskable".', 'Make two files: the same picture is cut off in one place or too small in the other.', 'icons-and-maskable-icons', both && place([source], `"${both.src}"`));
  }
  if (normal.length && !found.some(({ level, area }) => area === 'Icons' && ['error', 'warning'].includes(level))) add('ok', 'Icons', 'The icons load and have the right size.');

  const shots = Array.isArray(manifest.screenshots) ? manifest.screenshots.filter((shot) => shot && shot.src) : [];
  check(shots.length, 2, 'warning', 'Screenshots', 'There are no screenshots, so Chrome shows only a small install window.', 'Add a few with form_factor "narrow" and "wide".', 'richer-install-ui', source.name);
  for (const shot of (await checkImages(shots, response.url, 'Screenshots', source)).filter(Boolean)) {
    const { width, height } = shot.real;
    if (width) check(Math.min(width, height) >= 320 && Math.max(width, height) <= 3840 && Math.max(width, height) <= 2.3 * Math.min(width, height), 1, 'warning', 'Screenshots', `${shot.src} is ${width}x${height}, which Chrome does not accept.`, 'Each side needs 320 to 3840 pixels, and the long side at most 2.3 times the short one.', 'richer-install-ui', place([source], `"${shot.src}"`));
  }
  for (const form of ['narrow', 'wide']) if (shots.length) check(shots.some((shot) => (form === 'wide' ? shot.form_factor === 'wide' : shot.form_factor !== 'wide')), 1, 'warning', 'Screenshots', form === 'wide' ? 'No screenshot has form_factor "wide", so Chrome on computers shows none.' : 'All screenshots have form_factor "wide", so Chrome on phones shows none.', `Add one for ${form === 'wide' ? 'computers' : 'phones'}.`, 'richer-install-ui', line('screenshots'));
  for (const shortcut of Array.isArray(manifest.shortcuts) ? manifest.shortcuts : []) {
    let url = null;
    try { url = new URL(shortcut.url, response.url); } catch { /* handled below */ }
    say(url && shortcut.name && (!scope || inside(url, scope)), 2, 'error', `The shortcut "${shortcut.name || shortcut.url}" is ignored.`, 'It needs a name and an address inside scope.', 'richer-install-ui', 'shortcuts');
  }
  return { manifest, scope };
}

/** The page's own scripts and styles, and the files that those import. */
async function loadParts(page) {
  const own = new URL(page.url).origin;
  const seen = new Set();
  const load = async (urls, limit) => (await Promise.all(urls.map((address) => { try { return new URL(address.href, address.base); } catch { return null; } })
    .filter((url) => url?.origin === own && !seen.has(url.href) && seen.size < 60 && seen.add(url.href)).slice(0, limit).map((url) => get(url)))).filter((part) => part.ok && !/^\s*<(!doctype|html)/i.test(part.text));
  const from = (list, key) => list.filter((tag) => tag[key]).map((tag) => ({ href: tag[key], base: page.url }));
  const links = tags(page.text, 'link');
  const styles = await load(from(links.filter((tag) => /(^|\s)stylesheet(\s|$)/i.test(tag.rel || '')), 'href'), 10);
  const scripts = await load([...from(tags(page.text, 'script'), 'src'), ...from(links.filter((tag) => /modulepreload/i.test(tag.rel || '')), 'href')], 25);
  let round = [page, ...scripts];
  for (let depth = 0; depth < 2; depth += 1) {
    round = await load(round.flatMap((part) => [...part.text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'`]((?:\.{0,2}\/|https?:)[^"'`\s$]+\.m?js)["'`]/g)].map(([, href]) => ({ href, base: part.url }))), 25);
    scripts.push(...round);
  }
  return { styles, scripts };
}

function checkPage(page, parts, live) {
  const source = [file(page.url, page.text)];
  const meta = tags(page.text, 'meta');
  const viewport = meta.find((tag) => tag.name?.toLowerCase() === 'viewport')?.content || '';
  const at = place(source, /<meta[^>]+viewport/i);
  check(/width\s*=\s*device-width/i.test(viewport), 5, 'error', 'Page', 'The page is not set up for phones.', 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.', '', at);
  check(!/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0+)?\s*(,|$)/i.test(viewport), 2, 'warning', 'Page', 'People cannot zoom in.', 'Remove user-scalable=no and maximum-scale=1. A map or a drawing can stop the zoom for itself with touch-action.', '', at);
  check(tags(page.text, 'html')[0]?.lang, 1, 'warning', 'Page', 'The page does not say its language.', 'Add lang="en" (or your language) to <html>.', '', place(source, /<html/i));
  check(meta.some((tag) => tag.name?.toLowerCase() === 'theme-color'), 1, 'warning', 'Page', 'There is no theme-color.', 'Add <meta name="theme-color" content="#1d4ed8">.');
  if (!live || LOCAL.includes(new URL(page.url).hostname)) return;       // a server for development does not compress
  const large = [page, ...parts.scripts, ...parts.styles].filter(({ body }) => body.length > 20000);
  const plain = large.filter(({ headers }) => !headers.get('content-encoding')).sort((a, b) => b.body.length - a.body.length);
  if (large.length) check(!plain.length, 2, 'warning', 'Page', `${plain.length && nameOf(plain[0].url)}${plain.length > 1 ? ` and ${plain.length - 1} more` : ''} ${plain.length > 1 ? 'are' : 'is'} sent without compression (${Math.round(plain.reduce((sum, { body }) => sum + body.length, 0) / 1024)} KB).`, 'Turn on Brotli or gzip for HTML, CSS and JavaScript on the server or CDN.', 'pwa-performance');
}

/** Files copied from PWA Skills. Only a newer one that fixes a serious error costs points. */
function checkCopies(copies) {
  const old = new Map();
  for (const copy of copies) if (copy.old && !old.has(copy.id)) old.set(copy.id, copy);      // the code comes before the build
  for (const { where, id, version, latest, important, news } of old.values()) {
    const title = `${id.split('/')[1]} was copied from PWA Skills ${version}. There is a newer one, ${latest}.`;
    const fix = [...news.map(({ what }) => what), 'Compare the two: npx github:pwalive/pwa-skills outdated'].join(' ');
    if (important) check(false, 2, 'warning', 'App', title, fix, '', where); else add('tip', 'App', title, fix, '', where);
  }
}

/** Hints from the code. With the whole code at hand they are warnings, otherwise only tips. */
function checkCode({ files, whole, worker, page, app }) {
  const all = files.map(({ text }) => text).join('\n');
  const sure = (good, title, fix, guide, where, area = 'App') => { if (whole) check(good, 1, 'warning', area, title, fix, guide, where); else if (!good) add('tip', area, title, fix, guide, where); };
  const held = /beforeinstallprompt[\s\S]{0,400}?preventDefault/;
  if (held.test(all)) sure(/\.prompt\s*\(/.test(all), 'The browser\'s install message is held back, but nothing seems to show it later.', 'Call prompt() on the saved event from a button, or do not call preventDefault().', 'custom-install-button', place(files, held));
  if (whole && app?.manifest.file_handlers?.length) sure(/launchQueue/.test(all), 'The manifest says that the app opens files, but nothing seems to read them.', 'Read them with launchQueue.setConsumer().', 'file-handling');
  if (/serviceWorker[\s\S]{0,40}\.\s*register\s*\(/.test(all) && worker && !/skipWaiting/.test(worker.text.replace(/["'`]SKIP_WAITING["'`]/g, '')) && !/updatefound|controllerchange|needRefresh|\.waiting\b|["'`]waiting["'`]|registerSW/i.test(all)) add('tip', 'App', 'A new version waits until every tab is closed, and nobody seems to be told.', 'Show a message with a button when an update is ready.', 'service-worker-lifecycle', place(files, /serviceWorker[\s\S]{0,40}\.\s*register\s*\(/));
  const viewport = tags(page.text, 'meta').find((tag) => tag.name?.toLowerCase() === 'viewport')?.content || '';
  if (/viewport-fit\s*=\s*cover/i.test(viewport)) sure(/safe-area-inset/.test(all), 'The page uses the whole screen, but nothing seems to keep clear of the notch.', 'Use env(safe-area-inset-top) and the other sides in the CSS, or remove viewport-fit=cover.', 'install-on-ios', place(files, /viewport-fit/i), 'iPhone');
  const tall = /[^-\w](?:min-)?height\s*:\s*100vh/;
  if (tall.test(all) && !/\d(dvh|svh)|-webkit-fill-available/.test(all)) add('tip', 'iPhone', 'A part is as high as the screen (100vh). In Safari the toolbar covers its lower end.', 'Add height: 100dvh after it.', 'pwa-on-ios', place(files, tall));
}

async function checkAppleIcon(page) {
  const size = (tag) => Number(/\d+/.exec(tag.sizes || '180')?.[0]);
  const link = tags(page.text, 'link').filter((tag) => /apple-touch-icon/i.test(tag.rel || '') && tag.href).sort((a, b) => size(b) - size(a))[0];
  if (!check(link, 3, 'warning', 'iPhone', 'There is no apple-touch-icon.', 'Add an opaque 180 x 180 PNG: <link rel="apple-touch-icon" href="/apple-touch-icon.png">.', 'install-on-ios')) return;
  const where = place([file(page.url, page.text)], link.href);
  const response = await get(new URL(link.href, page.url));
  const real = response.ok ? picture(response.body) : null;
  if (!check(real, 5, 'error', 'iPhone', 'The apple-touch-icon does not load.', 'Fix the address.', 'install-on-ios', where)) return;
  if (check(!real.width || real.width >= 180, 1, 'warning', 'iPhone', `The apple-touch-icon is ${real.width} pixels wide.`, 'Use 180 x 180.', 'install-on-ios', where)) add('ok', 'iPhone', 'The apple-touch-icon loads.');
}

/** The addresses that the worker saves while it installs, as far as they are written out. */
function savedAtInstall(text) {
  const lists = [];
  for (const [, inline, name] of text.matchAll(/\.addAll\(\s*(?:\[([^\]]*)\]|([\w$]+)\s*(?:\)|\.map))/g)) lists.push(inline ?? new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}\\s*=\\s*\\[([^\\]]*)\\]`).exec(text)?.[1] ?? '');
  return [...new Set(lists.flatMap((list) => [...list.matchAll(/["'`]([^"'`$\n]*)["'`]/g)].map(([, url]) => url)))].slice(0, 40);
}

async function checkWorker(page, app, live, parts, source) {
  const own = new URL(page.url).origin;
  const area = 'Service worker';
  const files = [...source, file(page.url, page.text), ...parts.scripts.map((part) => file(part.url, part.text))];
  const register = /serviceWorker\s*(?:\)|\])?\s*\??\.\s*register\(\s*(?:new URL\(\s*)?["'`]([^"'`$]+)["'`]/g;
  const named = [...[page, ...parts.scripts].map(({ text }) => text).join('\n').matchAll(register)].map(([, url]) => url);
  const guesses = ['/sw.js', '/service-worker.js', '/serviceworker.js', '/ngsw-worker.js', '/serwist/sw.js', '/firebase-messaging-sw.js'];
  const bare = files.slice(source.length).map(({ text }) => text).join('\n').replace(/\\\//g, '/');
  const written = [...bare.matchAll(/["'`]([^"'`\s$<>]*(?:\bsw|service-?worker)[\w.-]*\.m?js)["'`]/gi)].map(([, url]) => url).slice(0, 8);
  let worker = null;
  for (const url of new Set([...named, ...written, ...guesses])) {
    let address;
    try { address = new URL(url, page.url); } catch { continue; }
    if (address.origin !== own) continue;
    const response = await get(address);
    // An old address may only hold a worker that removes itself from earlier visitors.
    if (!named.includes(url) && /registration\s*\.\s*unregister\s*\(/.test(response.text) && !/respondWith/.test(response.text)) continue;
    if (response.ok && !/^\s*</.test(response.text) && /addEventListener|onfetch|importScripts|precache|import\s*["'{(]/.test(response.text)) { worker = { ...response, named: named.includes(url) }; break; }
    if (named.includes(url)) { check(false, 15, 'error', area, `The page registers ${url}, but that file is not a service worker (${response.status || response.error}).`, 'Check the address. Single-page apps often answer with index.html.', 'service-workers-explained', place(files, url)); return null; }
  }
  if (!worker && !written.length && /serviceWorker[\s\S]{0,60}?\.\s*register\s*\(/.test(bare)) { add('skipped', area, 'The page registers a service worker, but a script makes up its address.', 'Use the offline check of the pwa-test skill. It asks a real browser.'); return null; }
  if (!check(worker, 15, 'warning', area, 'No service worker was found, so the app shows an error offline.', 'Add one with an offline page. If yours has an unusual address, use the offline check of the pwa-test skill.', 'service-workers-explained')) return null;
  const url = new URL(worker.url);
  add('ok', area, `${url.pathname} was found${worker.named ? '' : ' by its usual name'}.`);
  if (url.origin !== own) check(false, 5, 'error', area, 'The file redirects to another domain.', 'Serve it from your own domain without a redirect.');
  check(/javascript/i.test(worker.headers.get('content-type') || ''), 5, 'error', area, `It is sent as ${worker.headers.get('content-type') || 'no type'}, so browsers refuse it.`, 'Send it as text/javascript.', 'debugging-service-workers');
  if (live) {
    const cache = worker.headers.get('cache-control') || '';
    const age = /no-cache|no-store/.test(cache) ? 0 : Number(/max-age=(\d+)/.exec(cache)?.[1] ?? 0);
    check(cache && !age, 2, 'warning', area, age ? `It may be kept for ${age} seconds, which can delay a fix.` : 'It has no Cache-Control header, so a CDN may keep an old copy.', 'Send Cache-Control: no-cache for this file, also at the CDN.', 'service-worker-lifecycle');
  } else add('skipped', area, 'Caching headers depend on your server. Check the live site too.');
  const reach = new URL(worker.headers.get('service-worker-allowed') || './', url);
  if (app?.scope && app.scope.origin === own) check(inside(app.scope, reach), 2, 'warning', area, `It can only look after ${reach.pathname}, but the app covers ${app.scope.pathname}.`, 'Move the file to the root folder, or send Service-Worker-Allowed.', 'debugging-service-workers');

  // The worker and the files of its own domain that it loads.
  const pieces = [worker];
  const plainText = code(worker.text).replace(/\\\//g, '/');            // some tools write "\/sw\/part.js"
  const imported = [...plainText.matchAll(/importScripts\(([^)]*)\)/g)].flatMap(([, list]) => [...list.matchAll(/["'`]([^"'`$]+)["'`]/g)].map(([, address]) => address)).concat([...plainText.matchAll(/^\s*import\s[^"'`]*["'`]([^"'`]+)["'`]/gm)].map(([, address]) => address));
  const addresses = imported.flatMap((address) => { try { return [new URL(address, url)]; } catch { return []; } });
  pieces.push(...(await Promise.all(addresses.filter((address) => address.origin === own).slice(0, 10).map((address) => get(address)))).filter(({ ok }) => ok));
  const foreign = addresses.filter((address) => address.origin !== own);
  const parted = pieces.map((piece) => file(piece.url, code(piece.text)));
  const text = parted.map((piece) => piece.text).join('\n');
  const at = (pattern) => place(parted, pattern);
  check(!foreign.length, 2, 'warning', area, `It loads code from ${foreign[0]?.hostname}, which gets full control over the site.`, 'Put that code into your own build.', 'pwa-security', foreign.length && at(foreign[0].hostname));
  const library = /workbox|serwist|precacheAndRoute|ngsw|__WB_/i.test(text);
  if (!library) {
    const listens = /addEventListener\(\s*["'`]fetch["'`]|\bonfetch\s*=/;
    if (!foreign.length) {
      const answers = /respondWith/.test(text);
      const saves = /\bcaches\b|indexedDB|new Response\(/.test(text);
      const title = /registration\s*\.\s*unregister\s*\(/.test(text) ? 'It only removes itself, so nothing works offline.' : !listens.test(text) ? 'It does not answer requests, so nothing works offline.' : !answers ? 'It listens to every request but answers none, so nothing works offline.' : 'It saves nothing, so nothing opens offline.';
      check(listens.test(text) && answers && saves, 5, 'warning', area, title, 'Add a fetch event with an offline page.', 'offline-fallback-page', at(listens) || nameOf(worker.url));
    }
    if (/caches\.open/.test(text)) check(/caches\.delete|\.delete\(/.test(text), 2, 'warning', area, 'Old caches are never deleted.', 'Delete them in the activate event.', 'service-worker-lifecycle', at(/caches\.open/));
    const put = /\.put\(\s*[^,()]*(?:\([^()]*\))?[^,()]*,/;
    if (/caches\.open/.test(text) && put.test(text)) check(/\.ok\b|\.status\b|\.type\b/.test(text), 2, 'warning', area, 'It saves every answer, also error pages, and shows them again later.', 'Save an answer only when response.ok is true.', 'caching-strategies', at(put));
    const saved = savedAtInstall(text);
    const results = await Promise.all(saved.map(async (path) => { try { const address = new URL(path, url); return address.origin === own ? { path, address, ...(await get(address)) } : null; } catch { return null; } }));
    const missing = results.filter((item) => item && !item.ok && (live || extname(item.path)));
    if (saved.length) check(!missing.length, 10, 'error', area, `${missing[0]?.path} does not load (${missing[0]?.status || missing[0]?.error}), so the service worker never installs.`, 'addAll() fails when one address fails. Fix the address or take it off the list.', 'debugging-service-workers', missing.length && at(new RegExp(`["'\`]${missing[0].path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'\`]`)));
    const moved = results.find((item) => item?.ok && item.url !== item.address.href && /html/.test(item.headers.get('content-type') || ''));
    if (saved.length) check(!moved, 2, 'warning', area, `${moved?.path} leads to ${moved && new URL(moved.url).pathname}, and browsers refuse a saved redirect as a page.`, 'Write the final address on the list.', 'debugging-service-workers', moved && at(moved.path));
  }
  if (/addEventListener\(\s*["'`]push["'`]/.test(text) && !foreign.length) {
    check(/showNotification/.test(text), 2, 'warning', area, 'It receives push messages but shows no notification.', 'Show one for every push, or the browser may take the permission away.', 'web-push-notifications', at(/["'`]push["'`]/));
    if (/showNotification/.test(text)) check(/notificationclick/.test(text), 1, 'warning', area, 'A tap on a notification does nothing.', 'Open the right page in a notificationclick event.', 'web-push-notifications', at(/showNotification/));
  }
  if (/skipWaiting\s*\(/.test(text) && !/registration\s*\.\s*unregister\s*\(/.test(text) && !/SKIP_WAITING|addEventListener\(\s*["'`]message["'`]|\bonmessage\s*=/.test(text)) add('tip', area, 'A new version takes over open tabs at once, so a tab can lose files that it still needs.', 'Let it wait until the person agrees, or keep the old files for a while.', 'service-worker-lifecycle', at(/skipWaiting\s*\(/));
  return { text, files: parted, raw: pieces.map((piece) => file(piece.url, piece.text)) };
}

const LOCAL = ['localhost', '127.0.0.1', '[::1]'];
async function checkSecurity(page, live) {
  const url = new URL(page.url);
  const area = 'Security';
  if (!live) { add('skipped', area, 'HTTPS and security headers depend on your server. Check the live site too.'); return; }
  const header = (name) => page.headers.get(name) || '';
  if (LOCAL.includes(url.hostname)) { add('skipped', area, 'Localhost needs no HTTPS and often sends other headers. Check the live site too.'); return; }
  if (!check(url.protocol === 'https:', 20, 'error', area, 'The site has no HTTPS, so it cannot be a PWA.', 'Turn on HTTPS and redirect HTTP to it.', 'pwa-security')) return;
  add('ok', area, 'The site uses HTTPS.');
  if (!url.port) {
    let step = await get(new URL(`http://${url.hostname}${url.pathname}`), 'manual');
    for (let i = 0; i < 3 && step.status >= 300 && step.status < 400 && step.headers.get('location'); i += 1) { const next = new URL(step.headers.get('location'), step.url); if (next.protocol === 'https:') { step = null; break; } step = await get(next, 'manual'); }
    if (!step || step.status) check(!step || !step.ok, 2, 'warning', area, 'The site also opens without HTTPS.', 'Redirect every http address to https with status 301.', 'pwa-security');
  }
  const hsts = header('strict-transport-security');
  const days = Math.floor(Number(/max-age\s*=\s*"?(\d+)/i.exec(hsts)?.[1] ?? 0) / 86400);
  check(days >= 180, 2, 'warning', area, hsts ? `HSTS lasts only ${days} day${days === 1 ? '' : 's'}.` : 'There is no HSTS header.', 'Send Strict-Transport-Security: max-age=31536000 once every address works with HTTPS.', 'pwa-security');
  const plain = /<(?:script|link|img|iframe)\b[^>]+(?:src|href)\s*=\s*["']http:\/\/(?!localhost)/i;
  const html = withoutComments(page.text).replace(/<link\b[^>]*rel=["']?(?:canonical|alternate|profile|pingback)[^>]*>/gi, blank);
  check(!plain.test(html), 2, 'warning', area, 'The page loads something over plain HTTP.', 'Change those addresses to https.', 'pwa-security', place([file(page.url, html)], plain));

  const meta = tags(page.text, 'meta');
  const policies = [header('content-security-policy'), ...meta.filter((tag) => tag['http-equiv']?.toLowerCase() === 'content-security-policy').map((tag) => (tag.content || '').replace(/&#0?39;|&apos;/g, "'"))].flatMap((text) => text.split(',')).filter((text) => text.trim());
  if (check(policies.length, 2, 'warning', area, header('content-security-policy-report-only') ? 'The Content Security Policy only reports, it stops nothing.' : 'There is no Content Security Policy.', header('content-security-policy-report-only') ? 'Read the reports, then send the same rules as Content-Security-Policy.' : 'Start with Content-Security-Policy-Report-Only and read the reports first.', 'pwa-security')) {
    // Several policies all apply, so one strict one is enough.
    const weak = policies.map((policy) => {
      const rules = Object.fromEntries(policy.split(';').map((rule) => rule.trim().toLowerCase().split(/\s+/)).filter(([name]) => name).reverse().map(([name, ...values]) => [name, values]));
      const scripts = rules['script-src'] || rules['default-src'];
      if (!scripts) return 'does not limit scripts';
      if (scripts.includes("'strict-dynamic'")) return '';
      if (scripts.includes("'unsafe-inline'") && !scripts.some((value) => /^'(nonce|sha\d+)-/.test(value))) return 'allows every script inside the page (\'unsafe-inline\')';
      return scripts.some((value) => ['*', 'https:', 'http:', 'data:'].includes(value)) ? 'allows scripts from everywhere' : '';
    });
    check(weak.includes(''), 1, 'warning', area, `The Content Security Policy ${weak[0]}.`, 'List the script addresses in script-src, and use a nonce or a hash for scripts inside the page.', 'pwa-security');
  }
  check(header('x-content-type-options').toLowerCase().split(',')[0].trim() === 'nosniff', 1, 'warning', area, 'X-Content-Type-Options is missing.', 'Send X-Content-Type-Options: nosniff.', 'pwa-security');
  check(/^\s*(deny|sameorigin)/i.test(header('x-frame-options')) || /frame-ancestors/i.test(header('content-security-policy')), 1, 'warning', area, 'Other sites can show this one inside a frame and catch clicks.', 'Add frame-ancestors \'self\' to the Content Security Policy. Leave it out only if others should embed the app.', 'pwa-security');
  const referrer = header('referrer-policy') || meta.find((tag) => tag.name?.toLowerCase() === 'referrer')?.content || '';
  if (referrer) check(referrer.toLowerCase().split(',').at(-1).trim() !== 'unsafe-url', 1, 'warning', area, 'Other sites receive the full address of the page (Referrer-Policy: unsafe-url).', 'Send Referrer-Policy: strict-origin-when-cross-origin.', 'pwa-security');
  const others = [...new Set(tags(page.text, 'script').filter((tag) => tag.src && !tag.integrity).flatMap((tag) => { try { return [new URL(tag.src, page.url).hostname]; } catch { return []; } }).filter((host) => host && host !== url.hostname))];
  if (others.length) add('tip', area, `Scripts from ${others.slice(0, 3).join(', ')}${others.length > 3 ? ` and ${others.length - 3} more` : ''} can do everything on this page.`, 'Fine for your own CDN. Otherwise keep only what you need, and add integrity to files that never change.', 'pwa-security');
}

const visible = (html) => withoutComments(html).replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/** Opens the pages like a visitor who is not signed in. */
async function checkPrivate(page, paths, live) {
  const area = 'Private pages';
  if (!live) { add('skipped', area, 'Private pages need the real server. Check the live site too.'); return; }
  const own = new URL(page.url).origin;
  const urls = paths.map((path) => new URL(path, own));
  const unknown = await get(new URL('/pwa-skills-no-such-page', own));
  for (const url of urls) {
    const path = url.pathname + url.search;
    const first = await get(url, 'manual');
    const last = first.status >= 300 && first.status < 400 ? await get(url) : first;
    if (!last.status || last.status >= 500 || [404, 410].includes(last.status)) { add('skipped', area, `${path} could not be checked (${last.status || last.error}).`, 'Is the address right?'); continue; }
    const cache = (first.headers.get('cache-control') || '').toLowerCase();
    const shared = /public|s-maxage=[1-9]/.test(cache) || (/max-age=[1-9]/.test(cache) && !/private|no-store|no-cache/.test(cache));
    check(!shared, 5, 'warning', area, `${path} may be kept by shared caches (Cache-Control: ${cache}).`, 'Send Cache-Control: private, no-store for everything that belongs to one person.', 'pwa-security');
    // Another address alone proves nothing: /orders may only lead to /en/orders. It has to be the start page, a sign-in page or a sign-in service.
    const end = new URL(last.url);
    const host = (address) => address.hostname.replace(/^www\./, '');
    const away = end.href !== url.href && (host(end) !== host(url) || end.pathname === '/' || /(log|sign)[-_]?(in|on)\b|\bauth|\bsso\b/i.test(end.pathname));
    if ([401, 403].includes(last.status) || away || tags(last.text, 'input').some((tag) => tag.type === 'password')) { check(true, 5, '', area); add('ok', area, `${path} asks for a sign-in.`); continue; }
    const json = /json/.test(last.headers.get('content-type') || '');
    const text = json ? last.text.trim() : visible(last.text);
    if (!json && (text.length < 30 || (unknown.ok && visible(unknown.text) === text) || text === visible(page.text))) { add('skipped', area, `${path} gives everyone the same empty app, so the app itself asks for the sign-in.`, 'Check the address that sends the data too, such as --private api/orders.'); continue; }
    if (json ? text.length < 5 || /unauth|forbidden|denied|sign.?in|log.?in|session/i.test(text.slice(0, 500)) : /\b(sign|log)[\s-]?in\b/i.test(text)) { add('tip', area, `${path} opens (200), but it speaks of a sign-in. Look at it yourself.`, 'Answer with status 401, or lead to the sign-in page.', 'pwa-security'); continue; }
    check(false, 5, 'error', area, `${path} opens without a sign-in.`, 'Check the session on the server before you send the page or the data.', 'pwa-security');
  }
  add('skipped', area, 'This was a visit without an account. Look at the headers of a signed-in answer too.');
}

/** 0 to 100 from the checks that apply. An error can never hide behind a good number. */
function rate(errors) {
  const share = ({ got, of }) => Math.floor((100 * got) / of);
  const sum = [...points.values()].reduce((all, { got, of }) => ({ got: all.got + got, of: all.of + of }), { got: 0, of: 0 });
  return { total: Math.min(share(sum), errors ? 70 : 100), areas: Object.fromEntries([...points].map(([area, value]) => [area, share(value)])), notCounted: [...new Set(found.filter(({ level }) => level === 'skipped').map(({ area }) => area))].filter((area) => !points.has(area)) };
}

function print(result) {
  const names = { error: 'ERROR', warning: 'WARN ', tip: 'TIP  ', skipped: 'SKIP ', ok: 'OK   ' };
  const sorted = Object.keys(names).flatMap((level) => result.findings.filter((item) => item.level === level));
  const { total, areas, notCounted } = result.score;
  const count = (number, word) => `${number} ${word}${number === 1 ? '' : 's'}`;
  const summary = `${count(result.errors, 'error')}, ${count(result.warnings, 'warning')}, ${count(result.tips, 'tip')}`;
  const list = Object.entries(areas).map(([area, value]) => `${area} ${value}`).join(', ');
  const rest = notCounted.length ? ` Not counted: ${notCounted.join(', ')}.` : '';
  if (options.json) { console.log(JSON.stringify(result, null, 2)); return; }
  if (options.markdown) {
    console.log(`## PWA Check: ${result.target}\n\n**Score: ${total} of 100** (${list}).${rest}\n\n${summary}\n\n| | Area | Finding | Where | Fix |\n|---|---|---|---|---|`);
    const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/\s*\n\s*/g, ' ');
    for (const item of sorted) console.log(`| ${names[item.level].trim()} | ${item.area} | ${cell(item.title)} | ${cell(item.where)} | ${cell(item.fix)}${item.guide ? ` [Guide](${item.guide})` : ''} |`);
    return;
  }
  console.log(`PWA check of ${result.target}\n`);
  for (const item of sorted) console.log(`${names[item.level]} ${item.area}: ${item.title}${['where', 'fix', 'guide'].filter((key) => item[key]).map((key) => `\n      ${key[0].toUpperCase()}${key.slice(1)}: ${item[key]}`).join('')}`);
  console.log(`\nScore: ${total} of 100 (${list}).${rest}\n${summary}.`);
}

async function main() {
  if (wrong) throw new Error(wrong);
  if (!target) throw new Error('What should I check? node pwa-audit.mjs https://example.com/ or node pwa-audit.mjs ./dist');
  const live = /^https?:\/\//i.test(target);
  if (options.source && !(existsSync(options.source) && statSync(options.source).isDirectory())) throw new Error(`${options.source} is not a folder with source code.`);
  let server = null;
  let address = target;
  if (!live) {
    if (!existsSync(target) || !statSync(target).isDirectory()) throw new Error(`${target} is not a web address and not a folder.`);
    if (!existsSync(join(target, 'index.html'))) throw new Error(`${target} has no index.html. Give me the folder with the finished build, or a web address.`);
    folder = target;
    server = await serve(target);
    address = `http://127.0.0.1:${server.address().port}/`;
  }
  try {
    const page = await get(new URL(address));
    if (!page.ok) throw new Error(`${target} does not open (${page.status || page.error}).`);
    if (!/<(!doctype html|html|head|body)/i.test(page.text)) throw new Error(`${target} is not a web page.`);
    const paths = (options.private || '').split(',').map((path) => path.trim()).filter(Boolean);
    for (const path of paths) if (new URL(path, page.url).origin !== new URL(page.url).origin) throw new Error(`${path} is not a path of this site. Write it without the first slash, such as --private account,orders`);
    const source = options.source ? readFolder(options.source) : [];
    const parts = await loadParts(page);
    const app = await checkManifest(page, new URL(page.url), parts.scripts);
    checkPage(page, parts, live);
    const [worker] = await Promise.all([checkWorker(page, app, live, parts, source), checkAppleIcon(page), checkSecurity(page, live), paths.length ? checkPrivate(page, paths, live) : null]);
    // The source first: that is where a person can fix it.
    const loaded = live ? [page, ...parts.scripts, ...parts.styles].map((part) => file(part.url, code(withoutComments(part.text)))) : readFolder(target, true);
    checkCode({ files: [...source, ...loaded], whole: !live || source.length > 0, worker, page, app });
    const inFolder = (root) => copiesInFolder(root).map((copy) => ({ ...copy, where: `${join(root, copy.file).split(sep).join('/')}:${copy.line}` }));
    const online = () => [...(worker?.raw || []), ...parts.scripts.map((part) => file(part.url, part.text))].flatMap(({ name, text }) => copiesIn(text).map((copy) => ({ ...copy, where: `${name}, line ${copy.line}` })));
    checkCopies([...(options.source ? inFolder(options.source) : []), ...(live ? online() : inFolder(target))]);
    const count = (level) => found.filter((item) => item.level === level).length;
    const result = { target, checked: new Date().toISOString(), score: rate(count('error')), errors: count('error'), warnings: count('warning'), tips: count('tip'), findings: found };
    print(result);
    process.exitCode = result.errors || (options.strict && result.warnings) ? 1 : 0;
  } finally { server?.close(); server?.closeAllConnections(); }
}
main().catch((error) => { console.error(error.message); process.exitCode = 2; });
