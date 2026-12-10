import { expect, test } from '@playwright/test';

// The fake microphone plays a recorded A♯1 (A string, fret 1) on a loop.

test('tuner hears the bass note from the microphone', async ({ page }) => {
  await page.goto('/#/tuner');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  await expect(page.getByTestId('tuner-note')).toHaveText('A♯', { timeout: 10_000 });
  await expect(page.getByLabel('Hearing A♯1')).toBeVisible();
});

test('the bass can be heard back while the app listens', async ({ page }) => {
  await page.goto('/#/tuner');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  const hear = page.getByRole('button', { name: 'Hear my bass' });
  await hear.click();
  await expect(hear).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Use headphones/)).toBeVisible();
  // Playing it back must not get in the way of hearing the note.
  await expect(page.getByTestId('tuner-note')).toHaveText('A♯', { timeout: 10_000 });
  await page.screenshot({ path: '/tmp/sim/tuner-hear.png' });
  const saved = await page.evaluate(() => localStorage.getItem('bass-base:progress:v1'));
  expect(JSON.parse(saved ?? '{}').settings.hearInput).toBe(true);
});

test('a played note answers a reading drill', async ({ page }) => {
  await page.goto('/#/practice');
  await page.getByLabel('Drill').selectOption('read-fret');
  await page.getByRole('radio', { name: 'Playing my bass' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Play this note on your bass.')).toBeVisible();
  // Whatever note was asked, hearing A♯1 must produce a verdict.
  await expect(page.getByRole('status')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Score \d \/ 1/)).toBeVisible();
});

test('a rhythm drill times attacks from the microphone', async ({ page }) => {
  await page.goto('/#/practice');
  await page.getByLabel('Drill').selectOption('rhythm');
  await page.getByRole('radio', { name: 'Playing my bass' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Play this rhythm on the open D string')).toBeVisible();
  const start = page.getByRole('button', { name: 'Start', exact: true });
  await expect(start).toBeEnabled({ timeout: 10_000 });
  await start.click();
  // The looped recording plucks every 3 s, so some attacks must be heard: either on a beat or as extras.
  await expect(page.getByRole('status')).toContainText(/[1-9]\d* of \d+ notes on time|extra note/, {
    timeout: 20_000,
  });
});

test('a reading lesson hears the note on the neck instead of asking for a tap', async ({ page }) => {
  await page.goto('/#/lesson/reading-4');
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  for (let i = 0; i < 8; i++) {
    await page.getByRole('button', { name: 'E', exact: true }).click();
    await page.getByRole('button', { name: i === 7 ? 'See results' : 'Next' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Play them on your bass' })).toBeVisible();
  await expect(page.getByText('Play this note on your bass.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'D string, open' })).toHaveCount(0);
  const panelTop = await page
    .locator('.mic-panel')
    .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  // The mic was turned on by Start lesson: hearing A♯1 must produce a verdict.
  await expect(page.getByRole('status')).toBeVisible({ timeout: 10_000 });
  // It takes the listening panel's place, so the page above it doesn't move.
  const verdictTop = await page
    .getByRole('status')
    .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  expect(Math.abs(verdictTop - panelTop)).toBeLessThan(2);
});

test('a scale lesson listens for the scale on the bass', async ({ page }) => {
  await page.goto('/#/lesson/scales-1');
  await page.getByRole('button', { name: 'Start lesson' }).click();
  while (await page.getByRole('button', { name: 'Continue' }).isVisible()) {
    await page.getByRole('button', { name: 'Continue' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Play the major scale' })).toBeVisible();
  await expect(page.getByText(/on your bass, starting on the root/)).toBeVisible();
  await expect(page.getByText('Listening', { exact: true })).toBeVisible({ timeout: 10_000 });
});
