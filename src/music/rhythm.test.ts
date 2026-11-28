import { describe, expect, it } from 'vitest';
import { seededRng } from './random';
import {
  BEATS_PER_BAR,
  RHYTHM_LEVELS,
  beatsOf,
  describeEvent,
  estimateLatency,
  generateBar,
  gradeTiming,
  onsetsOf,
  parseRhythm,
  timedNotes,
  rhythmLine,
  toleranceFor,
  totalBeats,
  type RhythmEvent,
} from './rhythm';

/** Beat position of each event in a bar. */
function positions(bar: RhythmEvent[]): number[] {
  let beat = 0;
  return bar.map((e) => {
    const at = beat;
    beat += beatsOf(e);
    return at;
  });
}

describe('rhythm bars', () => {
  it.each(RHYTHM_LEVELS.map((l) => [l.level] as const))('level %i bars always fill 4/4', (level) => {
    const rng = seededRng(level);
    for (let i = 0; i < 200; i++) {
      const bar = generateBar(level, rng);
      expect(totalBeats(bar)).toBe(BEATS_PER_BAR);
      expect(bar.some((e) => !e.rest)).toBe(true);
      // Eighths come in beat-sized groups, so they never straddle a beat.
      positions(bar).forEach((at, k) => {
        if (bar[k].duration === 'h' && !bar[k].dotted) expect(at % 2).toBe(0);
        if (bar[k].duration === 'w') expect(at).toBe(0);
      });
      // A tie always has a following note to hold.
      bar.forEach((e, k) => {
        if (e.tie) expect(bar[k + 1]?.rest).toBeFalsy();
      });
    }
  });

  it('features each level’s newest rhythm in most bars', () => {
    const rng = seededRng(3);
    const bars = Array.from({ length: 100 }, () => generateBar(3, rng));
    const withEighths = bars.filter((b) => b.some((e) => e.duration === '8')).length;
    expect(withEighths).toBeGreaterThan(50);
  });

  it('builds lines of whole bars', () => {
    const line = rhythmLine(4, 2, seededRng(9));
    expect(totalBeats(line)).toBe(8);
  });
});

describe('parseRhythm', () => {
  it('reads durations, dots, rests and ties', () => {
    expect(parseRhythm('q. 8 | hr 8~ 8')).toEqual([
      { duration: 'q', dotted: true },
      { duration: '8' },
      { duration: 'h', rest: true },
      { duration: '8', tie: true },
      { duration: '8' },
    ]);
    expect(() => parseRhythm('q x')).toThrow();
  });
});

describe('onsets', () => {
  it('skips rests and the held end of a tie', () => {
    const events: RhythmEvent[] = [
      { duration: '8' },
      { duration: '8', tie: true },
      { duration: '8' },
      { duration: '8' },
      { duration: 'q', rest: true },
      { duration: 'q', dotted: true },
      { duration: '8' },
    ];
    // The dotted quarter overflows the bar here; onsetsOf only cares about positions.
    expect(onsetsOf(events)).toEqual([
      { index: 0, beat: 0 },
      { index: 1, beat: 0.5 },
      { index: 3, beat: 1.5 },
      { index: 5, beat: 3 },
      { index: 6, beat: 4.5 },
    ]);
  });

  it('turns a line into timed notes, holding ties', () => {
    expect(timedNotes(parseRhythm('8 8~ 8 8 qr h'), (i) => 40 + i)).toEqual([
      { midi: 40, beat: 0, beats: 0.5 },
      { midi: 41, beat: 0.5, beats: 1 },
      { midi: 43, beat: 1.5, beats: 0.5 },
      { midi: 45, beat: 3, beats: 2 },
    ]);
  });

  it('describes events in words', () => {
    expect(describeEvent({ duration: 'q', dotted: true })).toBe('dotted quarter note');
    expect(describeEvent({ duration: '8', rest: true })).toBe('eighth rest');
    expect(describeEvent({ duration: '8', tie: true })).toBe('eighth note tied to the next');
  });
});

describe('timing', () => {
  it('scales the tolerance with tempo, within limits', () => {
    expect(toleranceFor(60)).toBe(130);
    expect(toleranceFor(120)).toBe(100);
    expect(toleranceFor(240)).toBe(70);
  });

  it('matches each expected onset to the closest tap', () => {
    const r = gradeTiming([0, 500, 1000], [-20, 530, 1005], 100);
    expect(r.offsets).toEqual([-20, 30, 5]);
    expect(r.matches).toEqual([0, 1, 2]);
    expect(r.correct).toBe(true);
  });

  it('reports misses and extra taps', () => {
    const r = gradeTiming([0, 500, 1000], [10, 250, 1300], 100);
    expect(r.offsets).toEqual([10, null, null]);
    expect(r.extras).toBe(2);
    expect(r.correct).toBe(false);
  });

  it('uses each tap once', () => {
    const r = gradeTiming([0, 100], [50], 100);
    expect(r.offsets.filter((o) => o !== null)).toHaveLength(1);
  });

  it('estimates latency as the median offset, ignoring stray taps', () => {
    const clicks = [0, 600, 1200, 1800, 2400];
    expect(estimateLatency(clicks, [40, 655, 1230, 1850, 2470, 900])).toBe(50);
    expect(estimateLatency(clicks, [40, 655])).toBeNull();
  });
});
