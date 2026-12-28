#!/usr/bin/env node
/*
 * Makes every icon a PWA needs from one logo, with the Chrome or Edge on this computer. No packages.
 *   node make-icons.mjs logo.svg --background "#1d4ed8" [--out public/icons] [--padding 10]
 * SVG gives the sharpest result. PNG, WebP and JPEG work too: 512 pixels or more.
 */
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { launch } from './chrome.mjs';

const TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
const args = process.argv.slice(2);
const options = {};
let logo;
for (let i = 0; i < args.length; i += 1) { if (args[i].startsWith('--')) { options[args[i].slice(2)] = args[i + 1]; i += 1; } else logo ??= args[i]; }
const stop = (text) => { console.error(text); process.exit(1); };
if (!logo) stop('Which logo? node make-icons.mjs logo.svg --background "#1d4ed8" --out public/icons');
if (!existsSync(logo)) stop(`There is no file ${logo}.`);
const type = TYPES[extname(logo).toLowerCase()];
if (!type) stop('Use an SVG, PNG, WebP or JPEG file.');
const background = options.background || '#ffffff';
if (!/^#[0-9a-f]{6}$/i.test(background)) stop('Write the background as a six-digit color, such as "#1d4ed8".');
const padding = Number(options.padding ?? 10);
if (!(padding >= 0 && padding <= 40)) stop('--padding is a percentage from 0 to 40.');
const out = options.out || 'icons';
mkdirSync(out, { recursive: true });

// The maskable safe zone is a circle of 80% of the width. A square logo fits inside it at 56%.
const files = [
  { name: 'icon-192.png', size: 192, logo: 100 - 2 * padding, transparent: true },
  { name: 'icon-512.png', size: 512, logo: 100 - 2 * padding, transparent: true },
  { name: 'maskable-192.png', size: 192, logo: 56 },
  { name: 'maskable-512.png', size: 512, logo: 56 },
  { name: 'apple-touch-icon.png', size: 180, logo: 72 },
  { name: 'favicon-32.png', size: 32, logo: 100, transparent: true },
];
const source = `data:${type};base64,${readFileSync(logo).toString('base64')}`;
const browser = await launch();
try {
  const page = await browser.page({ width: 512, height: 512 });
  await page.run(`document.documentElement.innerHTML = '<head><style>*{margin:0}body{display:grid;place-items:center;overflow:hidden}img{object-fit:contain}</style></head><body><img></body>'`);
  const size = await page.run(`(async () => { const i = document.querySelector('img'); i.src = ${JSON.stringify(source)}; try { await i.decode(); } catch { return null; } return [i.naturalWidth, i.naturalHeight]; })()`);
  if (!size) stop('The browser cannot read this picture.');
  if (type !== 'image/svg+xml' && Math.max(...size) < 512) console.warn(`The logo is only ${size.join(' x ')} pixels, so large icons will look soft.`);
  for (const file of files) {
    await page.run(`(() => { const s = ${file.size}, b = document.body.style, i = document.querySelector('img').style; b.width = b.height = s + 'px'; b.background = ${JSON.stringify(file.transparent ? 'transparent' : background)}; i.width = i.height = (s * ${file.logo} / 100) + 'px'; return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(1)))); })()`);
    writeFileSync(join(out, file.name), await page.picture({ transparent: Boolean(file.transparent), clip: { x: 0, y: 0, width: file.size, height: file.size, scale: 1 } }));
    console.log(`${join(out, file.name)}  ${file.size} x ${file.size}`);
  }
} finally { await browser.close(); }
console.log('Look at the pictures before you use them, above all the maskable ones.');
