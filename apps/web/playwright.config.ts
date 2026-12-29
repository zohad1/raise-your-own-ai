import { defineConfig, devices } from '@playwright/test';

/** Chrome plays a moving picture as the camera, and a beep every second as the microphone. */
const launchOptions = {
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
  ],
};

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://localhost:4312',
    channel: 'chrome',
    trace: 'retain-on-failure',
    // Without a graphics card, the animations would take most of the time.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome', launchOptions } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome', launchOptions } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4312 --strictPort',
    port: 4312,
    reuseExistingServer: false,
  },
});
