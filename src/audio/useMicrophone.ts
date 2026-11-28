import { useEffect, useRef, useState } from 'react';
import { microphone, type MicReading, type MicStatus } from './mic';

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
