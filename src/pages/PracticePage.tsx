import { useMemo, useState } from 'react';
import { ensureAudio } from '../audio/bass';
import { microphone } from '../audio/mic';
import { DrillRunner } from '../drills/DrillRunner';
import { drillKey } from '../drills/drillKey';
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
} from '../drills/levels';
import { RHYTHM_LEVELS } from '../music/rhythm';
import type { AnswerInput, DrillConfig, DrillKind } from '../drills/questions';
import { SCALE_TYPES, type ScaleId } from '../music/scales';
import { recordPractice } from '../progress/progress';
import { useProgress } from '../progress/useProgress';
import { Arrow, PageHeader } from '../components/PageHeader';
import {
  button,
  chip,
  field,
  fieldLabel,
  hiddenInput,
  input as inputClass,
  label as labelClass,
  panel,
  segmented,
  segmentedItem,
} from '../components/ui';

interface DrillOption {
  kind: DrillKind;
  group: string;
  name: string;
  levels?: readonly { level: number; name: string }[];
}

const DRILLS: readonly DrillOption[] = [
  { kind: 'read-name', group: 'Reading', name: 'Name the note', levels: READING_LEVELS },
  { kind: 'read-fret', group: 'Reading', name: 'Find the written note on the neck', levels: READING_LEVELS },
  { kind: 'rhythm', group: 'Reading', name: 'Read rhythms', levels: RHYTHM_LEVELS },
  {
    kind: 'read-play',
    group: 'Reading',
    name: 'Read and play a line (microphone)',
    levels: READ_PLAY_LEVELS,
  },
  { kind: 'scale-build', group: 'Scales', name: 'Play the scale on the neck' },
  { kind: 'scale-degree', group: 'Scales', name: 'Spell scale degrees' },
  { kind: 'interval', group: 'Ear', name: 'Name the interval', levels: INTERVAL_LEVELS },
  { kind: 'scale-quality', group: 'Ear', name: 'Name the scale by ear', levels: SCALE_QUALITY_LEVELS },
  { kind: 'ear-fret', group: 'Ear', name: 'Find the note by ear', levels: EAR_FRET_LEVELS },
  { kind: 'chord-shape', group: 'Chords', name: 'Play the chord shape', levels: CHORD_SHAPE_LEVELS },
  { kind: 'chord-degree', group: 'Chords', name: 'Chords of the major scale', levels: CHORD_DEGREE_LEVELS },
  { kind: 'chord-spell', group: 'Chords', name: 'Spell the chord', levels: CHORD_SPELL_LEVELS },
  { kind: 'chord-quality', group: 'Chords', name: 'Name the chord by ear', levels: CHORD_QUALITY_LEVELS },
];

/** Drills that can be answered by playing the real bass into the microphone. */
const MIC_DRILLS: readonly DrillKind[] = ['read-fret', 'ear-fret', 'scale-build', 'rhythm', 'chord-shape'];
/** Drills that need the microphone: they check the notes played, not just when. */
const MIC_ONLY_DRILLS: readonly DrillKind[] = ['read-play'];

function buildConfig(kind: DrillKind, level: number, scales: ScaleId[], input: AnswerInput): DrillConfig {
  switch (kind) {
    case 'scale-build':
      return { kind, scales, input };
    case 'scale-degree':
      return { kind, scales };
    case 'read-fret':
    case 'ear-fret':
    case 'rhythm':
    case 'chord-shape':
      return { kind, level, input };
    case 'read-play':
      return { kind, level };
    default:
      return { kind, level };
  }
}

export function PracticePage() {
  const { progress, update } = useProgress();
  const [kind, setKind] = useState<DrillKind>('read-name');
  const [level, setLevel] = useState(1);
  const [scales, setScales] = useState<ScaleId[]>(['major', 'natural-minor']);
  const [running, setRunning] = useState(false);
  const [input, setInput] = useState<AnswerInput>('tap');

  const drill = DRILLS.find((d) => d.kind === kind) ?? DRILLS[0];
  const config = useMemo(() => buildConfig(kind, level, scales, input), [kind, level, scales, input]);
  const key = drillKey(config);
  const stats = progress.practice[key];

  const chooseKind = (next: DrillKind) => {
    setKind(next);
    setLevel(1);
    setRunning(false);
  };

  const toggleScale = (id: ScaleId) => {
    setRunning(false);
    setScales((current) => {
      if (current.includes(id)) return current.length > 1 ? current.filter((s) => s !== id) : current;
      return [...current, id];
    });
  };

  const start = () => {
    setRunning(true);
    ensureAudio().catch(() => undefined);
    if ((input === 'mic' && MIC_DRILLS.includes(kind)) || MIC_ONLY_DRILLS.includes(kind))
      void microphone.start();
  };

  const groups = [...new Set(DRILLS.map((d) => d.group))];

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        kicker="Tools"
        section="Practice"
        title="Free practice"
        lead="Choose a drill and keep going for as long as you like. Every answer counts toward your streak."
      />

      <section className={`${panel} flex flex-col gap-5`}>
        <label className={field}>
          <span className={fieldLabel}>Drill</span>
          <select
            className={`${inputClass} sm:max-w-md`}
            value={kind}
            onChange={(e) => chooseKind(e.target.value as DrillKind)}
          >
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {DRILLS.filter((d) => d.group === g).map((d) => (
                  <option key={d.kind} value={d.kind}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {drill.levels ? (
          <label className={field}>
            <span className={fieldLabel}>Level</span>
            <select
              className={`${inputClass} sm:max-w-md`}
              value={level}
              onChange={(e) => {
                setLevel(Number(e.target.value));
                setRunning(false);
              }}
            >
              {drill.levels.map((l) => (
                <option key={l.level} value={l.level}>
                  {l.level}. {l.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <fieldset className={field}>
            <legend className={`${fieldLabel} mb-2`}>Scales</legend>
            <div className="flex flex-wrap gap-2">
              {SCALE_TYPES.map((s) => (
                <label key={s.id} className={chip}>
                  <input
                    type="checkbox"
                    className={hiddenInput}
                    checked={scales.includes(s.id)}
                    onChange={() => toggleScale(s.id)}
                  />
                  <span>{s.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {MIC_DRILLS.includes(kind) && (
          <fieldset className={field}>
            <legend className={`${fieldLabel} mb-2`}>Answer by</legend>
            <div className={segmented} role="radiogroup" aria-label="Answer by">
              {(
                [
                  ['tap', 'Tapping the screen'],
                  ['mic', 'Playing my bass'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={input === value}
                  className={segmentedItem}
                  onClick={() => {
                    setInput(value);
                    setRunning(false);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-ink pt-4">
          <span className={`${labelClass} text-ink/70`}>
            {stats
              ? `All-time: ${stats.correct} / ${stats.total} (${Math.round((stats.correct / stats.total) * 100)}%)`
              : 'No answers yet'}
          </span>
          {!running && (
            <button type="button" className={button.primary} onClick={start}>
              Start <Arrow />
            </button>
          )}
        </div>
      </section>

      {running && (
        <section className={panel}>
          <DrillRunner
            key={key}
            config={config}
            length={null}
            onResult={(correct) => update((p) => recordPractice(p, key, correct, new Date()))}
          />
        </section>
      )}
    </div>
  );
}
