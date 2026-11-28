import type { DrillConfig } from '../drills/questions';

export type Skill = 'reading' | 'scales' | 'ear';

export interface SkillInfo {
  id: Skill;
  name: string;
  tagline: string;
}

export const SKILLS: readonly SkillInfo[] = [
  { id: 'reading', name: 'Reading', tagline: 'Read bass clef and find every note on the neck.' },
  { id: 'scales', name: 'Scales', tagline: 'Build, spell and play the scales behind bass lines.' },
  { id: 'ear', name: 'Ear training', tagline: 'Hear intervals and scales, then find them on the bass.' },
];

/** A fret marker shown in an explanation step. */
export interface ExampleMarker {
  string: number;
  fret: number;
  label?: string;
  root?: boolean;
}

export type LessonStep =
  | {
      kind: 'explain';
      title: string;
      body: string[];
      /** Written notes to show on a staff, e.g. "E2". */
      staff?: string[];
      fretboard?: ExampleMarker[];
      /** Sounding MIDI notes for a "Listen" button. */
      play?: number[];
    }
  | { kind: 'drill'; title: string; config: DrillConfig; questions: number };

export interface Lesson {
  id: string;
  skill: Skill;
  title: string;
  summary: string;
  steps: LessonStep[];
}

/** Share of drill questions to get right to complete a lesson. */
export const PASS_SCORE = 0.8;

export const LESSONS: readonly Lesson[] = [
  // ── Reading ────────────────────────────────────────────────────────────
  {
    id: 'reading-1',
    skill: 'reading',
    title: 'Meet the bass clef',
    summary: 'The five lines of the staff: G B D F A.',
    steps: [
      {
        kind: 'explain',
        title: 'The F clef',
        body: [
          'Bass music is written on the bass clef, also called the F clef. Its two dots sit either side of the 4th line, and that line is F.',
          'One thing that surprises many players: bass is written an octave higher than it sounds. It keeps the notes on the staff instead of buried under ledger lines. Everything in this app follows that standard.',
        ],
        staff: ['F3'],
      },
      {
        kind: 'explain',
        title: 'The lines',
        body: [
          'From bottom to top, the five lines are G, B, D, F and A.',
          'A common way to remember them: “Good Boys Do Fine Always.”',
        ],
        staff: ['G2', 'B2', 'D3', 'F3', 'A3'],
      },
      { kind: 'drill', title: 'Name the lines', config: { kind: 'read-name', level: 1 }, questions: 8 },
    ],
  },
  {
    id: 'reading-2',
    skill: 'reading',
    title: 'The spaces',
    summary: 'The four spaces: A C E G.',
    steps: [
      {
        kind: 'explain',
        title: 'The spaces',
        body: [
          'From bottom to top, the spaces between the lines are A, C, E and G.',
          'Remember them as “All Cows Eat Grass.”',
          'Lines and spaces alternate, so the staff from the bottom line up reads G A B C D E F G A, straight through the musical alphabet.',
        ],
        staff: ['A2', 'C3', 'E3', 'G3'],
      },
      { kind: 'drill', title: 'Name the spaces', config: { kind: 'read-name', level: 2 }, questions: 8 },
    ],
  },
  {
    id: 'reading-3',
    skill: 'reading',
    title: 'The whole staff',
    summary: 'Mix lines and spaces, then find them on the neck.',
    steps: [
      {
        kind: 'explain',
        title: 'Reading by landmarks',
        body: [
          'You don’t have to count up from the bottom every time. Learn a few landmarks and read the notes next to them: the bottom line G, the middle line D, and the F line between the clef’s dots.',
        ],
        staff: ['G2', 'D3', 'F3'],
      },
      {
        kind: 'drill',
        title: 'Name any note on the staff',
        config: { kind: 'read-name', level: 3 },
        questions: 10,
      },
      {
        kind: 'explain',
        title: 'From the page to the neck',
        body: [
          'Reading only helps if your hands follow. Next, find each written note on the fretboard. Most notes can be played in more than one place, and any of them counts.',
        ],
      },
      {
        kind: 'drill',
        title: 'Find it on the fretboard',
        config: { kind: 'read-fret', level: 3 },
        questions: 6,
      },
    ],
  },
  {
    id: 'reading-4',
    skill: 'reading',
    title: 'Open strings and ledger lines below',
    summary: 'Where E, A, D and G live on the staff.',
    steps: [
      {
        kind: 'explain',
        title: 'Your open strings on paper',
        body: [
          'Open E sits on one ledger line below the staff. The F just above it sits in the space under the staff.',
          'Open A is the bottom space, open D is the middle line, and open G is the top space.',
        ],
        staff: ['E2', 'A2', 'D3', 'G3'],
        fretboard: [
          { string: 0, fret: 0, label: 'E' },
          { string: 1, fret: 0, label: 'A' },
          { string: 2, fret: 0, label: 'D' },
          { string: 3, fret: 0, label: 'G' },
        ],
        play: [28, 33, 38, 43],
      },
      { kind: 'drill', title: 'Name the notes', config: { kind: 'read-name', level: 4 }, questions: 8 },
      {
        kind: 'drill',
        title: 'Find them on the neck',
        config: { kind: 'read-fret', level: 4 },
        questions: 6,
      },
    ],
  },
  {
    id: 'reading-5',
    skill: 'reading',
    title: 'Above the staff',
    summary: 'B, C and D with ledger lines above.',
    steps: [
      {
        kind: 'explain',
        title: 'Going higher',
        body: [
          'Above the top line (A) comes B in the space just above the staff, C on the first ledger line above, and D just above that ledger line.',
          'On the bass, written C4 is the C on the G string, 5th fret.',
        ],
        staff: ['B3', 'C4', 'D4'],
        fretboard: [
          { string: 3, fret: 4, label: 'B' },
          { string: 3, fret: 5, label: 'C' },
          { string: 3, fret: 7, label: 'D' },
        ],
      },
      { kind: 'drill', title: 'Name the notes', config: { kind: 'read-name', level: 5 }, questions: 8 },
      { kind: 'drill', title: 'The full range', config: { kind: 'read-name', level: 6 }, questions: 8 },
      {
        kind: 'drill',
        title: 'Find them on the neck',
        config: { kind: 'read-fret', level: 6 },
        questions: 6,
      },
    ],
  },
  {
    id: 'reading-6',
    skill: 'reading',
    title: 'Sharps and flats',
    summary: 'Accidentals move a note one fret.',
    steps: [
      {
        kind: 'explain',
        title: 'One fret up or down',
        body: [
          'A sharp (♯) raises a note by one fret. A flat (♭) lowers it by one fret. A natural (♮) cancels either one.',
          'The same fret can have two names: A♯ and B♭ are the same pitch. On the page, the name tells you which letter line or space to read, so pick the name that matches what is written.',
        ],
        staff: ['F#2', 'Bb2', 'C#3', 'Eb3'],
      },
      { kind: 'drill', title: 'Name the notes', config: { kind: 'read-name', level: 7 }, questions: 10 },
      {
        kind: 'drill',
        title: 'Find them on the neck',
        config: { kind: 'read-fret', level: 7 },
        questions: 6,
      },
    ],
  },

  // ── Scales ─────────────────────────────────────────────────────────────
  {
    id: 'scales-1',
    skill: 'scales',
    title: 'The major scale',
    summary: 'Whole and half steps, and how degrees are named.',
    steps: [
      {
        kind: 'explain',
        title: 'Whole steps and half steps',
        body: [
          'A half step is one fret. A whole step is two frets. Every major scale follows the same pattern: whole, whole, half, whole, whole, whole, half.',
          'The notes are numbered 1 to 7 from the root, and these numbers are called degrees. They let you talk about any key at once: the 5th of C is G, and the 5th of E is B.',
        ],
        staff: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'],
        fretboard: [
          { string: 1, fret: 3, label: '1', root: true },
          { string: 1, fret: 5, label: '2' },
          { string: 2, fret: 2, label: '3' },
          { string: 2, fret: 3, label: '4' },
          { string: 2, fret: 5, label: '5' },
          { string: 3, fret: 2, label: '6' },
          { string: 3, fret: 4, label: '7' },
          { string: 3, fret: 5, label: '8' },
        ],
        play: [36, 38, 40, 41, 43, 45, 47, 48],
      },
      {
        kind: 'drill',
        title: 'Play the major scale',
        config: { kind: 'scale-build', scales: ['major'] },
        questions: 3,
      },
      {
        kind: 'drill',
        title: 'Spell the degrees',
        config: { kind: 'scale-degree', scales: ['major'] },
        questions: 6,
      },
    ],
  },
  {
    id: 'scales-2',
    skill: 'scales',
    title: 'Natural minor',
    summary: 'Flat the 3rd, 6th and 7th.',
    steps: [
      {
        kind: 'explain',
        title: 'Same root, darker colour',
        body: [
          'Natural minor is the major scale with the 3rd, 6th and 7th lowered one fret: 1 2 ♭3 4 5 ♭6 ♭7.',
          'The ♭3 is what makes it sound minor. Listen for it against the root.',
        ],
        play: [33, 35, 36, 38, 40, 41, 43, 45],
      },
      {
        kind: 'drill',
        title: 'Play natural minor',
        config: { kind: 'scale-build', scales: ['natural-minor'] },
        questions: 3,
      },
      {
        kind: 'drill',
        title: 'Spell major and minor',
        config: { kind: 'scale-degree', scales: ['major', 'natural-minor'] },
        questions: 6,
      },
    ],
  },
  {
    id: 'scales-3',
    skill: 'scales',
    title: 'Pentatonic scales',
    summary: 'Five-note scales with a lot of bass history.',
    steps: [
      {
        kind: 'explain',
        title: 'Fewer notes, more groove',
        body: [
          'Major pentatonic is 1 2 3 5 6, the major scale without its 4th and 7th.',
          'Minor pentatonic is 1 ♭3 4 5 ♭7. Its box shape sits under your hand in one position and shows up in a huge number of bass lines.',
        ],
        fretboard: [
          { string: 0, fret: 5, label: '1', root: true },
          { string: 0, fret: 8, label: '♭3' },
          { string: 1, fret: 5, label: '4' },
          { string: 1, fret: 7, label: '5' },
          { string: 2, fret: 5, label: '♭7' },
          { string: 2, fret: 7, label: '8' },
        ],
        play: [33, 36, 38, 40, 43, 45],
      },
      {
        kind: 'drill',
        title: 'Play the pentatonics',
        config: { kind: 'scale-build', scales: ['major-pentatonic', 'minor-pentatonic'] },
        questions: 4,
      },
      {
        kind: 'drill',
        title: 'Spell the degrees',
        config: { kind: 'scale-degree', scales: ['major-pentatonic', 'minor-pentatonic'] },
        questions: 6,
      },
    ],
  },
  {
    id: 'scales-4',
    skill: 'scales',
    title: 'Blues and modes',
    summary: 'Blues scale, Dorian and Mixolydian.',
    steps: [
      {
        kind: 'explain',
        title: 'Three new colours',
        body: [
          'Blues adds a ♭5 to minor pentatonic: 1 ♭3 4 ♭5 5 ♭7.',
          'Dorian is natural minor with a natural 6th: 1 2 ♭3 4 5 6 ♭7.',
          'Mixolydian is major with a ♭7: 1 2 3 4 5 6 ♭7. It fits dominant 7 chords.',
        ],
      },
      {
        kind: 'drill',
        title: 'Play them',
        config: { kind: 'scale-build', scales: ['blues', 'dorian', 'mixolydian'] },
        questions: 4,
      },
      {
        kind: 'drill',
        title: 'Spell the degrees',
        config: { kind: 'scale-degree', scales: ['blues', 'dorian', 'mixolydian'] },
        questions: 6,
      },
    ],
  },

  // ── Ear training ───────────────────────────────────────────────────────
  {
    id: 'ear-1',
    skill: 'ear',
    title: 'Fourths, fifths and octaves',
    summary: 'The intervals bass players use most.',
    steps: [
      {
        kind: 'explain',
        title: 'The open, stable intervals',
        body: [
          'A perfect 4th is the next string, same fret. A perfect 5th is the next string, two frets up. An octave is two strings up, two frets up.',
          'Listen to each one, then try the drill. Turn on “Small speakers” at the top if the low notes are hard to hear.',
        ],
        fretboard: [
          { string: 0, fret: 3, label: 'R', root: true },
          { string: 1, fret: 3, label: '4' },
          { string: 1, fret: 5, label: '5' },
          { string: 2, fret: 5, label: '8' },
        ],
        play: [31, 36, 31, 38, 31, 43],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 1 }, questions: 8 },
    ],
  },
  {
    id: 'ear-2',
    skill: 'ear',
    title: 'Major and minor thirds',
    summary: 'The interval that decides major or minor.',
    steps: [
      {
        kind: 'explain',
        title: 'Three frets or four',
        body: [
          'A minor 3rd is 3 frets and sounds darker. A major 3rd is 4 frets and sounds brighter.',
          'On the neck, a major 3rd is also one string up and one fret back.',
        ],
        play: [33, 36, 33, 37],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 2 }, questions: 10 },
    ],
  },
  {
    id: 'ear-3',
    skill: 'ear',
    title: 'Find it on the neck',
    summary: 'Hear a note, then play it.',
    steps: [
      {
        kind: 'explain',
        title: 'Ears to hands',
        body: [
          'Naming an interval is half the job. In a band you need to play what you hear. You will hear the root (marked R), then a second note. Find it on the fretboard.',
        ],
      },
      {
        kind: 'drill',
        title: 'Root, 3rd, 5th or octave',
        config: { kind: 'ear-fret', level: 1 },
        questions: 8,
      },
      { kind: 'drill', title: 'Any major scale note', config: { kind: 'ear-fret', level: 2 }, questions: 6 },
    ],
  },
  {
    id: 'ear-4',
    skill: 'ear',
    title: 'Major scale intervals',
    summary: 'Add the 2nd and 6th.',
    steps: [
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 3 }, questions: 10 },
    ],
  },
  {
    id: 'ear-5',
    skill: 'ear',
    title: 'Hear the scale',
    summary: 'Major, minor and the pentatonics by ear.',
    steps: [
      {
        kind: 'explain',
        title: 'Listen for the colour',
        body: [
          'Listen to the 3rd first: is it major or minor? Then count the notes. A pentatonic has only five before the octave.',
        ],
      },
      { kind: 'drill', title: 'Major or minor', config: { kind: 'scale-quality', level: 1 }, questions: 6 },
      {
        kind: 'drill',
        title: 'With the pentatonics',
        config: { kind: 'scale-quality', level: 2 },
        questions: 6,
      },
    ],
  },
  {
    id: 'ear-6',
    skill: 'ear',
    title: 'Every interval',
    summary: 'All twelve, up and down.',
    steps: [
      { kind: 'drill', title: 'All intervals, up', config: { kind: 'interval', level: 4 }, questions: 12 },
      { kind: 'drill', title: 'Up and down', config: { kind: 'interval', level: 5 }, questions: 10 },
      {
        kind: 'drill',
        title: 'Blues and modes by ear',
        config: { kind: 'scale-quality', level: 3 },
        questions: 6,
      },
    ],
  },
];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

export function lessonsFor(skill: Skill): Lesson[] {
  return LESSONS.filter((l) => l.skill === skill);
}

export function skillInfo(skill: Skill): SkillInfo {
  const found = SKILLS.find((s) => s.id === skill);
  if (!found) throw new Error(`Unknown skill ${skill}`);
  return found;
}

/** Total questions across a lesson's drills. */
export function lessonQuestionCount(lesson: Lesson): number {
  return lesson.steps.reduce((n, s) => n + (s.kind === 'drill' ? s.questions : 0), 0);
}
