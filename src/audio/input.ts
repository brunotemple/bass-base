/**
 * Choosing the audio input: a built-in mic, or an audio interface with the
 * bass plugged into one of its inputs. Pure helpers; mic.ts does the Web Audio.
 */
import type { InputChannel } from '../progress/progress';

/**
 * getUserMedia constraints. Speech processing stays off: it distorts or
 * removes low notes. Asking for two channels when an input is picked keeps
 * the browser from mixing a silent second input into the bass at half level.
 */
export function micConstraints(deviceId: string, channel: InputChannel): MediaTrackConstraints {
  return {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    ...(channel === 'both' ? {} : { channelCount: { ideal: 2 } }),
  };
}

/** Index of the channel to listen to, or null to use all channels mixed. */
export function channelIndex(channel: InputChannel, channelCount: number): number | null {
  if (channel === 'both' || channelCount < 2) return null;
  return channel === 'input1' ? 0 : 1;
}

export type LevelAdvice = 'silent' | 'quiet' | 'good' | 'loud';

/**
 * How to set the input gain, from the highest peak (0 to 1) in the last
 * second or two of playing. Below 0.05 (about -26 dBFS) the quieter notes of
 * a decaying pluck drop under the pitch detector's threshold; at 0.98 and up
 * the signal is clipping.
 */
export function levelAdvice(peak: number): LevelAdvice {
  if (peak < 0.003) return 'silent';
  if (peak < 0.05) return 'quiet';
  if (peak >= 0.98) return 'loud';
  return 'good';
}

export function peakOf(samples: ArrayLike<number>): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i]);
    if (v > peak) peak = v;
  }
  return peak;
}

export interface AudioInput {
  deviceId: string;
  label: string;
}

/**
 * The inputs to offer. Browsers hide device names until the mic has been
 * allowed once, so unnamed devices get a numbered name. The "default" and
 * "communications" entries Chrome adds are aliases and are left out.
 */
export function audioInputs(
  devices: readonly Pick<MediaDeviceInfo, 'kind' | 'deviceId' | 'label'>[],
): AudioInput[] {
  return devices
    .filter(
      (d) =>
        d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications',
    )
    .map((d, i) => ({ deviceId: d.deviceId, label: d.label || `Input ${i + 1}` }));
}
