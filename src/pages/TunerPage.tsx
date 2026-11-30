import { useMicReading, useMicStatus } from '../audio/useMicrophone';
import { InputSettings } from '../components/InputSettings';
import { LatencyCalibration } from '../components/LatencyCalibration';
import { MicPanel } from '../components/MicPanel';
import { BassPicker } from '../components/BassPicker';
import { noteLabel, pitchLabel, spellMidi } from '../music/notes';
import { useBass } from '../progress/useBass';
import { PageHeader } from '../components/PageHeader';
import { label, muted } from '../components/ui';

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
    <div className="flex flex-col gap-12">
      <PageHeader
        kicker="Tools"
        section="Tuner"
        title="Tuner and mic check"
        lead="Turn on the microphone and play an open string. If the note shown matches what you play, the app can check your playing in drills."
      />
      <BassPicker />
      <MicPanel compact />
      {listening && (
        <section
          className="flex flex-col items-center gap-2 border-2 border-ink p-6 text-center"
          aria-live="polite"
        >
          <p
            className="text-[clamp(4.5rem,18vw,9rem)] leading-[0.85] font-bold tracking-[-0.04em]"
            data-testid="tuner-note"
          >
            {midi !== null ? pitchLabel(spellMidi(midi)) : '–'}
          </p>
          <p className={`${label} text-ink/70`}>
            {midi !== null ? noteLabel(spellMidi(midi)) : 'Play a note'}
          </p>
          <div className="relative mt-4 mb-1 h-10 w-full max-w-md border-2 border-ink" aria-hidden="true">
            <div className="absolute inset-y-0 left-[45%] w-[10%] bg-ink/10" />
            <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ink" />
            <div
              className="absolute inset-y-0 -ml-0.5 w-1 bg-accent transition-[left] duration-75"
              style={{ left: `${50 + cents}%` }}
            />
          </div>
          <p className="min-h-[1.5em] text-xl font-bold uppercase">
            {midi === null ? (
              ' '
            ) : inTune ? (
              <>
                <span aria-hidden="true">✓ </span>In tune
              </>
            ) : cents < 0 ? (
              `${-cents} cents flat: tune up`
            ) : (
              `${cents} cents sharp: tune down`
            )}
          </p>
          <p className={`${muted} text-sm`}>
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
