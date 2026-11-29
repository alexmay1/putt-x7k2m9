const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { skipIntro, ready } = require('./helpers');

const OUT = '/opt/cursor/artifacts';

test.beforeAll(() => {
  fs.mkdirSync(OUT, { recursive: true });
});

test('capture the main screens', async ({ page, browserName }) => {
  test.skip(browserName !== 'webkit', 'one set of screenshots');
  test.setTimeout(120000);

  await page.addInitScript(() => {
    try { localStorage.removeItem('puttguide.onboarded'); } catch (e) {}
  });
  await page.goto('/index.html');
  await expect(page.locator('#onboarding')).toBeVisible();
  await page.screenshot({ path: OUT + '/onboarding.png' });

  await page.evaluate(() => {
    localStorage.setItem('puttguide.onboarded', '1');
    const el = document.getElementById('onboarding');
    if (el) el.remove();
    document.documentElement.classList.remove('needs-onboarding');
  });
  await page.screenshot({ path: OUT + '/home.png' });

  await skipIntro(page);
  await page.goto('/green-sim.html');
  await ready(page);
  await page.waitForFunction(() => {
    const sim = window.__sim;
    return sim && sim.paceSols && [25, 50, 80].every((power) => sim.paceSols[power] && sim.paceSols[power].missed === false);
  }, null, { timeout: 45000 });
  await page.screenshot({ path: OUT + '/simulator.png' });

  await page.goto('/ar-view.html');
  await ready(page);
  await page.screenshot({ path: OUT + '/ar-setup.png' });

  await page.goto('/ar-view.html?demo=1');
  await ready(page);
  await page.getByRole('button', { name: 'Start demo' }).click();
  await page.waitForFunction(() => window.__ar && window.__ar.demo && window.__ar.demo.frame > 1);
  await page.evaluate(() => { window.__ar.demo.speed = 0; });
  await page.waitForTimeout(150);
  const points = await page.evaluate(() => {
    const truth = window.__ar.demoTruthPixels();
    return { ball: window.__ar.t2s(truth.ball), hole: window.__ar.t2s(truth.hole) };
  });
  await page.evaluate(({ ball, hole }) => {
    window.__ar.placeAt(ball);
    window.__ar.placeAt(hole);
  }, points);
  await page.waitForFunction(() => !window.__ar.solving && window.__ar.drawnLines >= 1, null, { timeout: 45000 });
  await page.waitForTimeout(350);
  await page.evaluate(() => {
    const toast = document.getElementById('toast');
    if (toast) toast.style.display = 'none';
  });
  await page.screenshot({ path: OUT + '/ar-demo.png' });

  await page.goto('/capture-mobile.html');
  await ready(page);
  await page.screenshot({ path: OUT + '/scan-empty.png' });
  await page.locator('#file-input').setInputFiles(require('path').join(__dirname, '..', 'samples', 'good-slope.ply'));
  await expect(page.locator('#result-status')).toContainText('Good scan', { timeout: 20000 });
  await page.evaluate(() => {
    const el = document.getElementById('result-status');
    const tab = document.querySelector('.tabbar').getBoundingClientRect().height;
    const extra = el.getBoundingClientRect().bottom - (window.innerHeight - tab - 16);
    if (extra > 0) window.scrollBy(0, extra + 28);
  });
  await page.screenshot({ path: OUT + '/scan-good.png' });
});
