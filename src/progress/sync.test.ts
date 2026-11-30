import { describe, expect, it } from 'vitest';
import { emptyProgress, recordLesson, recordPractice, type Progress } from './progress';
import { setBlockDone, setRating } from './routine';
import {
  SYNC_VERSION,
  mergeIntoLocal,
  mergeSynced,
  parseRemote,
  sameSynced,
  toSynced,
  type SyncedProgress,
} from './sync';

const day = (s: string) => new Date(`${s}T12:00:00`);

function synced(change: (p: Progress) => Progress = (p) => p): SyncedProgress {
  return toSynced(change(emptyProgress()));
}

const a = synced((p) =>
  recordPractice(
    recordLesson(p, 'reading-1', 0.8, true, day('2026-11-20')),
    'interval:2',
    true,
    day('2026-11-21'),
  ),
);
const b = synced((p) =>
  recordPractice(
    recordLesson(p, 'reading-1', 0.6, false, day('2026-11-19')),
    'scale:1',
    false,
    day('2026-11-19'),
  ),
);
const c = synced((p) =>
  recordLesson(
    recordLesson(p, 'ear-1', 1, true, day('2026-11-22')),
    'reading-1',
    0.9,
    false,
    day('2026-11-22'),
  ),
);

const at = (s: string) => new Date(`2026-11-23T${s}`);
const monday = day('2026-11-23');
const tickedEarly = synced((p) => setBlockDone(p, monday, 'reading', true, at('09:00:00')));
const untickedLater = synced((p) =>
  setRating(setBlockDone(p, monday, 'reading', false, at('10:00:00')), monday, 'ear', 'hard', at('10:00:00')),
);
const otherBlock = synced((p) => setBlockDone(p, monday, 'warmup', true, at('08:00:00')));

describe('mergeSynced', () => {
  it('keeps the best of each lesson and the union of drills', () => {
    const merged = mergeSynced(a, b);
    expect(merged.lessons['reading-1']).toEqual({ completed: true, bestScore: 0.8, attempts: 1 });
    expect(Object.keys(merged.practice).sort()).toEqual(['interval:2', 'scale:1']);
  });

  it('is commutative, associative and idempotent, so devices converge', () => {
    expect(sameSynced(mergeSynced(a, b), mergeSynced(b, a))).toBe(true);
    expect(sameSynced(mergeSynced(mergeSynced(a, b), c), mergeSynced(a, mergeSynced(b, c)))).toBe(true);
    const ab = mergeSynced(a, b);
    expect(sameSynced(mergeSynced(ab, ab), ab)).toBe(true);
    expect(sameSynced(mergeSynced(ab, a), ab)).toBe(true);
  });

  it('merges calendar ticks the same way whatever the order', () => {
    const [x, y, z] = [tickedEarly, untickedLater, otherBlock];
    expect(sameSynced(mergeSynced(x, y), mergeSynced(y, x))).toBe(true);
    expect(sameSynced(mergeSynced(mergeSynced(x, y), z), mergeSynced(x, mergeSynced(y, z)))).toBe(true);
    const xy = mergeSynced(x, y);
    expect(sameSynced(mergeSynced(xy, xy), xy)).toBe(true);
    const tie = {
      ...x,
      routine: { '2026-11-23': { blocks: { reading: { value: false, at: 5 } }, ratings: {} } },
    };
    const tie2 = {
      ...x,
      routine: { '2026-11-23': { blocks: { reading: { value: true, at: 5 } }, ratings: {} } },
    };
    expect(sameSynced(mergeSynced(tie, tie2), mergeSynced(tie2, tie))).toBe(true);
  });

  it('keeps the latest change to each block, and blocks ticked on either device', () => {
    const merged = mergeSynced(mergeSynced(tickedEarly, untickedLater), otherBlock).routine['2026-11-23'];
    expect(merged.blocks.reading.value).toBe(false);
    expect(merged.blocks.warmup.value).toBe(true);
    expect(merged.ratings.ear.value).toBe('hard');
  });

  it('keeps the practice record with more answers', () => {
    const more: SyncedProgress = {
      version: SYNC_VERSION,
      lessons: {},
      practice: { k: { correct: 3, total: 9 } },
      streak: b.streak,
      routine: {},
    };
    const fewer = { ...more, practice: { k: { correct: 5, total: 6 } } };
    expect(mergeSynced(fewer, more).practice.k).toEqual({ correct: 3, total: 9 });
  });

  it('takes the streak from the later day, or the longer one on the same day', () => {
    expect(mergeSynced(a, c).streak).toEqual(c.streak);
    const sameDay = { ...a, streak: { lastDay: '2026-11-21', count: 4 } };
    expect(mergeSynced(a, sameDay).streak).toEqual({ lastDay: '2026-11-21', count: 4 });
    expect(mergeSynced(synced(), a).streak).toEqual(a.streak);
  });

  it('leaves device settings alone when merging into local progress', () => {
    const local = {
      ...emptyProgress(),
      settings: {
        ...emptyProgress().settings,
        octaveUp: true,
        tapLatencyMs: 40,
        micLatencyMs: 70,
        inputDeviceId: 'scarlett',
        inputChannel: 'input1' as const,
      },
    };
    const merged = mergeIntoLocal(local, a);
    expect(merged.settings).toEqual(local.settings);
    expect(merged.lessons).toEqual(a.lessons);
    expect(merged.version).toBe(1);
  });
});

describe('parseRemote', () => {
  it('reads what toSynced writes', () => {
    expect(parseRemote({ progress: a, updatedAt: {} })).toEqual({ kind: 'ok', progress: a });
  });

  it('treats a missing or foreign document as empty', () => {
    expect(parseRemote(undefined)).toEqual({ kind: 'empty' });
    expect(parseRemote({ other: 1 })).toEqual({ kind: 'empty' });
    expect(parseRemote({ progress: { version: 0 } })).toEqual({ kind: 'empty' });
  });

  it('refuses a document from a newer app version', () => {
    expect(parseRemote({ progress: { ...a, version: SYNC_VERSION + 1 } })).toEqual({ kind: 'newer' });
  });

  it('reads a version 1 document, which has no calendar', () => {
    const { routine: _, ...old } = a;
    expect(parseRemote({ progress: { ...old, version: 1 } })).toEqual({ kind: 'ok', progress: a });
  });

  it('reads calendar ticks and drops invalid ones', () => {
    expect(parseRemote({ progress: untickedLater })).toEqual({ kind: 'ok', progress: untickedLater });
    const parsed = parseRemote({
      progress: {
        ...a,
        routine: {
          '2026-11-23': {
            blocks: {
              reading: { value: true, at: 1 },
              unknown: { value: true, at: 1 },
              noTime: { value: true },
              ear: { value: 'yes', at: 1 },
            },
            ratings: { ear: { value: 'ok', at: 2 }, scales: { value: 'great', at: 2 } },
          },
          tomorrow: { blocks: {}, ratings: {} },
        },
      },
    });
    expect(parsed).toEqual({
      kind: 'ok',
      progress: {
        ...a,
        routine: {
          '2026-11-23': {
            blocks: { reading: { value: true, at: 1 } },
            ratings: { ear: { value: 'ok', at: 2 } },
          },
        },
      },
    });
  });

  it('drops invalid entries instead of trusting them', () => {
    const parsed = parseRemote({
      progress: {
        version: 1,
        lessons: {
          good: { completed: true, bestScore: 1, attempts: 2 },
          bad: { completed: 'yes' },
          high: { completed: true, bestScore: 3, attempts: 1 },
        },
        practice: {
          good: { correct: 1, total: 2 },
          impossible: { correct: 3, total: 2 },
          negative: { correct: -1, total: 2 },
        },
        streak: { lastDay: 'yesterday', count: 5 },
        settings: { octaveUp: true },
      },
    });
    expect(parsed).toEqual({
      kind: 'ok',
      progress: {
        version: SYNC_VERSION,
        lessons: { good: { completed: true, bestScore: 1, attempts: 2 } },
        practice: { good: { correct: 1, total: 2 } },
        streak: { lastDay: null, count: 0 },
        routine: {},
      },
    });
  });
});

describe('sameSynced', () => {
  it('ignores key order', () => {
    const reordered: SyncedProgress = {
      routine: a.routine,
      streak: a.streak,
      practice: a.practice,
      lessons: a.lessons,
      version: SYNC_VERSION,
    };
    expect(sameSynced(a, reordered)).toBe(true);
    expect(sameSynced(a, b)).toBe(false);
  });
});
