import type { ExampleMarker, Lesson } from './curriculum';

/**
 * The Chords lessons, spread into `LESSONS` in curriculum.ts.
 *
 * Fret positions use string open pitches: 28 E, 33 A, 38 D, 43 G and 48 the
 * high C. Steps that use the C string set `needsString: 48`, so they only show
 * on that bass; every other step works on all three basses.
 */

const E = 28;
const A = 33;
const D = 38;
const G = 43;
const C = 48;

const m = (open: number, fret: number, label: string, root = false): ExampleMarker => ({
  open,
  fret,
  label,
  root,
});

export const CHORD_LESSONS: readonly Lesson[] = [
  {
    id: 'chords-1',
    skill: 'chords',
    title: 'Chords of the major scale',
    summary: 'Stack thirds to build the seven chords of any major key.',
    steps: [
      {
        kind: 'explain',
        title: 'Stacking thirds',
        body: [
          'A chord is three or more notes sounding together. The simplest way to build one: start on a note of the major scale and take every other note. From C you get C, E and G: a C major chord, or triad.',
          'The three notes are called the root (C), the 3rd (E) and the 5th (G). On the bass you can play them as a small shape across three strings.',
        ],
        staff: ['C3', 'E3', 'G3'],
        fretboard: [m(A, 3, '1', true), m(D, 2, '3'), m(G, 0, '5')],
        play: [36, 40, 43],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Major or minor: it’s the 3rd',
        body: [
          'In a major chord the 3rd is four frets above the root. Lower it by one fret, three frets above the root, and the chord turns minor: C, E♭, G is C minor.',
          'The 5th, seven frets above the root, stays the same in both. Lower the 5th as well and you get a diminished chord (C, E♭, G♭), tense and unstable.',
        ],
        fretboard: [m(A, 3, '1', true), m(D, 1, '♭3'), m(G, 0, '5')],
        play: [36, 39, 43],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Seven chords from one scale',
        body: [
          'Stack thirds on every note of C major, using only notes of the scale, and you get seven chords: C, Dm, Em, F, G, Am and B°.',
          'The pattern is the same in every major key: major, minor, minor, major, major, minor, diminished. Musicians number them with Roman numerals: I ii iii IV V vi vii°, capitals for major.',
          'Learn the pattern once and you know the chords of all twelve keys. In G major, degree 6 is minor, so it’s Em.',
        ],
      },
      {
        kind: 'drill',
        title: 'Which chord is on that degree?',
        config: { kind: 'chord-degree', level: 1 },
        questions: 8,
      },
      {
        kind: 'drill',
        title: 'Spell the triad',
        config: { kind: 'chord-spell', level: 1 },
        questions: 6,
      },
    ],
  },
  {
    id: 'chords-2',
    skill: 'chords',
    title: 'Triad shapes',
    summary: 'One movable shape for major, one for minor, on any three strings.',
    steps: [
      {
        kind: 'explain',
        title: 'A shape you can move',
        body: [
          'Put the root on the A string. The major 3rd is on the D string one fret lower, and the 5th is on the G string three frets lower. Here it is for D major, root at the 5th fret.',
          'Every pair of neighbouring strings on a bass is a 4th apart, so the same shape works with the root on the E string too, and anywhere up the neck.',
        ],
        fretboard: [m(A, 5, '1', true), m(D, 4, '3'), m(G, 2, '5')],
        play: [38, 42, 45],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'The minor shape',
        body: [
          'For minor, move the 3rd back one more fret: two frets lower than the root, on the next string. Everything else stays put.',
          'Strum lightly with your thumb or pluck the three strings together with thumb, index and middle finger.',
        ],
        fretboard: [m(A, 5, '1', true), m(D, 3, '♭3'), m(G, 2, '5')],
        play: [38, 41, 45],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Keep chords out of the mud',
        body: [
          'Low notes are so close together in pitch that a chord down there blurs into a rumble. As a rule, keep chord shapes above the 3rd fret of the E string, and prefer the A string or higher for the root.',
          'The app’s chord drills follow this rule, so the shapes they ask for always sound clear.',
        ],
      },
      {
        kind: 'explain',
        title: 'On your high C string',
        needsString: C,
        body: [
          'G to high C is a 4th too, so the triad shape moves straight up to the D, G and C strings. Here is A major with the root on the D string, 7th fret.',
          'Up here chords ring clearly, which is why five-string players with a high C use those strings for chords so often.',
        ],
        fretboard: [m(D, 7, '1', true), m(G, 6, '3'), m(C, 4, '5')],
        play: [45, 49, 52],
        chord: true,
      },
      {
        kind: 'drill',
        title: 'Major or minor?',
        config: { kind: 'chord-quality', level: 1 },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Play the triad',
        config: { kind: 'chord-shape', level: 1, input: 'mic' },
        questions: 8,
      },
    ],
  },
  {
    id: 'chords-3',
    skill: 'chords',
    title: 'Inversions',
    summary: 'Same notes, a different bottom note, smaller moves.',
    steps: [
      {
        kind: 'explain',
        title: 'Same notes, new bottom',
        body: [
          'A triad doesn’t have to start on its root. Put the 3rd at the bottom and you have the 1st inversion: E, G, C. Put the 5th at the bottom and you have the 2nd inversion: G, C, E.',
          'All three are still C major. What changes is the lowest note, and with it the colour and the shape under your fingers.',
        ],
        staff: ['C3', 'E3', 'G3', 'E3', 'G3', 'C4', 'G3', 'C4', 'E4'],
      },
      {
        kind: 'explain',
        title: 'The 1st inversion shape',
        body: [
          'C major, 1st inversion: the 3rd (E) on the A string, 7th fret, the 5th (G) on the D string, 5th fret, and the root (C) on the G string, 5th fret.',
        ],
        fretboard: [m(A, 7, '3'), m(D, 5, '5'), m(G, 5, '1', true)],
        play: [40, 43, 48],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'The 2nd inversion shape',
        body: [
          'C major, 2nd inversion: the 5th (G) on the A string, 10th fret, the root (C) on the D string, 10th fret, and the 3rd (E) on the G string, 9th fret.',
        ],
        fretboard: [m(A, 10, '5'), m(D, 10, '1', true), m(G, 9, '3')],
        play: [43, 48, 52],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Why inversions help',
        body: [
          'Go from C major (root position, A string 3rd fret) to F major. Instead of jumping to a new root position, play F in 2nd inversion: C on the A string 3rd fret, F on the D string 3rd fret, A on the G string 2nd fret.',
          'C stays where it is, E moves up one fret to F, and G moves up two frets to A. Moving each note as little as possible is called voice leading, and it makes chord changes smooth.',
        ],
        fretboard: [m(A, 3, '1', true), m(D, 2, '3'), m(G, 0, '5'), m(D, 3, 'F'), m(G, 2, 'A')],
        play: [36, 40, 43, 36, 41, 45],
      },
      {
        kind: 'drill',
        title: 'Major, minor or diminished?',
        config: { kind: 'chord-quality', level: 2 },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Play triads and inversions',
        config: { kind: 'chord-shape', level: 2, input: 'mic' },
        questions: 10,
      },
    ],
  },
  {
    id: 'chords-4',
    skill: 'chords',
    title: 'Seventh chords',
    summary: 'maj7, 7, m7 and m7♭5: one more third on top.',
    steps: [
      {
        kind: 'explain',
        title: 'One more third',
        body: [
          'Stack one more third on a triad and you get a 7th chord: C, E, G, B is Cmaj7. Most jazz, soul and R&B harmony is built from these four-note chords.',
          'There are four you’ll meet all the time: maj7 (1 3 5 7), dominant 7 (1 3 5 ♭7), minor 7 (1 ♭3 5 ♭7) and minor 7♭5 (1 ♭3 ♭5 ♭7).',
        ],
        staff: ['C3', 'E3', 'G3', 'B3'],
        play: [36, 40, 43, 47],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Hearing the 7th',
        body: [
          'A major 7th sits one fret below the octave. It sounds soft and dreamy. A ♭7 sits two frets below the octave.',
          'Major 3rd plus ♭7 is the dominant 7th: a restless chord that wants to move on, usually to the chord a 5th lower. Listen to C7.',
        ],
        play: [36, 40, 43, 46],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'The 7th chords of the major scale',
        body: [
          'Stack four notes on every degree of C major and you get Cmaj7, Dm7, Em7, Fmaj7, G7, Am7 and Bm7♭5.',
          'The pattern in every key: maj7, m7, m7, maj7, 7, m7, m7♭5. There is only one dominant 7th in a major key, on degree 5.',
        ],
      },
      {
        kind: 'drill',
        title: 'Spell the 7th chord',
        config: { kind: 'chord-spell', level: 3 },
        questions: 8,
      },
      {
        kind: 'drill',
        title: 'Name it by ear',
        config: { kind: 'chord-quality', level: 3 },
        questions: 8,
      },
      {
        kind: 'drill',
        title: 'The 7th chords of a key',
        config: { kind: 'chord-degree', level: 2 },
        questions: 6,
      },
    ],
  },
  {
    id: 'chords-5',
    skill: 'chords',
    title: 'Closed voicings',
    summary: 'Root, 3rd and 7th on three neighbouring strings.',
    steps: [
      {
        kind: 'explain',
        title: 'Three notes are enough',
        body: [
          'Four notes are a lot to hold on a bass. Drop the 5th: it adds little colour, and the root, 3rd and 7th still say exactly which chord it is.',
          'Closed voicing of Cmaj7: root on the A string 3rd fret, 3rd on the D string 2nd fret, 7th on the G string 4th fret.',
        ],
        fretboard: [m(A, 3, '1', true), m(D, 2, '3'), m(G, 4, '7')],
        play: [36, 40, 47],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'The four closed shapes',
        body: [
          'With the root on the A string at any fret: maj7 has the 3rd one fret lower on the D string and the 7th one fret higher on the G string.',
          'For 7, the ♭7 drops to the same fret as the root (C7, shown here). For m7, the ♭3 also drops, to two frets below the root. For m7♭5, play the ♭5 one fret above the root on the D string instead of the 3rd: it’s the note that sets it apart from a m7.',
        ],
        fretboard: [m(A, 3, '1', true), m(D, 2, '3'), m(G, 3, '♭7')],
        play: [36, 40, 46],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'From the E string',
        body: [
          'The same shapes work with the root on the E string. G7: root on the E string 3rd fret, 3rd on the A string 2nd fret, ♭7 on the D string 3rd fret. That’s about as low as a chord can go and still sound clear.',
        ],
        fretboard: [m(E, 3, '1', true), m(A, 2, '3'), m(D, 3, '♭7')],
        play: [31, 35, 41],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Up on the high C string',
        needsString: C,
        body: [
          'On your five-string, the shapes also fit on the D, G and C strings. Fmaj7: root on the D string 3rd fret, 3rd on the G string 2nd fret, 7th on the C string 4th fret.',
          'The drills on this bass will ask for both string sets.',
        ],
        fretboard: [m(D, 3, '1', true), m(G, 2, '3'), m(C, 4, '7')],
        play: [41, 45, 52],
        chord: true,
      },
      {
        kind: 'drill',
        title: 'Play closed 7th chords',
        config: { kind: 'chord-shape', level: 3, input: 'mic' },
        questions: 10,
      },
    ],
  },
  {
    id: 'chords-6',
    skill: 'chords',
    title: 'Open voicings',
    summary: 'Spread the chord out: root, 7th, then the 3rd on top.',
    steps: [
      {
        kind: 'explain',
        title: 'Spreading the notes',
        body: [
          'In an open voicing the root goes on the E string, the 7th on the D string and the 3rd on top, on the G string. The A string is skipped.',
          'Cmaj7: root on the E string 8th fret, 7th on the D string 9th fret, 3rd on the G string 9th fret. The wider spacing sounds clearer down low, and the 3rd on top sings.',
        ],
        fretboard: [m(E, 8, '1', true), m(D, 9, '7'), m(G, 9, '3')],
        play: [36, 47, 52],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'The three open shapes',
        body: [
          'With the root on the E string: maj7 has the 7th and 3rd one fret higher. For 7, the ♭7 drops to the root’s fret (C7, shown here). For m7, the ♭3 drops too, so all three notes are on the same fret.',
          'Pluck the root with your thumb and the top two strings with two fingers at the same time.',
        ],
        fretboard: [m(E, 8, '1', true), m(D, 8, '♭7'), m(G, 9, '3')],
        play: [36, 46, 52],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Open shapes from the A string',
        needsString: C,
        body: [
          'With the high C string, open shapes also start on the A string: root on the A string, 7th on the G string, 3rd on the C string. Fmaj7: A string 8th fret, G string 9th fret, C string 9th fret.',
        ],
        fretboard: [m(A, 8, '1', true), m(G, 9, '7'), m(C, 9, '3')],
        play: [41, 52, 57],
        chord: true,
      },
      {
        kind: 'drill',
        title: 'Play open 7th chords',
        config: { kind: 'chord-shape', level: 4, input: 'mic' },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Mix closed and open',
        config: { kind: 'chord-shape', level: 5, input: 'mic' },
        questions: 8,
      },
    ],
  },
  {
    id: 'chords-7',
    skill: 'chords',
    title: 'ii–V–I and voice leading',
    summary: 'The most common progression, with the smallest moves.',
    steps: [
      {
        kind: 'explain',
        title: 'The progression everywhere',
        body: [
          'ii–V–I is the most common chord progression in jazz and turns up all over soul and pop. In C major it’s Dm7, G7, Cmaj7.',
          'Mixing closed and open voicings lets you play it with almost no hand movement. Start with Dm7 closed: root on the A string 5th fret, ♭3 on the D string 3rd fret, ♭7 on the G string 5th fret.',
        ],
        fretboard: [m(A, 5, '1', true), m(D, 3, '♭3'), m(G, 5, '♭7')],
        play: [38, 41, 48],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'V: G7, open',
        body: [
          'Now G7 open: root on the E string 3rd fret, ♭7 on the D string 3rd fret, 3rd on the G string 4th fret.',
          'F, the 3rd of Dm7, stays put and becomes the ♭7 of G7. C, the ♭7 of Dm7, moves down one fret to B.',
        ],
        fretboard: [m(E, 3, '1', true), m(D, 3, '♭7'), m(G, 4, '3')],
        play: [31, 41, 47],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'I: Cmaj7, closed',
        body: [
          'Finish on Cmaj7 closed: root on the A string 3rd fret, 3rd on the D string 2nd fret, 7th on the G string 4th fret.',
          'B stays, and F moves down one fret to E. The 3rds and 7ths, called the guide tones, carry the sound of the progression, and here they only ever move by one fret.',
        ],
        fretboard: [m(A, 3, '1', true), m(D, 2, '3'), m(G, 4, '7')],
        play: [36, 40, 47],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'The same ii–V–I on the high C string',
        needsString: C,
        body: [
          'On your five-string, play it one string set higher. Dm7 closed from the D string 12th fret (D, F, C on the D, G and C strings at frets 12, 10, 12). G7 open from the A string 10th fret (G, F, B at A 10, G 10, C 11). Cmaj7 closed from the D string 10th fret (C, E, B at D 10, G 9, C 11).',
          'Same guide-tone moves, an octave higher and very clear.',
        ],
        fretboard: [m(A, 10, 'G', true), m(G, 10, '♭7'), m(C, 11, '3')],
        play: [50, 53, 60, 43, 53, 59, 48, 52, 59],
      },
      {
        kind: 'drill',
        title: 'Just the guide tones',
        config: { kind: 'chord-shape', level: 8, input: 'mic' },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Chords of the key',
        config: { kind: 'chord-degree', level: 2 },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Closed and open shapes',
        config: { kind: 'chord-shape', level: 5, input: 'mic' },
        questions: 8,
      },
    ],
  },
  {
    id: 'chords-8',
    skill: 'chords',
    title: 'Tenths and double stops',
    summary: 'Two notes at a time: big tenths and small thirds.',
    steps: [
      {
        kind: 'explain',
        title: 'The tenth',
        body: [
          'A tenth is the root plus the 3rd an octave higher. It is the bass player’s favourite two-note chord: full, warm, and clear even low down.',
          'Root on the E string, 3rd on the G string one fret higher for major: F major tenth is E string 1st fret plus G string 2nd fret. For minor, the 3rd is on the same fret as the root.',
        ],
        fretboard: [m(E, 1, '1', true), m(G, 2, '3')],
        play: [29, 45],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Tenths from the A string',
        needsString: C,
        body: [
          'With the high C string, tenths also go from the A string to the C string. D major tenth: A string 5th fret plus C string 6th fret.',
        ],
        fretboard: [m(A, 5, '1', true), m(C, 6, '3')],
        play: [38, 54],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Double stops: 3rds and 5ths',
        body: [
          'A double stop is any two notes played at once on neighbouring strings. A major 3rd: the higher string one fret below the root. A minor 3rd: two frets below. A 5th: two frets above, the classic power chord.',
          'Here is G with its major 3rd, root on the D string 5th fret and B on the G string 4th fret.',
        ],
        fretboard: [m(D, 5, '1', true), m(G, 4, '3')],
        play: [43, 47],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'Thirds up the scale',
        body: [
          'Play the G major scale on the D string and add the scale note a 3rd higher on the G string: G and B, A and C, B and D, C and E, and on up. Major and minor 3rds alternate as the scale demands.',
          'This is the sound of countless soul and R&B fills. Listen to the first four pairs.',
        ],
        fretboard: [
          m(D, 5, 'G', true),
          m(G, 4, 'B'),
          m(D, 7, 'A'),
          m(G, 5, 'C'),
          m(D, 9, 'B'),
          m(G, 7, 'D'),
          m(D, 10, 'C'),
          m(G, 9, 'E'),
        ],
        play: [43, 47, 45, 48, 47, 50, 48, 52],
      },
      {
        kind: 'drill',
        title: 'Play tenths',
        config: { kind: 'chord-shape', level: 6, input: 'mic' },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Play double stops',
        config: { kind: 'chord-shape', level: 7, input: 'mic' },
        questions: 8,
      },
    ],
  },
  {
    id: 'chords-9',
    skill: 'chords',
    title: 'Double stops in a groove',
    summary: 'Root on the beat, chord on the off-beat.',
    steps: [
      {
        kind: 'explain',
        title: 'Root, then the chord',
        body: [
          'The easiest way to bring chords into a bass line: play the root on the beat and a double stop on the off-beat. The low root keeps the groove; the double stop hints at the harmony.',
          'Try this rhythm with the root on each quarter note and a 3rd double stop on the eighth notes.',
        ],
        rhythm: { text: 'q 8 8 q 8 8', bpm: 80 },
      },
      {
        kind: 'explain',
        title: 'A Dorian move',
        body: [
          'In minor grooves, slide a pair of 4ths. In A minor (or A Dorian), play D and G (A string 5th fret, D string 5th fret), then move both up two frets to E and A.',
          'One finger can hold both notes, so the move is quick and the sound is instantly funky.',
        ],
        fretboard: [m(A, 5, 'D'), m(D, 5, 'G'), m(A, 7, 'E'), m(D, 7, 'A', true)],
        play: [38, 43, 40, 45],
      },
      {
        kind: 'drill',
        title: 'Double stops on the neck',
        config: { kind: 'chord-shape', level: 7, input: 'mic' },
        questions: 8,
      },
      {
        kind: 'drill',
        title: 'And tenths',
        config: { kind: 'chord-shape', level: 6, input: 'mic' },
        questions: 6,
      },
    ],
  },
  {
    id: 'chords-10',
    skill: 'chords',
    title: 'Tritones and substitutions',
    summary: 'The tritone inside a dominant chord, and two ways to swap chords.',
    steps: [
      {
        kind: 'explain',
        title: 'The tritone in every dominant 7th',
        body: [
          'In G7, the 3rd (B) and the ♭7 (F) are six frets apart: a tritone. That clash is what makes a dominant chord want to resolve. B rises to C, F falls to E, and you’re home on C.',
          'On the bass: B on the A string 2nd fret with F on the D string 3rd fret, then C on the A string 3rd fret with E on the D string 2nd fret.',
        ],
        fretboard: [m(A, 2, '3'), m(D, 3, '♭7'), m(A, 3, 'C', true), m(D, 2, 'E')],
        play: [35, 41, 36, 40],
      },
      {
        kind: 'explain',
        title: 'Tritone substitution',
        body: [
          'D♭7 has the same tritone as G7: its 3rd is F and its ♭7 is C♭, the same note as B. So D♭7 can stand in for G7.',
          'Play Dm7, D♭7, Cmaj7 and the roots slide down by half steps, a sound all over jazz and neo-soul.',
        ],
        fretboard: [m(A, 4, 'D♭', true), m(D, 3, '3'), m(G, 4, '♭7')],
        play: [37, 41, 47],
        chord: true,
      },
      {
        kind: 'explain',
        title: 'The minor/major switch',
        body: [
          'Play an Em7 shape over a C root and you get Cmaj9: C, then E, G, B and D above it. A m7 shape a major 3rd above a root turns its maj7 chord into a maj9.',
          'It works the other way too: a Cmaj7 shape over an A root is Am9. Two shapes you already know, twice the colours.',
        ],
        fretboard: [m(E, 8, 'C', true), m(A, 7, 'E'), m(D, 5, 'G'), m(G, 7, 'D')],
        play: [36, 40, 43, 50],
      },
      {
        kind: 'drill',
        title: 'Spell the 7th chords',
        config: { kind: 'chord-spell', level: 3 },
        questions: 6,
      },
      {
        kind: 'drill',
        title: 'Play the guide tones',
        config: { kind: 'chord-shape', level: 8, input: 'mic' },
        questions: 8,
      },
      {
        kind: 'drill',
        title: 'All four by ear',
        config: { kind: 'chord-quality', level: 4 },
        questions: 8,
      },
    ],
  },
];
