import { useContext } from 'react';
import { BASSES, DEFAULT_BASS, isBassId, type Bass } from '../music/fretboard';
import { ProgressContext } from './useProgress';

/** The bass chosen in settings; the 4-string outside a ProgressProvider (e.g. in tests). */
export function useBass(): Bass {
  const id = useContext(ProgressContext)?.progress.settings.bass;
  return isBassId(id) ? BASSES[id] : DEFAULT_BASS;
}
