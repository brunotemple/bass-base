import { PitchDetector } from 'pitchy';
import { isAppAudioPlaying } from './bass';
import { CHORD_WINDOW } from './chord';
import { channelIndex, micConstraints, peakOf } from './input';
import { contextToPerformanceMs } from './metronome';
import { ONSET_PROCESSOR } from './onset';
import { NoteTracker, nearestNote, rms } from './pitch';
import type { InputChannel } from '../progress/progress';

/**
 * Microphone pitch detection for checking notes played on a real bass.
 *
 * Uses the McLeod Pitch Method (pitchy) on a 4096-sample window, long enough
 * for the low E (41 Hz) at 44.1 or 48 kHz. Input is ignored while the app
 * itself is playing sound.
 *
 * Note attacks (for rhythm drills) come from an AudioWorklet running
 * `OnsetDetector` on every 128-sample block, which times them far more
 * precisely than the 30 ms pitch ticks can.
 */

export type MicStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported' | 'error';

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

type ReadingListener = (reading: MicReading) => void;
type NoteListener = (midi: number) => void;
/** Called with the performance.now() time of a note attack, before latency calibration. */
type OnsetListener = (timeMs: number) => void;
type StatusListener = (status: MicStatus) => void;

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

const WINDOW = 4096;
const TICK_MS = 30;
const MIN_CLARITY = 0.9;
const MIN_LEVEL = 0.01;

class Microphone {
  status: MicStatus = 'idle';
  private context: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  /** A long window for checking chords (see chord.ts). */
  private chordAnalyser: AnalyserNode | null = null;
  private chordBuffer = new Float32Array(CHORD_WINDOW);
  private onsetNode: AudioWorkletNode | null = null;
  private timer: number | undefined;
  private detector = PitchDetector.forFloat32Array(WINDOW);
  private buffer = new Float32Array(WINDOW);
  private tracker = new NoteTracker({ minClarity: MIN_CLARITY, minLevel: MIN_LEVEL });
  private readingListeners = new Set<ReadingListener>();
  private noteListeners = new Set<NoteListener>();
  private statusListeners = new Set<StatusListener>();
  private onsetListeners = new Set<OnsetListener>();
  /** False when this browser can't run the onset worklet; rhythm drills then offer tapping only. */
  onsetsAvailable = false;
  private input: InputSettings = { deviceId: '', channel: 'both' };
  info: InputInfo = { channelCount: 1, deviceMissing: false };

  /** Choose the input; restarts listening if it changed while on. */
  configure(input: InputSettings): void {
    if (input.deviceId === this.input.deviceId && input.channel === this.input.channel) return;
    this.input = input;
    if (this.status === 'listening') {
      this.stop();
      void this.start();
    }
  }

  private setStatus(status: MicStatus) {
    this.status = status;
    this.statusListeners.forEach((l) => l(status));
  }

  async start(): Promise<void> {
    if (this.status === 'listening' || this.status === 'requesting') return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.setStatus('unsupported');
      return;
    }
    this.setStatus('requesting');
    let deviceMissing = false;
    try {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: micConstraints(this.input.deviceId, this.input.channel),
        });
      } catch (error) {
        // The saved input was unplugged: fall back to the default one.
        const missing =
          error instanceof DOMException &&
          (error.name === 'OverconstrainedError' || error.name === 'NotFoundError');
        if (!missing || !this.input.deviceId) throw error;
        deviceMissing = true;
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: micConstraints('', this.input.channel),
        });
      }
    } catch (error) {
      const denied =
        error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError');
      this.setStatus(denied ? 'denied' : 'error');
      return;
    }
    try {
      this.context = new AudioContext();
      await this.context.resume();
      const channelCount = this.stream.getAudioTracks()[0]?.getSettings().channelCount ?? 1;
      this.info = { channelCount, deviceMissing };
      const source = this.listenedChannel(
        this.context,
        this.context.createMediaStreamSource(this.stream),
        channelCount,
      );
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = WINDOW;
      source.connect(this.analyser);
      this.chordAnalyser = this.context.createAnalyser();
      this.chordAnalyser.fftSize = CHORD_WINDOW;
      source.connect(this.chordAnalyser);
      await this.startOnsets(this.context, source);
      this.tracker.reset();
      this.timer = window.setInterval(() => this.tick(), TICK_MS);
      this.setStatus('listening');
    } catch {
      this.stop();
      this.setStatus('error');
    }
  }

  /** The whole input, or just the interface input the bass is plugged into. */
  private listenedChannel(context: AudioContext, source: AudioNode, channelCount: number): AudioNode {
    const index = channelIndex(this.input.channel, channelCount);
    if (index === null) return source;
    const splitter = context.createChannelSplitter(channelCount);
    const mono = context.createGain();
    mono.channelCount = 1;
    mono.channelCountMode = 'explicit';
    source.connect(splitter);
    splitter.connect(mono, index);
    return mono;
  }

  private async startOnsets(context: AudioContext, source: AudioNode): Promise<void> {
    try {
      const { default: url } = await import('./onsetWorklet.ts?worker&url');
      await context.audioWorklet.addModule(url);
      const node = new AudioWorkletNode(context, ONSET_PROCESSOR);
      // The worklet only runs while connected to the output; keep it silent.
      const silent = context.createGain();
      silent.gain.value = 0;
      source.connect(node).connect(silent).connect(context.destination);
      node.port.onmessage = (event: MessageEvent<{ time: number }>) => {
        if (!this.context) return;
        const timeMs = contextToPerformanceMs(this.context, event.data.time);
        if (isAppAudioPlaying(timeMs)) return;
        this.onsetListeners.forEach((l) => l(timeMs));
      };
      this.onsetNode = node;
      this.onsetsAvailable = true;
    } catch {
      this.onsetsAvailable = false;
    }
  }

  stop(): void {
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.context?.close().catch(() => undefined);
    this.context = null;
    this.analyser = null;
    this.chordAnalyser = null;
    this.onsetNode?.port.close();
    this.onsetNode = null;
    if (this.status === 'listening' || this.status === 'requesting') this.setStatus('idle');
  }

  private tick() {
    if (!this.analyser || !this.context) return;
    const now = performance.now();
    if (isAppAudioPlaying(now)) {
      this.tracker.reset();
      this.readingListeners.forEach((l) =>
        l({ time: now, level: 0, peak: 0, midi: null, cents: 0, muted: true }),
      );
      return;
    }
    this.analyser.getFloatTimeDomainData(this.buffer);
    const level = rms(this.buffer);
    const peak = peakOf(this.buffer);
    let midi: number | null = null;
    let cents = 0;
    let frequency = 0;
    let clarity = 0;
    if (level >= MIN_LEVEL) {
      [frequency, clarity] = this.detector.findPitch(this.buffer, this.context.sampleRate);
      if (clarity >= MIN_CLARITY && frequency > 0) ({ midi, cents } = nearestNote(frequency));
    }
    this.readingListeners.forEach((l) => l({ time: now, level, peak, midi, cents, muted: false }));
    const onset = this.tracker.push({ frequency, clarity, level, time: now });
    if (onset !== null) this.noteListeners.forEach((l) => l(onset));
  }

  /** Sample rate of the open input; 48 kHz until listening starts. */
  get sampleRate(): number {
    return this.context?.sampleRate ?? 48_000;
  }

  /**
   * The latest `CHORD_WINDOW` samples (about 0.7 s) for checking a chord, or
   * null when not listening or while the app itself is playing.
   */
  chordWindow(): { samples: Float32Array; sampleRate: number } | null {
    if (!this.chordAnalyser || !this.context || isAppAudioPlaying()) return null;
    this.chordAnalyser.getFloatTimeDomainData(this.chordBuffer);
    return { samples: this.chordBuffer, sampleRate: this.context.sampleRate };
  }

  onReading(listener: ReadingListener): () => void {
    this.readingListeners.add(listener);
    return () => this.readingListeners.delete(listener);
  }

  onNote(listener: NoteListener): () => void {
    this.noteListeners.add(listener);
    return () => this.noteListeners.delete(listener);
  }

  onOnset(listener: OnsetListener): () => void {
    this.onsetListeners.add(listener);
    return () => this.onsetListeners.delete(listener);
  }

  onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }
}

/** One shared microphone for the whole app; it stays on until turned off or the page closes. */
export const microphone = new Microphone();
