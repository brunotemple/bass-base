# Code guide

## Structure

```
src/
  music/      Pure music theory: notes and spelling, intervals, scales, chords and chord shapes
              (chords.ts), fretboard, staff positions, rhythm (bars, onsets, timing grades). No React,
              no audio. Fully unit tested.
  drills/     Question generators (questions.ts, pure), judging answers (judge.ts, pure), difficulty
              levels, the catalogue of drill kinds (catalogue.ts), and one React view per drill kind.
              DrillRunner runs a sequence of questions and keeps score.
  lessons/    The curriculum as data: lessons made of "explain" and "drill" steps. Chord lessons live in
              chordLessons.ts and are spread into LESSONS.
  audio/      Tone.js sampler playback (lazy, after a user gesture), the metronome, and microphone
              input: pitch.ts, onset.ts, chord.ts, input.ts and appSound.ts (pure, tested) + mic.ts
              (Web Audio, pitchy, and the onsetWorklet.ts AudioWorklet), the `Mic` port it implements
              (micPort.ts) and the hooks that reach it (useMicrophone.ts). fixtures/ holds chords mixed
              from the samples.
  progress/   Progress model (pure functions) and the React context that saves it to localStorage.
              sync.ts: what syncs to the cloud and how two copies merge (pure, tested).
              routine.ts: the weekly practice plan, day statuses and calendar ticks (pure, tested).
  cloud/      Google sign-in and Firestore sync: firebase.ts (the only file importing the SDK, loaded
              lazily through loadCloud.ts), ProgressSync (when to merge and write, tested with fakes),
              CloudProvider and useCloud.
  components/ Shared UI: Staff and RhythmStaff (VexFlow), Fretboard (SVG), BassPicker, NamePad, PlayButton,
              MicPanel, InputSettings, LatencyCalibration, AccountMenu, Layout.
  components/ui/  shadcn/ui components, added with the shadcn CLI (see "Styling").
  lib/        utils.ts for shadcn/ui (re-exports `cn`).
  pages/      One component per route.
e2e/          Playwright tests.
rules/        Firestore security rules tests (`pnpm test:rules`, runs in the emulator).
.agents/, .claude/, .github/skills/, .codex/  Agent skills installed with their own tools (impeccable, find-skills,
              improve-codebase-architecture; see skills-lock.json). Kept as installed: Prettier and oxlint skip them.
public/samples/  Bass samples (CC BY 3.0, see README credits).
src/test/   Test setup and synthetic signals (signals.ts) shared by detection tests.
```

## Conventions

- **Basses.** `music/fretboard.ts` defines the 4-string (E A D G), the 5-string with low B and the
  5-string with high C. A `FretPosition` names its string by open pitch (`{ open: 28, fret: 3 }` is
  the E string), so a position means the same note on every bass. Get the chosen bass with
  `useBass()` and pass it to `positionsOf` / `fingeringFor`; never assume four strings or that the
  lowest string is E. Lessons and generated questions use only the E, A, D and G strings
  (`STANDARD_STRINGS`), and reading levels use the 4-string range, so content and progress are the
  same on every bass; answers accept any correct place on the chosen one. Fingerings pass
  `lowestOpen: 28` so a 5-string's low B never changes the shapes. Every neck has 22 frets
  (`FRET_COUNT`); the `Fretboard` scrolls sideways and brings its markers into view.
- **Chord shapes adapt to the bass.** The one exception to "E A D G only": chord shapes come from
  `chordShapes` in `music/chords.ts`, placed on the chosen bass's strings, never starting on the low B.
  On the high C bass they also use the C string; elsewhere they stay on E A D G. `createQuestion` takes
  the bass for this (other drills ignore it). Answers are checked by pitch, so any correct place counts.
  Lesson explain steps that use the C string set `needsString: 48` and only show on that bass.
- **Pitch model.** Pitches are MIDI numbers. Fretboard and audio use SOUNDING pitch (open E = 28).
  The staff shows WRITTEN pitch, one octave higher. Convert with `writtenMidi` / `soundingMidi` in
  `music/fretboard.ts`, never with a bare `+ 12`.
- **Spelling matters.** Use `SpelledNote` / `PitchName` wherever a note is shown, so B♭ and A♯ stay
  distinct. Build scales with `buildScale`, which spells by letter.
- **Keep logic pure.** Anything that can be a pure function lives in `music/`, `drills/questions.ts`,
  `drills/judge.ts` or `progress/progress.ts` and gets a unit test. Components stay thin.
- **Judging answers.** Whether an answer is right, and the feedback text, come from `drills/judge.ts`:
  `judge(question, answer)` for drills answered once, the run reducers (`playScaleNote`,
  `playShapeNote`, `strumShape`) for drills answered note by note, and `gradeRhythm` for rhythm lines.
  Views collect the answer and render the verdict; they don't decide correctness or write feedback.
  The `DrillRunner` builds the verdict panel and shows it after the view, except for drills answered
  on the mic (`usesMic`): their view gets it as `verdict` and shows it where its `MicPanel` was, so
  nothing above it moves when the answer reveals more (the neck, a staff).
- **Randomness is injected.** Generators take an `Rng`; tests use `seededRng`.
- **New drill kind:** add it to `DrillConfig` and `Question` in `drills/questions.ts`, a case in
  `createQuestion`, its answer in `judge.ts`, a view taking `DrillViewProps`, a case in `DrillRunner`,
  and an entry in `DRILL_CATALOGUE` (`drills/catalogue.ts`: name, group, levels, and whether it is
  tapped, played or either). tsc flags each of these that's missing. Add generator invariants to
  `questions.test.ts` and judging cases to `judge.test.ts`; `catalogue.test.ts` checks every level and
  input the practice page can pick. Ask `usesMic(config)` rather than listing kinds that use the mic.
- **New lesson:** add it to `LESSONS` in `lessons/curriculum.ts`; `curriculum.test.ts` validates it.
  Whether a lesson is passed comes from `lessonOutcome` there, never from a page.
  Check every fret position and pitch in the text against the fretboard.
- **Storage** goes through `progress/progress.ts` only, wrapped in try/catch. Bump `version` and
  migrate in `loadProgress` when the shape changes incompatibly. Bump `SYNC_VERSION` in
  `progress/sync.ts` whenever the synced shape gains a field (older app versions would drop it when
  they write the whole document), and keep `parseRemote` reading the older versions; older app
  versions stop syncing when they see a newer cloud copy.
- **Cloud sync.** localStorage stays the source the app reads; the cloud is a copy merged in. Only
  `cloud/firebase.ts` imports `firebase/*`, and only `loadCloud()` imports it, so the SDK stays out of
  the main bundle (an e2e test checks this). A write replaces the whole `users/{uid}` document, so
  `ProgressSync` writes only after a server (not cache) snapshot has been merged. Every merge in
  `progress/sync.ts` must stay commutative, associative and idempotent (values only move up), or
  devices stop converging; `sync.test.ts` checks this. Settings never sync. Parse cloud data with
  `parseRemote`, which drops invalid entries and refuses newer versions. A new collection needs a
  rule in `firestore.rules`, a test in `rules/`, and publishing (see README, "Cloud save").
- **Audio** starts only from a click (`ensureAudio`). Views treat playback errors as non-fatal.
- **Microphone.** Components reach the mic with `useMic()` and the hooks in `useMicrophone.ts`, never
  by importing `microphone` from `mic.ts`: the `Mic` port (`micPort.ts`) has two adapters, the Web
  Audio one (the default) and `ScriptedMic` in `src/test/`, which tests provide with `MicContext` to
  play notes, onsets and readings into views in jsdom (`drills/micViews.test.tsx`). Drills that
  support the mic take `input: 'mic'`; views listen with `useMicNotes` and pass the heard note to
  `judge` as `{ played }` (octave mistakes are wrong but named). Lesson drill steps can set `input: 'mic'`
  (reading, scale, chord and ear lessons' neck steps do); `LessonPage` then asks for the mic when Start
  lesson is pressed. Views decide whether to listen with `useListening`, which lets the learner tap
  instead while the mic is blocked, missing or failed (`MicPanel`'s `tapInstead` says so). Rhythm drills check
  `useMicStatus().timing` before starting. Playback marks `appSound` (`audio/appSound.ts`), and the
  mic ignores input while it says the app is playing, so the app's own notes never count as answers.
  A note answers only if the onset worklet heard an attack just before it (`followsPluck`), so a
  string still ringing or resonating, or mains hum, never answers. "Hear my bass" (`hearInput`, a
  device setting, toggled in `MicPanel`) plays the input back through `Mic.setMonitor`, mixed to mono.
  Detection logic (`analyseFrame`, `NoteTracker`) lives in `audio/pitch.ts` and is tested on
  synthetic bass tones; `e2e/mic.spec.ts` feeds a real bass recording through Chromium's fake
  microphone.
- **Chords from the mic.** The drill knows the chord asked for, so `checkChord` in `audio/chord.ts`
  verifies it instead of recognising it: one ~0.7 s spectrum (`CHORD_WINDOW`), each expected note
  needs its own harmonic evidence, and strong notes outside the chord count as wrong. `useMicChord`
  checks after each strum (`chordCheckDelays`) and reports once. Tested on synthetic tones and on chords
  mixed from the real samples (`audio/fixtures`); `e2e/chord.spec.ts` strums one through the fake mic.
  The pitch tracker still handles "one note at a time" mode.
- **Input choice.** The input device and interface input (`inputDeviceId`, `inputChannel`) are
  device settings; `ProgressProvider` passes them to `useMic().configure`, which restarts listening
  when they change. Build getUserMedia constraints with `micConstraints` in `audio/input.ts` so
  speech processing stays off. `e2e/interface.spec.ts` feeds a stereo file with the bass on input 2
  only, to prove the channel choice is honoured.
- **Rhythm and timing.** Rhythms are `RhythmEvent` lists built from whole-beat chunks in
  `music/rhythm.ts`, so every bar fills 4/4 and beams stay inside a beat. Write examples with
  `parseRhythm` (`"q. 8 | 8 8~ 8 8 h"`). All times compared in grading are on the `performance.now()`
  clock: `playAlong` in `audio/metronome.ts` converts audio-context times, taps use the event's
  `timeStamp`, and mic onsets come from the worklet. Record a rhythm with `useRhythmTake` (taps and
  Space, or mic onsets and readings, feed a `TakeRecorder` in `drills/rhythmTake.ts`), then grade
  `toAttempt(take, latency)` with `gradeRhythm`: `toAttempt` subtracts the saved `tapLatencyMs` /
  `micLatencyMs` and names each played note from the readings after its raw attack time. Calibration
  passes the take to `estimateLatency`. Tests drive `TakeRecorder` with a fake play-along.
- **Metronome click vs. the mic.** Clicks are smooth 5–6 kHz tones and don't mute the mic.
  `OnsetDetector` listens below 400 Hz and at 1–2 kHz, so the click stays out; keep it that way
  (a 2.5 kHz click was measured leaking into the 1–2 kHz band and firing). Onset detection is
  tested on synthetic plucks in `onset.test.ts`; tune it against the real samples in
  `public/samples` before changing thresholds.
- **Practice calendar.** The plan (sessions 1–5 and their blocks and minutes) lives in
  `progress/routine.ts`; change it there, not in components. Sessions are numbered through a
  Monday-first week over `settings.practiceDays` (at most five weekdays, a device setting). Ticks and
  ratings are `Mark`s with the time they changed; change them only with `setBlockDone` / `setRating`,
  which keep that time moving forward, so the latest change wins when devices merge.
- **Styling.** The look ("Setlist & Spike Tape") lives in `index.css`: plain CSS on custom
  properties, dark stage-floor first, with a light theme through `prefers-color-scheme: light`.
  Design rules:
  - Each skill has one spike-tape colour (`--tape-reading`, `--tape-scales`, `--tape-ear`,
    `--tape-chords`). Put `data-skill="<id>"` on an element and use `var(--tape)` inside it. Tape
    colours only do wayfinding (nav swatches, a lesson's header band, setlist blocks, progress);
    never use them for right/wrong or as small text on light grounds. Ink text sits on every tape.
  - Right and wrong show a mark and a word first (tick + "Correct", cross + "Not quite"); colour
    (`--good`, `--bad`) only supports it.
  - Today's session is a setlist (`DaySession`): a block's tape is as long as its minutes, a done
    block is struck through and stays, and the next block is set large. Inside `.session` the
    tokens flip to ink on paper, so buttons and controls there just work.
  - Bricolage Grotesque (condensed, 800, uppercase) is for display only: page titles, the next
    block, big numbers. Everything else is Atkinson Hyperlegible Next, in sentence case. Both are
    bundled with Fontsource and precached for offline use.
  - Square 2px corners, 2px structural rules and 1px hairlines; shadows only on floating overlays.
  - Variables are named `--app-*` where they would clash with shadcn/ui's `--accent`, `--muted`,
    `--border` and `--radius`. Tailwind v4 and shadcn/ui are set up in `tailwind.css` but not used
    yet; Tailwind loads without its preflight reset, so turn preflight on before adding shadcn/ui
    components (they assume it). shadcn/ui switches dark mode with a `.dark` class, not the media
    query, so map its variables to these tokens first.
- **Accessibility.** Every interactive element is reachable by keyboard and has a name. Staff labels
  must not reveal quiz answers. Touch targets are at least 44px.
- **Formatting and checks.** Prettier (`pnpm format`), oxlint, `tsc` in strict mode. CI runs all of
  them plus unit and e2e tests.
