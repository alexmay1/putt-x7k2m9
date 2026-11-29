const { test, expect } = require('@playwright/test');

test('three cards, then it stays dismissed', async ({ page }) => {
  await page.goto('/index.html');
  await page.evaluate(() => localStorage.removeItem('puttguide.onboarded'));
  await page.reload();
  await expect(page.locator('#onboarding')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Aim from a scan' })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'You tap. It does not see the green.' })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Check the scan, then aim' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start putting' })).toBeVisible();
  await page.getByRole('button', { name: 'Start putting' }).click();
  await expect(page.locator('#onboarding')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#onboarding')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'See the line.' })).toBeVisible();
});

test('swipe advances a card', async ({ page }) => {
  await page.goto('/index.html');
  await page.evaluate(() => localStorage.removeItem('puttguide.onboarded'));
  await page.reload();
  const box = await page.locator('#onboard-viewport').boundingBox();
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.5, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByRole('heading', { name: 'You tap. It does not see the green.' })).toBeVisible();
});
