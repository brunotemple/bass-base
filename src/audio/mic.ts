import { PitchDetector } from 'pitchy';
import { isAppAudioPlaying } from './bass';
import { NoteTracker, nearestNote, rms } from './pitch';

/**
 * Microphone pitch detection for checking notes played on a real bass.
 *
 * Uses the McLeod Pitch Method (pitchy) on a 4096-sample window, long enough
 * for the low E (41 Hz) at 44.1 or 48 kHz. Input is ignored while the app
 * itself is playing sound.
 */

export type MicStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported' | 'error';

export interface MicReading {
  /** Signal level, 0 to 1. */
  level: number;
  /** Nearest note and cents, or null when no clear pitch. */
  midi: number | null;
  cents: number;
  /** True while input is muted because the app is playing. */
  muted: boolean;
}

type ReadingListener = (reading: MicReading) => void;
type NoteListener = (midi: number) => void;
type StatusListener = (status: MicStatus) => void;

const WINDOW = 4096;
const TICK_MS = 30;
const MIN_CLARITY = 0.9;
const MIN_LEVEL = 0.01;

class Microphone {
  status: MicStatus = 'idle';
  private context: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private timer: number | undefined;
  private detector = PitchDetector.forFloat32Array(WINDOW);
  private buffer = new Float32Array(WINDOW);
  private tracker = new NoteTracker({ minClarity: MIN_CLARITY, minLevel: MIN_LEVEL });
  private readingListeners = new Set<ReadingListener>();
  private noteListeners = new Set<NoteListener>();
  private statusListeners = new Set<StatusListener>();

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
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        // Processing meant for speech distorts or removes low notes.
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (error) {
      const denied =
        error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError');
      this.setStatus(denied ? 'denied' : 'error');
      return;
    }
    try {
      this.context = new AudioContext();
      await this.context.resume();
      const source = this.context.createMediaStreamSource(this.stream);
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = WINDOW;
      source.connect(this.analyser);
      this.tracker.reset();
      this.timer = window.setInterval(() => this.tick(), TICK_MS);
      this.setStatus('listening');
    } catch {
      this.stop();
      this.setStatus('error');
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
    if (this.status === 'listening' || this.status === 'requesting') this.setStatus('idle');
  }

  private tick() {
    if (!this.analyser || !this.context) return;
    const now = performance.now();
    if (isAppAudioPlaying(now)) {
      this.tracker.reset();
      this.readingListeners.forEach((l) => l({ level: 0, midi: null, cents: 0, muted: true }));
      return;
    }
    this.analyser.getFloatTimeDomainData(this.buffer);
    const level = rms(this.buffer);
    let midi: number | null = null;
    let cents = 0;
    let frequency = 0;
    let clarity = 0;
    if (level >= MIN_LEVEL) {
      [frequency, clarity] = this.detector.findPitch(this.buffer, this.context.sampleRate);
      if (clarity >= MIN_CLARITY && frequency > 0) ({ midi, cents } = nearestNote(frequency));
    }
    this.readingListeners.forEach((l) => l({ level, midi, cents, muted: false }));
    const onset = this.tracker.push({ frequency, clarity, level, time: now });
    if (onset !== null) this.noteListeners.forEach((l) => l(onset));
  }

  onReading(listener: ReadingListener): () => void {
    this.readingListeners.add(listener);
    return () => this.readingListeners.delete(listener);
  }

  onNote(listener: NoteListener): () => void {
    this.noteListeners.add(listener);
    return () => this.noteListeners.delete(listener);
  }

  onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }
}

/** One shared microphone for the whole app; it stays on until turned off or the page closes. */
export const microphone = new Microphone();
