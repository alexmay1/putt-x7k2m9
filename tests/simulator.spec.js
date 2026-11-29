const { test, expect } = require('@playwright/test');
const { watch, assertClean, skipIntro, ready } = require('./helpers');

test('placing ball and hole draws three make lines into the cup', async ({ page }) => {
  const errors = watch(page);
  await skipIntro(page);
  await page.goto('/green-sim.html?green=slope-lr');
  await ready(page);

  const canvas = page.locator('#green-canvas');
  const box = await canvas.boundingBox();
  await page.locator('#place-hole-btn').click();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.32);
  await page.locator('#place-ball-btn').click();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.72);

  await page.waitForFunction(() => {
    const sim = window.__sim;
    if (!sim || !sim.paceSols) return false;
    return [25, 50, 80].every((power) => {
      const sol = sim.paceSols[power];
      if (!sol || sol.missed || !sol.sinkPath || sol.sinkPath.length < 2) return false;
      const hole = sim.hole;
      const end = sol.sinkPath[sol.sinkPath.length - 1];
      const prev = sol.sinkPath[sol.sinkPath.length - 2];
      const endD = Math.hypot(end.x - hole.x, end.z - hole.z);
      const prevD = Math.hypot(prev.x - hole.x, prev.z - hole.z);
      return endD < 0.021 && prevD < 0.25;
    });
  }, null, { timeout: 30000 });

  const legend = page.locator('#line-legend');
  await expect(legend).toContainText('Soft');
  await expect(legend).toContainText('Medium');
  await expect(legend).toContainText('Hard');
  await expect(page.locator('#distance-value')).not.toHaveText('—');

  const different = await page.evaluate(() => {
    const sim = window.__sim;
    const sol = sim.paceSols[50];
    const mid = sol.sinkPath[Math.floor(sol.sinkPath.length / 2)];
    const screen = sim.worldToScreen(mid);
    const canvas = sim.canvas;
    const dpr = canvas.width / canvas.clientWidth;
    const ctx = canvas.getContext('2d');
    const sample = (x, y) => {
      const px = Math.max(0, Math.min(canvas.width - 1, Math.round(x)));
      const py = Math.max(0, Math.min(canvas.height - 1, Math.round(y)));
      const data = ctx.getImageData(px, py, 1, 1).data;
      return [data[0], data[1], data[2]];
    };
    const corner = sample(8 * dpr, 8 * dpr);
    let best = 0;
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const rgb = sample(screen.x * dpr + dx, screen.y * dpr + dy);
        const diff = Math.abs(rgb[0] - corner[0]) + Math.abs(rgb[1] - corner[1]) + Math.abs(rgb[2] - corner[2]);
        if (diff > best) best = diff;
      }
    }
    return best;
  });
  expect(different).toBeGreaterThan(40);
  assertClean(errors);
});
