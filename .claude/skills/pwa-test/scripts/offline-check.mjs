#!/usr/bin/env node
/*
 * Opens a site in a real browser, cuts the connection and looks at what still works. No packages.
 *   node offline-check.mjs https://example.com/ [--visit about,help/faq] [--private account,orders] [--json]
 *   node offline-check.mjs http://localhost:4173/
 * --visit: pages that people open first and need again offline. --private: pages that must never be saved.
 * All traffic goes through a small proxy in this script. Offline means: the proxy answers nobody,
 * so pages AND the service worker lose the network, as on a train.
 * Exit code: 0 all fine, 1 something failed, 2 the check could not run.
 */
import { connect, createServer } from 'node:net';
import { launch } from './chrome.mjs';

const stop = (text) => { console.error(text); process.exit(2); };
const options = { visit: '', private: '' };
let start;
for (let i = 2; i < process.argv.length; i += 1) {
  const arg = process.argv[i];
  if (!arg.startsWith('--')) { if (start) stop(`Only one site at a time, not also "${arg}".`); start = arg; } else if (arg === '--json') options.json = true;
  else if (['--visit', '--private'].includes(arg)) { i += 1; if (!process.argv[i] || process.argv[i].startsWith('--')) stop(`${arg} needs a value, such as about,help/faq`); options[arg.slice(2)] = process.argv[i]; } else stop(`I do not know "${arg}".`);
}
let home;
try { home = new URL(start); if (!/^https?:$/.test(home.protocol)) throw new Error(); } catch { stop('Which site? node offline-check.mjs https://example.com/'); }
const pages = (list) => list.split(',').map((path) => path.trim()).filter(Boolean).map((path) => { const url = new URL(path, home); if (url.origin !== home.origin) stop(`${path} is not a path of this site. Write it without the first slash, such as about,help/faq`); return url.href; });
const visits = pages(options.visit);
const secret = pages(options.private);

/** An HTTP proxy that can be switched off. Secure traffic passes through unread. */
async function startProxy() {
  const sockets = new Set();
  let online = true;
  const track = (socket) => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); socket.on('error', () => socket.destroy()); };
  const server = createServer((client) => {
    track(client);
    if (!online) { client.destroy(); return; }
    let head = Buffer.alloc(0);
    const read = (data) => {
      head = Buffer.concat([head, data]);
      const end = head.indexOf('\r\n\r\n');
      if (end < 0) { if (head.length > 65536) client.destroy(); return; }
      client.off('data', read);
      client.pause();
      const lines = head.subarray(0, end).toString('latin1').split('\r\n');
      const [method, target] = lines[0].split(' ');
      let url;
      try { url = new URL(method === 'CONNECT' ? `https://${target}` : target); } catch { client.destroy(); return; }
      const port = Number(url.port) || (method === 'CONNECT' ? 443 : 80);
      const remote = connect({ host: url.hostname.replace(/^\[|\]$/g, ''), port }, () => {
        if (method === 'CONNECT') { client.write('HTTP/1.1 200 OK\r\n\r\n'); remote.write(head.subarray(end + 4)); } else {
          const kept = lines.slice(1).filter((line) => !/^(proxy-)?connection:/i.test(line));
          remote.write(`${method} ${url.pathname}${url.search} HTTP/1.1\r\n${kept.join('\r\n')}\r\nConnection: close\r\n\r\n`, 'latin1');
          remote.write(head.subarray(end + 4));
        }
        client.pipe(remote); remote.pipe(client);
      });
      track(remote);
      remote.on('close', () => client.destroy());
      client.on('close', () => remote.destroy());
    };
    client.on('data', read);
  });
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  return { port: server.address().port, cut() { online = false; sockets.forEach((socket) => socket.destroy()); }, close() { sockets.forEach((socket) => socket.destroy()); server.close(); } };
}

/** ok: true, false, or null for a note that a person has to judge */
const results = [];
const note = (name, ok, text) => results.push({ name, ok, text });
const look = `(() => ({ url: location.href, title: document.title, text: (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 300), controlled: Boolean(navigator.serviceWorker?.controller), status: performance.getEntriesByType('navigation')[0]?.responseStatus || 0, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).length, errorPage: location.protocol === 'chrome-error:' }))()`;
/** Every page that the site has saved on the device, with the rule that the server gave for it. */
const inCaches = `(async () => { const all = []; if (!self.caches) return all; for (const name of await caches.keys()) { const cache = await caches.open(name); for (const request of await cache.keys()) { const answer = await cache.match(request, { ignoreVary: true }); all.push({ name, url: request.url, rule: answer?.headers.get('cache-control') || '' }); } } return all; })()`;
const pathOf = (url) => { const { pathname, search } = new URL(url); return pathname + search; };
const proxy = await startProxy();
let browser;
try {
  browser = await launch([`--proxy-server=127.0.0.1:${proxy.port}`, '--proxy-bypass-list=<-loopback>', '--disable-quic']);
  const page = await browser.page();
  const open = async (url) => { const error = await page.goto(url); return error ? { errorPage: true, error } : page.run(look); };
  const before = await open(home.href);
  if (before.error) throw new Error(`${home.href} did not open: ${before.error}`);
  if (before.status >= 400) throw new Error(`${home.href} answers with an error (${before.status}).`);
  const worker = await page.run(`navigator.serviceWorker ? Promise.race([navigator.serviceWorker.ready.then((r) => ({ scope: r.scope, script: r.active.scriptURL })), new Promise((ok) => setTimeout(() => ok(null), 12000))]) : null`);
  note('Service worker', Boolean(worker), worker ? `${worker.script} looks after ${worker.scope}` : 'No service worker took charge of this page within 12 seconds.');
  const { installabilityErrors } = await page.call('Page.getInstallabilityErrors');
  const problems = installabilityErrors.filter(({ errorId }) => errorId !== 'in-incognito');
  note('Installable in Chrome', !problems.length, problems.length ? problems.map(({ errorId }) => errorId).join(', ') : 'The browser reports no problem.');
  if (worker) {
    const online = new Map();
    for (const url of new Set([home.href, ...visits, ...secret])) {
      const now = await open(url);
      if (now.error) throw new Error(`${url} did not open: ${now.error}`);
      online.set(url, now);
      await page.run('new Promise((ok) => setTimeout(ok, 700))');
    }
    for (const url of secret) {
      const saved = (await page.run(inCaches)).filter((item) => item.url === url || item.url.startsWith(`${url.replace(/\/$/, '')}/`));
      const { status } = online.get(url);
      if ([404, 410].includes(status)) note(`Private: ${pathOf(url)}`, false, `This page does not exist (${status}). Name one that does.`);
      else note(`Private: ${pathOf(url)}`, !saved.length, saved.length ? `${pathOf(saved[0].url)} was saved in the cache "${saved[0].name}". The next person on this device could see it.` : 'Nothing of it was saved. This was a visit without an account: sign in and look again by hand.');
    }
    const marked = (await page.run(inCaches)).filter(({ url, rule }) => new URL(url).origin === home.origin && /private|no-store/i.test(rule));
    if (marked.length) note('Saved against the rule', null, `${marked.length} saved ${marked.length > 1 ? 'answers were' : 'answer was'} marked "private" or "no-store" by the server, such as ${pathOf(marked[0].url)} in the cache "${marked[0].name}". Fine only when everyone gets the same.`);
    proxy.cut();
    await page.call('Network.enable');
    await page.call('Network.setCacheDisabled', { cacheDisabled: false });
    const strange = await open(new URL(`never-visited-${Date.now()}`, worker.scope).href);
    for (const url of new Set([home.href, ...visits])) {
      const was = online.get(url);
      const name = `Offline: ${pathOf(url)}`;
      if (was.status >= 400) { note(name, false, `The site itself answers with an error here (${was.status}), also with a connection. Name a page that exists.`); continue; }
      const now = await open(url);
      const opens = !now.errorPage && now.controlled && now.text.length > 0;
      // The page that unknown addresses get is not the page that was asked for.
      const other = opens && !strange.errorPage && now.text === strange.text && now.title === strange.title && was.text !== now.text && was.title !== now.title;
      // An app that needs a connection may open with its offline page. A page that people need offline may not.
      if (other && url === home.href && !visits.includes(url)) { note(name, true, `Opens with the offline page "${now.title}". Fine for an app that needs a connection.`); continue; }
      note(name, opens && !other, other ? `Shows "${now.title}" instead of "${was.title}". The page was not saved.` : opens ? `Opens as "${now.title}"${now.broken ? `, but ${now.broken} picture${now.broken > 1 ? 's are' : ' is'} missing` : ''}.` : 'Shows the browser\'s error page or nothing.');
    }
    const own = !strange.errorPage && strange.text.length > 0;
    note('Offline: a page never visited', own, own ? `Shows "${strange.title}": ${strange.text.slice(0, 80)}` : 'Shows the browser\'s error page. Add an offline page.');
    if (own && strange.text === before.text) note('Offline page says so', false, 'An unknown address shows the start page, so people cannot tell that they are offline.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
} finally {
  proxy.close();
  if (browser) await browser.close();
}
if (process.exitCode !== 2) {
  const bad = results.filter(({ ok }) => ok === false).length;
  if (options.json) console.log(JSON.stringify({ url: home.href, ok: !bad, results }, null, 2));
  else {
    for (const { name, ok, text } of results) console.log(`${ok === null ? 'NOTE' : ok ? 'PASS' : 'FAIL'}  ${name}\n      ${text}`);
    console.log(bad ? `\n${bad} of ${results.length} checks failed.` : `\nAll ${results.length} checks passed.`);
  }
  process.exitCode = bad ? 1 : 0;
}
