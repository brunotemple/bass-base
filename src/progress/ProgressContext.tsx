import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setOctaveShift } from '../audio/bass';
import { useMic } from '../audio/useMicrophone';
import { loadProgress, saveProgress, type Progress } from './progress';
import { ProgressContext } from './useProgress';

export function ProgressProvider({ children, initial }: { children: ReactNode; initial?: Progress }) {
  const [progress, setProgress] = useState<Progress>(() => initial ?? loadProgress());

  const update = useCallback((change: (current: Progress) => Progress) => {
    setProgress(change);
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    setOctaveShift(progress.settings.octaveUp ? 1 : 0);
  }, [progress.settings.octaveUp]);

  const mic = useMic();
  const { inputDeviceId, inputChannel } = progress.settings;
  useEffect(() => {
    mic.configure({ deviceId: inputDeviceId, channel: inputChannel });
  }, [mic, inputDeviceId, inputChannel]);
  const { hearInput } = progress.settings;
  useEffect(() => {
    mic.setMonitor(hearInput);
  }, [mic, hearInput]);

  const value = useMemo(() => ({ progress, update }), [progress, update]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
