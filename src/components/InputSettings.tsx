import { useEffect, useId, useRef, useState } from 'react';
import { levelAdvice, type LevelAdvice } from '../audio/input';
import { useAudioInputs, useMicInputInfo, useMicReading, useMicStatus } from '../audio/useMicrophone';
import type { InputChannel } from '../progress/progress';
import { useProgress } from '../progress/useProgress';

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
    <section className="card input-settings" aria-labelledby={`${deviceSelect}-title`}>
      <h2 id={`${deviceSelect}-title`}>Input</h2>
      <p className="muted">
        Using an audio interface? Plug the bass into an instrument input and pick the interface here. Your
        choice is saved on this device.
      </p>
      <div className="input-settings__fields">
        <div className="field">
          <label htmlFor={deviceSelect} className="field__label">
            Input device
          </label>
          <select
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
          <div className="field">
            <label htmlFor={channelSelect} className="field__label">
              Bass is plugged into
            </label>
            <select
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
        <p className="muted">Turn on the microphone once to see the names of your inputs.</p>
      )}
      {listening && info.deviceMissing && (
        <p className="input-settings__warning" role="status">
          Your saved input isn’t connected, so the default input is in use.
        </p>
      )}
      {listening && inputChannel !== 'both' && info.channelCount < 2 && (
        <p className="muted">This input has a single channel, so the input choice doesn’t apply.</p>
      )}
      {listening && (
        <div className="input-settings__level">
          <div
            className={`level-meter level-meter--${advice}`}
            role="meter"
            aria-label="Input level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={peakPercent}
          >
            <div className="level-meter__fill" style={{ width: `${peakPercent}%` }} />
          </div>
          <p className="input-settings__advice" aria-live="polite">
            {ADVICE[advice]}
          </p>
        </div>
      )}
    </section>
  );
}
