const { test } = require('@playwright/test');
const { watch, assertClean, skipIntro, ready } = require('./helpers');

const PAGES = [
  '/',
  '/index.html',
  '/green-sim.html',
  '/green-sim.html?green=preset',
  '/ar-view.html',
  '/ar-view.html?demo=1',
  '/ar-view.html?mode=indoor',
  '/capture-mobile.html'
];

for (const path of PAGES) {
  test(path + ' loads with no console errors', async ({ page }) => {
    const errors = watch(page);
    await skipIntro(page);
    await page.goto(path);
    await ready(page);
    const settle = path.indexOf('green-sim') >= 0 || path.indexOf('ar-view') >= 0 ? 1800 : 600;
    await page.waitForTimeout(settle);
    assertClean(errors);
  });
}
