import type { ScaleId } from '../music/scales';
import { RHYTHM_LEVELS } from '../music/rhythm';
import {
  CHORD_DEGREE_LEVELS,
  CHORD_QUALITY_LEVELS,
  CHORD_SHAPE_LEVELS,
  CHORD_SPELL_LEVELS,
  EAR_FRET_LEVELS,
  INTERVAL_LEVELS,
  READING_LEVELS,
  READ_PLAY_LEVELS,
  SCALE_QUALITY_LEVELS,
} from './levels';
import type { AnswerInput, DrillConfig, DrillKind } from './questions';

/**
 * Every drill kind, once: what it is called, where it is listed, what the
 * learner chooses (a level or scales) and how it can be answered. The type
 * requires an entry for each kind and ties `levels` and `inputs` to the shape
 * of its `DrillConfig`, so a new kind can't be left out or half-described.
 */

type ConfigOf<K extends DrillKind> = Extract<DrillConfig, { kind: K }>;

/**
 * - 'tap': tapped or picked on screen only;
 * - 'tap-or-mic': the learner chooses, and the config carries `input`;
 * - 'mic': played into the microphone only.
 */
export type DrillInputs = 'tap' | 'tap-or-mic' | 'mic';

export type DrillGroup = 'Reading' | 'Scales' | 'Ear' | 'Chords';

export interface DrillLevel {
  level: number;
  name: string;
}

export interface DrillEntry {
  kind: DrillKind;
  group: DrillGroup;
  name: string;
  /** Levels to choose from; drills without them choose scales. */
  levels?: readonly DrillLevel[];
  inputs: DrillInputs;
}

/** An entry checked against its kind's config: `levels` iff it has `level`, 'tap-or-mic' iff it has `input`. */
type CatalogueEntry<K extends DrillKind> = DrillEntry & {
  kind: K;
  inputs: 'input' extends keyof ConfigOf<K> ? 'tap-or-mic' : 'tap' | 'mic';
} & ('level' extends keyof ConfigOf<K> ? { levels: readonly DrillLevel[] } : { levels?: undefined });

/** In the order the practice page lists them. */
export const DRILL_CATALOGUE: { readonly [K in DrillKind]: CatalogueEntry<K> } = {
  'read-name': {
    kind: 'read-name',
    group: 'Reading',
    name: 'Name the note',
    levels: READING_LEVELS,
    inputs: 'tap',
  },
  'read-fret': {
    kind: 'read-fret',
    group: 'Reading',
    name: 'Find the written note on the neck',
    levels: READING_LEVELS,
    inputs: 'tap-or-mic',
  },
  rhythm: {
    kind: 'rhythm',
    group: 'Reading',
    name: 'Read rhythms',
    levels: RHYTHM_LEVELS,
    inputs: 'tap-or-mic',
  },
  'read-play': {
    kind: 'read-play',
    group: 'Reading',
    name: 'Read and play a line (microphone)',
    levels: READ_PLAY_LEVELS,
    inputs: 'mic',
  },
  'scale-build': {
    kind: 'scale-build',
    group: 'Scales',
    name: 'Play the scale on the neck',
    inputs: 'tap-or-mic',
  },
  'scale-degree': { kind: 'scale-degree', group: 'Scales', name: 'Spell scale degrees', inputs: 'tap' },
  interval: {
    kind: 'interval',
    group: 'Ear',
    name: 'Name the interval',
    levels: INTERVAL_LEVELS,
    inputs: 'tap',
  },
  'scale-quality': {
    kind: 'scale-quality',
    group: 'Ear',
    name: 'Name the scale by ear',
    levels: SCALE_QUALITY_LEVELS,
    inputs: 'tap',
  },
  'ear-fret': {
    kind: 'ear-fret',
    group: 'Ear',
    name: 'Find the note by ear',
    levels: EAR_FRET_LEVELS,
    inputs: 'tap-or-mic',
  },
  'chord-shape': {
    kind: 'chord-shape',
    group: 'Chords',
    name: 'Play the chord shape',
    levels: CHORD_SHAPE_LEVELS,
    inputs: 'tap-or-mic',
  },
  'chord-degree': {
    kind: 'chord-degree',
    group: 'Chords',
    name: 'Chords of the major scale',
    levels: CHORD_DEGREE_LEVELS,
    inputs: 'tap',
  },
  'chord-spell': {
    kind: 'chord-spell',
    group: 'Chords',
    name: 'Spell the chord',
    levels: CHORD_SPELL_LEVELS,
    inputs: 'tap',
  },
  'chord-quality': {
    kind: 'chord-quality',
    group: 'Chords',
    name: 'Name the chord by ear',
    levels: CHORD_QUALITY_LEVELS,
    inputs: 'tap',
  },
};

export const DRILLS: readonly DrillEntry[] = Object.values(DRILL_CATALOGUE);

export function drillEntry(kind: DrillKind): DrillEntry {
  return DRILL_CATALOGUE[kind];
}

/** What the learner picked on the practice page; each drill takes the parts it uses. */
export interface DrillChoice {
  level: number;
  scales: ScaleId[];
  input: AnswerInput;
}

/** The config for `kind` from the learner's choices. */
export function drillConfig(kind: DrillKind, { level, scales, input }: DrillChoice): DrillConfig {
  const entry = drillEntry(kind);
  const chosen = entry.levels ? { kind, level } : { kind, scales };
  // DrillEntry's type ties `levels` to a `level` field and 'tap-or-mic' to an `input` field.
  return (entry.inputs === 'tap-or-mic' ? { ...chosen, input } : chosen) as DrillConfig;
}

/** True when a drill is answered by playing into the microphone. */
export function usesMic(drill: { kind: DrillKind; input?: AnswerInput }): boolean {
  const { inputs } = drillEntry(drill.kind);
  return inputs === 'mic' || (inputs === 'tap-or-mic' && drill.input === 'mic');
}
