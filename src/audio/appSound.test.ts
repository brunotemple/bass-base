import { describe, expect, it } from 'vitest';
import { AppSound, RELEASE_TAIL_MS } from './appSound';

describe('AppSound', () => {
  it('is playing until the marked end plus the release tail', () => {
    const sound = new AppSound();
    expect(sound.isPlaying(0)).toBe(false);
    sound.mark(1000);
    expect(sound.isPlaying(1000 + RELEASE_TAIL_MS - 1)).toBe(true);
    expect(sound.isPlaying(1000 + RELEASE_TAIL_MS)).toBe(false);
  });

  it('extends for overlapping sounds and never shortens', () => {
    const sound = new AppSound();
    sound.mark(5000);
    sound.mark(2000);
    expect(sound.isPlaying(5000)).toBe(true);
  });

  it('leaves only the release tail when stopped', () => {
    const sound = new AppSound();
    sound.mark(10_000);
    sound.stop(3000);
    expect(sound.isPlaying(3000 + RELEASE_TAIL_MS - 1)).toBe(true);
    expect(sound.isPlaying(3000 + RELEASE_TAIL_MS)).toBe(false);
    // Stopping when nothing plays doesn't start anything.
    const quiet = new AppSound();
    quiet.stop(3000);
    expect(quiet.isPlaying(3000)).toBe(false);
  });
});
