import { expect, test } from '@playwright/test';

// The fake input is stereo: input 1 is silent and input 2 carries a recorded A♯1,
// like a bass plugged into the second input of an audio interface.

test('listens to the interface input the bass is plugged into', async ({ page }) => {
  await page.goto('/#/tuner');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  const channel = page.getByLabel('Bass is plugged into');
  await expect(channel).toBeVisible({ timeout: 10_000 });

  await channel.selectOption('input2');
  await expect(page.getByTestId('tuner-note')).toHaveText('A♯', { timeout: 10_000 });
  await expect(page.getByRole('meter', { name: 'Input level' })).not.toHaveAttribute('aria-valuenow', '0');

  await channel.selectOption('input1');
  await expect(page.getByText('Play a note to check the level.')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('tuner-note')).toHaveText('–');

  // The choice is saved on this device and used next time.
  await page.reload();
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  await expect(page.getByLabel('Bass is plugged into')).toHaveValue('input1', { timeout: 10_000 });
});
