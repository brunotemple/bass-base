import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { DaySession } from '../components/DaySession';
import { MAX_PRACTICE_DAYS, dayKey } from '../progress/progress';
import { dayStatus, monthGrid, planFor, weekOrder, type DayStatus } from '../progress/routine';
import { useProgress } from '../progress/useProgress';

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
    <div className="page">
      <h1>Practice calendar</h1>
      <p className="lead">
        Five sessions a week: reading, ear training, and scales or chords. Tick each block when you finish it;
        a day is done once every block is ticked.
      </p>

      <section className="card calendar" aria-label="Calendar">
        <div className="calendar__header">
          <button
            type="button"
            className="button button--ghost"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
          >
            <ChevronLeft aria-hidden="true" size={20} strokeWidth={2.5} />
          </button>
          <h2 className="calendar__title">{monthTitle.format(new Date(month.year, month.month, 1))}</h2>
          <button
            type="button"
            className="button button--ghost"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
          >
            <ChevronRight aria-hidden="true" size={20} strokeWidth={2.5} />
          </button>
        </div>
        <table className="calendar__grid">
          <thead>
            <tr>
              {WEEKDAYS.map((name) => (
                <th key={name} scope="col" abbr={name}>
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
                    <td key={j}>
                      <button
                        type="button"
                        className={`calendar__day calendar__day--${status}${isToday ? ' calendar__day--today' : ''}`}
                        aria-pressed={key === dayKey(selected)}
                        aria-label={`${longDate.format(date)}${isToday ? ', today' : ''}: ${STATUS_LABEL[status]}`}
                        onClick={() => setSelected(date)}
                      >
                        {date.getDate()}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="calendar__legend" aria-label="Legend">
          {LEGEND.map((status) => (
            <li key={status}>
              <span className={`calendar__swatch calendar__day--${status}`} aria-hidden="true" />
              {STATUS_LABEL[status]}
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="selected-day">
        <h2 id="selected-day">{longDate.format(selected)}</h2>
        {plan ? (
          <DaySession date={selected} plan={plan} readOnly={isFuture} />
        ) : (
          <p className="muted">Rest day. Pick your practice days below.</p>
        )}
      </section>

      <section className="card">
        <fieldset className="field">
          <legend className="field__label">Practice days (up to {MAX_PRACTICE_DAYS})</legend>
          <div className="chips">
            {WEEKDAYS.map((name, i) => {
              const weekday = WEEKDAY_NUMBER[i];
              const on = practiceDays.includes(weekday);
              const full = practiceDays.length >= MAX_PRACTICE_DAYS;
              return (
                <label key={name} className="chip">
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={(on && practiceDays.length === 1) || (!on && full)}
                    onChange={(e) => toggleDay(weekday, e.target.checked)}
                  />
                  {name.slice(0, 3)}
                </label>
              );
            })}
          </div>
          <p className="muted">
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
