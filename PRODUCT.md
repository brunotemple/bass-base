# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Installable PWA, usable offline once loaded. Used on laptops, tablets and phones, often propped near the
player while the bass is in their hands.

## Users

Self-taught adult bass learners. They own a bass, practise alone at home without a teacher, and want
structure: what to work on today, and proof they are getting better. Level runs from beginner (learning
the staff lines) to early intermediate (7th chords, voice leading, tenths). Sessions are short and daily.
Their hands are often on the instrument, not the keyboard or screen, while they use the app.

## Product Purpose

Bass Base teaches bass through short guided lessons that mix a little theory with a lot of practice,
across five skills: reading the bass clef, rhythm, scales on the neck, ear training and chords. A
practice calendar turns those skills into a planned week of sessions. Success is a learner who practises
regularly, reads and hears what they play, and can find it on the neck.

## Positioning

The combination is the point: a bass-only curriculum that you practise daily and answer on the
instrument itself.

- **Bass-specific throughout:** bass clef with the standard octave transposition, 4-string and both
  5-string necks with 22 frets, bass voicings (tenths, double stops) rather than generic piano or guitar
  theory.
- **Daily routine:** five sessions a week on chosen days, each a sequence of timed blocks (warm-up,
  reading, ear training, then scales or chords; a shorter review and self-check on the fifth), with
  ticks, a month view and a streak.
- **The instrument is the input:** reading, scale, ear, chord and rhythm drills can be answered by
  playing into the microphone or an audio interface. Pitch, chord and onset detection run on the device;
  nothing is recorded or uploaded.

## Operating Context

- Practice happens at home with the bass on the lap, through a laptop or phone mic or an audio
  interface (device, input channel and gain are chosen in-app, with a level meter, tuner, mic check and
  latency calibration).
- Laptop and phone speakers can't reproduce low bass notes, so a "small speakers" mode plays everything
  an octave higher.
- A metronome runs during rhythm drills; its click is filtered out of the mic so learners can play along
  on speakers.
- Progress saves to the browser first; optional Google sign-in syncs it across devices and merges rather
  than overwrites. Device settings (speaker mode, calibration, practice days) stay per device.
- Hosted at https://bass-base.web.app (Firebase Hosting); hash routing, works from any static host.

## Capabilities and Constraints

- Four skills: Reading (11 lessons: 6 on the staff, 5 on rhythm), Scales (major, natural minor, both
  pentatonics, blues, Dorian, Mixolydian), Ear training (intervals up and down, scale recognition,
  hear-then-find), Chords (10, from diatonic triads to tritone substitution). Plus a scale explorer,
  free practice, tuner and calendar.
- Notation follows the bass standard everywhere: written an octave above sounding pitch (open E sounds
  E1, written on the first ledger line below the staff).
- Terminology in use: lesson, drill, skill, practice, session, block, streak, tick, neck, fretboard,
  small speakers mode.
- Privacy is a product fact: mic audio never leaves the device; only lesson and practice progress is
  stored in the cloud.
- Business model: free and public today. A paid tier is possible later but undecided; nothing about
  pricing, tiers or limits is defined.
- Visual direction (chosen 30 November 2026): "Setlist & Spike Tape", recorded in DESIGN.md. It
  replaced a copy of the owner's portfolio look, which failed because things were hard to find.
- English only today.

## Brand Commitments

- Name: Bass Base. Existing tagline on Home: "Learn bass by ear, by eye and by hand."
- Voice, as shipped: plain, direct and warm; short sentences; precise music terms without jargon for
  its own sake; British spelling ("practise"); no hype or exclamation marks. Explains the "why" briefly
  (for example, why bass is written an octave up).
- Third-party credits must stay visible: Karoryfer Samples via tonejs-instruments (CC BY 3.0), Tone.js,
  VexFlow with Bravura and Academico fonts (SIL OFL 1.1), pitchy.

## Evidence on Hand

- Real bass samples and chord recordings (`public/samples/`, `src/audio/fixtures/`,
  `e2e/fixtures/bass-cmaj7-chord.wav`).
- The full curriculum in `src/lessons/`.
- No testimonials, user counts, reviews, press or learning-outcome data exist. Do not invent them.

## Product Principles

1. **Hands on the instrument.** Prefer answering by playing over clicking; design for someone holding a
   bass, glancing at a screen an arm's length away.
2. **A little theory, a lot of practice.** Explanations are short and lead straight into doing.
3. **Today first.** The learner should always know what to practise now and see that they did it.
4. **Bass-true.** Notation, necks, voicings and sound are correct for bass, never borrowed from piano or
   guitar.
5. **Private and dependable.** Works offline, keeps progress local first, never records audio.

## Accessibility & Inclusion

- Every interactive element is reachable by keyboard and has an accessible name.
- Touch targets are at least 44px.
- Staff and fretboard labels must never reveal quiz answers (including to screen readers).
- Light and dark themes are both supported.
