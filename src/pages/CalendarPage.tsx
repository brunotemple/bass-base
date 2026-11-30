import { useState } from 'react';
import { DaySession } from '../components/DaySession';
import { MAX_PRACTICE_DAYS, dayKey } from '../progress/progress';
import { dayStatus, monthGrid, planFor, weekOrder, type DayStatus } from '../progress/routine';
import { useProgress } from '../progress/useProgress';
import { PageHeader, SectionHeading } from '../components/PageHeader';
import { button, chip, field, hiddenInput, label, muted } from '../components/ui';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** Monday-first position to JavaScript weekday (0 Sunday). */
const WEEKDAY_NUMBER = [1, 2, 3, 4, 5, 6, 0];

const STATUS_LABEL: Record<DayStatus, string> = {
  rest: 'rest day',
  done: 'done',
  partial: 'partly done',
  missed: 'missed',
  todo: 'to do today',
  upcoming: 'upcoming',
  untracked: 'before you started',
};

/** How each day looks: ink for done, orange for missed, fainter ink for days that don't count yet. */
const DAY_STYLE: Record<DayStatus, string> = {
  rest: 'border-transparent text-ink/40',
  untracked: 'border-ink/20 text-ink/50',
  upcoming: 'border-ink/40',
  todo: 'border-ink',
  partial: 'border-ink bg-ink/25',
  done: 'border-ink bg-ink text-paper',
  missed: 'border-accent bg-accent/15',
};

const LEGEND: DayStatus[] = ['done', 'partial', 'missed', 'upcoming', 'rest', 'untracked'];

const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
const monthTitle = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });

export function CalendarPage() {
  const { progress, update } = useProgress();
  const [today] = useState(() => new Date());
  const [month, setMonth] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() }));
  const [selected, setSelected] = useState(today);
  const practiceDays = progress.settings.practiceDays;

  const plan = planFor(selected, practiceDays);
  const isFuture = dayKey(selected) > dayKey(today);

  const shiftMonth = (delta: number) =>
    setMonth(({ year, month: m }) => {
      const d = new Date(year, m + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  const toggleDay = (weekday: number, on: boolean) =>
    update((p) => {
      const days = on
        ? [...p.settings.practiceDays, weekday]
        : p.settings.practiceDays.filter((d) => d !== weekday);
      return { ...p, settings: { ...p.settings, practiceDays: days.sort((a, b) => a - b) } };
    });

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        kicker="Five sessions a week"
        section="Calendar"
        title="Practice calendar"
        lead="Five sessions a week: reading, ear training, and scales or chords. Tick each block when you finish it; a day is done once every block is ticked."
      />

      <section className="flex flex-col gap-4" aria-label="Calendar">
        <div className="flex items-center justify-between gap-2 border-b-2 border-ink pb-3">
          <button
            type="button"
            className={`${button.outline} ${button.square}`}
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
          >
            ‹
          </button>
          <h2 className="text-2xl leading-none font-bold tracking-tight uppercase sm:text-3xl">
            {monthTitle.format(new Date(month.year, month.month, 1))}
          </h2>
          <button
            type="button"
            className={`${button.outline} ${button.square}`}
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
          >
            ›
          </button>
        </div>
        <table className="w-full table-fixed border-separate border-spacing-0.5 sm:border-spacing-1">
          <thead>
            <tr>
              {WEEKDAYS.map((name) => (
                <th key={name} scope="col" abbr={name} className={`${label} pb-1 font-normal text-ink/60`}>
                  {name.slice(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthGrid(month.year, month.month).map((week, i) => (
              <tr key={i}>
                {week.map((date, j) => {
                  if (!date) return <td key={j} />;
                  const status = dayStatus(progress, date, today);
                  const key = dayKey(date);
                  const isToday = key === dayKey(today);
                  return (
                    <td key={j} className="p-0">
                      <button
                        type="button"
                        className={`relative min-h-11 w-full border-2 font-mono text-sm font-bold transition-colors hover:border-ink aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-ink sm:min-h-14 sm:text-base ${DAY_STYLE[status]}`}
                        aria-pressed={key === dayKey(selected)}
                        aria-label={`${longDate.format(date)}${isToday ? ', today' : ''}: ${STATUS_LABEL[status]}`}
                        onClick={() => setSelected(date)}
                      >
                        {date.getDate()}
                        {isToday && (
                          <span
                            className="absolute bottom-1 left-1/2 h-1 w-4 -translate-x-1/2 bg-accent"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className={`${label} flex flex-wrap gap-x-5 gap-y-2 text-ink/70`} aria-label="Legend">
          {LEGEND.map((status) => (
            <li key={status} className="inline-flex items-center gap-2">
              <span className={`inline-block size-3.5 border-2 ${DAY_STYLE[status]}`} aria-hidden="true" />
              {STATUS_LABEL[status]}
            </li>
          ))}
          <li className="inline-flex items-center gap-2">
            <span className="inline-block h-1 w-4 bg-accent" aria-hidden="true" />
            today
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="selected-day">
        <SectionHeading id="selected-day" title={longDate.format(selected)} />
        {plan ? (
          <DaySession date={selected} plan={plan} readOnly={isFuture} />
        ) : (
          <p className={muted}>Rest day. Pick your practice days below.</p>
        )}
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="practice-days">
        <SectionHeading id="practice-days" title="Practice days" meta={`Up to ${MAX_PRACTICE_DAYS}`} />
        <fieldset className={field}>
          <legend className="sr-only">Practice days (up to {MAX_PRACTICE_DAYS})</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((name, i) => {
              const weekday = WEEKDAY_NUMBER[i];
              const on = practiceDays.includes(weekday);
              const full = practiceDays.length >= MAX_PRACTICE_DAYS;
              return (
                <label key={name} className={chip}>
                  <input
                    type="checkbox"
                    className={hiddenInput}
                    checked={on}
                    disabled={(on && practiceDays.length === 1) || (!on && full)}
                    onChange={(e) => toggleDay(weekday, e.target.checked)}
                  />
                  {name.slice(0, 3)}
                </label>
              );
            })}
          </div>
          <p className={`${muted} mt-2`}>
            Sessions follow the week from Monday:{' '}
            {weekOrder(practiceDays)
              .map((d, i) => `${WEEKDAYS[WEEKDAY_NUMBER.indexOf(d)].slice(0, 3)} ${i + 1}`)
              .join(', ')}
            . Saved on this device.
          </p>
        </fieldset>
      </section>
    </div>
  );
}
