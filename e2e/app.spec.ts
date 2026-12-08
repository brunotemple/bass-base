import { expect, test } from '@playwright/test';

test('home shows today’s setlist and the four skills', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today');
  const skills = page.getByRole('region', { name: 'Skills' });
  for (const name of ['Reading', 'Scales', 'Ear training', 'Chords']) {
    await expect(skills.getByRole('link', { name: new RegExp(`^${name} \\d+ of \\d+$`) })).toBeVisible();
  }
});

test('a reading lesson runs from intro to first answer and saves progress', async ({ page }) => {
  await page.goto('/#/lesson/reading-1');
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await expect(page.getByRole('heading', { name: 'The F clef' })).toBeVisible();
  // The staff is drawn with VexFlow as SVG.
  await expect(page.locator('.staff svg')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Question 1 of 8')).toBeVisible();

  for (let i = 0; i < 8; i++) {
    await page.getByRole('button', { name: 'G', exact: true }).click();
    await expect(page.getByRole('status')).toBeVisible();
    await page.getByRole('button', { name: i === 7 ? 'See results' : 'Next' }).click();
  }
  await expect(page.getByText(/of 8 correct/)).toBeVisible();

  const saved = await page.evaluate(() => localStorage.getItem('bass-base:progress:v1'));
  expect(JSON.parse(saved ?? '{}').lessons['reading-1'].attempts).toBe(1);
});

test('fretboard answers work in the find-it drill', async ({ page }) => {
  await page.goto('/#/practice');
  await page.getByLabel('Drill').selectOption('read-fret');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'D string, open' }).click();
  await expect(page.getByRole('status')).toBeVisible();
  await expect(page.getByText(/Score \d+ \/ 1/)).toBeVisible();
});

test('answering scrolls the feedback just into view, not to the middle', async ({ page }) => {
  await page.goto('/#/lesson/reading-4');
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Question 1 of 8')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'G', exact: true }).click();

  // The feedback opens below the fold; the page moves only until it is in view (Next keeps focus),
  // so it ends near the bottom of the screen instead of being centred.
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
  await expect(async () => {
    const { bottom, viewport } = await page
      .getByRole('status')
      .evaluate((el) => ({ bottom: el.getBoundingClientRect().bottom, viewport: window.innerHeight }));
    expect(bottom).toBeLessThanOrEqual(viewport);
    // Room for the scroll margin (the tab bar on phones), not half a screen.
    expect(viewport - bottom).toBeLessThan(110);
  }).toPass();
});

test('scale explorer shows the scale notes', async ({ page }) => {
  await page.goto('/#/explore');
  await page.getByLabel('Root').selectOption({ label: 'F' });
  await expect(page.getByText('F G A B♭ C D E', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Whole neck' }).click();
  await expect(page.locator('.fb-marker').first()).toBeVisible();
});

test('page never scrolls sideways', async ({ page }) => {
  for (const path of [
    '/',
    '/#/calendar',
    '/#/learn/reading',
    '/#/practice',
    '/#/explore',
    '/#/lesson/scales-1',
  ]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('a rhythm lesson counts in, follows the line and grades it', async ({ page }) => {
  await page.goto('/#/lesson/rhythm-1');
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Beats and bars' })).toBeVisible();
  await expect(page.locator('.staff svg')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Question 1 of 5')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tap here or press Space' })).toBeDisabled();

  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('.rhythm__count')).toHaveText('1', { timeout: 5_000 });
  await expect(page.getByRole('button', { name: 'Tap here or press Space' })).toBeEnabled();
  // Without any taps, every note is missed: 4 count-in beats and 8 line beats at 70 bpm take about 10 s.
  await expect(page.getByRole('status')).toContainText(/^Not quite0 of \d+ notes on time/, {
    timeout: 20_000,
  });
});

test('the sign-in SDK loads only when someone reaches for sign-in', async ({ page }) => {
  const firebaseChunks: string[] = [];
  page.on('request', (request) => {
    if (/\/assets\/firebase-[^/]*\.js$/.test(request.url())) firebaseChunks.push(request.url());
  });
  await page.goto('/');
  const signIn = page.getByRole('button', { name: 'Sign in' });
  await expect(signIn).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(firebaseChunks).toEqual([]);
  await signIn.focus();
  await expect.poll(() => firebaseChunks.length).toBeGreaterThan(0);
});

test('a 5-string bass chosen on the Tuner page adds its string to neck drills', async ({ page }) => {
  await page.goto('/#/tuner');
  await page.getByLabel('Bass you’re playing').selectOption('five-low-b');
  await expect(page.getByText(/Open strings: B \(B0\)/).first()).toBeVisible();

  await page.goto('/#/practice');
  await page.getByLabel('Drill').selectOption('read-fret');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Playing on: 5-string (B E A D G).')).toBeVisible();
  await expect(page.getByRole('button', { name: 'B string, open' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'G string, fret 12' })).toBeVisible();

  // The choice is remembered on this device.
  await page.goto('/#/tuner');
  await page.reload();
  await expect(page.getByLabel('Bass you’re playing')).toHaveValue('five-low-b');
});

test('the 22-fret neck shows up to the last fret', async ({ page }) => {
  await page.goto('/#/practice');
  await page.getByLabel('Drill').selectOption('read-fret');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: 'G string, fret 22' })).toBeAttached();
});

test('chord lessons add the high C string steps only on that bass', async ({ page }) => {
  await page.goto('/#/lesson/chords-2');
  await expect(page.getByText(/^5 steps/)).toBeVisible();

  await page.goto('/#/tuner');
  await page.getByLabel('Bass you’re playing').selectOption('five-high-c');
  await page.goto('/#/lesson/chords-2');
  await expect(page.getByText(/^6 steps/)).toBeVisible();

  // Chord shape drills on that bass can use the C string.
  await page.goto('/#/practice');
  await page.getByLabel('Drill').selectOption('chord-shape');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Playing on: 5-string, high C (E A D G C).')).toBeVisible();
  await expect(page.getByRole('button', { name: 'C string, fret 22' })).toBeAttached();
});

test('the calendar shows a session and saves ticks', async ({ page }) => {
  // Monday 30 November 2026: session 1 of the default Monday-to-Friday week.
  await page.clock.setFixedTime(new Date('2026-11-30T10:00:00'));
  await page.goto('/#/calendar');
  await expect(page.getByRole('heading', { name: 'Practice calendar' })).toBeVisible();
  await expect(page.getByText('Session 1 of 5 · 30 min · 0 of 4 blocks done')).toBeVisible();
  for (const name of ['Warm-up', 'Reading', 'Ear training', 'Scales']) {
    await page.getByRole('checkbox', { name: new RegExp(`^Done: ${name},`) }).check();
  }
  await expect(page.getByRole('button', { name: /(November 30|30 November), today: done$/ })).toBeVisible();

  // Tuesday is a chords day, and the future can't be ticked yet.
  await page.getByRole('button', { name: 'Next month' }).click();
  await page.getByRole('button', { name: /^Tuesday,? (December 1|1 December):/ }).click();
  await expect(page.getByRole('heading', { name: /Chords/ })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /^Done: Chords,/ })).toBeDisabled();

  const saved = await page.evaluate(() => localStorage.getItem('bass-base:progress:v1'));
  const routine = JSON.parse(saved ?? '{}').routine['2026-11-30'];
  expect(routine.blocks.scales.value).toBe(true);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await expect(page.getByText('4 of 4 blocks done')).toBeVisible();
});
