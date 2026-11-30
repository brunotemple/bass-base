---
version: 1
slug: "src-pages-homepage-tsx"
primary_target: "src/pages/HomePage.tsx"
related_targets: ["src/pages/LessonPage.tsx","src/components/Layout.tsx","src/drills/DrillRunner.tsx"]
---

# App shell, Today and lesson drill

Scope: the whole app's visual world (tokens, shell, navigation) proved at full finish on Today (Home) and the lesson drill screen; other routes take the new shell and tokens only. Visitor mode: Operate.

Audience and job: a self-taught adult at home, often evening, bass on the lap, screen at arm's length. They open the app to know what to play now and to see that they did it. Findability is the success test: the previous restyle (a copy of the owner's portfolio site) failed because things were hard to find. Keep only the site's attitude: one big thing per screen, direct labels.

Confirmed decisions: dark-first with a light "daylight rehearsal room" theme; phone navigation is a bottom bar of four (Today, Calendar, Learn, Tools); right/wrong feedback is mark plus word first, colour only as support and never a skill hue.

## Direction contract

THESIS: Every screen is tonight's setlist. Today is a numbered, struck-through running order, not a dashboard of same-size cards; skills are found by their spike-tape colour, not by reading a row of nav words.

OWN-WORLD: Stage-floor black ground (#151412) with chalk text; setlist paper panels (#f3f1ea) with ink. Spike-tape hues own wayfinding only: Reading pink, Scales green, Ear blue, Chords yellow; each fills its skill's header region, nav swatch, blocks and bars. Bricolage Grotesque condensed 800 for display, Atkinson Hyperlegible Next for everything else; square 2px corners, 2px ink rules.

STORY: The learner sees today's next block at once, starts it in one tap, plays, and watches the block get struck through; skills and tools are always one tape-coloured glance away.

FIRST VIEWPORT: Left rail (Home, Calendar; Skills with tape swatches and x/y counts; Tools; Small speakers and Sign in at the foot). Main: "Today" display title with date and session meta, streak numeral right. A paper setlist: numbered rows, tape bar length = minutes, done rows struck in marker, the next block set huge with Start. Right column: week strip, skills progress, free play. Drill: skill-coloured header band with lesson title and segmented question tape; staff or fretboard large as the one giant thing; answer pad below.

FORM: Setlist & Spike Tape, candidate 3 of 7 on the ordered list (assigned). seed:1c4a514ef78647d8. Raises: colour owns whole regions; every region labelled; length is duration; nothing disappears, it is struck; one giant thing per screen.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
