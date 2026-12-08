/**
 * Learner progress, saved in this browser. Signed-in learners also sync it to
 * the cloud (see sync.ts and cloud/).
 *
 * Everything that touches localStorage is wrapped in try/catch: storage can be
 * unavailable (private mode, blocked site data), and the app must still work.
 */

import { isBassId, type BassId } from '../music/fretboard';

export interface LessonRecord {
  completed: boolean;
  /** Best score from 0 to 1. */
  bestScore: number;
  attempts: number;
}

export interface PracticeRecord {
  correct: number;
  total: number;
}

export interface Settings {
  /** Play everything an octave higher for small speakers. */
  octaveUp: boolean;
  /**
   * Measured delay from hearing a click to the app seeing a tap or a played
   * note, in ms. Subtracted before grading rhythm. Set on the Tuner page.
   */
  tapLatencyMs: number;
  micLatencyMs: number;
  /** Audio input to listen to (a mic or an audio interface); '' means the browser's default. */
  inputDeviceId: string;
  /** Which input of a two-input interface carries the bass. */
  inputChannel: InputChannel;
  /** Play the input back while the app listens, so the bass can be heard through headphones. */
  hearInput: boolean;
  /** The bass being played: sets the strings on the neck, the tuner and the notes drills accept. */
  bass: BassId;
  /**
   * Weekdays that are practice days (0 Sunday to 6 Saturday), at most five. They set which
   * session of the week (see routine.ts) falls on each calendar day.
   */
  practiceDays: number[];
}

export type InputChannel = 'both' | 'input1' | 'input2';

/** How a skill felt in the weekly self-check. */
export type Rating = 'easy' | 'ok' | 'hard';

/**
 * One value in the practice calendar and when it was last changed (ms since 1970). The time
 * lets two devices agree on the latest change when ticks sync (see sync.ts).
 */
export interface Mark<T> {
  value: T;
  at: number;
}

/** What was ticked and rated on one calendar day. */
export interface RoutineDay {
  /** Keyed by block id ("reading", "warmup", ...): done or not. */
  blocks: Record<string, Mark<boolean>>;
  /** Keyed by skill: the weekly self-check rating. */
  ratings: Record<string, Mark<Rating>>;
}

export interface Progress {
  version: 1;
  lessons: Record<string, LessonRecord>;
  /** Keyed by drill key, e.g. "interval:2". */
  practice: Record<string, PracticeRecord>;
  streak: { lastDay: string | null; count: number };
  /** Practice calendar, keyed by local day ("2026-11-30"). */
  routine: Record<string, RoutineDay>;
  settings: Settings;
}

export const STORAGE_KEY = 'bass-base:progress:v1';

export function emptyProgress(): Progress {
  return {
    version: 1,
    lessons: {},
    practice: {},
    streak: { lastDay: null, count: 0 },
    routine: {},
    settings: {
      octaveUp: false,
      tapLatencyMs: 0,
      micLatencyMs: 0,
      inputDeviceId: '',
      inputChannel: 'both',
      hearInput: false,
      bass: 'four',
      practiceDays: [...DEFAULT_PRACTICE_DAYS],
    },
  };
}

/** Monday to Friday. */
export const DEFAULT_PRACTICE_DAYS: readonly number[] = [1, 2, 3, 4, 5];
/** The plan has five sessions a week. */
export const MAX_PRACTICE_DAYS = 5;

export function loadProgress(storage: Storage | undefined = safeStorage()): Progress {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<Progress>;
    if (parsed.version !== 1) return emptyProgress();
    const base = emptyProgress();
    return {
      ...base,
      ...parsed,
      streak: { ...base.streak, ...parsed.streak },
      routine: parsed.routine ?? {},
      settings: settingsFrom(parsed.settings),
    };
  } catch {
    return emptyProgress();
  }
}

function settingsFrom(saved: Partial<Settings> | undefined): Settings {
  const settings = { ...emptyProgress().settings, ...saved };
  if (!isBassId(settings.bass)) settings.bass = 'four';
  settings.practiceDays = validPracticeDays(settings.practiceDays);
  settings.hearInput = settings.hearInput === true;
  return settings;
}

/** Distinct weekdays 0-6, sorted, between one and five of them; otherwise the default. */
export function validPracticeDays(days: unknown): number[] {
  if (!Array.isArray(days)) return [...DEFAULT_PRACTICE_DAYS];
  const unique = [...new Set(days)].filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6);
  if (unique.length === 0 || unique.length > MAX_PRACTICE_DAYS || unique.length !== days.length) {
    return [...DEFAULT_PRACTICE_DAYS];
  }
  return unique.sort((a, b) => a - b);
}

export function saveProgress(progress: Progress, storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage full or blocked: progress lives for this session only.
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

/** Local calendar day, e.g. "2026-11-28". */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** Count today as a practice day, extending or restarting the streak. */
export function touchStreak(progress: Progress, now: Date): Progress {
  const today = dayKey(now);
  const { lastDay, count } = progress.streak;
  if (lastDay === today) return progress;
  const next = lastDay !== null && daysBetween(lastDay, today) === 1 ? count + 1 : 1;
  return { ...progress, streak: { lastDay: today, count: next } };
}

/** Streak to show: zero if the learner missed yesterday. */
export function currentStreak(progress: Progress, now: Date): number {
  const { lastDay, count } = progress.streak;
  if (!lastDay) return 0;
  return daysBetween(lastDay, dayKey(now)) <= 1 ? count : 0;
}

export function recordLesson(
  progress: Progress,
  lessonId: string,
  score: number,
  passed: boolean,
  now: Date,
): Progress {
  const prev = progress.lessons[lessonId] ?? { completed: false, bestScore: 0, attempts: 0 };
  const lessons = {
    ...progress.lessons,
    [lessonId]: {
      completed: prev.completed || passed,
      bestScore: Math.max(prev.bestScore, score),
      attempts: prev.attempts + 1,
    },
  };
  return touchStreak({ ...progress, lessons }, now);
}

export function recordPractice(progress: Progress, drillKey: string, correct: boolean, now: Date): Progress {
  const prev = progress.practice[drillKey] ?? { correct: 0, total: 0 };
  const practice = {
    ...progress.practice,
    [drillKey]: { correct: prev.correct + (correct ? 1 : 0), total: prev.total + 1 },
  };
  return touchStreak({ ...progress, practice }, now);
}
