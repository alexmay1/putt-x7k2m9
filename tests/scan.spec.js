const { test, expect } = require('@playwright/test');
const path = require('path');
const { watch, assertClean, skipIntro, ready } = require('./helpers');

function roomPly() {
  const lines = ['ply', 'format ascii 1.0', 'element vertex 1500', 'property float x', 'property float y', 'property float z', 'end_header'];
  for (let i = 0; i < 30; i++) {
    for (let j = 0; j < 40; j++) lines.push((i * 0.15).toFixed(3) + ' 0.000 ' + (j * 0.15).toFixed(3));
  }
  for (let i = 0; i < 30; i++) {
    for (let k = 0; k < 10; k++) lines.push((i * 0.15).toFixed(3) + ' ' + ((k + 1) * 0.2).toFixed(3) + ' 0.000');
  }
  return lines.join('\n');
}

test('sample green is accepted and a room scan is rejected', async ({ page }) => {
  const errors = watch(page);
  await skipIntro(page);
  await page.goto('/capture-mobile.html');
  await ready(page);

  await page.locator('#file-input').setInputFiles(path.join(__dirname, '..', 'samples', 'good-slope.ply'));
  await expect(page.locator('#result-status')).toContainText('Good scan', { timeout: 20000 });
  await expect(page.locator('#result-status')).toHaveClass(/status-good/);

  await page.locator('#retry-btn').click();
  await page.locator('#file-input').setInputFiles({
    name: 'room.ply',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(roomPly())
  });
  await expect(page.locator('#result-status')).toContainText('Not a green', { timeout: 20000 });
  await expect(page.locator('#result-status')).toHaveClass(/status-bad/);
  assertClean(errors);
});
