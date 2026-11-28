/**
 * AudioWorklet that runs the onset detector on the raw microphone signal, one
 * 128-sample render quantum at a time, and posts each attack's context time.
 * Loaded by mic.ts with `audioWorklet.addModule`.
 */
import { ONSET_PROCESSOR, OnsetDetector } from './onset';

// Globals of the AudioWorklet scope (not in the DOM type library).
declare const sampleRate: number;
declare const currentTime: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void;

class OnsetProcessor extends AudioWorkletProcessor {
  private detector = new OnsetDetector();

  process(inputs: Float32Array[][]): boolean {
    const channel = inputs[0]?.[0];
    if (channel && this.detector.process(channel, sampleRate, currentTime)) {
      this.port.postMessage({ time: currentTime });
    }
    return true;
  }
}

registerProcessor(ONSET_PROCESSOR, OnsetProcessor);
