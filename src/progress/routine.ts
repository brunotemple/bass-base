/**
 * The weekly practice plan and the calendar built on it (pure, no React).
 *
 * Five sessions a week, on the weekdays the learner picks (Monday to Friday by
 * default). Sessions 1 and 3 practise scales, sessions 2 and 4 chords, and
 * session 5 is a shorter review plus a self-check rating each skill.
 *
 * Ticks are stored per calendar day in `progress.routine`, each with the time
 * it changed, so the latest change wins when two devices sync (see sync.ts).
 */
import { dayKey, touchStreak, type Mark, type Progress, type Rating, type RoutineDay } from './progress';

export type BlockId = 'warmup' | 'reading' | 'ear' | 'scales' | 'chords' | 'check';
export const BLOCK_IDS: readonly BlockId[] = ['warmup', 'reading', 'ear', 'scales', 'chords', 'check'];

/** Skills rated in the weekly self-check. */
export type RatedSkill = 'reading' | 'ear' | 'scales' | 'chords';
export const RATED_SKILLS: readonly RatedSkill[] = ['reading', 'ear', 'scales', 'chords'];
export const RATINGS: readonly Rating[] = ['easy', 'ok', 'hard'];

export interface PracticeBlock {
  id: BlockId;
  title: string;
  minutes: number;
  description: string;
}

export interface SessionPlan {
  /** 1 to 5: which session of the week this is. */
  session: number;
  blocks: PracticeBlock[];
  minutes: number;
}

const WARM_UP: PracticeBlock = {
  id: 'warmup',
  title: 'Warm-up',
  minutes: 2,
  description: 'Tune up, then play the open strings and a chromatic run to the metronome.',
};
const READING: PracticeBlock = {
  id: 'reading',
  title: 'Reading',
  minutes: 12,
  description: 'Name and find notes on the staff, then read and play a short line on your bass.',
};
const EAR: PracticeBlock = {
  id: 'ear',
  title: 'Ear training',
  minutes: 8,
  description: 'Intervals and finding notes by ear, then a minute of just listening.',
};
const SCALES: PracticeBlock = {
  id: 'scales',
  title: 'Scales',
  minutes: 8,
  description: 'Play the scale through several keys with the metronome, then a quick degree quiz.',
};
const CHORDS: PracticeBlock = {
  id: 'chords',
  title: 'Chords',
  minutes: 8,
  description: 'Play chord shapes on your bass, then spell or hear a few chords.',
};

const SESSIONS: readonly PracticeBlock[][] = [
  [WARM_UP, READING, EAR, SCALES],
  [WARM_UP, READING, EAR, CHORDS],
  [WARM_UP, READING, EAR, SCALES],
  [WARM_UP, READING, EAR, CHORDS],
  [
    { ...READING, minutes: 6, description: 'Review: name and find notes on the staff.' },
    { ...EAR, minutes: 5, description: 'Review: intervals and finding notes by ear.' },
    { ...SCALES, minutes: 4, description: 'Play the scale you worked on this week.' },
    {
      id: 'check',
      title: 'Weekly check',
      minutes: 5,
      description: 'Rate how each skill felt this week: easy, OK or hard.',
    },
  ],
];

export function sessionPlan(session: number): SessionPlan {
  const blocks = SESSIONS[session - 1];
  if (!blocks) throw new Error(`No session ${session}`);
  return { session, blocks, minutes: blocks.reduce((sum, b) => sum + b.minutes, 0) };
}

/** Weekday (0 Sunday) to its place in a Monday-first week. */
function mondayFirst(weekday: number): number {
  return (weekday + 6) % 7;
}

/** Practice weekdays in week order, Monday first. */
export function weekOrder(practiceDays: readonly number[]): number[] {
  return [...practiceDays].sort((a, b) => mondayFirst(a) - mondayFirst(b));
}

/** The plan for a calendar day, or null on a rest day. */
export function planFor(date: Date, practiceDays: readonly number[]): SessionPlan | null {
  const index = weekOrder(practiceDays).indexOf(date.getDay());
  return index === -1 ? null : sessionPlan(index + 1);
}

/** The next practice day after `date`, within a week. */
export function nextPracticeDay(date: Date, practiceDays: readonly number[]): Date | null {
  for (let i = 1; i <= 7; i++) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + i);
    if (practiceDays.includes(next.getDay())) return next;
  }
  return null;
}

export function blockDone(log: RoutineDay | undefined, block: BlockId): boolean {
  return log?.blocks[block]?.value === true;
}

export function ratingOf(log: RoutineDay | undefined, skill: RatedSkill): Rating | null {
  return log?.ratings[skill]?.value ?? null;
}

export type DayStatus = 'rest' | 'done' | 'partial' | 'missed' | 'todo' | 'upcoming' | 'untracked';

/** The first day anything was ticked, or null if nothing ever was. */
export function firstTrackedDay(progress: Progress): string | null {
  const days = Object.keys(progress.routine).sort();
  return days[0] ?? null;
}

/**
 * How a calendar day looks: `today` is the learner's current day. Days before
 * the calendar was first used are "untracked", not "missed".
 */
export function dayStatus(progress: Progress, date: Date, today: Date): DayStatus {
  const plan = planFor(date, progress.settings.practiceDays);
  if (!plan) return 'rest';
  const log = progress.routine[dayKey(date)];
  const done = plan.blocks.filter((b) => blockDone(log, b.id)).length;
  if (done === plan.blocks.length) return 'done';
  const key = dayKey(date);
  const todayKey = dayKey(today);
  if (key > todayKey) return 'upcoming';
  if (done > 0) return 'partial';
  if (key === todayKey) return 'todo';
  const first = firstTrackedDay(progress);
  return first !== null && key > first ? 'missed' : 'untracked';
}

function withDay(progress: Progress, key: string, change: (day: RoutineDay) => RoutineDay): Progress {
  const day = progress.routine[key] ?? { blocks: {}, ratings: {} };
  return { ...progress, routine: { ...progress.routine, [key]: change(day) } };
}

/** A change time that never goes backwards, so a new tick always wins over the one it replaces. */
function changeTime(previous: Mark<unknown> | undefined, now: Date): number {
  return Math.max(now.getTime(), (previous?.at ?? 0) + 1);
}

/**
 * Tick or untick a block on a day. Finishing today's whole session counts today
 * for the streak.
 */
export function setBlockDone(
  progress: Progress,
  date: Date,
  block: BlockId,
  done: boolean,
  now: Date,
): Progress {
  const key = dayKey(date);
  const next = withDay(progress, key, (day) => ({
    ...day,
    blocks: { ...day.blocks, [block]: { value: done, at: changeTime(day.blocks[block], now) } },
  }));
  const complete = dayStatus(next, date, now) === 'done';
  return done && complete && key === dayKey(now) ? touchStreak(next, now) : next;
}

export function setRating(
  progress: Progress,
  date: Date,
  skill: RatedSkill,
  rating: Rating,
  now: Date,
): Progress {
  return withDay(progress, dayKey(date), (day) => ({
    ...day,
    ratings: { ...day.ratings, [skill]: { value: rating, at: changeTime(day.ratings[skill], now) } },
  }));
}

/** The weeks of a month as rows of seven days, Monday first; days outside the month are null. */
export function monthGrid(year: number, month: number): (Date | null)[][] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: mondayFirst(first.getDay()) }, () => null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
