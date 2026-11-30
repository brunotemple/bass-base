import { describe, expect, it } from 'vitest';
import type { PlayAlong, PlayAlongOptions } from '../audio/metronome';
import { beatMs, estimateLatency, parseRhythm } from '../music/rhythm';
import { gradeRhythm } from './judge';
import type { ReadPlayQuestion, RhythmQuestion } from './questions';
import { PITCH_FROM_MS, TakeRecorder, toAttempt, type Take } from './rhythmTake';

const START = 10_000;
const BEAT = beatMs(60);

/**
 * A play-along on a fake clock: clicks every second from START - 4 beats,
 * and a line that ends when the test calls `end()`.
 */
function fakePlayAlong() {
  let end = () => undefined as void;
  const playAlong = (o: PlayAlongOptions): Promise<PlayAlong> => {
    const clickMs = Array.from({ length: o.countIn + o.beats }, (_, i) => START + (i - o.countIn) * BEAT);
    const done = new Promise<void>((resolve) => (end = resolve));
    return Promise.resolve({ startMs: START, clickMs, done });
  };
  return { playAlong, end: () => end() };
}

const LINE = { bpm: 60, countIn: 4, beats: 8 };
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('TakeRecorder', () => {
  it('records attacks only while a take runs, and waits for the tail', async () => {
    const fake = fakePlayAlong();
    const tails: number[] = [];
    const recorder = new TakeRecorder(fake.playAlong, (ms) => {
      tails.push(ms);
      return Promise.resolve();
    });
    recorder.attack(1); // Before the take: ignored.
    const pending = recorder.record({ ...LINE, tailMs: 300 });
    expect(recorder.recording).toBe(true);
    recorder.attack(START - 2 * BEAT); // Along with the count-in: kept here, ignored by grading.
    recorder.attack(START + 5);
    recorder.reading({ time: START + 70, midi: 38 });
    await flush();
    fake.end();
    const take = await pending;
    expect(tails).toEqual([300]);
    expect(take).toEqual({
      startMs: START,
      clickMs: expect.any(Array),
      attacks: [START - 2 * BEAT, START + 5],
      readings: [{ time: START + 70, midi: 38 }],
    });
    expect(recorder.recording).toBe(false);
    recorder.attack(START + 9000); // After the take: ignored.
    expect(take?.attacks).toHaveLength(2);
  });

  it('resolves to null when cancelled, as on unmount', async () => {
    const fake = fakePlayAlong();
    const recorder = new TakeRecorder(fake.playAlong, () => Promise.resolve());
    const pending = recorder.record(LINE);
    await flush();
    recorder.cancel();
    fake.end();
    expect(await pending).toBeNull();
    expect(recorder.recording).toBe(false);
  });

  it('starts fresh for each take', async () => {
    const fake = fakePlayAlong();
    const recorder = new TakeRecorder(fake.playAlong, () => Promise.resolve());
    const first = recorder.record(LINE);
    recorder.attack(START);
    await flush();
    fake.end();
    await first;
    const second = recorder.record(LINE);
    await flush();
    fake.end();
    expect((await second)?.attacks).toEqual([]);
  });

  it('passes the timing to onStart once the clicks are scheduled', async () => {
    const fake = fakePlayAlong();
    let started: number | null = null;
    const recorder = new TakeRecorder(fake.playAlong, () => Promise.resolve());
    const pending = recorder.record({ ...LINE, onStart: (along) => (started = along.startMs) });
    await flush();
    expect(started).toBe(START);
    fake.end();
    await pending;
  });
});

const take = (attacks: number[], readings: Take['readings'] = []): Take => ({
  startMs: START,
  clickMs: Array.from({ length: 12 }, (_, i) => START + (i - 4) * BEAT),
  attacks,
  readings,
});

describe('toAttempt', () => {
  it('corrects attacks for latency', () => {
    expect(toAttempt(take([START + 100, START + 1100]), 100)).toEqual({
      startMs: START,
      attacks: [START, START + 1000],
    });
  });

  it('names each note from the readings after its raw attack time, not the corrected one', () => {
    const latency = 150;
    const raw = [START + latency, START + 2 * BEAT + latency];
    const readings = [
      // Before the first attack's window: the previous note still ringing.
      { time: raw[0] + 10, midi: 30 },
      { time: raw[0] + PITCH_FROM_MS + 10, midi: 38 },
      { time: raw[0] + PITCH_FROM_MS + 40, midi: 38 },
      { time: raw[1] + PITCH_FROM_MS + 10, midi: 40 },
    ];
    const attempt = toAttempt(take(raw, readings), latency, { pitches: true });
    expect(attempt.attacks).toEqual([START, START + 2 * BEAT]);
    expect(attempt.pitches).toEqual([38, 40]);
  });

  it('grades a tapped take end to end, ignoring count-in taps and allowing for latency', () => {
    const rhythm: RhythmQuestion = {
      kind: 'rhythm',
      input: 'tap',
      events: parseRhythm('h h | w'),
      bpm: 60,
      note: { letter: 'D', accidental: 0, octave: 3 },
    };
    const latency = 120;
    const taps = [START - 3 * BEAT, START, START + 2 * BEAT, START + 4 * BEAT].map((t) => t + latency);
    expect(gradeRhythm(rhythm, toAttempt(take(taps), latency)).correct).toBe(true);
    // Without the correction, every note is late.
    expect(gradeRhythm(rhythm, toAttempt(take(taps), 0)).text).toContain('120 ms late');
  });

  it('grades the pitch of a played line', () => {
    const q: ReadPlayQuestion = {
      kind: 'read-play',
      events: parseRhythm('w | w'),
      bpm: 60,
      notes: [
        { letter: 'D', accidental: 0, octave: 3 },
        { letter: 'E', accidental: 0, octave: 3 },
      ],
    };
    const raw = [START, START + 4 * BEAT];
    const readings = raw.map((t, i) => ({ time: t + PITCH_FROM_MS + 20, midi: i === 0 ? 38 : 41 }));
    // D is right (D2 sounds for written D3); F instead of E is wrong.
    const grade = gradeRhythm(q, toAttempt(take(raw, readings), 0, { pitches: true }));
    expect(grade.marked).toEqual([1]);
  });

  it('feeds latency calibration from the clicks after the count-in', () => {
    const t = take(Array.from({ length: 8 }, (_, i) => START + i * BEAT + 80));
    expect(estimateLatency(t.clickMs.slice(4), t.attacks)).toBe(80);
  });
});
