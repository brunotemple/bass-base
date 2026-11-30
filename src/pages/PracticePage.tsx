import { useMemo, useState } from 'react';
import { ensureAudio } from '../audio/bass';
import { useMic } from '../audio/useMicrophone';
import { DrillRunner } from '../drills/DrillRunner';
import { DRILLS, drillConfig, drillEntry, usesMic } from '../drills/catalogue';
import { drillKey } from '../drills/drillKey';
import type { AnswerInput, DrillKind } from '../drills/questions';
import { SCALE_TYPES, type ScaleId } from '../music/scales';
import { recordPractice } from '../progress/progress';
import { useProgress } from '../progress/useProgress';

export function PracticePage() {
  const { progress, update } = useProgress();
  const mic = useMic();
  const [kind, setKind] = useState<DrillKind>('read-name');
  const [level, setLevel] = useState(1);
  const [scales, setScales] = useState<ScaleId[]>(['major', 'natural-minor']);
  const [running, setRunning] = useState(false);
  const [input, setInput] = useState<AnswerInput>('tap');

  const drill = drillEntry(kind);
  const config = useMemo(() => drillConfig(kind, { level, scales, input }), [kind, level, scales, input]);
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
    if (usesMic(config)) void mic.start();
  };

  const groups = [...new Set(DRILLS.map((d) => d.group))];

  return (
    <div className="page">
      <h1>Free practice</h1>
      <p className="lead">
        Choose a drill and keep going for as long as you like. Every answer counts toward your streak.
      </p>

      <section className="card practice-setup">
        <label className="field">
          <span className="field__label">Drill</span>
          <select value={kind} onChange={(e) => chooseKind(e.target.value as DrillKind)}>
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
          <label className="field">
            <span className="field__label">Level</span>
            <select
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
          <fieldset className="field">
            <legend className="field__label">Scales</legend>
            <div className="chips">
              {SCALE_TYPES.map((s) => (
                <label key={s.id} className="chip">
                  <input type="checkbox" checked={scales.includes(s.id)} onChange={() => toggleScale(s.id)} />
                  <span>{s.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {drill.inputs === 'tap-or-mic' && (
          <fieldset className="field">
            <legend className="field__label">Answer by</legend>
            <div className="segmented" role="radiogroup" aria-label="Answer by">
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
                  className="segmented__item"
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

        <div className="practice-setup__footer">
          <span className="muted">
            {stats
              ? `All-time: ${stats.correct} / ${stats.total} (${Math.round((stats.correct / stats.total) * 100)}%)`
              : 'No answers yet'}
          </span>
          {!running && (
            <button type="button" className="button button--primary" onClick={start}>
              Start
            </button>
          )}
        </div>
      </section>

      {running && (
        <section className="card">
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
