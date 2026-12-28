/*! pwa-skills: pwa-test/pwa.spec.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
// Playwright tests for a PWA. From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
// Run them against a production build. Most frameworks have no service worker in development.
import { test, expect } from '@playwright/test';

const VISITED = '/';               // a page that must open again without a connection
const manifestOf = async (page) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const response = await page.request.get(new URL(href, page.url()).href);
  expect(response.ok()).toBe(true);
  return { manifest: await response.json(), base: response.url() };
};
const controlled = async (page) => {
  await page.goto(VISITED);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
};

test('the manifest has what an installable app needs', async ({ page }) => {
  const { manifest } = await manifestOf(page);
  expect(manifest.id, 'set id before launch').toBeTruthy();
  expect(manifest.name || manifest.short_name).toBeTruthy();
  expect(['standalone', 'fullscreen', 'minimal-ui']).toContain(manifest.display);
  const sizes = manifest.icons.map((icon) => icon.sizes);
  expect(sizes).toContain('192x192');
  expect(sizes).toContain('512x512');
});

test('every icon and the start page load', async ({ page }) => {
  const { manifest, base } = await manifestOf(page);
  for (const address of [manifest.start_url, ...manifest.icons.map((icon) => icon.src)]) {
    expect((await page.request.get(new URL(address, base).href)).ok(), address).toBe(true);
  }
});

test('a visited page opens offline', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot take WebKit service workers offline reliably');
  await controlled(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1').first()).toBeVisible();
});

test('an unknown page shows our offline page', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot take WebKit service workers offline reliably');
  await controlled(page);
  await context.setOffline(true);
  await page.goto(`/never-visited-${Date.now()}`);
  await expect(page.getByRole('heading', { name: /offline/i })).toBeVisible();
});

test('the service worker file is never kept by the browser or a CDN', async ({ page }) => {
  await controlled(page);
  const url = await page.evaluate(() => navigator.serviceWorker.controller.scriptURL);
  const headers = (await page.request.get(url)).headers();
  expect(headers['cache-control'] || '').toMatch(/no-cache|no-store|max-age=0/);
});
