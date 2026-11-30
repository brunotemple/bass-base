/**
 * When the app's own sound may still be ringing, on the performance.now() clock.
 *
 * Playback (bass.ts, metronome.ts) marks it; the microphone is given it and
 * ignores input until then, so the app's notes never count as answers. The
 * metronome's clicks don't mark it: the onset detector filters them out.
 */

/** How long a released sampler note keeps ringing. */
export const RELEASE_TAIL_MS = 800;

export class AppSound {
  private until = 0;

  /** The app plays until `untilMs`, then rings for the release tail. Extends, never shortens. */
  mark(untilMs: number): void {
    this.until = Math.max(this.until, untilMs + RELEASE_TAIL_MS);
  }

  /** Playback was stopped at `now`: only the release tail can still ring. */
  stop(now: number): void {
    this.until = Math.min(this.until, now + RELEASE_TAIL_MS);
  }

  isPlaying(now: number): boolean {
    return now < this.until;
  }
}

/** The app's one sound output, shared by playback and the microphone. */
export const appSound = new AppSound();
