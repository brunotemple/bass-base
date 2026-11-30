import { useEffect, useId, useRef, useState } from 'react';
import { levelAdvice, type LevelAdvice } from '../audio/input';
import { useAudioInputs, useMicInputInfo, useMicReading, useMicStatus } from '../audio/useMicrophone';
import type { InputChannel } from '../progress/progress';
import { useProgress } from '../progress/useProgress';
import { SectionHeading } from './PageHeader';
import { errorText, field, fieldLabel, input, muted } from './ui';

const METER: Record<LevelAdvice, string> = {
  silent: 'bg-ink/40',
  quiet: 'bg-ink/40',
  good: 'bg-ink',
  loud: 'bg-accent',
};

const ADVICE: Record<LevelAdvice, string> = {
  silent: 'Play a note to check the level.',
  quiet: 'Too quiet: turn the input gain up.',
  good: 'Good level.',
  loud: 'Too loud, the signal is clipping: turn the input gain down.',
};

/** How long the meter remembers the loudest peak, so a single pluck can be judged. */
const HOLD_MS = 1500;

/**
 * Pick the input (a mic, or an audio interface with the bass plugged in), the
 * interface input the bass is on, and set the gain with a level meter.
 * Choices are saved on this device only.
 */
export function InputSettings() {
  const { progress, update } = useProgress();
  const { status } = useMicStatus();
  const reading = useMicReading();
  const info = useMicInputInfo();
  const inputs = useAudioInputs();
  const deviceSelect = useId();
  const channelSelect = useId();
  const { inputDeviceId, inputChannel } = progress.settings;
  const listening = status === 'listening';

  const held = useRef({ peak: 0, at: 0 });
  const [heldPeak, setHeldPeak] = useState(0);
  useEffect(() => {
    if (!reading || reading.muted) return;
    const now = reading.time;
    if (reading.peak >= held.current.peak || now - held.current.at > HOLD_MS) {
      held.current = { peak: reading.peak, at: now };
    }
    setHeldPeak(held.current.peak);
  }, [reading]);

  const setSetting = (change: { inputDeviceId?: string; inputChannel?: InputChannel }) =>
    update((p) => ({ ...p, settings: { ...p.settings, ...change } }));

  // A saved device that isn't in the list still shows, so the select never lies.
  const savedMissing = inputDeviceId !== '' && !inputs.some((i) => i.deviceId === inputDeviceId);
  const showChannel = inputChannel !== 'both' || (listening && info.channelCount >= 2);
  const peakPercent = Math.round(Math.min(1, heldPeak) * 100);
  const advice = levelAdvice(heldPeak);

  return (
    <section className="flex flex-col gap-5" aria-labelledby={`${deviceSelect}-title`}>
      <SectionHeading id={`${deviceSelect}-title`} title="Input" />
      <p className={`${muted} max-w-2xl`}>
        Using an audio interface? Plug the bass into an instrument input and pick the interface here. Your
        choice is saved on this device.
      </p>
      <div className="flex flex-wrap gap-4">
        <div className={`${field} flex-[1_1_220px]`}>
          <label htmlFor={deviceSelect} className={fieldLabel}>
            Input device
          </label>
          <select
            className={`${input} w-full`}
            id={deviceSelect}
            value={inputDeviceId}
            onChange={(e) => setSetting({ inputDeviceId: e.target.value })}
          >
            <option value="">Default input</option>
            {inputs.map((input) => (
              <option key={input.deviceId} value={input.deviceId}>
                {input.label}
              </option>
            ))}
            {savedMissing && <option value={inputDeviceId}>Saved input (not connected)</option>}
          </select>
        </div>
        {showChannel && (
          <div className={`${field} flex-[1_1_220px]`}>
            <label htmlFor={channelSelect} className={fieldLabel}>
              Bass is plugged into
            </label>
            <select
              className={`${input} w-full`}
              id={channelSelect}
              value={inputChannel}
              onChange={(e) => setSetting({ inputChannel: e.target.value as InputChannel })}
            >
              <option value="both">Both inputs (mixed)</option>
              <option value="input1">Input 1</option>
              <option value="input2">Input 2</option>
            </select>
          </div>
        )}
      </div>
      {inputs.length === 0 && !listening && (
        <p className={muted}>Turn on the microphone once to see the names of your inputs.</p>
      )}
      {listening && info.deviceMissing && (
        <p className={errorText} role="status">
          Your saved input isn’t connected, so the default input is in use.
        </p>
      )}
      {listening && inputChannel !== 'both' && info.channelCount < 2 && (
        <p className={muted}>This input has a single channel, so the input choice doesn’t apply.</p>
      )}
      {listening && (
        <div className="flex flex-col gap-2">
          <div
            className="h-3 bg-ink/10"
            role="meter"
            aria-label="Input level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={peakPercent}
          >
            <div
              className={`h-full transition-[width] duration-75 ${METER[advice]}`}
              style={{ width: `${peakPercent}%` }}
            />
          </div>
          <p className="font-bold" aria-live="polite">
            {ADVICE[advice]}
          </p>
        </div>
      )}
    </section>
  );
}
