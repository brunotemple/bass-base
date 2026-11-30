---
name: Bass Base
description: Daily bass practice laid out as tonight's setlist on a dark stage floor, with spike tape marking each skill.
colors:
  stage-floor: '#151412'
  setlist-paper: '#f3f1ea'
  ink: '#141311'
  ink-faded: '#4f4a42'
  chalk: '#ece8de'
  chalk-muted: '#aaa498'
  floor-raised: '#1e1c19'
  floor-raised-2: '#2a2723'
  floor-seam: '#37332e'
  floor-seam-strong: '#57524a'
  tape-reading: '#ff5c8a'
  tape-scales: '#33d17a'
  tape-ear: '#4d8dff'
  tape-chords: '#ffd23f'
  tape-plain: '#8a8478'
  stage-light-orange: '#ff7a3d'
  stage-light-orange-soft: '#3a2218'
  hint-amber: '#ffc46b'
  playhead-blue: '#1f5fd6'
  neck-wood: '#5a3a22'
typography:
  display:
    fontFamily: "'Bricolage Grotesque Variable', 'Arial Narrow', sans-serif"
    fontSize: 'clamp(3rem, 2rem + 4vw, 5.5rem)'
    fontWeight: 800
    lineHeight: 0.85
    letterSpacing: '-0.01em'
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "'Bricolage Grotesque Variable', 'Arial Narrow', sans-serif"
    fontSize: 'clamp(2.75rem, 1.8rem + 3.4vw, 4.75rem)'
    fontWeight: 800
    lineHeight: 0.9
    fontVariation: "'wdth' 75"
  numeral:
    fontFamily: "'Bricolage Grotesque Variable', 'Arial Narrow', sans-serif"
    fontSize: '2.25rem'
    fontWeight: 800
    lineHeight: 1
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 75"
  title:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: '1.3rem'
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: '0.9375rem'
    fontWeight: 700
    lineHeight: 1.5
rounded:
  sm: '2px'
spacing:
  xs: '4px'
  sm: '8px'
  md: '16px'
  lg: '24px'
  xl: '32px'
  gutter: 'clamp(1rem, 3vw, 2.75rem)'
components:
  button-primary:
    backgroundColor: '{colors.chalk}'
    textColor: '{colors.stage-floor}'
    typography: '{typography.label}'
    rounded: '{rounded.sm}'
    padding: '0.55rem 1.15rem'
    height: '44px'
  button-primary-hover:
    backgroundColor: '#ffffff'
    textColor: '{colors.stage-floor}'
  button-secondary:
    backgroundColor: '{colors.floor-raised-2}'
    textColor: '{colors.chalk}'
    rounded: '{rounded.sm}'
    padding: '0.55rem 1.15rem'
    height: '44px'
  button-ghost:
    backgroundColor: 'transparent'
    textColor: '{colors.chalk}'
    rounded: '{rounded.sm}'
    padding: '0.55rem 1.15rem'
    height: '44px'
  button-large:
    padding: '0.75rem 1.6rem'
    height: '56px'
  setlist-sheet:
    backgroundColor: '{colors.setlist-paper}'
    textColor: '{colors.ink}'
    padding: '1.1rem clamp(1rem, 3vw, 2rem) 0.5rem'
  setlist-tape:
    backgroundColor: '{colors.tape-reading}'
    height: '12px'
  lesson-head:
    backgroundColor: '{colors.tape-reading}'
    textColor: '{colors.ink}'
    padding: '1rem clamp(1rem, 3vw, 2rem) 1.5rem'
  rail-link-active:
    backgroundColor: '{colors.chalk}'
    textColor: '{colors.stage-floor}'
    rounded: '{rounded.sm}'
    height: '44px'
  rail-link-skill-active:
    backgroundColor: '{colors.tape-reading}'
    textColor: '{colors.ink}'
    rounded: '{rounded.sm}'
    height: '44px'
  answer-key:
    backgroundColor: 'transparent'
    textColor: '{colors.chalk}'
    typography: '{typography.numeral}'
    rounded: '{rounded.sm}'
    height: '72px'
  answer-key-reveal:
    backgroundColor: '{colors.chalk}'
    textColor: '{colors.stage-floor}'
  answer-key-picked:
    backgroundColor: '{colors.stage-light-orange-soft}'
    textColor: '{colors.chalk}'
  feedback-wrong:
    backgroundColor: '{colors.floor-raised-2}'
    textColor: '{colors.chalk}'
    padding: '1rem'
  staff-card:
    backgroundColor: '{colors.setlist-paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.sm}'
    padding: '0.25rem 0.5rem'
---

# Design System: Bass Base

## Overview

**Creative North Star: "Setlist & Spike Tape"**

Every screen is the running order taped to the stage floor before tonight's set. The ground is a dark stage floor with chalk text, the default for evening practice in a dim room; a daylight rehearsal-room theme follows the system light preference. Today's plan is a sheet of paper with ink on it: numbered blocks, each with a strip of tape as long as its minutes, struck through in marker when played, never removed.

Colour has one job, wayfinding. Each skill owns a strip of spike tape (Reading pink, Scales green, Ear blue, Chords yellow) and that colour shows up only where the skill is: its rail swatch, its lesson header band, its setlist block and its progress bar. Right and wrong never borrow a tape hue; they are a mark and a word first, with chalk or stage-light orange in support. Display type is a condensed, heavy, uppercase grotesque reserved for the big things (page titles, the next block, big numbers); everything you read is Atkinson Hyperlegible Next in sentence case.

The form is flat and square: 2px corners, ink and chalk rules, no decorative shadow. Each screen has one giant thing (the next setlist block on Today, the staff or fretboard in a drill, the score on a result) and everything else steps back.

**Key Characteristics:**

- Dark stage floor by default; paper sheets flip to ink on paper.
- Four spike-tape hues for wayfinding only, applied per region through one skill attribute.
- Right and wrong: mark plus word first, colour second, never a tape hue.
- Condensed uppercase display for big things only; Atkinson for all reading text.
- Square 2px corners, flat surfaces, nothing disappears: finished work is struck through.
- One signature motion: the marker strike.

## Colors

A near-black warm floor and warm off-white paper, chalk and ink as the two text voices, four saturated tape hues that only point the way, and one orange stage light for mistakes.

### Primary

- **Chalk** (`chalk`): primary text on the floor and the primary action. A primary button is a chalk slab with floor-coloured text; the active rail item is the same slab. In the light theme the roles swap to ink (#141311).
- **Ink** (`ink`): text on paper and on every tape hue. Ink is the only text colour allowed on a tape.

### Secondary: spike tape (wayfinding)

- **Reading Pink** (`tape-reading`): the Reading skill.
- **Scales Green** (`tape-scales`): the Scales skill.
- **Ear Blue** (`tape-ear`): the Ear training skill.
- **Chords Yellow** (`tape-chords`): the Chords skill.
- **Plain Tape** (`tape-plain`): the default `--tape` for blocks that belong to no skill (warm-up, free play).

A surface sets `data-skill="reading|scales|ear|chords"` and everything inside uses `var(--tape)`. The tape hues are identical in both themes.

### Tertiary: states

- **Stage-Light Orange** (`stage-light-orange`): wrong answers, missed days, errors. Paired with a cross, a struck-through day or a hatched question segment; never on its own. Light theme deepens it to #b8400e.
- **Stage-Light Orange Soft** (`stage-light-orange-soft`): the fill behind the answer key the learner picked wrongly.
- **Hint Amber** (`hint-amber`): warnings and in-progress states (input level too quiet, cloud sync saving). Light theme: #8a5a00.
- **Playhead Blue** (`playhead-blue`): the note sounding now, on the staff and the fretboard. Deep enough to read on paper and deliberately not a right/wrong colour.

### Neutral

- **Stage Floor** (`stage-floor`): the page ground in the dark theme. Light theme ground is #dcd8cd.
- **Setlist Paper** (`setlist-paper`): the setlist sheet and the staff card, in both themes.
- **Ink Faded** (`ink-faded`): secondary text on paper, and struck (done) block names.
- **Chalk Muted** (`chalk-muted`): secondary text on the floor, inactive nav, metadata.
- **Floor Raised** (`floor-raised`) and **Floor Raised 2** (`floor-raised-2`): stages, cards, sheets, secondary buttons, empty meter tracks.
- **Floor Seam** (`floor-seam`) and **Floor Seam Strong** (`floor-seam-strong`): 1px hairlines and the borders of ghost buttons and answer keys.
- **Neck Wood** (`neck-wood`): the fretboard. The neck keeps its own materials (fret, string and inlay creams) in both themes.

### Named Rules

**The Tape Is Wayfinding Rule.** Tape hues appear only as regions and marks that say "this skill": the rail swatch, the active skill nav item, the lesson header band, the setlist block's tape and the progress bar. Never as right/wrong, never as small text on a light ground, never as a focus ring. Ink text sits on every tape.

**The Mark And Word Rule.** Right is a tick and "Correct"; wrong is a cross and "Not quite". Colour (chalk for right, stage-light orange for wrong) only supports the mark. A wrong question segment is hatched, not just tinted.

**The Chalk Focus Rule.** The focus ring is a 3px solid outline in the current text colour (chalk on the floor, ink on paper and on tape), offset 2px. It is never a tape hue.

## Typography

**Display Font:** Bricolage Grotesque Variable, width axis at 75% (with Arial Narrow)
**Body Font:** Atkinson Hyperlegible Next Variable (with system-ui)

**Character:** A heavy, condensed poster grotesque that reads like marker on a setlist, against a typeface built for legibility. The grotesque shouts the few things that matter; Atkinson carries every sentence.

### Hierarchy

- **Display** (800, condensed, uppercase, clamp(3rem → 5.5rem), 0.85): the page title ("Today"). Default `h1` uses the same face at clamp(2.25rem → 3.75rem).
- **Headline** (800, condensed, uppercase, clamp(2.75rem → 4.75rem), 0.9): the next setlist block's name and the lesson header title (clamp(2.5rem → 4.5rem), stepping down to clamp(1.75rem → 2.5rem) once a drill is running). Other setlist block names are 2rem; done blocks 1.5rem.
- **Numeral** (800, condensed, tabular): setlist numbers, the streak, lesson facts, note-name answer keys (2.25rem), the tuner note (6rem), the result score (clamp(5rem → 8rem)).
- **Title** (Atkinson 700, 1.125–1.3rem): section titles, drill prompts (1.5rem), feedback titles (1.25rem, 800).
- **Body** (Atkinson 400, 1.0625rem, 1.5): all reading text. Explanatory prose at 1.125rem, held to 60–65ch.
- **Label** (Atkinson 700, 0.875–0.9375rem, sentence case): nav items, meta lines, field labels, minutes, counts. Counts use tabular figures.

### Named Rules

**The Display Is For Big Things Rule.** The condensed uppercase grotesque is for page titles, the next block, block numbers and big numbers only. Labels, nav, buttons and prose are Atkinson in sentence case. No uppercase small text.

## Layout

Desktop is a 248px left rail and a main column capped at 1240px, padded by a fluid gutter (clamp(1rem, 3vw, 2.75rem)). The rail holds the brand, Today and Calendar, a Skills group with tape swatches and x/y lesson counts, a Tools group, and at its foot the Small speakers switch and Sign in.

Today is a two-column grid: the setlist sheet and a 300px side column (week strip, skills progress, free play), gaps of 2rem by 2.75rem. Below 1140px the side column drops under the setlist (two side columns between 640 and 1139px). Below 900px the rail collapses to a top bar (brand and account) and a fixed four-item tab bar appears at the bottom, with Learn and Tools opening sheets above it; the footer pads for the bar and the safe area.

The lesson screen stacks a full-width tape header band, then a stage flush beneath it (no top border, no gap). Inside a drill the staff or fretboard is the one giant thing; the answer pad sits directly below. Vertical rhythm runs on 0.5 / 0.75 / 1 / 1.5 / 2rem; page sections are 1.5rem apart. Every touch target is at least 44px; answer keys are 60–72px.

## Elevation & Depth

Flat. Depth is material, not light: paper sits on the floor, tape sits on paper, raised surfaces are a step lighter than the floor and separated by hairlines. The setlist sheet carries two translucent tape strips at its top corners (pieces of tape holding the paper down) instead of a shadow.

### Shadow Vocabulary

- **Overlay lift** (`box-shadow: 0 12px 32px rgb(0 0 0 / 35%)`; the phone sheet uses `0 -10px 28px rgb(0 0 0 / 35%)` upward): only on things that float over content, the account popover and the tab bar's Learn/Tools sheets.

### Named Rules

**The Flat Floor Rule.** Nothing at rest casts a shadow. A shadow means "this is floating over the page and will close", and nothing else.

## Shapes

Square. Every box, button, key, chip, card and field uses 2px corners. Structural rules are 2px solid ink or chalk: between setlist rows, above the lesson list, around buttons, answer keys, feedback and the setlist tick box. Chrome hairlines (rail edge, card and stage borders) are 1px. Tape is a flat rectangle with no corners worth rounding; the brand mark is a torn strip of gaffer tape (a skewed clip-path, rotated -6deg). Round forms belong to the instrument (fretboard note markers, inlays) and to the account avatar.

## Components

### Buttons

Flat slabs, confident and blunt.

- **Shape:** square 2px corners, 2px border, 44px minimum height (56px large).
- **Primary:** chalk slab with floor text on the floor; ink slab with paper text on paper. One primary per region: on the setlist only the next block's Start is primary.
- **Hover / Focus:** primary brightens to pure white (pure black on paper); ghost border goes to full text colour; 0.15s colour transition; pressed nudges down 1px; chalk/ink focus ring.
- **Secondary:** raised floor fill, chalk text; hover reveals the strong seam.
- **Ghost:** transparent with a strong-seam border (other setlist blocks' Start, free-play links).

### The Setlist (signature)

The Today sheet. Paper panel, ink tokens, two tape strips at the top.

- **Rows:** a number column, the block, and a side column with minutes and a "Done" tick box. Rows are divided by 2px ink rules.
- **Tape:** a block's tape is as long as its minutes, at 15 minutes for full width, capped at 100%. 12px tall, 16px on the next block.
- **Next block:** set large (headline size), with description in full ink and the primary Start.
- **Done block:** folds to one line at 1.5rem, name in faded ink with a marker stroke through it, tape at 40% opacity. It stays in the list; unticking reopens it.
- **Strike:** the marker stroke is an ink bar rotated -1.5deg that draws from the left (`scaleX` 0 → 1, 0.32s, ease-out `cubic-bezier(0.16, 1, 0.3, 1)`). This is the system's one signature motion.
- **Tick box:** 28px square with a 2px ink border; checked fills ink with a paper tick.

### Lesson Header Band

The skill's tape fills the whole header: back link, uppercase lesson title and a segmented step bar, all in ink. Step segments are ink at 22% (to come), 55% (current) and solid (done). It compacts once a drill runs so the drill is the focal point.

### Answer Keys (NamePad)

- **Style:** 2px strong-seam border, transparent fill, note name in the condensed numeral face, 72px tall in a seven-across grid.
- **Hover:** border to full text colour, raised fill.
- **Revealed:** the right key becomes a chalk slab with a tick above the letter; the wrongly picked key keeps an orange border, orange-soft fill and a cross. Other keys dim.

### Feedback and Question Tape

- **Feedback:** a 2px-bordered bar with a 44px mark square (tick on chalk, or cross on orange), a word title ("Correct" / "Not quite"), the explanation, and Next. Border takes the state colour.
- **Question tape:** one 10px segment per question; current is muted, right is chalk, wrong is orange hatching with an orange inset edge.

### Navigation

- **Rail:** Atkinson 700 items at 44px, muted until hover (raised fill) or active. Active is a chalk slab; an active skill item becomes a full tape slab with ink text and its swatch hidden. Skill rows carry a 14px square tape swatch and a tabular x/y count.
- **Tab bar (phones):** four items, icon over label, 62px tall. The active item gets a 4px bar on its top edge, in the skill's tape when Learn is on a skill, otherwise chalk. Learn and Tools open sheets above the bar.

### Staff

Always ink on paper in both themes: a paper card with 2px corners holding the VexFlow bass staff in ink. The sounding note is drawn in playhead blue.

### Inputs and Controls

- **Select:** 2px strong-seam border, raised fill, 2px corners, 44px.
- **Segmented:** a 1px-bordered strip of 40px options; the checked option is the primary slab.
- **Week strip and calendar:** done is a solid text-colour cell, partial is half-filled with a 2px border, to-do is dashed, missed is orange and struck through, today has the focus-colour outline.

## Do's and Don'ts

### Do:

- **Do** put `data-skill` on the region a skill owns and use `var(--tape)` inside it; never hard-code a tape hex in a component.
- **Do** put ink text on every tape hue, in both themes.
- **Do** show right and wrong as a mark and a word first (tick + "Correct", cross + "Not quite"), with `--good` / `--bad` in support.
- **Do** keep finished work visible and struck through, never removed.
- **Do** make a setlist block's tape length proportional to its minutes (15 minutes = full width).
- **Do** wrap new ink-on-paper areas in the `.session` token flip so buttons and focus work without new styles.
- **Do** give each screen one giant thing and step everything else down.
- **Do** keep every touch target at least 44px and remove all transitions and animations under `prefers-reduced-motion: reduce`.

### Don't:

- **Don't** use a tape hue for right/wrong, for focus, or as small text on a light ground.
- **Don't** use the condensed display face for labels, buttons, nav or prose, and don't set small text in uppercase.
- **Don't** round corners beyond 2px on boxes, buttons, cards or fields.
- **Don't** add shadows to anything at rest; shadows are for floating overlays only.
- **Don't** add new authored motion; the marker strike is the signature, and state changes are quick colour transitions.
- **Don't** add a fifth tape hue for a non-skill area; use plain tape.
