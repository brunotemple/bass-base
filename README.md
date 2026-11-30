# Bass Base

An interactive web app for learning bass: reading the bass clef, scales on the neck, ear training and
chords, with short guided lessons and free practice.

## Features

- **Reading:** six lessons from the staff lines up to ledger lines and accidentals. Name the note, then
  find it on the fretboard.
- **Rhythm:** five lessons from quarter notes to syncopation and ties. Read a two-bar line and tap it, or
  play it, in time with a metronome; then read and play real lines (notes and rhythm) on your bass.
- **Scales:** major, natural minor, both pentatonics, blues, Dorian and Mixolydian. Play them on the neck
  note by note, and spell their degrees in any key.
- **Ear training:** intervals (up and down), scale recognition, and "hear it, then find it on the neck".
- **Chords:** ten lessons from the chords of the major scale through triads, inversions, 7th chords,
  closed and open voicings, ii–V–I voice leading, tenths, double stops and tritone substitution. Spell
  chords, name them by ear, and play the shapes on the neck. Strum a shape into the microphone and the app
  checks that every note rings, or play it one note at a time.
- **Practice calendar:** five sessions a week on the days you pick (Monday to Friday by default). Each
  day shows its blocks and minutes (warm-up, reading, ear training, then scales or chords; the fifth
  session is a shorter review plus a self-check), with a button to the right lesson and a tick for each
  block. The month view shows which days are done, partly done or missed, and Home shows today.
- **Scale explorer:** any root and scale on the staff and the fretboard, played up and down at your tempo.
- **Progress:** lesson scores, practice accuracy and a daily streak, saved in the browser. Sign in with
  Google to save it to your account and pick up on another device.
- **Play your real bass:** reading, scale, ear and chord drills can be answered by playing into the microphone
  (pitch detection runs on your device; nothing is recorded or uploaded). Works with an audio interface:
  pick the device and the input the bass is plugged into, and set the gain with the level meter. Includes a
  tuner, mic check and timing calibration.
- **Your bass:** 4-string (E A D G), 5-string with a low B, or 5-string with a high C, all with 22 frets.
  The neck, tuner and drills follow the bass chosen on the Tuner page; on the high C bass, chord lessons
  and shapes use the C string too.
- **Small speakers mode:** plays everything an octave higher so laptop and phone speakers can reproduce
  the low notes.
- Installable as a PWA and usable offline once loaded.

Bass is written an octave above its sounding pitch. The app follows that standard: the open E string
sounds E1 but is written on the first ledger line below the bass staff (E2).

## Development

Requires Node 22 and pnpm 10 (`corepack enable` picks the version pinned in `package.json`).

```sh
pnpm install
pnpm dev            # start the dev server
pnpm test           # unit and component tests (Vitest)
pnpm test:rules     # Firestore security rules tests (needs Java 21 for the emulator)
pnpm e2e            # end-to-end tests (Playwright, builds first)
pnpm lint           # oxlint
pnpm typecheck      # tsc
pnpm format         # prettier
pnpm build          # production build in dist/
```

The build uses a relative base and hash routing, so `dist/` can be served from any static host or
subfolder (for example GitHub Pages).

## Deployment

The app is hosted on Firebase Hosting (project `bass-base`): https://bass-base.web.app. The
`Deploy` workflow builds and deploys every push to `main` to the live site, and gives each pull
request a preview link that expires after 7 days. `firebase.json` sets caching: hashed assets are
cached for a year, while `index.html` and the service worker are always revalidated so updates
reach users.

The workflow needs a `FIREBASE_SERVICE_ACCOUNT_BASS_BASE` repository secret. The easiest way to
create it is `pnpm dlx firebase-tools@15.36.0 login`, then
`pnpm dlx firebase-tools@15.36.0 init hosting:github` from the repo root. Discard the workflow files
it writes; `.github/workflows/deploy.yml` already does the job. To deploy by hand instead, run
`pnpm deploy:firebase`.

## Cloud save

Signing in uses Firebase Authentication (Google provider) and stores one Firestore document per
learner at `users/{uid}` (database in `nam5`, US multi-region). Progress always saves to the browser
first and syncs when online, so the app keeps working offline. Two devices merge rather than
overwrite each other: completed lessons, best scores and the longer practice record win, and for
each calendar tick or rating the latest change wins. Device settings (speaker mode, latency
calibration, practice days) stay on each device. The Firebase SDK is downloaded
only when someone signs in.

`firestore.rules` lets each signed-in user read and write only their own document. The deploy
workflow only deploys Hosting, so after changing the rules, publish them in the Firebase console
(Firestore, Rules) or with `pnpm dlx firebase-tools@15.36.0 deploy --only firestore:rules`, and run
`pnpm test:rules` first.

Google sign-in works on `localhost` and `bass-base.web.app`. Pull request preview links aren't
authorized domains, so sign-in shows an error there. To try sign-in and sync locally without the
real project, start the emulators and point the dev server at them:

```sh
pnpm dlx firebase-tools@15.36.0 emulators:start --only auth,firestore --project bass-base
VITE_FIREBASE_EMULATORS=true pnpm dev
```

See [docs/CODE_GUIDE.md](docs/CODE_GUIDE.md) for the project structure and conventions.

## Credits

- Electric bass samples by Karoryfer Samples, edited and distributed in
  [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicholaus P. Brosowsky,
  licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The chord recordings in
  `src/audio/fixtures` and `e2e/fixtures/bass-cmaj7-chord.wav` are mixed from these samples.
- [Tone.js](https://tonejs.github.io/) (MIT) for audio and [VexFlow](https://www.vexflow.com/) (MIT) for
  notation, with the Bravura and Academico fonts (SIL Open Font License 1.1).
  [pitchy](https://github.com/ianprime0509/pitchy) (MIT) for pitch detection.
- Space Grotesk and JetBrains Mono typefaces (SIL Open Font License 1.1), bundled through
  [Fontsource](https://fontsource.org/).
