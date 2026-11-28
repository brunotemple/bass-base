import { describe, expect, it } from 'vitest';
import { LESSONS, SKILLS, lessonsFor } from './curriculum';
import { createQuestion } from '../drills/questions';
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
        step.play?.forEach((m) => {
          expect(m).toBeGreaterThanOrEqual(lowestMidi(DEFAULT_BASS));
          expect(m).toBeLessThanOrEqual(highestMidi(DEFAULT_BASS));
        });
        step.fretboard?.forEach((m) => {
          // Lessons only use strings that every bass has.
          for (const id of BASS_IDS) expect(hasString(BASSES[id], m.open)).toBe(true);
          expect(m.fret).toBeGreaterThanOrEqual(0);
          expect(m.fret).toBeLessThanOrEqual(FRET_COUNT);
        });
      }
    }
  });
});
