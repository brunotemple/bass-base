import { createContext, useContext } from 'react';
import type { Progress } from './progress';

export interface ProgressContextValue {
  progress: Progress;
  update: (change: (current: Progress) => Progress) => void;
}

export const ProgressContext = createContext<ProgressContextValue | null>(null);

export function useProgress(): ProgressContextValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress must be used inside ProgressProvider');
  return value;
}
