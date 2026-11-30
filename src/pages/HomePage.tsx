import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SKILLS, lessonsFor } from '../lessons/curriculum';
import { useProgress } from '../progress/useProgress';
import { DaySession } from '../components/DaySession';
import { currentStreak } from '../progress/progress';
import { nextPracticeDay, planFor } from '../progress/routine';
import { Arrow, FullStop, SectionHeading } from '../components/PageHeader';
import { button, label, lead, meter, meterFill, muted, stripLink } from '../components/ui';

const TOOLS = [
  {
    to: '/practice',
    name: 'Free practice',
    blurb: 'Pick any drill and level and keep going as long as you like.',
  },
  {
    to: '/explore',
    name: 'Scale explorer',
    blurb: 'See any scale on the staff and the neck, and hear it played.',
  },
];

const weekdayName = new Intl.DateTimeFormat(undefined, { weekday: 'long' });

export function HomePage() {
  const { progress } = useProgress();
  const [now] = useState(() => new Date());
  const streak = currentStreak(progress, now);
  const practiceDays = progress.settings.practiceDays;
  const plan = planFor(now, practiceDays);
  const next = plan ? null : nextPracticeDay(now, practiceDays);

  const lessonsDone = SKILLS.reduce(
    (sum, skill) => sum + lessonsFor(skill.id).filter((l) => progress.lessons[l.id]?.completed).length,
    0,
  );
  const lessonCount = SKILLS.reduce((sum, skill) => sum + lessonsFor(skill.id).length, 0);

  return (
    <div className="flex flex-col gap-14 sm:gap-20">
      <section className="flex flex-col">
        <div className={`${label} flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3`}>
          <span className="text-ink/60">Bass Base</span>
          <span>/ Home</span>
        </div>
        <h1 className="mt-6 text-[clamp(2.5rem,7vw,6rem)] leading-[0.9] font-bold tracking-[-0.03em] uppercase">
          <FullStop>Learn bass by ear, by eye and by hand.</FullStop>
        </h1>
        <p className={`${lead} mt-6`}>
          Short guided lessons that mix a little theory with a lot of practice: read the bass clef, play
          scales on the neck, and train your ears to hear what you play.
        </p>
        <dl className="mt-10 grid grid-cols-2 gap-y-6 border-y-2 border-ink py-6">
          <div aria-label={`Practice streak: ${streak} day${streak === 1 ? '' : 's'}`}>
            <dt className={`${label} text-ink/60`}>Day streak</dt>
            <dd className="mt-1 text-5xl leading-none font-bold tracking-tight sm:text-6xl">
              {streak}
              <span className="text-accent" aria-hidden="true">
                .
              </span>
            </dd>
          </div>
          <div>
            <dt className={`${label} text-ink/60`}>Lessons done</dt>
            <dd className="mt-1 text-5xl leading-none font-bold tracking-tight sm:text-6xl">
              {lessonsDone}
              <span className="text-2xl text-ink/40 sm:text-3xl">/{lessonCount}</span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="today-title">
        <SectionHeading
          id="today-title"
          title="Today"
          meta={
            <Link to="/calendar" className={`${stripLink} min-h-0 text-ink`}>
              Calendar <Arrow glyph="↗" />
            </Link>
          }
        />
        {plan ? (
          <DaySession date={now} plan={plan} />
        ) : (
          <p className={muted}>Rest day.{next ? ` Next session: ${weekdayName.format(next)}.` : ''}</p>
        )}
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="skills-title">
        <SectionHeading id="skills-title" title="Skills" meta={`${SKILLS.length} tracks`} />
        <div className="grid border-t-2 border-l-2 border-ink sm:grid-cols-2 xl:grid-cols-4">
          {SKILLS.map((skill, i) => {
            const lessons = lessonsFor(skill.id);
            const done = lessons.filter((l) => progress.lessons[l.id]?.completed).length;
            const next = lessons.find((l) => !progress.lessons[l.id]?.completed);
            return (
              <article
                key={skill.id}
                className="flex min-w-0 flex-col gap-3 border-r-2 border-b-2 border-ink p-5"
              >
                <div className={`${label} flex justify-between text-ink/60`}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  <span className={done === lessons.length ? 'font-bold text-ink' : ''}>
                    {done}/{lessons.length}
                  </span>
                </div>
                <h2 className="mt-4 text-3xl leading-none font-bold tracking-tight uppercase sm:text-4xl">
                  <FullStop>{skill.name}</FullStop>
                </h2>
                <p className={muted}>{skill.tagline}</p>
                <div
                  className={`${meter} flex-none`}
                  role="progressbar"
                  aria-label={`${skill.name} lessons completed`}
                  aria-valuemin={0}
                  aria-valuemax={lessons.length}
                  aria-valuenow={done}
                >
                  <div className={meterFill} style={{ width: `${(done / lessons.length) * 100}%` }} />
                </div>
                <div className="mt-auto flex flex-col gap-2 pt-3">
                  {next ? (
                    <Link to={`/lesson/${next.id}`} className={`${button.primary} justify-between text-left`}>
                      <span>
                        {done === 0 ? 'Start' : 'Continue'}: {next.title}
                      </span>
                      <Arrow />
                    </Link>
                  ) : (
                    <Link to="/practice" className={`${button.primary} justify-between text-left`}>
                      <span>All done. Keep practising</span>
                      <Arrow />
                    </Link>
                  )}
                  <Link to={`/learn/${skill.id}`} className={button.outline}>
                    All lessons
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="tools-title">
        <SectionHeading id="tools-title" title="Tools" />
        <div className="grid border-t-2 border-l-2 border-ink md:grid-cols-2">
          {TOOLS.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="group flex flex-col gap-2 border-r-2 border-b-2 border-ink p-5 transition-colors hover:bg-ink hover:text-paper"
            >
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-2xl font-bold tracking-tight uppercase sm:text-3xl">
                  <FullStop>{tool.name}</FullStop>
                </span>
                <Arrow />
              </span>
              <span className="opacity-70">{tool.blurb}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
