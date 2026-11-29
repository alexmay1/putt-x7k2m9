const { expect } = require('@playwright/test');

function watch(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('dialog', (dialog) => dialog.dismiss());
  return errors;
}

function assertClean(errors) {
  const bad = errors.filter((line) => !/favicon\.ico/i.test(line));
  expect(bad, bad.join('\n')).toEqual([]);
}

async function skipIntro(page) {
  await page.addInitScript(() => {
    try { localStorage.setItem('puttguide.onboarded', '1'); } catch (e) {}
  });
}

async function ready(page) {
  await page.waitForSelector('.tabbar a', { timeout: 15000 });
}

module.exports = { watch, assertClean, skipIntro, ready };
