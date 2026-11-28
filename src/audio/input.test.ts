import { describe, expect, it } from 'vitest';
import { audioInputs, channelIndex, levelAdvice, micConstraints, peakOf } from './input';

describe('micConstraints', () => {
  it('always turns speech processing off', () => {
    for (const c of [micConstraints('', 'both'), micConstraints('abc', 'input2')]) {
      expect(c).toMatchObject({ echoCancellation: false, noiseSuppression: false, autoGainControl: false });
    }
  });

  it('asks for the saved device exactly, or leaves the choice to the browser', () => {
    expect(micConstraints('abc', 'both').deviceId).toEqual({ exact: 'abc' });
    expect(micConstraints('', 'both')).not.toHaveProperty('deviceId');
  });

  it('asks for two channels only when one input is picked', () => {
    expect(micConstraints('', 'input1').channelCount).toEqual({ ideal: 2 });
    expect(micConstraints('', 'both')).not.toHaveProperty('channelCount');
  });
});

describe('channelIndex', () => {
  it('maps inputs to channels on a stereo input and mixes otherwise', () => {
    expect(channelIndex('input1', 2)).toBe(0);
    expect(channelIndex('input2', 2)).toBe(1);
    expect(channelIndex('both', 2)).toBeNull();
    expect(channelIndex('input2', 1)).toBeNull();
  });
});

describe('levelAdvice', () => {
  it('says when the gain is too low, right or clipping', () => {
    expect(levelAdvice(0)).toBe('silent');
    expect(levelAdvice(0.02)).toBe('quiet');
    expect(levelAdvice(0.3)).toBe('good');
    expect(levelAdvice(1)).toBe('loud');
  });

  it('reads the peak of a window', () => {
    expect(peakOf([0.1, -0.7, 0.4])).toBe(0.7);
    expect(peakOf([])).toBe(0);
  });
});

describe('audioInputs', () => {
  it('keeps real inputs, drops aliases and other kinds, and names unnamed ones', () => {
    const list = audioInputs([
      { kind: 'audioinput', deviceId: 'default', label: 'Default - MacBook Microphone' },
      { kind: 'audioinput', deviceId: 'mac', label: 'MacBook Microphone' },
      { kind: 'audioinput', deviceId: 'scarlett', label: '' },
      { kind: 'audiooutput', deviceId: 'speakers', label: 'Speakers' },
      { kind: 'videoinput', deviceId: 'cam', label: 'Camera' },
    ]);
    expect(list).toEqual([
      { deviceId: 'mac', label: 'MacBook Microphone' },
      { deviceId: 'scarlett', label: 'Input 2' },
    ]);
  });
});
