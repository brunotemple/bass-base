import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SKILLS, lessonsFor } from '../lessons/curriculum';
import { useProgress } from '../progress/useProgress';
import { DaySession } from '../components/DaySession';
import { currentStreak } from '../progress/progress';
import { dayStatus, nextPracticeDay, planFor, type DayStatus } from '../progress/routine';

const weekdayName = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
const weekdayInitial = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' });
const fullDay = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

const STATUS_TEXT: Record<DayStatus, string> = {
  rest: 'rest day',
  done: 'done',
  partial: 'partly done',
  missed: 'missed',
  todo: 'to do',
  upcoming: 'coming up',
  untracked: 'not tracked',
};

/** Monday to Sunday of the week that contains `date`. */
function weekOf(date: Date): Date[] {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from(
    { length: 7 },
    (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i),
  );
}

function WeekStrip({ now }: { now: Date }) {
  const { progress } = useProgress();
  return (
    <section className="side-section" aria-labelledby="week-title">
      <div className="side-section__head">
        <h2 id="week-title" className="side-title">
          This week
        </h2>
        <Link to="/calendar">Calendar</Link>
      </div>
      <ol className="weekstrip">
        {weekOf(now).map((day) => {
          const status = dayStatus(progress, day, now);
          const isToday = day.toDateString() === now.toDateString();
          return (
            <li
              key={day.toISOString()}
              className={`weekstrip__day weekstrip__day--${status}${isToday ? ' is-today' : ''}`}
            >
              <span aria-hidden="true">{weekdayInitial.format(day)}</span>
              <span className="sr-only">
                {fullDay.format(day)}
                {isToday ? ', today' : ''}: {STATUS_TEXT[status]}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function SkillProgress() {
  const { progress } = useProgress();
  return (
    <section className="side-section" aria-labelledby="skills-title">
      <h2 id="skills-title" className="side-title">
        Skills
      </h2>
      <ul className="skill-list">
        {SKILLS.map((skill) => {
          const lessons = lessonsFor(skill.id);
          const done = lessons.filter((l) => progress.lessons[l.id]?.completed).length;
          const next = lessons.find((l) => !progress.lessons[l.id]?.completed);
          return (
            <li key={skill.id} className="skill-row" data-skill={skill.id}>
              <Link to={`/learn/${skill.id}`} className="skill-row__link">
                <span className="tape-swatch" aria-hidden="true" />
                <span className="skill-row__name">{skill.name}</span>
                <span className="skill-row__count">
                  {done} of {lessons.length}
                </span>
              </Link>
              <div
                className="tape-meter"
                role="progressbar"
                aria-label={`${skill.name} lessons completed`}
                aria-valuemin={0}
                aria-valuemax={lessons.length}
                aria-valuenow={done}
              >
                <div className="tape-meter__fill" style={{ width: `${(done / lessons.length) * 100}%` }} />
              </div>
              <p className="skill-row__next">
                {next ? (
                  <>
                    Next: <Link to={`/lesson/${next.id}`}>{next.title}</Link>
                  </>
                ) : (
                  'All lessons done'
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function HomePage() {
  const { progress } = useProgress();
  const [now] = useState(() => new Date());
  const streak = currentStreak(progress, now);
  const practiceDays = progress.settings.practiceDays;
  const plan = planFor(now, practiceDays);
  const next = plan ? null : nextPracticeDay(now, practiceDays);

  return (
    <div className="page home">
      <header className="page-head">
        <div>
          <h1 className="page-title">Today</h1>
          <p className="page-head__meta">{longDate.format(now)}</p>
        </div>
        <p className="streak" aria-label={`Practice streak: ${streak} day${streak === 1 ? '' : 's'}`}>
          <span className="streak__number" aria-hidden="true">
            {streak}
          </span>
          <span className="streak__label" aria-hidden="true">
            day streak
          </span>
        </p>
      </header>

      <div className="home__grid">
        <section className="home__today" aria-label="Today’s session">
          {plan ? (
            <DaySession date={now} plan={plan} emphasiseNext />
          ) : (
            <div className="session session--rest">
              <p className="rest__title">Rest day</p>
              <p className="rest__text">
                {next ? `Next session: ${weekdayName.format(next)}. ` : ''}Free practice and the explorer are
                open any day.
              </p>
              <Link to="/practice" className="button button--primary">
                Open practice
              </Link>
            </div>
          )}
        </section>

        <div className="home__side">
          <WeekStrip now={now} />
          <SkillProgress />
          <section className="side-section" aria-labelledby="free-title">
            <h2 id="free-title" className="side-title">
              Free play
            </h2>
            <p className="side-section__text">Any drill, any level, as long as you like.</p>
            <div className="side-section__actions">
              <Link to="/practice" className="button button--ghost">
                Practice
              </Link>
              <Link to="/explore" className="button button--ghost">
                Scale explorer
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
