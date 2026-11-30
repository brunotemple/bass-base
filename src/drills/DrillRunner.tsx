import { useEffect, useRef, useState } from 'react';
import { defaultRng, type Rng } from '../music/random';
import { useBass } from '../progress/useBass';
import { createQuestion, type DrillConfig, type Question } from './questions';
import { ReadFretView, ReadNameView } from './ReadingViews';
import { EarFretView, IntervalView, ScaleQualityView } from './EarViews';
import { ScaleBuildView, ScaleDegreeView } from './ScaleViews';
import { RhythmView } from './RhythmViews';
import { ChordDegreeView, ChordQualityView, ChordShapeView, ChordSpellView } from './ChordViews';
import { Arrow } from '../components/PageHeader';
import { button, label, meter, meterFill } from '../components/ui';

/** Drills answered on the neck, where the bass's strings matter. */
const NECK_KINDS = new Set<Question['kind']>(['read-fret', 'ear-fret', 'scale-build', 'chord-shape']);

function BassNote() {
  const bass = useBass();
  return (
    <p className={`${label} text-ink/70`}>
      Playing on: {bass.name}. <a href="#/tuner">Change</a>
    </p>
  );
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
  answered,
  onAnswer,
}: {
  question: Question;
  answered: boolean;
  onAnswer: (correct: boolean, text: string) => void;
}) {
  const props = { answered, onAnswer };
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
  const nextRef = useRef<HTMLButtonElement>(null);

  const isLast = length !== null && index === length - 1;

  const handleAnswer = (correct: boolean, text: string) => {
    if (feedback) return;
    setFeedback({ correct, text });
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    onResult?.(correct);
  };

  useEffect(() => {
    if (feedback) nextRef.current?.focus();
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

  return (
    <section className="flex flex-col gap-5" aria-live="polite">
      <div className={`${label} flex items-center gap-4 font-bold`}>
        {length !== null ? (
          <>
            <span>
              Question {index + 1} of {length}
            </span>
            <div
              className={meter}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={length}
              aria-valuenow={index + (feedback ? 1 : 0)}
              aria-label="Lesson progress"
            >
              <div
                className={meterFill}
                style={{ width: `${((index + (feedback ? 1 : 0)) / length) * 100}%` }}
              />
            </div>
          </>
        ) : (
          <span>
            Score {score.correct} / {score.total}
          </span>
        )}
      </div>

      {NECK_KINDS.has(question.kind) && <BassNote />}

      <QuestionView key={index} question={question} answered={feedback !== null} onAnswer={handleAnswer} />

      {feedback && (
        <div
          className={`flex flex-col items-start gap-2 border-2 p-4 sm:p-5 ${
            feedback.correct ? 'border-ink' : 'border-accent bg-accent/10'
          }`}
          role="status"
        >
          <p
            className={`text-2xl leading-none font-bold tracking-tight uppercase before:mr-2 sm:text-3xl ${
              feedback.correct ? "before:content-['✓']" : "text-accent before:content-['⨯']"
            }`}
          >
            {feedback.correct ? 'Correct' : 'Not quite'}
          </p>
          <p className="mb-2 max-w-2xl text-lg">{feedback.text}</p>
          <button ref={nextRef} type="button" className={button.primary} onClick={handleNext}>
            {isLast ? 'See results' : 'Next'} <Arrow />
          </button>
        </div>
      )}
    </section>
  );
}
