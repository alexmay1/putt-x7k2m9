const { test, expect } = require('@playwright/test');
const { watch, assertClean, skipIntro, ready } = require('./helpers');

test('demo mode draws make lines after two taps', async ({ page }) => {
  const errors = watch(page);
  await skipIntro(page);
  await page.goto('/ar-view.html?demo=1');
  await ready(page);
  await page.getByRole('button', { name: 'Start demo' }).click();
  await page.waitForFunction(() => window.__ar && window.__ar.demo && window.__ar.demo.frame > 1);
  await page.evaluate(() => { window.__ar.demo.speed = 0; });
  await page.waitForTimeout(120);
  await page.waitForFunction(() => {
    const truth = window.__ar.demoTruthPixels();
    return truth && truth.ball && Number.isFinite(truth.ball.x) && Number.isFinite(truth.hole.x);
  });

  const points = await page.evaluate(() => {
    const truth = window.__ar.demoTruthPixels();
    return { ball: window.__ar.t2s(truth.ball), hole: window.__ar.t2s(truth.hole) };
  });
  // The ball sits low, under the live controls on a short Safari viewport. placeAt is the tap handler.
  await page.evaluate(({ ball, hole }) => {
    window.__ar.placeAt(ball);
    window.__ar.placeAt(hole);
  }, points);
  await page.waitForFunction(() => window.__ar.step === 'live' && !window.__ar.solving && window.__ar.drawnLines >= 1, null, { timeout: 45000 });
  const drawn = await page.evaluate(() => window.__ar.drawnLines);
  expect(drawn).toBeGreaterThanOrEqual(1);
  assertClean(errors);
});
