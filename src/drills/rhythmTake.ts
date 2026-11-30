import type { PlayAlong, PlayAlongOptions } from '../audio/metronome';
import { pitchDuring, type TimedPitch } from '../audio/pitch';
import type { RhythmAttempt } from './judge';

/**
 * Recording a rhythm take: what the learner tapped or played while the
 * metronome counted in and clicked through a line.
 *
 * `TakeRecorder` collects raw attacks (and, from the mic, pitch readings) on
 * the performance.now() clock, from whichever source feeds it: the tap pad and
 * Space bar, or mic onsets. `toAttempt` turns a take into what `gradeRhythm`
 * grades; calibration passes the take to `estimateLatency` instead. The
 * play-along is passed in, so tests drive a take with a fake clock.
 */

/** Everything heard or tapped during one take, uncorrected, on the performance.now() clock. */
export interface Take {
  /** Time of the first beat after the count-in. */
  startMs: number;
  /** Time of every click, count-in included. */
  clickMs: number[];
  /** Raw attack times: before latency correction. */
  attacks: number[];
  /** Mic pitch readings during the take; empty when tapping. */
  readings: TimedPitch[];
}

export type PlayAlongFn = (options: PlayAlongOptions) => Promise<PlayAlong>;

export interface TakeOptions extends PlayAlongOptions {
  /** Keep recording this long after the last beat, for a late last note (ms). */
  tailMs?: number;
  /** Called once the clicks are scheduled, with their timing. */
  onStart?: (along: PlayAlong) => void;
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export class TakeRecorder {
  private attacks: number[] = [];
  private readings: TimedPitch[] = [];
  private on = false;
  private run = 0;
  private readonly playAlong: PlayAlongFn;
  private readonly delay: (ms: number) => Promise<void>;

  /** `delay` waits out the tail; tests pass one that resolves at once. */
  constructor(playAlong: PlayAlongFn, delay: (ms: number) => Promise<void> = wait) {
    this.playAlong = playAlong;
    this.delay = delay;
  }

  /** True while a take is being recorded. */
  get recording(): boolean {
    return this.on;
  }

  /** An attack at `time` (a tap's event timeStamp or a mic onset). Ignored outside a take. */
  readonly attack = (time: number): void => {
    if (this.on) this.attacks.push(time);
  };

  /** A mic pitch reading. Ignored outside a take. */
  readonly reading = (reading: TimedPitch): void => {
    if (this.on) this.readings.push({ time: reading.time, midi: reading.midi });
  };

  /**
   * Count in, click through the line and record until it ends (plus `tailMs`).
   * Resolves with the take, or null if it was cancelled or replaced by a new one.
   * Rejects if the sound can't start.
   */
  async record(options: TakeOptions): Promise<Take | null> {
    const { tailMs = 0, onStart, ...along } = options;
    const run = ++this.run;
    this.attacks = [];
    this.readings = [];
    this.on = true;
    try {
      const playing = await this.playAlong(along);
      if (run !== this.run) return null;
      onStart?.(playing);
      await playing.done;
      if (tailMs > 0) await this.delay(tailMs);
      if (run !== this.run) return null;
      return {
        startMs: playing.startMs,
        clickMs: playing.clickMs,
        attacks: [...this.attacks],
        readings: [...this.readings],
      };
    } finally {
      if (run === this.run) this.on = false;
    }
  }

  /** Stop recording; a take in progress resolves to null. */
  cancel(): void {
    this.run++;
    this.on = false;
  }
}

/** Readings start to show a new note once it fills most of the 85 ms analysis window. */
export const PITCH_FROM_MS = 60;
export const PITCH_UNTIL_MS = 260;

/**
 * What `gradeRhythm` grades. Attacks are corrected for the saved latency;
 * with `pitches`, the note at each attack comes from the readings just after
 * its RAW time (readings and onsets share the mic's clock), up to the next attack.
 */
export function toAttempt(take: Take, latencyMs: number, { pitches = false } = {}): RhythmAttempt {
  const attempt: RhythmAttempt = { startMs: take.startMs, attacks: take.attacks.map((t) => t - latencyMs) };
  if (!pitches) return attempt;
  attempt.pitches = take.attacks.map((t, i) => {
    const next = take.attacks[i + 1] ?? Infinity;
    return pitchDuring(take.readings, t + PITCH_FROM_MS, Math.min(t + PITCH_UNTIL_MS, next));
  });
  return attempt;
}
