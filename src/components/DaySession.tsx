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
    <div className="session">
      <p className="session__summary">
        Session {plan.session} of 5 · {plan.minutes} min · {done} of {plan.blocks.length} blocks done
      </p>
      <ol className="session__blocks">
        {plan.blocks.map((block) => {
          const isDone = blockDone(log, block.id);
          const link = readOnly ? null : startLink(block, progress);
          return (
            <li key={block.id} className={`session-block${isDone ? ' session-block--done' : ''}`}>
              <label className="session-block__tick">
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
              </label>
              <div className="session-block__body">
                <h3 className="session-block__title">
                  {block.title} <span className="session-block__minutes">{block.minutes} min</span>
                </h3>
                <p className="muted">{block.description}</p>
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
                  <Link to={link.to} className="button button--secondary session-block__start">
                    {link.label}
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
