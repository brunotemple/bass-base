import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { defaultRng, type Rng } from '../music/random';
import { useBass } from '../progress/useBass';
import { usesMic } from './catalogue';
import type { DrillViewProps } from './types';
import { createQuestion, type DrillConfig, type Question } from './questions';
import { ReadFretView, ReadNameView } from './ReadingViews';
import { EarFretView, IntervalView, ScaleQualityView } from './EarViews';
import { ScaleBuildView, ScaleDegreeView } from './ScaleViews';
import { RhythmView } from './RhythmViews';
import { ChordDegreeView, ChordQualityView, ChordShapeView, ChordSpellView } from './ChordViews';

/** Drills answered on the neck, where the bass's strings matter. */
const NECK_KINDS = new Set<Question['kind']>(['read-fret', 'ear-fret', 'scale-build', 'chord-shape']);

function BassNote() {
  const bass = useBass();
  return (
    <p className="drill-runner__bass">
      Playing on: {bass.name}. <a href="#/tuner">Change</a>
    </p>
  );
}

/** Smooth scrolling, unless the person asked for reduced motion. */
function scrollBehavior(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

export interface DrillScore {
  correct: number;
  total: number;
}

interface DrillRunnerProps {
  config: DrillConfig;
  /** Number of questions, or null for endless practice. */
  length: number | null;
  onResult?: (correct: boolean) => void;
  onFinish?: (score: DrillScore) => void;
  rng?: Rng;
}

interface Feedback {
  correct: boolean;
  text: string;
}

function QuestionView({
  question,
  ...props
}: Omit<DrillViewProps<Question>, 'question'> & { question: Question }) {
  switch (question.kind) {
    case 'read-name':
      return <ReadNameView question={question} {...props} />;
    case 'read-fret':
      return <ReadFretView question={question} {...props} />;
    case 'interval':
      return <IntervalView question={question} {...props} />;
    case 'scale-quality':
      return <ScaleQualityView question={question} {...props} />;
    case 'ear-fret':
      return <EarFretView question={question} {...props} />;
    case 'scale-degree':
      return <ScaleDegreeView question={question} {...props} />;
    case 'scale-build':
      return <ScaleBuildView question={question} {...props} />;
    case 'rhythm':
    case 'read-play':
      return <RhythmView question={question} {...props} />;
    case 'chord-degree':
      return <ChordDegreeView question={question} {...props} />;
    case 'chord-spell':
      return <ChordSpellView question={question} {...props} />;
    case 'chord-quality':
      return <ChordQualityView question={question} {...props} />;
    case 'chord-shape':
      return <ChordShapeView question={question} {...props} />;
  }
}

/** Runs a sequence of questions for one drill config and keeps score. */
export function DrillRunner({ config, length, onResult, onFinish, rng = defaultRng }: DrillRunnerProps) {
  const bass = useBass();
  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState<Question>(() => createQuestion(config, rng, undefined, bass));
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [score, setScore] = useState<DrillScore>({ correct: 0, total: 0 });
  /** Right or wrong for each answered question, in order, for the question tape. */
  const [results, setResults] = useState<boolean[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const isLast = length !== null && index === length - 1;

  const handleAnswer = (correct: boolean, text: string) => {
    if (feedback) return;
    setFeedback({ correct, text });
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    setResults((r) => [...r, correct]);
    onResult?.(correct);
  };

  // Next takes focus so Enter moves on. Focusing would let the browser scroll the button to the
  // middle of the screen, so scroll only as far as the feedback needs to be fully in view.
  useEffect(() => {
    if (!feedback) return;
    nextRef.current?.focus({ preventScroll: true });
    feedbackRef.current?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior() });
  }, [feedback]);

  const handleNext = () => {
    if (isLast) {
      onFinish?.(score);
      return;
    }
    setQuestion((q) => createQuestion(config, rng, q, bass));
    setIndex((i) => i + 1);
    setFeedback(null);
  };

  const verdict = feedback && (
    <div
      ref={feedbackRef}
      className={`feedback feedback--${feedback.correct ? 'correct' : 'wrong'}`}
      role="status"
    >
      <span className="feedback__mark" aria-hidden="true">
        {feedback.correct ? <Check size={26} strokeWidth={3} /> : <X size={26} strokeWidth={3} />}
      </span>
      <div className="feedback__body">
        <p className="feedback__title">{feedback.correct ? 'Correct' : 'Not quite'}</p>
        <p className="feedback__text">{feedback.text}</p>
      </div>
      <button
        ref={nextRef}
        type="button"
        className="button button--primary feedback__next"
        onClick={handleNext}
      >
        {isLast ? 'See results' : 'Next'}
      </button>
    </div>
  );
  // A drill answered on the mic shows its verdict where the listening panel was (see DrillViewProps).
  const verdictInView = usesMic(question);

  return (
    <section className="drill-runner" aria-live="polite">
      <div className="drill-runner__meta">
        {length !== null ? (
          <>
            <span className="drill-runner__count">
              Question {index + 1} of {length}
            </span>
            <div
              className="question-tape"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={length}
              aria-valuenow={index + (feedback ? 1 : 0)}
              aria-label="Lesson progress"
            >
              {Array.from({ length }, (_, i) => (
                <span
                  key={i}
                  className={
                    i < results.length
                      ? results[i]
                        ? 'is-right'
                        : 'is-wrong'
                      : i === index
                        ? 'is-current'
                        : undefined
                  }
                />
              ))}
            </div>
          </>
        ) : (
          <span className="drill-runner__count">
            Score {score.correct} / {score.total}
          </span>
        )}
      </div>

      {NECK_KINDS.has(question.kind) && <BassNote />}

      <QuestionView
        key={index}
        question={question}
        answered={feedback !== null}
        onAnswer={handleAnswer}
        verdict={verdictInView ? verdict : null}
      />

      {!verdictInView && verdict}
    </section>
  );
}
