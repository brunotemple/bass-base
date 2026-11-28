import { useMicReading, useMicStatus } from '../audio/useMicrophone';
import { InputSettings } from '../components/InputSettings';
import { LatencyCalibration } from '../components/LatencyCalibration';
import { MicPanel } from '../components/MicPanel';
import { BassPicker } from '../components/BassPicker';
import { noteLabel, pitchLabel, spellMidi } from '../music/notes';
import { useBass } from '../progress/useBass';

/** Tuner and microphone check: shows the note heard and how far it is from in tune. */
export function TunerPage() {
  const bass = useBass();
  const { status } = useMicStatus();
  const reading = useMicReading();
  const listening = status === 'listening';
  const midi = listening && reading?.midi != null ? reading.midi : null;
  const cents = midi !== null ? (reading?.cents ?? 0) : 0;
  const openString = midi !== null ? bass.strings.find((s) => s.openMidi === midi) : undefined;
  const inTune = midi !== null && Math.abs(cents) <= 5;

  return (
    <div className="page">
      <h1>Tuner and mic check</h1>
      <p className="lead">
        Turn on the microphone and play an open string. If the note shown matches what you play, the app can
        check your playing in drills.
      </p>
      <BassPicker />
      <MicPanel compact />
      {listening && (
        <section className="card tuner" aria-live="polite">
          <p className={`tuner__note${inTune ? ' is-in-tune' : ''}`} data-testid="tuner-note">
            {midi !== null ? pitchLabel(spellMidi(midi)) : '–'}
          </p>
          <p className="muted">{midi !== null ? noteLabel(spellMidi(midi)) : 'Play a note'}</p>
          <div className="tuner__scale" aria-hidden="true">
            <div className="tuner__centre" />
            <div className="tuner__needle" style={{ left: `${50 + cents}%` }} />
          </div>
          <p className="tuner__cents">
            {midi === null
              ? ' '
              : inTune
                ? 'In tune'
                : cents < 0
                  ? `${-cents} cents flat: tune up`
                  : `${cents} cents sharp: tune down`}
          </p>
          <p className="muted">
            Open strings:{' '}
            {bass.strings.map((s) => `${s.name} (${noteLabel(spellMidi(s.openMidi))})`).join(' · ')}
            {openString ? ` · You’re on the ${openString.name} string.` : ''}
          </p>
        </section>
      )}
      <InputSettings />
      <LatencyCalibration />
    </div>
  );
}
