import type { ChordFrame, InputInfo, InputSettings, Mic, MicReading, MicStatus } from '../audio/micPort';

/**
 * A `Mic` driven by the test: provide it with `<MicContext.Provider value={mic}>`,
 * then play notes, onsets and readings into it (inside `act`).
 */
export class ScriptedMic implements Mic {
  status: MicStatus;
  onsetsAvailable: boolean;
  info: InputInfo = { channelCount: 1, deviceMissing: false };
  sampleRate = 48_000;
  /** What `chordWindow` returns. */
  chordFrame: ChordFrame | null = null;
  /** Inputs passed to `configure`, in order. */
  configured: InputSettings[] = [];
  /** Whether the input is played back (`setMonitor`). */
  monitor = false;
  private readonly readings = new Set<(reading: MicReading) => void>();
  private readonly notes = new Set<(midi: number) => void>();
  private readonly onsets = new Set<(timeMs: number) => void>();
  private readonly statuses = new Set<(status: MicStatus) => void>();

  constructor({
    status = 'listening',
    onsetsAvailable = true,
  }: { status?: MicStatus; onsetsAvailable?: boolean } = {}) {
    this.status = status;
    this.onsetsAvailable = onsetsAvailable;
  }

  start(): Promise<void> {
    this.setStatus('listening');
    return Promise.resolve();
  }

  stop(): void {
    this.setStatus('idle');
  }

  configure(input: InputSettings): void {
    this.configured.push(input);
  }

  setMonitor(on: boolean): void {
    this.monitor = on;
  }

  chordWindow(): ChordFrame | null {
    return this.chordFrame;
  }

  setStatus(status: MicStatus): void {
    this.status = status;
    this.statuses.forEach((l) => l(status));
  }

  /** The learner plays a note (SOUNDING MIDI). */
  play(midi: number): void {
    this.notes.forEach((l) => l(midi));
  }

  onset(timeMs: number): void {
    this.onsets.forEach((l) => l(timeMs));
  }

  reading(reading: Partial<MicReading> & { time: number }): void {
    const full: MicReading = { level: 0.1, peak: 0.2, midi: null, cents: 0, muted: false, ...reading };
    this.readings.forEach((l) => l(full));
  }

  /** Listener counts, to check that components unsubscribe. */
  get listenerCount(): number {
    return this.readings.size + this.notes.size + this.onsets.size + this.statuses.size;
  }

  onReading(listener: (reading: MicReading) => void): () => void {
    this.readings.add(listener);
    return () => this.readings.delete(listener);
  }

  onNote(listener: (midi: number) => void): () => void {
    this.notes.add(listener);
    return () => this.notes.delete(listener);
  }

  onOnset(listener: (timeMs: number) => void): () => void {
    this.onsets.add(listener);
    return () => this.onsets.delete(listener);
  }

  onStatus(listener: (status: MicStatus) => void): () => void {
    this.statuses.add(listener);
    return () => this.statuses.delete(listener);
  }
}
