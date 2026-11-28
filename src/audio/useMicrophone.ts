import { useEffect, useRef, useState } from 'react';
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
