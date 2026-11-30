import { describe, expect, it } from 'vitest';
import { emptyProgress, type Progress } from './progress';
import {
  dayStatus,
  monthGrid,
  nextPracticeDay,
  planFor,
  ratingOf,
  sessionPlan,
  setBlockDone,
  setRating,
  weekOrder,
} from './routine';

const day = (s: string) => new Date(`${s}T12:00:00`);
// 2026-11-23 is a Monday.
const MON = day('2026-11-23');
const TUE = day('2026-11-24');
const SAT = day('2026-11-28');
const SUN = day('2026-11-29');

function withDays(days: number[]): Progress {
  const p = emptyProgress();
  return { ...p, settings: { ...p.settings, practiceDays: days } };
}

function finish(p: Progress, date: Date, now: Date): Progress {
  const plan = planFor(date, p.settings.practiceDays);
  if (!plan) throw new Error('rest day');
  return plan.blocks.reduce((acc, b) => setBlockDone(acc, date, b.id, true, now), p);
}

describe('session plans', () => {
  it('follows the agreed 30-minute plan', () => {
    const summary = (n: number) => sessionPlan(n).blocks.map((b) => `${b.id} ${b.minutes}`);
    expect(summary(1)).toEqual(['warmup 2', 'reading 12', 'ear 8', 'scales 8']);
    expect(summary(2)).toEqual(['warmup 2', 'reading 12', 'ear 8', 'chords 8']);
    expect(summary(3)).toEqual(summary(1));
    expect(summary(4)).toEqual(summary(2));
    expect(summary(5)).toEqual(['reading 6', 'ear 5', 'scales 4', 'check 5']);
    expect([1, 2, 3, 4].map((n) => sessionPlan(n).minutes)).toEqual([30, 30, 30, 30]);
    expect(sessionPlan(5).minutes).toBe(20);
  });

  it('numbers sessions through a Monday-first week', () => {
    expect(planFor(MON, [1, 2, 3, 4, 5])?.session).toBe(1);
    expect(planFor(day('2026-11-27'), [1, 2, 3, 4, 5])?.session).toBe(5);
    expect(planFor(SAT, [1, 2, 3, 4, 5])).toBeNull();
    expect(weekOrder([0, 6, 2])).toEqual([2, 6, 0]);
    expect(planFor(SUN, [0, 6, 2])?.session).toBe(3);
    expect(planFor(TUE, [0, 6, 2])?.session).toBe(1);
  });

  it('finds the next practice day', () => {
    expect(nextPracticeDay(day('2026-11-27'), [1, 2, 3, 4, 5])?.getDate()).toBe(30);
    expect(nextPracticeDay(MON, [1])?.getDate()).toBe(30);
  });
});

describe('day status', () => {
  const p = withDays([1, 2, 3, 4, 5]);

  it('marks rest, todo, upcoming and missed days', () => {
    const started = setBlockDone(p, day('2026-11-20'), 'reading', true, day('2026-11-20'));
    expect(dayStatus(started, SAT, TUE)).toBe('rest');
    expect(dayStatus(started, TUE, TUE)).toBe('todo');
    expect(dayStatus(started, day('2026-11-25'), TUE)).toBe('upcoming');
    expect(dayStatus(started, MON, TUE)).toBe('missed');
  });

  it('does not count days before the calendar was first used as missed', () => {
    expect(dayStatus(p, MON, TUE)).toBe('untracked');
    const started = setBlockDone(p, TUE, 'reading', true, TUE);
    expect(dayStatus(started, MON, day('2026-11-26'))).toBe('untracked');
    expect(dayStatus(started, day('2026-11-25'), day('2026-11-26'))).toBe('missed');
  });

  it('is partial until every block is ticked, then done', () => {
    let q = setBlockDone(p, MON, 'reading', true, TUE);
    expect(dayStatus(q, MON, TUE)).toBe('partial');
    q = finish(q, MON, TUE);
    expect(dayStatus(q, MON, TUE)).toBe('done');
    q = setBlockDone(q, MON, 'warmup', false, TUE);
    expect(dayStatus(q, MON, TUE)).toBe('partial');
  });
});

describe('ticking', () => {
  it('counts a finished session today for the streak, but not a past one', () => {
    const p = withDays([1, 2, 3, 4, 5]);
    expect(finish(p, MON, MON).streak).toEqual({ lastDay: '2026-11-23', count: 1 });
    expect(finish(p, MON, TUE).streak.count).toBe(0);
    expect(setBlockDone(p, MON, 'reading', true, MON).streak.count).toBe(0);
  });

  it('stamps every change later than the one before, even if the clock goes back', () => {
    const p = setBlockDone(emptyProgress(), MON, 'reading', true, day('2026-11-24'));
    const q = setBlockDone(p, MON, 'reading', false, day('2026-11-23'));
    const before = p.routine['2026-11-23'].blocks.reading.at;
    expect(q.routine['2026-11-23'].blocks.reading).toEqual({ value: false, at: before + 1 });
  });

  it('records self-check ratings', () => {
    const p = setRating(emptyProgress(), MON, 'ear', 'hard', MON);
    expect(ratingOf(p.routine['2026-11-23'], 'ear')).toBe('hard');
    expect(ratingOf(p.routine['2026-11-23'], 'reading')).toBeNull();
  });
});

describe('monthGrid', () => {
  it('lays out a month in Monday-first weeks', () => {
    const weeks = monthGrid(2026, 10); // November 2026 starts on a Sunday.
    expect(weeks).toHaveLength(6);
    expect(weeks[0].slice(0, 6)).toEqual([null, null, null, null, null, null]);
    expect(weeks[0][6]?.getDate()).toBe(1);
    expect(weeks[5][0]?.getDate()).toBe(30);
    expect(weeks.flat().filter(Boolean)).toHaveLength(30);
  });
});
