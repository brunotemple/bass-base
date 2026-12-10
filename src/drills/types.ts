import type { ReactNode } from 'react';
import type { Question } from './questions';

/** Props every drill view receives from the DrillRunner. */
export interface DrillViewProps<Q extends Question> {
  question: Q;
  /** True once the learner has answered; inputs should lock and show the answer. */
  answered: boolean;
  /** Report the result once per question, with a short explanation. */
  onAnswer: (correct: boolean, feedback: string) => void;
  /**
   * The verdict panel once answered, else null. Drills answered on the mic show it where their
   * MicPanel was, so the page doesn't grow above it; the DrillRunner shows it after every other view.
   */
  verdict: ReactNode;
}
