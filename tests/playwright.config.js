const { defineConfig, devices } = require('@playwright/test');

const iphone = devices['iPhone 15 Pro'];

module.exports = defineConfig({
  testDir: '.',
  testMatch: '*.spec.js',
  timeout: 60000,
  expect: { timeout: 20000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'off',
    video: 'off'
  },
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1',
    cwd: '..',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: true,
    timeout: 15000
  },
  projects: [
    {
      name: 'webkit-iphone',
      use: { ...iphone }
    },
    {
      name: 'chromium-mobile',
      use: {
        ...iphone,
        browserName: 'chromium',
        launchOptions: {
          args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
        }
      }
    }
  ]
});
