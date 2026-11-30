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
  type BlockId,
  type PracticeBlock,
  type RatedSkill,
  type SessionPlan,
} from '../progress/routine';
import { useProgress } from '../progress/useProgress';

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
  /** Set the first unfinished block large, as the one to play now (Today). */
  emphasiseNext?: boolean;
}

/** Blocks are drawn against a 15-minute scale, so a tape's length is its duration. */
const SCALE_MINUTES = 15;

const SKILL_BLOCKS = new Set<BlockId>(['reading', 'ear', 'scales', 'chords']);

/** One day's session as a setlist: numbered blocks with their minutes, a Start button and a Done tick. */
export function DaySession({ date, plan, readOnly = false, emphasiseNext = false }: DaySessionProps) {
  const { progress, update } = useProgress();
  const log = progress.routine[dayKey(date)];
  const done = plan.blocks.filter((b) => blockDone(log, b.id)).length;
  const nextId = emphasiseNext && !readOnly ? plan.blocks.find((b) => !blockDone(log, b.id))?.id : undefined;

  return (
    <div className="session">
      <p className="session__summary">
        Session {plan.session} of 5 · {plan.minutes} min · {done} of {plan.blocks.length} blocks done
      </p>
      <ol className="setlist">
        {plan.blocks.map((block, i) => {
          const isDone = blockDone(log, block.id);
          const isNext = block.id === nextId;
          const link = readOnly ? null : startLink(block, progress);
          const classes = ['setlist__row', isDone && 'is-done', isNext && 'is-next']
            .filter(Boolean)
            .join(' ');
          return (
            <li
              key={block.id}
              className={classes}
              data-skill={SKILL_BLOCKS.has(block.id) ? block.id : undefined}
            >
              <span className="setlist__num" aria-hidden="true">
                {i + 1}
              </span>
              <div className="setlist__main">
                <h3 className="setlist__title">
                  <span className="setlist__name">{block.title}</span>
                </h3>
                {!isDone && (
                  <>
                    <span
                      className="setlist__tape"
                      aria-hidden="true"
                      style={{ width: `${Math.min(100, (block.minutes / SCALE_MINUTES) * 100)}%` }}
                    />
                    <p className="setlist__desc">{block.description}</p>
                    {block.id === 'check' && (
                      <div className="ratings">
                        {RATED_SKILLS.map((skill) => {
                          const current = ratingOf(log, skill);
                          return (
                            <div key={skill} className="ratings__row">
                              <span className="ratings__skill" id={`rate-${skill}`}>
                                {SKILL_LABEL[skill]}
                              </span>
                              <div className="segmented" role="radiogroup" aria-labelledby={`rate-${skill}`}>
                                {RATINGS.map((rating) => (
                                  <button
                                    key={rating}
                                    type="button"
                                    role="radio"
                                    className="segmented__item"
                                    aria-checked={current === rating}
                                    disabled={readOnly}
                                    onClick={() =>
                                      update((p) => setRating(p, date, skill, rating, new Date()))
                                    }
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
                      <Link
                        to={link.to}
                        className={`button ${isNext ? 'button--primary button--large' : 'button--ghost'} setlist__start`}
                      >
                        {link.label}
                      </Link>
                    )}
                  </>
                )}
              </div>
              <div className="setlist__side">
                <span className="setlist__minutes">{block.minutes} min</span>
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={isDone}
                    disabled={readOnly}
                    aria-label={`Done: ${block.title}, ${block.minutes} minutes`}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      update((p) => setBlockDone(p, date, block.id, checked, new Date()));
                    }}
                  />
                  <span aria-hidden="true">Done</span>
                </label>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
