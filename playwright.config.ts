import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const MIC_FIXTURE = fileURLToPath(new URL('./e2e/fixtures/bass-a-sharp-1.wav', import.meta.url));
// The same note as a two-input audio interface would send it: silence on input 1, bass on input 2.
// Cmaj7 strummed (C2 E2 B2, the closed shape), mixed from the app's bass samples, after 0.6 s of silence.
const CHORD_FIXTURE = fileURLToPath(new URL('./e2e/fixtures/bass-cmaj7-chord.wav', import.meta.url));
const INTERFACE_FIXTURE = fileURLToPath(new URL('./e2e/fixtures/bass-a-sharp-1-input2.wav', import.meta.url));

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
  },
  projects: [
    { name: 'desktop', testIgnore: /(mic|interface|chord)\.spec/, use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', testIgnore: /(mic|interface|chord)\.spec/, use: { ...devices['Pixel 7'] } },
    {
      // Chromium's fake microphone loops a recorded bass note (A♯1, A string fret 1).
      name: 'mic',
      testMatch: /mic\.spec/,
      use: {
        ...devices['Desktop Chrome'],
        permissions: ['microphone'],
        launchOptions: {
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
            `--use-file-for-fake-audio-capture=${MIC_FIXTURE}`,
          ],
        },
      },
    },
    {
      name: 'chord',
      testMatch: /chord\.spec/,
      use: {
        ...devices['Desktop Chrome'],
        permissions: ['microphone'],
        launchOptions: {
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
            `--use-file-for-fake-audio-capture=${CHORD_FIXTURE}`,
          ],
        },
      },
    },
    {
      name: 'interface',
      testMatch: /interface\.spec/,
      use: {
        ...devices['Desktop Chrome'],
        permissions: ['microphone'],
        launchOptions: {
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
            `--use-file-for-fake-audio-capture=${INTERFACE_FIXTURE}`,
          ],
        },
      },
    },
  ],
  webServer: {
    command: 'pnpm build && pnpm exec vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
