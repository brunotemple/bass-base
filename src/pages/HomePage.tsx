import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SKILLS, lessonsFor } from '../lessons/curriculum';
import { useProgress } from '../progress/useProgress';
import { DaySession } from '../components/DaySession';
import { currentStreak } from '../progress/progress';
import { nextPracticeDay, planFor } from '../progress/routine';

const weekdayName = new Intl.DateTimeFormat(undefined, { weekday: 'long' });

export function HomePage() {
  const { progress } = useProgress();
  const [now] = useState(() => new Date());
  const streak = currentStreak(progress, now);
  const practiceDays = progress.settings.practiceDays;
  const plan = planFor(now, practiceDays);
  const next = plan ? null : nextPracticeDay(now, practiceDays);

  return (
    <div className="page">
      <section className="hero">
        <div>
          <h1>Learn bass by ear, by eye and by hand.</h1>
          <p className="lead">
            Short guided lessons that mix a little theory with a lot of practice: read the bass clef, play
            scales on the neck, and train your ears to hear what you play.
          </p>
        </div>
        <div className="streak" aria-label={`Practice streak: ${streak} day${streak === 1 ? '' : 's'}`}>
          <span className="streak__number">{streak}</span>
          <span className="streak__label">day streak</span>
        </div>
      </section>

      <section className="card today" aria-labelledby="today-title">
        <h2 id="today-title">Today</h2>
        {plan ? (
          <DaySession date={now} plan={plan} />
        ) : (
          <p className="muted">Rest day.{next ? ` Next session: ${weekdayName.format(next)}.` : ''}</p>
        )}
        <div className="card__actions">
          <Link to="/calendar" className="button button--ghost">
            Open calendar
          </Link>
        </div>
      </section>

      <section className="skill-grid" aria-label="Skills">
        {SKILLS.map((skill) => {
          const lessons = lessonsFor(skill.id);
          const done = lessons.filter((l) => progress.lessons[l.id]?.completed).length;
          const next = lessons.find((l) => !progress.lessons[l.id]?.completed);
          return (
            <article key={skill.id} className={`card skill-card skill-card--${skill.id}`}>
              <h2>{skill.name}</h2>
              <p>{skill.tagline}</p>
              <div
                className="meter"
                role="progressbar"
                aria-label={`${skill.name} lessons completed`}
                aria-valuemin={0}
                aria-valuemax={lessons.length}
                aria-valuenow={done}
              >
                <div className="meter__fill" style={{ width: `${(done / lessons.length) * 100}%` }} />
              </div>
              <p className="muted">
                {done} of {lessons.length} lessons
              </p>
              <div className="card__actions">
                {next ? (
                  <Link to={`/lesson/${next.id}`} className="button button--primary">
                    {done === 0 ? 'Start' : 'Continue'}: {next.title}
                  </Link>
                ) : (
                  <Link to="/practice" className="button button--primary">
                    All done. Keep practising
                  </Link>
                )}
                <Link to={`/learn/${skill.id}`} className="button button--ghost">
                  All lessons
                </Link>
              </div>
            </article>
          );
        })}
      </section>

      <section className="card tools">
        <div>
          <h2>Free practice</h2>
          <p>Pick any drill and level and keep going as long as you like.</p>
          <Link to="/practice" className="button button--secondary">
            Open practice
          </Link>
        </div>
        <div>
          <h2>Scale explorer</h2>
          <p>See any scale on the staff and the neck, and hear it played.</p>
          <Link to="/explore" className="button button--secondary">
            Open explorer
          </Link>
        </div>
      </section>
    </div>
  );
}
