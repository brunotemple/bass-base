import type { InputChannel } from '../progress/progress';

/**
 * The microphone as drills and pages see it. The app's adapter is the Web
 * Audio `microphone` (mic.ts); tests pass a scripted one (src/test/scriptedMic.ts).
 * Components get it with `useMic()`, never by importing mic.ts.
 */

export type MicStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported' | 'error';

/** True when the mic can't be used (blocked, missing or failed), so a drill should offer tapping instead. */
export function micUnavailable(status: MicStatus): boolean {
  return status === 'denied' || status === 'unsupported' || status === 'error';
}

export interface MicReading {
  /** performance.now() when the reading was taken; it covers the last 85 ms or so. */
  time: number;
  /** Signal level (RMS), 0 to 1. */
  level: number;
  /** Highest absolute sample in the window, 0 to 1; 1 means clipping. */
  peak: number;
  /** Nearest note and cents, or null when no clear pitch. */
  midi: number | null;
  cents: number;
  /** True while input is muted because the app is playing. */
  muted: boolean;
}

export interface InputSettings {
  deviceId: string;
  channel: InputChannel;
}

export interface InputInfo {
  /** Channels the open input delivers: 2 for a two-input interface, usually 1 for a mic. */
  channelCount: number;
  /** The saved input isn't connected, so the browser's default input is in use. */
  deviceMissing: boolean;
}

export interface ChordFrame {
  samples: Float32Array;
  sampleRate: number;
}

type Unsubscribe = () => void;

export interface Mic {
  readonly status: MicStatus;
  /** False when this browser can't time note attacks; rhythm drills then offer tapping only. */
  readonly onsetsAvailable: boolean;
  /** Channel count and fallback state of the open input. */
  readonly info: InputInfo;
  /** Sample rate of the open input. */
  readonly sampleRate: number;
  start(): Promise<void>;
  stop(): void;
  /** Choose the input; restarts listening if it changed while on. */
  configure(input: InputSettings): void;
  /** Play the input through the speakers or headphones while listening, so the learner hears their bass. */
  setMonitor(on: boolean): void;
  /** The latest ~0.7 s of samples for checking a chord, or null when not listening or the app is playing. */
  chordWindow(): ChordFrame | null;
  /** About 30 readings a second while listening. */
  onReading(listener: (reading: MicReading) => void): Unsubscribe;
  /** Each note played, as a SOUNDING MIDI number. */
  onNote(listener: (midi: number) => void): Unsubscribe;
  /** The performance.now() time of each note attack, before latency calibration. */
  onOnset(listener: (timeMs: number) => void): Unsubscribe;
  onStatus(listener: (status: MicStatus) => void): Unsubscribe;
}
