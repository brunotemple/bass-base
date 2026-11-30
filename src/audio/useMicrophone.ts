import { useEffect, useRef, useState } from 'react';
import { checkChord, chordCheckDelays, closerCheck, type ChordCheck } from './chord';
import { audioInputs, type AudioInput } from './input';
import { microphone, type InputInfo, type MicReading, type MicStatus } from './mic';

/** Microphone status plus start/stop controls. */
export function useMicStatus(): { status: MicStatus; start: () => Promise<void>; stop: () => void } {
  const [status, setStatus] = useState<MicStatus>(microphone.status);
  useEffect(() => microphone.onStatus(setStatus), []);
  return { status, start: () => microphone.start(), stop: () => microphone.stop() };
}

/** The latest level and pitch reading, updated about 30 times a second. */
export function useMicReading(): MicReading | null {
  const [reading, setReading] = useState<MicReading | null>(null);
  useEffect(() => microphone.onReading(setReading), []);
  return reading;
}

/** Call `onNote` with the MIDI number of each note played, while `enabled`. */
export function useMicNotes(onNote: (midi: number) => void, enabled: boolean): void {
  const callback = useRef(onNote);
  useEffect(() => {
    callback.current = onNote;
  });
  useEffect(() => {
    if (!enabled) return;
    return microphone.onNote((midi) => callback.current(midi));
  }, [enabled]);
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
      const delays = chordCheckDelays(microphone.sampleRate);
      let closest: ChordCheck | null = null;
      delays.forEach((delay, i) => {
        timers.push(
          window.setTimeout(() => {
            const frame = microphone.chordWindow();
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
    const offOnset = microphone.onsetsAvailable ? microphone.onOnset(strummed) : () => undefined;
    const offReading = microphone.onsetsAvailable
      ? () => undefined
      : microphone.onReading((r) => {
          if (quiet && r.level >= STRUM_LEVEL) strummed();
          quiet = r.level < QUIET_LEVEL;
        });
    return () => {
      cancel();
      offOnset();
      offReading();
    };
  }, [key]);
}

/** Channel count and fallback state of the open input; refreshed whenever the mic starts. */
export function useMicInputInfo(): InputInfo {
  const [info, setInfo] = useState<InputInfo>(microphone.info);
  useEffect(() => microphone.onStatus(() => setInfo(microphone.info)), []);
  return info;
}

/**
 * Audio inputs connected to this device. Names appear once the mic has been
 * allowed, so the list refreshes when listening starts and when devices change.
 */
export function useAudioInputs(): AudioInput[] {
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
    const offStatus = microphone.onStatus((status) => status === 'listening' && refresh());
    return () => {
      cancelled = true;
      devices.removeEventListener?.('devicechange', refresh);
      offStatus();
    };
  }, []);
  return inputs;
}
