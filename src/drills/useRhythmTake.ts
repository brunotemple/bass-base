import { useEffect, useState } from 'react';
import { playAlong } from '../audio/metronome';
import { useMic } from '../audio/useMicrophone';
import { TakeRecorder } from './rhythmTake';

/** Where a take's attacks come from: the tap pad and Space bar, or note onsets from the mic. */
export type AttackSource = 'tap' | 'mic';

/**
 * A take recorder fed by `source`. Mic onsets and readings, or Space bar
 * presses, reach it only while a take is recording; a tap pad passes its
 * pointer events to `recorder.attack(e.timeStamp)`. A take still running when
 * the component unmounts resolves to null.
 */
export function useRhythmTake(source: AttackSource): TakeRecorder {
  const mic = useMic();
  const [recorder] = useState(() => new TakeRecorder(playAlong));

  useEffect(() => () => recorder.cancel(), [recorder]);

  useEffect(() => {
    if (source === 'mic') {
      const offOnset = mic.onOnset(recorder.attack);
      const offReading = mic.onReading(recorder.reading);
      return () => {
        offOnset();
        offReading();
      };
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || !recorder.recording) return;
      e.preventDefault();
      recorder.attack(e.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mic, source, recorder]);

  return recorder;
}
