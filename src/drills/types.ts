import type { Question } from './questions';

/** Props every drill view receives from the DrillRunner. */
export interface DrillViewProps<Q extends Question> {
  question: Q;
  /** True once the learner has answered; inputs should lock and show the answer. */
  answered: boolean;
  /** Report the result once per question, with a short explanation. */
  onAnswer: (correct: boolean, feedback: string) => void;
}
