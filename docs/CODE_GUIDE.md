# Code guide

## Structure

```
src/
  music/      Pure music theory: notes and spelling, intervals, scales, fretboard, staff positions,
              rhythm (bars, onsets, timing grades). No React, no audio. Fully unit tested.
  drills/     Question generators (questions.ts, pure), difficulty levels, and one React view per
              drill kind. DrillRunner runs a sequence of questions and keeps score.
  lessons/    The curriculum as data: lessons made of "explain" and "drill" steps.
  audio/      Tone.js sampler playback (lazy, after a user gesture), the metronome, and microphone
              input: pitch.ts and onset.ts (pure, tested) + mic.ts (Web Audio, pitchy, and the
              onsetWorklet.ts AudioWorklet).
  progress/   Progress model (pure functions) and the React context that saves it to localStorage.
  components/ Shared UI: Staff and RhythmStaff (VexFlow), Fretboard (SVG), NamePad, PlayButton,
              MicPanel, LatencyCalibration, Layout.
  pages/      One component per route.
e2e/          Playwright tests.
public/samples/  Bass samples (CC BY 3.0, see README credits).
```

## Conventions

- **Pitch model.** Pitches are MIDI numbers. Fretboard and audio use SOUNDING pitch (open E = 28).
  The staff shows WRITTEN pitch, one octave higher. Convert with `writtenMidi` / `soundingMidi` in
  `music/fretboard.ts`, never with a bare `+ 12`.
- **Spelling matters.** Use `SpelledNote` / `PitchName` wherever a note is shown, so B♭ and A♯ stay
  distinct. Build scales with `buildScale`, which spells by letter.
- **Keep logic pure.** Anything that can be a pure function lives in `music/`, `drills/questions.ts`
  or `progress/progress.ts` and gets a unit test. Components stay thin.
- **Randomness is injected.** Generators take an `Rng`; tests use `seededRng`.
- **New drill kind:** add it to `DrillConfig` and `Question` in `drills/questions.ts`, a case in
  `createQuestion`, a view taking `DrillViewProps`, a case in `DrillRunner`, and an entry on the
  practice page. Add generator invariants to `questions.test.ts`.
- **New lesson:** add it to `LESSONS` in `lessons/curriculum.ts`; `curriculum.test.ts` validates it.
  Check every fret position and pitch in the text against the fretboard.
- **Storage** goes through `progress/progress.ts` only, wrapped in try/catch. Bump `version` and
  migrate in `loadProgress` when the shape changes incompatibly.
- **Audio** starts only from a click (`ensureAudio`). Views treat playback errors as non-fatal.
- **Microphone.** Drills that support it take `input: 'mic'`; views listen with `useMicNotes` and
  grade with `judgePlayed` (octave mistakes are wrong but named). The mic ignores input while
  `isAppAudioPlaying()`, so the app's own notes never count as answers. Detection logic lives in
  `audio/pitch.ts` and is tested on synthetic bass tones; `e2e/mic.spec.ts` feeds a real bass
  recording through Chromium's fake microphone.
- **Rhythm and timing.** Rhythms are `RhythmEvent` lists built from whole-beat chunks in
  `music/rhythm.ts`, so every bar fills 4/4 and beams stay inside a beat. Write examples with
  `parseRhythm` (`"q. 8 | 8 8~ 8 8 h"`). All times compared in grading are on the `performance.now()`
  clock: `playAlong` in `audio/metronome.ts` converts audio-context times, taps use the event's
  `timeStamp`, and mic onsets come from the worklet. Subtract the saved `tapLatencyMs` / `micLatencyMs`
  before grading with `gradeRhythm`.
- **Metronome click vs. the mic.** Clicks are smooth 5–6 kHz tones and don't mute the mic.
  `OnsetDetector` listens below 400 Hz and at 1–2 kHz, so the click stays out; keep it that way
  (a 2.5 kHz click was measured leaking into the 1–2 kHz band and firing). Onset detection is
  tested on synthetic plucks in `onset.test.ts`; tune it against the real samples in
  `public/samples` before changing thresholds.
- **Accessibility.** Every interactive element is reachable by keyboard and has a name. Staff labels
  must not reveal quiz answers. Touch targets are at least 44px.
- **Formatting and checks.** Prettier (`npm run format`), oxlint, `tsc` in strict mode. CI runs all of
  them plus unit and e2e tests.
