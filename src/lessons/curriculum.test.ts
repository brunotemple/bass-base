import { describe, expect, it } from 'vitest';
import { LESSONS, PASS_SCORE, SKILLS, lessonOutcome, lessonsFor } from './curriculum';
import { createQuestion } from '../drills/questions';
import { usesMic } from '../drills/catalogue';
import { INTERVAL_LEVELS } from '../drills/levels';
import { seededRng } from '../music/random';
import { parseNote } from '../music/notes';
import { BEATS_PER_BAR, parseRhythm, totalBeats } from '../music/rhythm';
import {
  BASSES,
  BASS_IDS,
  DEFAULT_BASS,
  FRET_COUNT,
  hasString,
  highestMidi,
  lowestMidi,
} from '../music/fretboard';

describe('curriculum', () => {
  it('has unique lesson ids and lessons for every skill', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const s of SKILLS) expect(lessonsFor(s.id).length).toBeGreaterThan(0);
  });

  it.each(LESSONS.map((l) => [l.id, l] as const))('%s has valid steps', (_id, lesson) => {
    expect(lesson.steps.some((s) => s.kind === 'drill')).toBe(true);
    for (const step of lesson.steps) {
      if (step.kind === 'drill') {
        expect(step.questions).toBeGreaterThan(0);
        expect(() => createQuestion(step.config, seededRng(7))).not.toThrow();
      } else {
        step.staff?.forEach((n) => expect(() => parseNote(n)).not.toThrow());
        if (step.rhythm) {
          // Every bar of an example is full: the bar lines in the text must agree with the beats.
          for (const bar of step.rhythm.text.split('|'))
            expect(totalBeats(parseRhythm(bar))).toBe(BEATS_PER_BAR);
        }
        if (step.chord && step.fretboard) {
          // A chord example sounds exactly the notes it shows.
          const shown = step.fretboard.map((m) => m.open + m.fret).sort((x, y) => x - y);
          expect(step.play).toEqual(shown);
        }
        step.play?.forEach((m) => {
          expect(m).toBeGreaterThanOrEqual(lowestMidi(DEFAULT_BASS));
          expect(m).toBeLessThanOrEqual(highestMidi(DEFAULT_BASS));
        });
        step.fretboard?.forEach((m) => {
          // Lessons only use strings that every bass has, except steps shown only on a bass
          // with an extra string (needsString), which may use that string too.
          const basses = BASS_IDS.map((id) => BASSES[id]).filter(
            (b) => !step.needsString || hasString(b, step.needsString),
          );
          expect(basses.length).toBeGreaterThan(0);
          for (const b of basses) expect(hasString(b, m.open)).toBe(true);
          expect(m.fret).toBeGreaterThanOrEqual(0);
          expect(m.fret).toBeLessThanOrEqual(FRET_COUNT);
        });
      }
    }
  });
});

describe('lessons played on the bass', () => {
  it.each([
    ['reading', 'read-fret'],
    ['scales', 'scale-build'],
    ['chords', 'chord-shape'],
    ['ear', 'ear-fret'],
  ] as const)('%s lessons have %s steps played, not tapped', (skill, kind) => {
    const steps = lessonsFor(skill).flatMap((l) =>
      l.steps.filter((s) => s.kind === 'drill' && s.config.kind === kind),
    );
    expect(steps.length).toBeGreaterThan(0);
    for (const step of steps) expect(step.kind === 'drill' && usesMic(step.config)).toBe(true);
  });
});

describe('ear lessons', () => {
  it('go through every interval level in order, never skipping one', () => {
    const levels = lessonsFor('ear').flatMap((l) =>
      l.steps.flatMap((s) => (s.kind === 'drill' && s.config.kind === 'interval' ? [s.config.level] : [])),
    );
    expect(levels).toEqual(INTERVAL_LEVELS.map((l) => l.level));
  });
});

describe('lessonOutcome', () => {
  it('passes at the pass score and not below', () => {
    expect(lessonOutcome({ correct: 8, total: 10 })).toEqual({ ratio: 0.8, passed: true });
    expect(PASS_SCORE).toBe(0.8);
    expect(lessonOutcome({ correct: 7, total: 10 })).toEqual({ ratio: 0.7, passed: false });
  });

  it('passes a lesson with no questions, such as one made only of explanations', () => {
    expect(lessonOutcome({ correct: 0, total: 0 })).toEqual({ ratio: 1, passed: true });
  });
});
