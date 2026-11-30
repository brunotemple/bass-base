import { expect, test } from '@playwright/test';

// The fake microphone loops a strummed Cmaj7 (C2 E2 B2) after 0.6 s of silence.

test('a strummed chord answers a chord shape drill', async ({ page }) => {
  // With random choices pinned to the first option, level 3 asks for Cmaj7 closed from the E string.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/#/practice');
  await page.getByLabel('Drill').selectOption('chord-shape');
  await page.getByLabel('Level').selectOption('3');
  await page.getByRole('radio', { name: 'Playing my bass' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(
    page.getByText('Play Cmaj7 as a closed voicing, starting on the E string, fret 8.'),
  ).toBeVisible();
  await expect(page.getByRole('radio', { name: 'The whole chord' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('Correct')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Clean!|Got it on strum/)).toBeVisible();
});
