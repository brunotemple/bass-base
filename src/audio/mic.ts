import { PitchDetector } from 'pitchy';
import { appSound, type AppSound } from './appSound';
import { CHORD_WINDOW } from './chord';
import { channelIndex, micConstraints } from './input';
import { contextToPerformanceMs } from './metronome';
import type { ChordFrame, InputInfo, InputSettings, Mic, MicReading, MicStatus } from './micPort';
import { ONSET_PROCESSOR } from './onset';
import { NoteTracker, analyseFrame, followsPluck } from './pitch';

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

type ReadingListener = (reading: MicReading) => void;
type NoteListener = (midi: number) => void;
type OnsetListener = (timeMs: number) => void;
type StatusListener = (status: MicStatus) => void;

const WINDOW = 4096;
const TICK_MS = 30;

/** The Web Audio adapter for `Mic`. Input is ignored while `appSound` says the app is playing. */
export class Microphone implements Mic {
  status: MicStatus = 'idle';
  private context: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  /** A long window for checking chords (see chord.ts). */
  private chordAnalyser: AnalyserNode | null = null;
  private chordBuffer = new Float32Array(CHORD_WINDOW);
  private onsetNode: AudioWorkletNode | null = null;
  /** Plays the input to the output when monitoring is on; silent otherwise. */
  private monitorGain: GainNode | null = null;
  private monitor = false;
  /** performance.now() time of the latest note attack, to tell played notes from ringing ones. */
  private lastPluck: number | null = null;
  private timer: number | undefined;
  private detector = PitchDetector.forFloat32Array(WINDOW);
  private buffer = new Float32Array(WINDOW);
  private tracker = new NoteTracker();
  private readingListeners = new Set<ReadingListener>();
  private noteListeners = new Set<NoteListener>();
  private statusListeners = new Set<StatusListener>();
  private onsetListeners = new Set<OnsetListener>();
  /** False when this browser can't run the onset worklet; rhythm drills then offer tapping only. */
  onsetsAvailable = false;
  private input: InputSettings = { deviceId: '', channel: 'both' };
  info: InputInfo = { channelCount: 1, deviceMissing: false };
  private readonly appSound: AppSound;

  constructor(sound: AppSound) {
    this.appSound = sound;
  }

  /** Choose the input; restarts listening if it changed while on. */
  configure(input: InputSettings): void {
    if (input.deviceId === this.input.deviceId && input.channel === this.input.channel) return;
    this.input = input;
    if (this.status === 'listening') {
      this.stop();
      void this.start();
    }
  }

  /** Play the input through the speakers or headphones while listening, or stop. */
  setMonitor(on: boolean): void {
    this.monitor = on;
    if (this.monitorGain && this.context)
      // A short ramp, so switching doesn't click.
      this.monitorGain.gain.setTargetAtTime(on ? 1 : 0, this.context.currentTime, 0.01);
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
      this.startMonitor(this.context, source);
      await this.startOnsets(this.context, source);
      this.tracker.reset();
      this.lastPluck = null;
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

  /**
   * The input, mixed to mono so a bass on one interface input reaches both
   * ears, through a gain that is 1 while monitoring and 0 otherwise.
   */
  private startMonitor(context: AudioContext, source: AudioNode): void {
    const gain = context.createGain();
    gain.channelCount = 1;
    gain.channelCountMode = 'explicit';
    gain.channelInterpretation = 'speakers';
    gain.gain.value = this.monitor ? 1 : 0;
    source.connect(gain).connect(context.destination);
    this.monitorGain = gain;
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
        if (this.appSound.isPlaying(timeMs)) return;
        this.lastPluck = timeMs;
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
    this.monitorGain = null;
    this.analyser = null;
    this.chordAnalyser = null;
    this.onsetNode?.port.close();
    this.onsetNode = null;
    if (this.status === 'listening' || this.status === 'requesting') this.setStatus('idle');
  }

  private tick() {
    if (!this.analyser || !this.context) return;
    const now = performance.now();
    if (this.appSound.isPlaying(now)) {
      this.tracker.reset();
      this.readingListeners.forEach((l) =>
        l({ time: now, level: 0, peak: 0, midi: null, cents: 0, muted: true }),
      );
      return;
    }
    this.analyser.getFloatTimeDomainData(this.buffer);
    const frame = analyseFrame(this.buffer, this.context.sampleRate, (samples, rate) =>
      this.detector.findPitch(samples, rate),
    );
    const { level, peak, midi, cents } = frame;
    this.readingListeners.forEach((l) => l({ time: now, level, peak, midi, cents, muted: false }));
    const note = this.tracker.push({ ...frame, time: now });
    // Only a plucked note answers: not a string still ringing, resonating, or hum. Without
    // the onset worklet there is no way to tell, so every note counts.
    const plucked = !this.onsetsAvailable || followsPluck(now, this.lastPluck);
    if (note !== null && plucked) this.noteListeners.forEach((l) => l(note));
  }

  /** Sample rate of the open input; 48 kHz until listening starts. */
  get sampleRate(): number {
    return this.context?.sampleRate ?? 48_000;
  }

  /**
   * The latest `CHORD_WINDOW` samples (about 0.7 s) for checking a chord, or
   * null when not listening or while the app itself is playing.
   */
  chordWindow(): ChordFrame | null {
    if (!this.chordAnalyser || !this.context || this.appSound.isPlaying(performance.now())) return null;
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

/**
 * One shared microphone for the whole app; it stays on until turned off or the
 * page closes. Components reach it through `useMic()`.
 */
export const microphone = new Microphone(appSound);
