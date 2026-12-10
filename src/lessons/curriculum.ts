import type { DrillConfig } from '../drills/questions';
import { CHORD_LESSONS } from './chordLessons';

export type Skill = 'reading' | 'scales' | 'ear' | 'chords';

export interface SkillInfo {
  id: Skill;
  name: string;
  tagline: string;
}

export const SKILLS: readonly SkillInfo[] = [
  { id: 'reading', name: 'Reading', tagline: 'Read bass clef and find every note on the neck.' },
  { id: 'scales', name: 'Scales', tagline: 'Build, spell and play the scales behind bass lines.' },
  { id: 'ear', name: 'Ear training', tagline: 'Hear intervals and scales, then find them on the bass.' },
  {
    id: 'chords',
    name: 'Chords',
    tagline: 'Build, hear and play chords on the bass, from triads to tenths.',
  },
];

/** A fret marker shown in an explanation step. */
export interface ExampleMarker {
  /**
   * Open pitch of the string (28 E, 33 A, 38 D, 43 G): lessons use only strings every bass has,
   * except in steps marked `needsString` (48, the high C).
   */
  open: number;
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
      /** Play `play` as a chord: one note at a time, then together. */
      chord?: boolean;
      /** Show this step only on basses with this string (48: the high C string). */
      needsString?: number;
      /** A rhythm to show on the middle line and play with a click, in `parseRhythm` form. */
      rhythm?: { text: string; bpm: number };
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

export interface LessonOutcome {
  /** Share of drill questions answered right, 0 to 1. */
  ratio: number;
  passed: boolean;
}

/** How a lesson went, from its drill questions. A lesson with no questions counts as passed. */
export function lessonOutcome({ correct, total }: { correct: number; total: number }): LessonOutcome {
  const ratio = total === 0 ? 1 : correct / total;
  return { ratio, passed: ratio >= PASS_SCORE };
}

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
          'Reading only helps if your hands follow. Next, play each written note on your bass: the app listens through the microphone. Most notes can be played in more than one place, and any of them counts, but the octave must match what is written.',
        ],
      },
      {
        kind: 'drill',
        title: 'Play it on your bass',
        config: { kind: 'read-fret', level: 3, input: 'mic' },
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
          { open: 28, fret: 0, label: 'E' },
          { open: 33, fret: 0, label: 'A' },
          { open: 38, fret: 0, label: 'D' },
          { open: 43, fret: 0, label: 'G' },
        ],
        play: [28, 33, 38, 43],
      },
      { kind: 'drill', title: 'Name the notes', config: { kind: 'read-name', level: 4 }, questions: 8 },
      {
        kind: 'drill',
        title: 'Play them on your bass',
        config: { kind: 'read-fret', level: 4, input: 'mic' },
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
          { open: 43, fret: 4, label: 'B' },
          { open: 43, fret: 5, label: 'C' },
          { open: 43, fret: 7, label: 'D' },
        ],
      },
      { kind: 'drill', title: 'Name the notes', config: { kind: 'read-name', level: 5 }, questions: 8 },
      { kind: 'drill', title: 'The full range', config: { kind: 'read-name', level: 6 }, questions: 8 },
      {
        kind: 'drill',
        title: 'Play them on your bass',
        config: { kind: 'read-fret', level: 6, input: 'mic' },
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
        title: 'Play them on your bass',
        config: { kind: 'read-fret', level: 7, input: 'mic' },
        questions: 6,
      },
    ],
  },

  {
    id: 'rhythm-1',
    skill: 'reading',
    title: 'Counting whole, half and quarter notes',
    summary: 'How long each note lasts in 4/4, counted out loud.',
    steps: [
      {
        kind: 'explain',
        title: 'Beats and bars',
        body: [
          'Music is counted in beats, steady like a pulse. The “4/4” after the clef means four beats in every bar, with a quarter note getting one beat. Bar lines split the music into those groups of four.',
          'A whole note (an open oval with no stem) lasts four beats: the whole bar. A half note (open, with a stem) lasts two. A quarter note (filled in, with a stem) lasts one.',
          'Count “1, 2, 3, 4” steadily and play each note on its count. Hold half and whole notes through the counts they cover, instead of stopping early.',
        ],
        rhythm: { text: 'w | h h | q q q q | q q h', bpm: 70 },
      },
      {
        kind: 'explain',
        title: 'How the drill works',
        body: [
          'Each line is two bars. Press Start and you hear one bar of clicks first, so count “1, 2, 3, 4” along with them. Then tap (or press Space) at the start of every note, on the next “1”.',
          'Listen plays the line for you first. Try reading it without listening, then use Listen to check yourself.',
          'Every note must land close to its beat, and there must be no extra taps. If your taps always come out late, calibrate your timing on the Tuner page.',
        ],
      },
      { kind: 'drill', title: 'Tap the rhythm', config: { kind: 'rhythm', level: 1 }, questions: 5 },
    ],
  },
  {
    id: 'rhythm-2',
    skill: 'reading',
    title: 'Rests',
    summary: 'Silence has a length too.',
    steps: [
      {
        kind: 'explain',
        title: 'Counting through the silence',
        body: [
          'A rest is a written silence with a length, like a note you don’t play. A quarter rest (a squiggle) lasts one beat. A half rest (a small block sitting on the middle line) lasts two.',
          'Keep counting during a rest. On the bass, stop the string from ringing there: lift your fretting finger slightly, or rest a finger on the string.',
        ],
        rhythm: { text: 'q qr q qr | hr h', bpm: 70 },
      },
      { kind: 'drill', title: 'Tap the rhythm', config: { kind: 'rhythm', level: 2 }, questions: 5 },
    ],
  },
  {
    id: 'rhythm-3',
    skill: 'reading',
    title: 'Eighth notes',
    summary: 'Two notes to a beat: count “1 and 2 and”.',
    steps: [
      {
        kind: 'explain',
        title: 'Splitting the beat',
        body: [
          'An eighth note lasts half a beat. Two eighths are joined by a beam, a thick line across their stems, so each beamed pair fills one beat.',
          'Count “1 and 2 and 3 and 4 and”. The numbers fall on the beat, the “and”s halfway between. Eighth notes land on both.',
        ],
        rhythm: { text: '8 8 8 8 q q | h 8 8 q', bpm: 70 },
      },
      { kind: 'drill', title: 'Tap the rhythm', config: { kind: 'rhythm', level: 3 }, questions: 5 },
    ],
  },
  {
    id: 'rhythm-4',
    skill: 'reading',
    title: 'Off-beats and dotted quarters',
    summary: 'Notes on the “and”, and a dot that adds half.',
    steps: [
      {
        kind: 'explain',
        title: 'Playing on the “and”',
        body: [
          'An eighth rest followed by an eighth note puts the note on the “and”, between the clicks. Keep counting the beat and come in halfway between.',
          'A dot after a note adds half its length. A dotted quarter lasts one and a half beats, so the eighth note after it lands on the “and” of the next beat.',
        ],
        rhythm: { text: '8r 8 8r 8 q q | q. 8 h', bpm: 70 },
      },
      { kind: 'drill', title: 'Tap the rhythm', config: { kind: 'rhythm', level: 4 }, questions: 5 },
    ],
  },
  {
    id: 'rhythm-5',
    skill: 'reading',
    title: 'Syncopation and ties',
    summary: 'Accents between the beats, and notes held across them.',
    steps: [
      {
        kind: 'explain',
        title: 'Between the beats',
        body: [
          'Syncopation puts notes where you don’t expect them, between the beats. “Eighth, quarter, eighth” starts on a beat, then lands on the “and” and holds through the next beat.',
          'A tie is a curved line joining two notes of the same pitch. Play the first and hold it for both lengths: don’t play the second one again.',
        ],
        rhythm: { text: '8 q 8 q q | 8 8~ 8 8 h', bpm: 70 },
      },
      { kind: 'drill', title: 'Tap the rhythm', config: { kind: 'rhythm', level: 5 }, questions: 5 },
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
          { open: 33, fret: 3, label: '1', root: true },
          { open: 33, fret: 5, label: '2' },
          { open: 38, fret: 2, label: '3' },
          { open: 38, fret: 3, label: '4' },
          { open: 38, fret: 5, label: '5' },
          { open: 43, fret: 2, label: '6' },
          { open: 43, fret: 4, label: '7' },
          { open: 43, fret: 5, label: '8' },
        ],
        play: [36, 38, 40, 41, 43, 45, 47, 48],
      },
      {
        kind: 'drill',
        title: 'Play the major scale',
        config: { kind: 'scale-build', scales: ['major'], input: 'mic' },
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
        config: { kind: 'scale-build', scales: ['natural-minor'], input: 'mic' },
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
          { open: 28, fret: 5, label: '1', root: true },
          { open: 28, fret: 8, label: '♭3' },
          { open: 33, fret: 5, label: '4' },
          { open: 33, fret: 7, label: '5' },
          { open: 38, fret: 5, label: '♭7' },
          { open: 38, fret: 7, label: '8' },
        ],
        play: [33, 36, 38, 40, 43, 45],
      },
      {
        kind: 'drill',
        title: 'Play the pentatonics',
        config: { kind: 'scale-build', scales: ['major-pentatonic', 'minor-pentatonic'], input: 'mic' },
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
        config: { kind: 'scale-build', scales: ['blues', 'dorian', 'mixolydian'], input: 'mic' },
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
    title: 'Fifths and octaves',
    summary: 'Start with two intervals that sound nothing alike.',
    steps: [
      {
        kind: 'explain',
        title: 'Two intervals to start',
        body: [
          'A perfect 5th is the next string, two frets up: the sound of a power chord, open and strong. An octave is two strings up, two frets up: the same note, higher.',
          'Only these two for now, so you can hear the difference clearly. Listen to each one a few times, then try the drill. Turn on “Small speakers” at the top if the low notes are hard to hear.',
        ],
        fretboard: [
          { open: 28, fret: 3, label: 'R', root: true },
          { open: 33, fret: 5, label: '5' },
          { open: 38, fret: 5, label: '8' },
        ],
        play: [31, 38, 31, 43],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 1 }, questions: 8 },
    ],
  },
  {
    id: 'ear-fourth',
    skill: 'ear',
    title: 'The 4th',
    summary: 'Add the next string, same fret.',
    steps: [
      {
        kind: 'explain',
        title: 'The next string, same fret',
        body: [
          'A perfect 4th is the next string at the same fret. It sounds open like the 5th, but less settled, as if it wants to move on.',
          'Listen to the 4th and then the 5th from the same root: the 5th is two frets higher. The drill asks the 4th more often than the others while it is new.',
        ],
        fretboard: [
          { open: 28, fret: 3, label: 'R', root: true },
          { open: 33, fret: 3, label: '4' },
          { open: 33, fret: 5, label: '5' },
        ],
        play: [31, 36, 31, 38],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 2 }, questions: 10 },
    ],
  },
  {
    id: 'ear-major-third',
    skill: 'ear',
    title: 'The major 3rd',
    summary: 'The bright sound of a major chord.',
    steps: [
      {
        kind: 'explain',
        title: 'Four frets up',
        body: [
          'A major 3rd is four frets up, or one string up and one fret back. It sounds bright and happy: it is the 3rd of a major chord.',
          'It is one fret below the 4th. Listen to the major 3rd and then the 4th from the same root.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 38, fret: 2, label: '3' },
          { open: 38, fret: 3, label: '4' },
        ],
        play: [36, 40, 36, 41],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 3 }, questions: 10 },
    ],
  },
  {
    id: 'ear-2',
    skill: 'ear',
    title: 'The minor 3rd',
    summary: 'The interval that decides major or minor.',
    steps: [
      {
        kind: 'explain',
        title: 'Three frets or four',
        body: [
          'A minor 3rd is three frets up, or one string up and two frets back. It sounds darker than the major 3rd: it is the 3rd of a minor chord.',
          'The two 3rds are only one fret apart, so they are the easiest to mix up. Listen to the minor 3rd and then the major 3rd, and notice the mood change.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 38, fret: 1, label: '♭3' },
          { open: 38, fret: 2, label: '3' },
        ],
        play: [36, 39, 36, 40],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 4 }, questions: 10 },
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
          'Naming an interval is half the job. In a band you need to play what you hear. You will hear the root (marked R), then a second note: the root again, the 3rd, the 5th or the octave. Play it on your bass: the app listens through the microphone. Playing the root first to get your bearings is fine; it doesn’t count as an answer.',
        ],
      },
      {
        kind: 'drill',
        title: 'Root, 3rd, 5th or octave',
        config: { kind: 'ear-fret', level: 1, input: 'mic' },
        questions: 8,
      },
    ],
  },
  {
    id: 'ear-second',
    skill: 'ear',
    title: 'The major 2nd',
    summary: 'A step instead of a jump.',
    steps: [
      {
        kind: 'explain',
        title: 'Two frets up',
        body: [
          'A major 2nd is two frets up on the same string: the first two notes of a scale. It sounds like a step, where the 3rd sounds like a small jump.',
          'Listen to the 2nd and then the major 3rd from the same root.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 33, fret: 5, label: '2' },
          { open: 38, fret: 2, label: '3' },
        ],
        play: [36, 38, 36, 40],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 5 }, questions: 10 },
    ],
  },
  {
    id: 'ear-4',
    skill: 'ear',
    title: 'The major 6th',
    summary: 'Sweet and wide, just above the 5th.',
    steps: [
      {
        kind: 'explain',
        title: 'Two strings up, one fret back',
        body: [
          'A major 6th is two strings up and one fret back, or two frets above the 5th. It sounds sweet and wide.',
          'Listen to the 6th and then the 5th from the same root.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 38, fret: 5, label: '5' },
          { open: 43, fret: 2, label: '6' },
        ],
        play: [36, 45, 36, 43],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 6 }, questions: 10 },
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
    id: 'ear-minor-seventh',
    skill: 'ear',
    title: 'The minor 7th',
    summary: 'The bluesy 7th, a step below the octave.',
    steps: [
      {
        kind: 'explain',
        title: 'Two strings up, same fret',
        body: [
          'A minor 7th is two strings up at the same fret, two frets below the octave. It is the 7th of a dominant 7th chord: bluesy, and it leans back down.',
          'Listen to the minor 7th and then the octave from the same root.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 43, fret: 3, label: '♭7' },
          { open: 43, fret: 5, label: '8' },
        ],
        play: [36, 46, 36, 48],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 7 }, questions: 10 },
    ],
  },
  {
    id: 'ear-major-seventh',
    skill: 'ear',
    title: 'The major 7th',
    summary: 'One fret below the octave.',
    steps: [
      {
        kind: 'explain',
        title: 'Almost an octave',
        body: [
          'A major 7th is one fret below the octave. It sounds tense and pulls up to the octave.',
          'Listen to the major 7th and then the minor 7th: one fret apart, very different moods. With this one you know every note of the major scale, so the second drill asks you to play any of them.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 43, fret: 3, label: '♭7' },
          { open: 43, fret: 4, label: '7' },
        ],
        play: [36, 47, 36, 46],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 8 }, questions: 10 },
      {
        kind: 'drill',
        title: 'Play any major scale note',
        config: { kind: 'ear-fret', level: 2, input: 'mic' },
        questions: 6,
      },
    ],
  },
  {
    id: 'ear-minor-sixth',
    skill: 'ear',
    title: 'The minor 6th',
    summary: 'One fret above the 5th.',
    steps: [
      {
        kind: 'explain',
        title: 'The dark 6th',
        body: [
          'A minor 6th is one fret above the 5th, or two strings up and two frets back. It sounds dark and a little sad.',
          'Listen to the minor 6th and then the 5th from the same root.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 38, fret: 5, label: '5' },
          { open: 43, fret: 1, label: '♭6' },
        ],
        play: [36, 44, 36, 43],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 9 }, questions: 10 },
    ],
  },
  {
    id: 'ear-minor-second',
    skill: 'ear',
    title: 'The minor 2nd',
    summary: 'The smallest step: one fret.',
    steps: [
      {
        kind: 'explain',
        title: 'One fret up',
        body: [
          'A minor 2nd is one fret up: the smallest step there is. It sounds tight and tense, the sound of a chromatic run.',
          'Listen to the minor 2nd and then the major 2nd from the same root.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 33, fret: 4, label: '♭2' },
          { open: 33, fret: 5, label: '2' },
        ],
        play: [36, 37, 36, 38],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 10 }, questions: 10 },
    ],
  },
  {
    id: 'ear-6',
    skill: 'ear',
    title: 'Every interval',
    summary: 'Add the tritone: all twelve, going up.',
    steps: [
      {
        kind: 'explain',
        title: 'Half an octave',
        body: [
          'The tritone is the last one: six frets, exactly half an octave, between the 4th and the 5th. It sounds unstable and restless.',
          'Listen to the tritone, then the 4th and the 5th around it. After that the drill mixes all twelve intervals, then you find any note by ear on your bass.',
        ],
        fretboard: [
          { open: 33, fret: 3, label: 'R', root: true },
          { open: 38, fret: 3, label: '4' },
          { open: 38, fret: 4, label: '♭5' },
          { open: 38, fret: 5, label: '5' },
        ],
        play: [36, 42, 36, 41, 36, 43],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 11 }, questions: 12 },
      {
        kind: 'drill',
        title: 'Play any note in the octave',
        config: { kind: 'ear-fret', level: 3, input: 'mic' },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Blues and modes by ear',
        config: { kind: 'scale-quality', level: 3 },
        questions: 6,
      },
    ],
  },
  {
    id: 'ear-down-1',
    skill: 'ear',
    title: 'Going down',
    summary: '4ths, 5ths and octaves, from the top.',
    steps: [
      {
        kind: 'explain',
        title: 'The same intervals, downward',
        body: [
          'Now the second note is lower than the first. The intervals are the same; only the direction changes. Start with the three you heard first.',
          'Going down a 4th is one string down, same fret. Down a 5th is one string down, two frets back. Down an octave is two strings down, two frets back.',
        ],
        fretboard: [
          { open: 38, fret: 5, label: 'R', root: true },
          { open: 33, fret: 5, label: '4' },
          { open: 33, fret: 3, label: '5' },
          { open: 28, fret: 3, label: '8' },
        ],
        play: [43, 38, 43, 36, 43, 31],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 12 }, questions: 10 },
    ],
  },
  {
    id: 'ear-down-2',
    skill: 'ear',
    title: 'Thirds going down',
    summary: 'Major and minor 3rds, downward.',
    steps: [
      {
        kind: 'explain',
        title: 'Bright or dark, from the top',
        body: [
          'Going down, a major 3rd lands one string down and one fret up; a minor 3rd one string down and two frets up.',
          'Listen to both from the same top note. The lower note is the root of the chord you hear: major 3rd, major chord; minor 3rd, minor chord.',
        ],
        fretboard: [
          { open: 38, fret: 5, label: 'R', root: true },
          { open: 33, fret: 6, label: '↓3' },
          { open: 33, fret: 7, label: '↓♭3' },
        ],
        play: [43, 40, 43, 39],
      },
      { kind: 'drill', title: 'Name the interval', config: { kind: 'interval', level: 13 }, questions: 10 },
    ],
  },
  {
    id: 'ear-down-3',
    skill: 'ear',
    title: 'Every interval, down and mixed',
    summary: 'All twelve going down, then up and down.',
    steps: [
      { kind: 'drill', title: 'All intervals, down', config: { kind: 'interval', level: 14 }, questions: 12 },
      { kind: 'drill', title: 'Up and down', config: { kind: 'interval', level: 15 }, questions: 10 },
    ],
  },
  // ── Chords ─────────────────────────────────────────────────────────────
  ...CHORD_LESSONS,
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
