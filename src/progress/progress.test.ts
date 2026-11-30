import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  currentStreak,
  emptyProgress,
  loadProgress,
  recordLesson,
  recordPractice,
  saveProgress,
  touchStreak,
  validPracticeDays,
} from './progress';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, v),
  };
}

const day = (s: string) => new Date(`${s}T12:00:00`);

describe('streaks', () => {
  it('starts, extends and restarts', () => {
    let p = touchStreak(emptyProgress(), day('2026-11-01'));
    expect(p.streak).toEqual({ lastDay: '2026-11-01', count: 1 });
    p = touchStreak(p, day('2026-11-01'));
    expect(p.streak.count).toBe(1);
    p = touchStreak(p, day('2026-11-02'));
    expect(p.streak.count).toBe(2);
    p = touchStreak(p, day('2026-11-05'));
    expect(p.streak.count).toBe(1);
  });

  it('extends across a month boundary', () => {
    const p = touchStreak(touchStreak(emptyProgress(), day('2026-11-30')), day('2026-12-01'));
    expect(p.streak.count).toBe(2);
  });

  it('shows zero once a day is missed', () => {
    const p = touchStreak(emptyProgress(), day('2026-11-01'));
    expect(currentStreak(p, day('2026-11-02'))).toBe(1);
    expect(currentStreak(p, day('2026-11-03'))).toBe(0);
  });
});

describe('records', () => {
  it('keeps the best score and stays completed', () => {
    let p = recordLesson(emptyProgress(), 'reading-1', 0.9, true, day('2026-11-01'));
    p = recordLesson(p, 'reading-1', 0.5, false, day('2026-11-01'));
    expect(p.lessons['reading-1']).toEqual({ completed: true, bestScore: 0.9, attempts: 2 });
  });

  it('counts practice answers', () => {
    let p = recordPractice(emptyProgress(), 'interval:1', true, day('2026-11-01'));
    p = recordPractice(p, 'interval:1', false, day('2026-11-01'));
    expect(p.practice['interval:1']).toEqual({ correct: 1, total: 2 });
  });
});

describe('storage', () => {
  it('round-trips progress', () => {
    const storage = memoryStorage();
    const p = recordPractice(emptyProgress(), 'read-name:1', true, day('2026-11-01'));
    saveProgress(p, storage);
    expect(loadProgress(storage)).toEqual(p);
  });

  it('falls back to empty progress on bad data', () => {
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual(emptyProgress());
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: '{"version":99}' }))).toEqual(emptyProgress());
    expect(loadProgress(undefined)).toEqual(emptyProgress());
  });

  it('fills in settings added later', () => {
    const old = { version: 1, lessons: {}, practice: {}, streak: { lastDay: null, count: 0 } };
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: JSON.stringify(old) })).settings).toEqual(
      emptyProgress().settings,
    );
    const withOctave = { ...old, settings: { octaveUp: true } };
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: JSON.stringify(withOctave) })).settings).toEqual({
      ...emptyProgress().settings,
      octaveUp: true,
    });
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: JSON.stringify(old) })).routine).toEqual({});
  });

  it('keeps between one and five distinct practice weekdays', () => {
    expect(validPracticeDays([6, 0, 3])).toEqual([0, 3, 6]);
    expect(validPracticeDays(undefined)).toEqual([1, 2, 3, 4, 5]);
    expect(validPracticeDays([])).toEqual([1, 2, 3, 4, 5]);
    expect(validPracticeDays([0, 1, 2, 3, 4, 5])).toEqual([1, 2, 3, 4, 5]);
    expect(validPracticeDays([1, 1, 2])).toEqual([1, 2, 3, 4, 5]);
    expect(validPracticeDays([1, 7])).toEqual([1, 2, 3, 4, 5]);
  });

  it('survives a storage that throws', () => {
    const broken = memoryStorage();
    broken.setItem = () => {
      throw new Error('quota');
    };
    broken.getItem = () => {
      throw new Error('blocked');
    };
    expect(() => saveProgress(emptyProgress(), broken)).not.toThrow();
    expect(loadProgress(broken)).toEqual(emptyProgress());
  });
});
