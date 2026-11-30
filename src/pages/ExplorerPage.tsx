import { useEffect, useMemo, useState } from 'react';
import { playSequence, stopAll } from '../audio/bass';
import { Fretboard, type FretMarker } from '../components/Fretboard';
import { Staff } from '../components/Staff';
import { writtenSpelling } from '../drills/questions';
import { FRET_COUNT, STANDARD_STRINGS, fingeringFor } from '../music/fretboard';
import { useBass } from '../progress/useBass';
import { pitchLabel, pitchClassOf } from '../music/notes';
import {
  SCALE_ROOTS,
  SCALE_TYPES,
  buildScale,
  inScale,
  lowRootMidi,
  scaleSemitones,
  scaleType,
  type ScaleId,
} from '../music/scales';
import { PageHeader, SectionHeading } from '../components/PageHeader';
import {
  button,
  callout,
  field,
  fieldLabel,
  input,
  label,
  muted,
  panel,
  segmented,
  segmentedItem,
} from '../components/ui';

type View = 'fingering' | 'neck';

export function ExplorerPage() {
  const bass = useBass();
  const [rootIndex, setRootIndex] = useState(0);
  const [scaleId, setScaleId] = useState<ScaleId>('major');
  const [view, setView] = useState<View>('fingering');
  const [bpm, setBpm] = useState(100);
  const [playing, setPlaying] = useState<number | null>(null);
  const [error, setError] = useState(false);

  const root = SCALE_ROOTS[rootIndex];
  const type = scaleType(scaleId);
  const rootMidi = lowRootMidi(root);
  const midis = useMemo(() => scaleSemitones(scaleId).map((s) => rootMidi + s), [scaleId, rootMidi]);
  const spelled = useMemo(() => buildScale(root, rootMidi, scaleId), [root, rootMidi, scaleId]);
  // Same shapes as on a 4-string: a 5-string's low B is left out.
  const fingering = useMemo(
    () => fingeringFor(midis, bass, { lowestOpen: STANDARD_STRINGS[0].openMidi }),
    [midis, bass],
  );
  const written = useMemo(() => spelled.map(writtenSpelling), [spelled]);

  useEffect(() => () => stopAll(), []);

  const degreeLabel = (i: number) => (i === midis.length - 1 ? '8' : type.degrees[i]);

  const markers: FretMarker[] = [];
  if (view === 'fingering') {
    fingering.forEach((pos, i) =>
      markers.push({
        ...pos,
        tone: i === playing ? 'active' : i === 0 || i === midis.length - 1 ? 'root' : 'note',
        label: degreeLabel(i),
      }),
    );
  } else {
    const rootPc = pitchClassOf(root);
    bass.strings.forEach((s) => {
      for (let fret = 0; fret <= FRET_COUNT; fret++) {
        const midi = s.openMidi + fret;
        if (!inScale(midi, rootPc, scaleId)) continue;
        const offset = (((midi - rootPc) % 12) + 12) % 12;
        const degreeIndex = type.steps.indexOf(offset);
        markers.push({
          open: s.openMidi,
          fret,
          tone: offset === 0 ? 'root' : 'note',
          label: type.degrees[degreeIndex],
        });
      }
    });
  }

  const play = async () => {
    setError(false);
    const sequence = [...midis, ...midis.slice(0, -1).reverse()];
    const gap = 60 / bpm;
    try {
      await playSequence(sequence, {
        gap,
        duration: gap * 1.1,
        onNote: (i) => setPlaying(i < midis.length ? i : sequence.length - 1 - i),
      });
      window.setTimeout(() => setPlaying(null), gap * 1000);
    } catch {
      setError(true);
      setPlaying(null);
    }
  };

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        kicker="Tools"
        section="Explorer"
        title="Scale explorer"
        lead="Pick a root and a scale to see it on the staff and the neck, then listen to it up and down."
      />

      <section className={`${panel} grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4`}>
        <label className={field}>
          <span className={fieldLabel}>Root</span>
          <select className={input} value={rootIndex} onChange={(e) => setRootIndex(Number(e.target.value))}>
            {SCALE_ROOTS.map((r, i) => (
              <option key={pitchLabel(r)} value={i}>
                {pitchLabel(r)}
              </option>
            ))}
          </select>
        </label>
        <label className={field}>
          <span className={fieldLabel}>Scale</span>
          <select className={input} value={scaleId} onChange={(e) => setScaleId(e.target.value as ScaleId)}>
            {SCALE_TYPES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className={field}>
          <span className={fieldLabel}>Tempo: {bpm} BPM</span>
          <input
            className="min-h-11 w-full"
            type="range"
            min={50}
            max={200}
            step={5}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
          />
        </label>
        <button type="button" className={button.primary} onClick={play} disabled={playing !== null}>
          <span aria-hidden="true">▶</span> {playing !== null ? 'Playing…' : 'Play up and down'}
        </button>
      </section>
      {error && (
        <p className={callout} role="alert">
          Couldn’t play the sound. Check your volume and connection, then try again.
        </p>
      )}

      <section className="flex flex-col gap-5">
        <SectionHeading title={`${pitchLabel(root)} ${type.name.toLowerCase()}`} />
        <p className={`${muted} max-w-2xl`}>{type.description}</p>
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          <div>
            <dt className={`${label} text-ink/60`}>Formula</dt>
            <dd className="mt-1 text-2xl font-bold">{type.degrees.join(' ')}</dd>
          </div>
          <div>
            <dt className={`${label} text-ink/60`}>Notes</dt>
            <dd className="mt-1 text-2xl font-bold">{spelled.slice(0, -1).map(pitchLabel).join(' ')}</dd>
          </div>
        </dl>
        <Staff
          notes={written}
          highlight={playing}
          label={`${pitchLabel(root)} ${type.name} written on the bass clef`}
        />
        <div className={segmented} role="radiogroup" aria-label="Fretboard view">
          <button
            type="button"
            role="radio"
            aria-checked={view === 'fingering'}
            className={segmentedItem}
            onClick={() => setView('fingering')}
          >
            One-octave fingering
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={view === 'neck'}
            className={segmentedItem}
            onClick={() => setView('neck')}
          >
            Whole neck
          </button>
        </div>
        <Fretboard
          markers={markers}
          label={
            view === 'fingering'
              ? `${pitchLabel(root)} ${type.name}, one-octave fingering with degree numbers`
              : `${pitchLabel(root)} ${type.name} across the neck with degree numbers`
          }
        />
      </section>
    </div>
  );
}
