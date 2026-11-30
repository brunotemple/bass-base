import { describe, expect, it } from 'vitest';
import { seededRng } from '../music/random';
import { DRILLS, DRILL_CATALOGUE, drillConfig, usesMic, type DrillChoice } from './catalogue';
import { drillKey } from './drillKey';
import { createQuestion, type AnswerInput, type DrillConfig } from './questions';

/** Every config the practice page can build. */
function allConfigs(): DrillConfig[] {
  return DRILLS.flatMap((d) => {
    const levels = d.levels?.map((l) => l.level) ?? [1];
    const inputs: AnswerInput[] = d.inputs === 'tap-or-mic' ? ['tap', 'mic'] : ['tap'];
    return levels.flatMap((level) =>
      inputs.map((input) => drillConfig(d.kind, { level, scales: ['major', 'blues'], input })),
    );
  });
}

describe('drill catalogue', () => {
  it('lists every kind once, grouped together', () => {
    expect(DRILLS.map((d) => d.kind)).toEqual(Object.keys(DRILL_CATALOGUE));
    const groups = DRILLS.map((d) => d.group);
    // Each group's drills sit next to each other, so the practice page's optgroups follow the list.
    expect(groups.filter((g, i) => g !== groups[i - 1])).toEqual([...new Set(groups)]);
  });

  it('builds a config that creates a question for every level and input', () => {
    for (const config of allConfigs()) {
      const question = createQuestion(config, seededRng(1));
      expect(question.kind).toBe(config.kind);
      expect(usesMic(question)).toBe(usesMic(config));
    }
  });

  it('passes the input only to drills that can be played or tapped', () => {
    const choice: DrillChoice = { level: 1, scales: ['major'], input: 'mic' };
    expect(drillConfig('read-fret', choice)).toEqual({ kind: 'read-fret', level: 1, input: 'mic' });
    expect(drillConfig('read-name', choice)).toEqual({ kind: 'read-name', level: 1 });
    expect(drillConfig('scale-build', choice)).toEqual({
      kind: 'scale-build',
      scales: ['major'],
      input: 'mic',
    });
    expect(drillConfig('read-play', choice)).toEqual({ kind: 'read-play', level: 1 });
  });

  it('knows which drills use the mic', () => {
    expect(usesMic({ kind: 'read-play' })).toBe(true);
    expect(usesMic({ kind: 'rhythm', input: 'mic' })).toBe(true);
    expect(usesMic({ kind: 'rhythm', input: 'tap' })).toBe(false);
    expect(usesMic({ kind: 'read-name' })).toBe(false);
  });

  it('gives every practice config its own stats key', () => {
    const keys = allConfigs().map(drillKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('ties each entry to its config shape (checked by tsc)', () => {
    // @ts-expect-error read-name's config has no `input`, so it can't offer the mic.
    const noMic: (typeof DRILL_CATALOGUE)['read-name']['inputs'] = 'tap-or-mic';
    // @ts-expect-error scale-build chooses scales, so it has no levels.
    const noLevels: (typeof DRILL_CATALOGUE)['scale-build']['levels'] = [];
    expect([noMic, noLevels]).toHaveLength(2);
  });
});
