import { Link } from 'react-router-dom';
import { lessonsFor, type Skill } from '../lessons/curriculum';
import { dayKey, type Progress, type Rating } from '../progress/progress';
import {
  RATED_SKILLS,
  RATINGS,
  blockDone,
  ratingOf,
  setBlockDone,
  setRating,
  type PracticeBlock,
  type RatedSkill,
  type SessionPlan,
} from '../progress/routine';
import { useProgress } from '../progress/useProgress';
import { Arrow } from './PageHeader';
import { button, hiddenInput, label, muted, segmented, segmentedItem } from './ui';

const RATING_LABEL: Record<Rating, string> = { easy: 'Easy', ok: 'OK', hard: 'Hard' };
const SKILL_LABEL: Record<RatedSkill, string> = {
  reading: 'Reading',
  ear: 'Ear training',
  scales: 'Scales',
  chords: 'Chords',
};

/** Where a block's Start button goes: the next lesson of its skill, or free practice. */
function startLink(block: PracticeBlock, progress: Progress): { to: string; label: string } | null {
  if (block.id === 'warmup') return { to: '/tuner', label: 'Open tuner' };
  if (block.id === 'check') return null;
  const next = lessonsFor(block.id as Skill).find((l) => !progress.lessons[l.id]?.completed);
  return next
    ? { to: `/lesson/${next.id}`, label: `Start: ${next.title}` }
    : { to: '/practice', label: 'Open practice' };
}

interface DaySessionProps {
  date: Date;
  plan: SessionPlan;
  /** Future days can be looked at but not ticked. */
  readOnly?: boolean;
}

/** One day's session: each block with its minutes, a Start button and a Done tick. */
export function DaySession({ date, plan, readOnly = false }: DaySessionProps) {
  const { progress, update } = useProgress();
  const log = progress.routine[dayKey(date)];
  const done = plan.blocks.filter((b) => blockDone(log, b.id)).length;

  return (
    <div className="flex flex-col gap-4">
      <p className={`${label} text-ink/70`}>
        Session {plan.session} of 5 · {plan.minutes} min · {done} of {plan.blocks.length} blocks done
      </p>
      <ol className="border-2 border-ink">
        {plan.blocks.map((block) => {
          const isDone = blockDone(log, block.id);
          const link = readOnly ? null : startLink(block, progress);
          return (
            <li
              key={block.id}
              className={`flex items-start gap-3 border-b-2 border-ink p-3 last:border-b-0 sm:gap-4 sm:p-4 ${
                isDone ? 'bg-ink/5' : ''
              }`}
            >
              <label className="relative flex size-11 flex-none items-center justify-center">
                <input
                  type="checkbox"
                  className={hiddenInput}
                  checked={isDone}
                  disabled={readOnly}
                  aria-label={`Done: ${block.title}, ${block.minutes} minutes`}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    update((p) => setBlockDone(p, date, block.id, checked, new Date()));
                  }}
                />
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center border-2 border-ink font-bold text-transparent transition-colors peer-checked:bg-ink peer-checked:text-paper peer-hover:bg-ink/10 peer-checked:peer-hover:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent peer-disabled:opacity-50"
                >
                  ✓
                </span>
              </label>
              <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                <h3
                  className={`mt-2 font-display text-lg leading-tight font-bold tracking-tight uppercase sm:text-xl ${
                    isDone ? 'text-ink/60 line-through decoration-2' : ''
                  }`}
                >
                  {block.title}{' '}
                  <span className="font-mono text-xs font-normal tracking-[0.15em] whitespace-nowrap text-ink/70 no-underline">
                    {block.minutes} min
                  </span>
                </h3>
                <p className={muted}>{block.description}</p>
                {block.id === 'check' && (
                  <div className="flex flex-col gap-2">
                    {RATED_SKILLS.map((skill) => {
                      const current = ratingOf(log, skill);
                      return (
                        <div key={skill} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="min-w-28 font-bold" id={`rate-${skill}`}>
                            {SKILL_LABEL[skill]}
                          </span>
                          <div className={segmented} role="radiogroup" aria-labelledby={`rate-${skill}`}>
                            {RATINGS.map((rating) => (
                              <button
                                key={rating}
                                type="button"
                                role="radio"
                                className={segmentedItem}
                                aria-checked={current === rating}
                                disabled={readOnly}
                                onClick={() => update((p) => setRating(p, date, skill, rating, new Date()))}
                              >
                                {RATING_LABEL[rating]}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {link && (
                  <Link to={link.to} className={button.outline}>
                    {link.label} <Arrow />
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
