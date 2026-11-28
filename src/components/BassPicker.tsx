import { useId } from 'react';
import { BASSES, BASS_IDS, stringName, type BassId } from '../music/fretboard';
import { noteLabel, spellMidi } from '../music/notes';
import { useBass } from '../progress/useBass';
import { useProgress } from '../progress/useProgress';

/** Choose the bass being played. Saved on this device; progress is shared across basses. */
export function BassPicker() {
  const { update } = useProgress();
  const bass = useBass();
  const id = useId();
  return (
    <section className="card bass-picker" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Your bass</h2>
      <div className="field">
        <label htmlFor={id} className="field__label">
          Bass you’re playing
        </label>
        <select
          id={id}
          value={bass.id}
          onChange={(e) => {
            const next = e.target.value as BassId;
            update((p) => ({ ...p, settings: { ...p.settings, bass: next } }));
          }}
        >
          {BASS_IDS.map((b) => (
            <option key={b} value={b}>
              {BASSES[b].name}
            </option>
          ))}
        </select>
      </div>
      <p className="muted">
        Open strings:{' '}
        {bass.strings
          .map((s) => `${stringName(s.openMidi)} (${noteLabel(spellMidi(s.openMidi))})`)
          .join(' · ')}
        . The neck, the tuner and the drills follow this choice. It’s saved on this device; your progress is
        the same for every bass.
      </p>
    </section>
  );
}
