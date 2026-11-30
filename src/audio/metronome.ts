import { appSound } from './appSound';
import { ensureAudio, samplerNote } from './bass';

/**
 * Metronome and timed playback for rhythm drills.
 *
 * Clicks are short, smooth 5 to 6 kHz tones. The onset detector filters that
 * band out (see onset.ts), so the learner can play along with the click on
 * speakers and the mic still hears only the bass. For the same reason clicks
 * don't mute the microphone, unlike the app's bass notes.
 *
 * Times handed back are on the performance.now() clock, the same clock as
 * pointer events and mic onsets, so they can be compared directly.
 */

export interface TimedNote {
  /** SOUNDING MIDI number. */
  midi: number;
  /** Start, in beats from the first beat after the count-in. */
  beat: number;
  /** Length in beats. */
  beats: number;
}

export interface PlayAlongOptions {
  bpm: number;
  /** Clicks before the line starts (one bar of 4/4 is 4). */
  countIn: number;
  /** Clicks during the line, one per beat. */
  beats: number;
  /** Notes for the app to play, e.g. to demonstrate the line. Leave empty when the learner plays. */
  notes?: readonly TimedNote[];
  /** Called on each click with its number, counting the count-in from 0. */
  onClick?: (index: number) => void;
}

export interface PlayAlong {
  /** performance.now() time of the first beat after the count-in. */
  startMs: number;
  /** performance.now() time of every click, count-in included. */
  clickMs: number[];
  /** Resolves after the last beat has passed. */
  done: Promise<void>;
}

const CLICK_SECONDS = 0.03;

function clickBuffer(context: AudioContext, frequency: number, gain: number): AudioBuffer {
  const length = Math.round(CLICK_SECONDS * context.sampleRate);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const t = i / context.sampleRate;
    // A 2 ms raised-cosine attack keeps the click's energy near its frequency.
    const attack = t < 0.002 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.002) : 1;
    data[i] = gain * Math.sin(2 * Math.PI * frequency * t) * attack * Math.exp(-t / 0.008);
  }
  return buffer;
}

/** Convert an AudioContext time to the performance.now() time it is heard. */
export function contextToPerformanceMs(context: AudioContext, time: number): number {
  const stamp = context.getOutputTimestamp?.();
  if (stamp?.contextTime !== undefined && stamp.performanceTime !== undefined && stamp.performanceTime > 0) {
    return stamp.performanceTime + (time - stamp.contextTime) * 1000;
  }
  const latency = context.outputLatency || context.baseLatency || 0;
  return performance.now() + (time - context.currentTime + latency) * 1000;
}

let sources: AudioBufferSourceNode[] = [];
let timers: number[] = [];
let finish: (() => void) | null = null;
let buffers: { accent: AudioBuffer; beat: AudioBuffer; context: AudioContext } | null = null;

/** Stop clicks and scheduled callbacks. */
export function stopMetronome(): void {
  sources.forEach((s) => {
    try {
      s.stop();
    } catch {
      // Already stopped.
    }
  });
  sources = [];
  timers.forEach((id) => window.clearTimeout(id));
  timers = [];
  finish?.();
  finish = null;
}

/** Count in, then click (and optionally play notes) through a line. Call from a click handler. */
export async function playAlong(options: PlayAlongOptions): Promise<PlayAlong> {
  const { bpm, countIn, beats, notes = [], onClick } = options;
  const { Tone, sampler } = await ensureAudio();
  stopMetronome();
  const context = Tone.getContext().rawContext as AudioContext;
  if (buffers?.context !== context) {
    buffers = { context, accent: clickBuffer(context, 6000, 0.7), beat: clickBuffer(context, 5000, 0.5) };
  }
  const beat = 60 / bpm;
  const first = context.currentTime + 0.15;
  const lineStart = first + countIn * beat;
  const clickMs: number[] = [];

  for (let i = 0; i < countIn + beats; i++) {
    const time = first + i * beat;
    const source = context.createBufferSource();
    // Accent beat 1 of every bar, counting bars from the line's start.
    source.buffer = (((i - countIn) % 4) + 4) % 4 === 0 ? buffers.accent : buffers.beat;
    source.connect(context.destination);
    source.start(time);
    sources.push(source);
    const at = contextToPerformanceMs(context, time);
    clickMs.push(at);
    if (onClick) timers.push(window.setTimeout(() => onClick(i), Math.max(0, at - performance.now())));
  }

  notes.forEach((n) => {
    sampler.triggerAttackRelease(samplerNote(Tone, n.midi), n.beats * beat * 0.95, lineStart + n.beat * beat);
  });
  if (notes.length > 0) {
    const last = Math.max(...notes.map((n) => n.beat + n.beats));
    appSound.mark(contextToPerformanceMs(context, lineStart + last * beat));
  }

  const startMs = contextToPerformanceMs(context, lineStart);
  const endMs = contextToPerformanceMs(context, lineStart + beats * beat);
  const done = new Promise<void>((resolve) => {
    finish = resolve;
    timers.push(window.setTimeout(resolve, Math.max(0, endMs - performance.now())));
  });
  return { startMs, clickMs, done };
}
