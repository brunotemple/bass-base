import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ensureAudio, playChord, playSequence } from '../audio/bass';
import { Fretboard } from '../components/Fretboard';
import { PlayButton } from '../components/PlayButton';
import { RhythmStaff } from '../components/RhythmStaff';
import { Staff } from '../components/Staff';
import { playAlong } from '../audio/metronome';
import { DrillRunner, type DrillScore } from '../drills/DrillRunner';
import {
  PASS_SCORE,
  lessonById,
  lessonQuestionCount,
  lessonsFor,
  skillInfo,
  type Lesson,
  type LessonStep,
} from '../lessons/curriculum';
import { parseNote } from '../music/notes';
import { BEATS_PER_BAR, describeEvent, parseRhythm, timedNotes, totalBeats } from '../music/rhythm';
import { soundingOf } from '../drills/questions';
import { recordLesson } from '../progress/progress';
import { useBass } from '../progress/useBass';
import { hasString } from '../music/fretboard';
import { useProgress } from '../progress/useProgress';

type Phase = { kind: 'intro' } | { kind: 'step'; index: number } | { kind: 'done' };

export function LessonPage() {
  const { lessonId } = useParams();
  const lesson = lessonId ? lessonById(lessonId) : undefined;
  if (!lesson) return <Navigate to="/" replace />;
  // Remount on lesson change so all state resets.
  return <LessonPlayer key={lesson.id} lesson={lesson} />;
}

function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { update } = useProgress();
  const [phase, setPhase] = useState<Phase>({ kind: 'intro' });
  const [score, setScore] = useState<DrillScore>({ correct: 0, total: 0 });
  const [audioError, setAudioError] = useState(false);
  const skill = skillInfo(lesson.skill);
  const bass = useBass();
  // Steps about a string this bass doesn't have (the high C) are left out.
  const steps = useMemo(
    () =>
      lesson.steps.filter((s) => s.kind !== 'explain' || !s.needsString || hasString(bass, s.needsString)),
    [lesson.steps, bass],
  );

  const start = async () => {
    setPhase({ kind: 'step', index: 0 });
    try {
      // Unlock audio inside the click and preload samples for the drills.
      await ensureAudio();
      setAudioError(false);
    } catch {
      setAudioError(true);
    }
  };

  const advance = (index: number, nextScore: DrillScore) => {
    if (index + 1 < steps.length) {
      setPhase({ kind: 'step', index: index + 1 });
      return;
    }
    const ratio = nextScore.total === 0 ? 1 : nextScore.correct / nextScore.total;
    update((p) => recordLesson(p, lesson.id, ratio, ratio >= PASS_SCORE, new Date()));
    setPhase({ kind: 'done' });
  };

  const retry = () => {
    setScore({ correct: 0, total: 0 });
    setPhase({ kind: 'step', index: 0 });
  };

  return (
    <div className="page lesson">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to={`/learn/${lesson.skill}`}>{skill.name}</Link> <span aria-hidden="true">›</span>{' '}
        {lesson.title}
      </nav>

      {phase.kind === 'intro' && (
        <section className="card lesson__intro">
          <h1>{lesson.title}</h1>
          <p className="lead">{lesson.summary}</p>
          <p className="muted">
            {steps.length} steps · {lessonQuestionCount(lesson)} questions · pass with{' '}
            {Math.round(PASS_SCORE * 100)}%
          </p>
          <button type="button" className="button button--primary button--large" onClick={start}>
            Start lesson
          </button>
        </section>
      )}

      {phase.kind === 'step' && (
        <>
          <StepDots total={steps.length} current={phase.index} />
          {audioError && (
            <p className="notice" role="alert">
              Sounds didn’t load. Reading and scale drills still work; check your connection for ear training.
            </p>
          )}
          <StepView
            key={phase.index}
            step={steps[phase.index]}
            onDone={(drillScore) => {
              const next = drillScore
                ? { correct: score.correct + drillScore.correct, total: score.total + drillScore.total }
                : score;
              setScore(next);
              advance(phase.index, next);
            }}
          />
        </>
      )}

      {phase.kind === 'done' && <LessonResult lesson={lesson} score={score} onRetry={retry} />}
    </div>
  );
}

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <ol className="step-dots" aria-label={`Step ${current + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <li key={i} className={i < current ? 'is-done' : i === current ? 'is-current' : ''} />
      ))}
    </ol>
  );
}

const RHYTHM_EXAMPLE_NOTE = parseNote('D3');

/** Play a lesson's rhythm example on open D, after a bar of count-in clicks. */
async function playRhythmExample(text: string, bpm: number): Promise<void> {
  const events = parseRhythm(text);
  const midi = soundingOf(RHYTHM_EXAMPLE_NOTE);
  const along = await playAlong({
    bpm,
    countIn: BEATS_PER_BAR,
    beats: totalBeats(events),
    notes: timedNotes(events, () => midi),
  });
  await along.done;
}

function RhythmExample({ text }: { text: string }) {
  const events = useMemo(() => parseRhythm(text), [text]);
  const pitches = useMemo(() => events.map(() => RHYTHM_EXAMPLE_NOTE), [events]);
  return (
    <RhythmStaff
      events={events}
      pitches={pitches}
      label={`Rhythm example: ${events.map(describeEvent).join(', ')}`}
    />
  );
}

function StepView({ step, onDone }: { step: LessonStep; onDone: (score?: DrillScore) => void }) {
  if (step.kind === 'drill') {
    return (
      <section className="card">
        <h2>{step.title}</h2>
        <DrillRunner config={step.config} length={step.questions} onFinish={onDone} />
      </section>
    );
  }
  return (
    <section className="card explain">
      <h2>{step.title}</h2>
      {step.body.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {step.staff && (
        <Staff
          notes={step.staff.map(parseNote)}
          label={`Example on the bass clef: ${step.staff.join(', ')}`}
        />
      )}
      {step.rhythm && <RhythmExample text={step.rhythm.text} />}
      {step.fretboard && (
        <Fretboard
          markers={step.fretboard.map((m) => ({
            open: m.open,
            fret: m.fret,
            label: m.label,
            tone: m.root ? 'root' : 'note',
          }))}
          label="Example on the fretboard"
        />
      )}
      <div className="explain__actions">
        {step.play && (
          <PlayButton
            onPlay={() =>
              step.chord
                ? playChord(step.play ?? [], { arpeggio: true })
                : playSequence(step.play ?? [], { gap: 0.55 })
            }
            label="Listen"
          />
        )}
        {step.rhythm && (
          <PlayButton
            onPlay={() => playRhythmExample(step.rhythm?.text ?? '', step.rhythm?.bpm ?? 70)}
            label="Listen with the click"
          />
        )}
        <button type="button" className="button button--primary" onClick={() => onDone()}>
          Continue
        </button>
      </div>
    </section>
  );
}

function LessonResult({
  lesson,
  score,
  onRetry,
}: {
  lesson: Lesson;
  score: DrillScore;
  onRetry: () => void;
}) {
  const ratio = score.total === 0 ? 1 : score.correct / score.total;
  const passed = ratio >= PASS_SCORE;
  const siblings = lessonsFor(lesson.skill);
  const next = siblings[siblings.findIndex((l) => l.id === lesson.id) + 1];

  return (
    <section className={`card result result--${passed ? 'pass' : 'retry'}`}>
      <p className="result__score">{Math.round(ratio * 100)}%</p>
      <h1>{passed ? 'Lesson complete' : 'Almost there'}</h1>
      <p className="lead">
        {score.correct} of {score.total} correct.{' '}
        {passed
          ? 'Nice work.'
          : `Get ${Math.round(PASS_SCORE * 100)}% to complete this lesson. Another round will help it stick.`}
      </p>
      <div className="card__actions">
        {passed && next && (
          <Link to={`/lesson/${next.id}`} className="button button--primary">
            Next: {next.title}
          </Link>
        )}
        <button
          type="button"
          className={`button ${passed ? 'button--secondary' : 'button--primary'}`}
          onClick={onRetry}
        >
          Try again
        </button>
        <Link to={`/learn/${lesson.skill}`} className="button button--ghost">
          All lessons
        </Link>
      </div>
    </section>
  );
}
