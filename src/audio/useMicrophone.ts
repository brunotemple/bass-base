import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { checkChord, chordCheckDelays, closerCheck, type ChordCheck } from './chord';
import { audioInputs, type AudioInput } from './input';
import { microphone } from './mic';
import { micUnavailable, type InputInfo, type Mic, type MicReading, type MicStatus } from './micPort';

/** The microphone components use: the Web Audio one, unless a test provides another. */
export const MicContext = createContext<Mic>(microphone);

export function useMic(): Mic {
  return useContext(MicContext);
}

/**
 * Whether the mic can time note attacks, for rhythm drills: 'off' until it is
 * listening, 'unavailable' when this browser can't run the onset detector.
 */
export type MicTiming = 'off' | 'ready' | 'unavailable';

/** Microphone status plus start/stop controls. */
export function useMicStatus(): {
  status: MicStatus;
  timing: MicTiming;
  start: () => Promise<void>;
  stop: () => void;
} {
  const mic = useMic();
  const [status, setStatus] = useState<MicStatus>(mic.status);
  useEffect(() => mic.onStatus(setStatus), [mic]);
  const timing: MicTiming = status !== 'listening' ? 'off' : mic.onsetsAvailable ? 'ready' : 'unavailable';
  return { status, timing, start: () => mic.start(), stop: () => mic.stop() };
}

/**
 * Whether a drill asked to be played (`wanted`) listens to the mic now: not
 * while the mic is blocked, missing or failed, when tapping stands in so the
 * drill never gets stuck.
 */
export function useListening(wanted: boolean): boolean {
  const { status } = useMicStatus();
  return wanted && !micUnavailable(status);
}

/** The latest level and pitch reading, updated about 30 times a second. */
export function useMicReading(): MicReading | null {
  const mic = useMic();
  const [reading, setReading] = useState<MicReading | null>(null);
  useEffect(() => mic.onReading(setReading), [mic]);
  return reading;
}

/** Call `onNote` with the MIDI number of each note played, while `enabled`. */
export function useMicNotes(onNote: (midi: number) => void, enabled: boolean): void {
  const mic = useMic();
  const callback = useRef(onNote);
  useEffect(() => {
    callback.current = onNote;
  });
  useEffect(() => {
    if (!enabled) return;
    return mic.onNote((midi) => callback.current(midi));
  }, [mic, enabled]);
}

/** Level jump that counts as a strum when the onset worklet isn't available. */
const STRUM_LEVEL = 0.02;
const QUIET_LEVEL = 0.01;

/**
 * Listen for a strummed chord while `expected` (SOUNDING pitches) is set. After
 * each strum, check it a few times as it rings (see `chordCheckDelays`) and
 * call `onResult` once: with the first check that hears the chord, or else
 * the closest one. A new strum starts over.
 */
export function useMicChord(expected: readonly number[] | null, onResult: (check: ChordCheck) => void): void {
  const mic = useMic();
  const callback = useRef(onResult);
  useEffect(() => {
    callback.current = onResult;
  });
  const key = expected?.join(',') ?? '';
  useEffect(() => {
    if (!key) return;
    const notes = key.split(',').map(Number);
    let timers: number[] = [];
    const cancel = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
    };
    const strummed = () => {
      cancel();
      const delays = chordCheckDelays(mic.sampleRate);
      let closest: ChordCheck | null = null;
      delays.forEach((delay, i) => {
        timers.push(
          window.setTimeout(() => {
            const frame = mic.chordWindow();
            if (!frame) return;
            const check = checkChord(frame.samples, frame.sampleRate, notes);
            closest = closest ? closerCheck(closest, check) : check;
            if (check.heard || i === delays.length - 1) {
              cancel();
              callback.current(check.heard ? check : closest);
            }
          }, delay),
        );
      });
    };
    let quiet = true;
    const offOnset = mic.onsetsAvailable ? mic.onOnset(strummed) : () => undefined;
    const offReading = mic.onsetsAvailable
      ? () => undefined
      : mic.onReading((r) => {
          if (quiet && r.level >= STRUM_LEVEL) strummed();
          quiet = r.level < QUIET_LEVEL;
        });
    return () => {
      cancel();
      offOnset();
      offReading();
    };
  }, [mic, key]);
}

/** Channel count and fallback state of the open input; refreshed whenever the mic starts. */
export function useMicInputInfo(): InputInfo {
  const mic = useMic();
  const [info, setInfo] = useState<InputInfo>(mic.info);
  useEffect(() => mic.onStatus(() => setInfo(mic.info)), [mic]);
  return info;
}

/**
 * Audio inputs connected to this device. Names appear once the mic has been
 * allowed, so the list refreshes when listening starts and when devices change.
 */
export function useAudioInputs(): AudioInput[] {
  const mic = useMic();
  const [inputs, setInputs] = useState<AudioInput[]>([]);
  useEffect(() => {
    const devices = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices;
    if (!devices?.enumerateDevices) return;
    let cancelled = false;
    const refresh = () => {
      devices.enumerateDevices().then(
        (list) => {
          if (!cancelled) setInputs(audioInputs(list));
        },
        () => undefined,
      );
    };
    refresh();
    devices.addEventListener?.('devicechange', refresh);
    const offStatus = mic.onStatus((status) => status === 'listening' && refresh());
    return () => {
      cancelled = true;
      devices.removeEventListener?.('devicechange', refresh);
      offStatus();
    };
  }, [mic]);
  return inputs;
}
