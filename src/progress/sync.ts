/**
 * The part of progress that syncs between devices, and how two copies merge.
 *
 * Every device keeps its full progress locally and merges whatever the cloud
 * holds into it. `mergeSynced` only ever moves values "up" (completed stays
 * completed, scores and counts take the larger value), so merging is
 * order-independent and repeatable: two devices that merge each other's copies
 * end up with the same result, whichever saves first.
 *
 * Settings stay on the device: latency calibration and the speaker switch
 * belong to the hardware, not the learner.
 */
import type { LessonRecord, Mark, PracticeRecord, Progress, Rating, RoutineDay } from './progress';
import { BLOCK_IDS, RATED_SKILLS, RATINGS } from './routine';

/**
 * Version of the cloud document. 2 added the practice calendar (`routine`).
 * Version 1 documents are still read; an app that only knows version 1 stops
 * syncing when it sees version 2, instead of overwriting the calendar.
 */
export const SYNC_VERSION = 2;

export type SyncedProgress = Pick<Progress, 'lessons' | 'practice' | 'streak' | 'routine'> & {
  version: typeof SYNC_VERSION;
};

export type ParsedRemote =
  | { kind: 'empty' }
  | { kind: 'ok'; progress: SyncedProgress }
  /** Saved by a newer version of the app: don't merge or overwrite it. */
  | { kind: 'newer' };

export function toSynced(progress: Progress): SyncedProgress {
  return {
    version: SYNC_VERSION,
    lessons: progress.lessons,
    practice: progress.practice,
    streak: progress.streak,
    routine: progress.routine,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

function parseLesson(value: unknown): LessonRecord | null {
  if (!isRecord(value) || typeof value.completed !== 'boolean') return null;
  const { bestScore } = value;
  const attempts = count(value.attempts);
  if (typeof bestScore !== 'number' || !(bestScore >= 0 && bestScore <= 1) || attempts === null) return null;
  return { completed: value.completed, bestScore, attempts };
}

function parsePractice(value: unknown): PracticeRecord | null {
  if (!isRecord(value)) return null;
  const correct = count(value.correct);
  const total = count(value.total);
  if (correct === null || total === null || correct > total) return null;
  return { correct, total };
}

function parseMap<T>(value: unknown, parse: (v: unknown) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isRecord(value)) return out;
  for (const [key, entry] of Object.entries(value)) {
    const parsed = parse(entry);
    if (parsed) out[key] = parsed;
  }
  return out;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function parseMark<T>(value: unknown, isValue: (v: unknown) => v is T): Mark<T> | null {
  if (!isRecord(value) || !isValue(value.value)) return null;
  const at = value.at;
  return typeof at === 'number' && Number.isFinite(at) && at >= 0 ? { value: value.value, at } : null;
}

const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean';
const isRating = (v: unknown): v is Rating => RATINGS.includes(v as Rating);

function parseKeyed<T>(value: unknown, keys: readonly string[], parse: (v: unknown) => T | null) {
  const all = parseMap(value, parse);
  return Object.fromEntries(Object.entries(all).filter(([key]) => keys.includes(key)));
}

function parseRoutineDay(value: unknown): RoutineDay | null {
  if (!isRecord(value)) return null;
  return {
    blocks: parseKeyed(value.blocks, BLOCK_IDS, (v) => parseMark(v, isBoolean)),
    ratings: parseKeyed(value.ratings, RATED_SKILLS, (v) => parseMark(v, isRating)),
  };
}

function parseRoutine(value: unknown): Record<string, RoutineDay> {
  const all = parseMap(value, parseRoutineDay);
  return Object.fromEntries(Object.entries(all).filter(([key]) => DAY.test(key)));
}

/**
 * Read a cloud document defensively: it may be missing, from a newer app
 * version, or hand-edited. Invalid entries are dropped rather than trusted.
 */
export function parseRemote(data: unknown): ParsedRemote {
  if (!isRecord(data) || !isRecord(data.progress)) return { kind: 'empty' };
  const raw = data.progress;
  if (typeof raw.version === 'number' && raw.version > SYNC_VERSION) return { kind: 'newer' };
  if (raw.version !== 1 && raw.version !== SYNC_VERSION) return { kind: 'empty' };
  const streak = isRecord(raw.streak) ? raw.streak : {};
  const lastDay = typeof streak.lastDay === 'string' && DAY.test(streak.lastDay) ? streak.lastDay : null;
  return {
    kind: 'ok',
    progress: {
      version: SYNC_VERSION,
      lessons: parseMap(raw.lessons, parseLesson),
      practice: parseMap(raw.practice, parsePractice),
      streak: { lastDay, count: lastDay ? (count(streak.count) ?? 0) : 0 },
      routine: parseRoutine(raw.routine),
    },
  };
}

function mergeMaps<T>(
  a: Record<string, T>,
  b: Record<string, T>,
  merge: (x: T, y: T) => T,
): Record<string, T> {
  const out: Record<string, T> = { ...a };
  for (const [key, value] of Object.entries(b)) {
    out[key] = key in out ? merge(out[key], value) : value;
  }
  return out;
}

function mergeLesson(a: LessonRecord, b: LessonRecord): LessonRecord {
  return {
    completed: a.completed || b.completed,
    bestScore: Math.max(a.bestScore, b.bestScore),
    attempts: Math.max(a.attempts, b.attempts),
  };
}

/**
 * Keep the record with more answers. Counters can't be added, because both
 * copies usually contain the same answers; the cost is that answers given on
 * two devices while both were offline count only from the busier device.
 */
function mergePractice(a: PracticeRecord, b: PracticeRecord): PracticeRecord {
  if (a.total !== b.total) return a.total > b.total ? a : b;
  return a.correct >= b.correct ? a : b;
}

function mergeStreak(a: Progress['streak'], b: Progress['streak']): Progress['streak'] {
  if (a.lastDay === b.lastDay) return { lastDay: a.lastDay, count: Math.max(a.count, b.count) };
  if (a.lastDay === null) return b;
  if (b.lastDay === null) return a;
  return a.lastDay > b.lastDay ? a : b;
}

/**
 * The later change wins. Equal times (rare: two devices in the same
 * millisecond) fall back to a fixed order of the values, so the result never
 * depends on which copy is merged into which.
 */
function mergeMark<T>(a: Mark<T>, b: Mark<T>): Mark<T> {
  if (a.at !== b.at) return a.at > b.at ? a : b;
  return JSON.stringify(a.value) >= JSON.stringify(b.value) ? a : b;
}

function mergeRoutineDay(a: RoutineDay, b: RoutineDay): RoutineDay {
  return {
    blocks: mergeMaps(a.blocks, b.blocks, mergeMark),
    ratings: mergeMaps(a.ratings, b.ratings, mergeMark),
  };
}

export function mergeSynced(a: SyncedProgress, b: SyncedProgress): SyncedProgress {
  return {
    version: SYNC_VERSION,
    lessons: mergeMaps(a.lessons, b.lessons, mergeLesson),
    practice: mergeMaps(a.practice, b.practice, mergePractice),
    streak: mergeStreak(a.streak, b.streak),
    routine: mergeMaps(a.routine, b.routine, mergeRoutineDay),
  };
}

/** Merge a cloud copy into local progress, keeping local settings and the local storage version. */
export function mergeIntoLocal(local: Progress, remote: SyncedProgress): Progress {
  const { lessons, practice, streak, routine } = mergeSynced(toSynced(local), remote);
  return { ...local, lessons, practice, streak, routine };
}

function canonical(value: unknown): unknown {
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonical(value[key])]),
  );
}

/** Deep equality that ignores key order (Firestore doesn't keep it). */
export function sameSynced(a: SyncedProgress, b: SyncedProgress): boolean {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}
