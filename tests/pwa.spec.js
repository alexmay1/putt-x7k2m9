const { test, expect } = require('@playwright/test');
const { watch, assertClean, skipIntro, ready } = require('./helpers');

test('manifest, apple tags, and service worker', async ({ page }) => {
  const errors = watch(page);
  await skipIntro(page);
  await page.goto('/index.html');
  await ready(page);

  const capable = await page.locator('meta[name="apple-mobile-web-app-capable"]').getAttribute('content');
  expect(capable).toBe('yes');
  const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect(touch).toContain('apple-touch-icon');

  const manifest = await page.evaluate(async () => {
    const href = document.querySelector('link[rel="manifest"]').href;
    const res = await fetch(href);
    return { ok: res.ok, json: await res.json() };
  });
  expect(manifest.ok).toBe(true);
  expect(manifest.json.name).toBe('PuttGuide');
  expect(manifest.json.display).toBe('standalone');
  expect(manifest.json.theme_color).toBe('#0c100e');
  expect(manifest.json.background_color).toBe('#0c100e');
  expect(manifest.json.icons.length).toBeGreaterThan(0);

  const iconStatus = await page.evaluate(async (icons) => {
    const out = [];
    for (const icon of icons) {
      const res = await fetch(icon.src);
      out.push(res.status);
    }
    const apple = await fetch(new URL('icons/apple-touch-icon.png', location.href));
    out.push(apple.status);
    return out;
  }, manifest.json.icons);
  for (const status of iconStatus) expect(status).toBe(200);

  await page.waitForFunction(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return !!(reg && reg.active && reg.active.state === 'activated');
  }, null, { timeout: 15000 });

  assertClean(errors);
});
