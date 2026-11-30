import { useEffect, useRef, useState } from 'react';
import {
  Accidental,
  Beam,
  Dot,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  StaveTie,
  Voice,
} from 'vexflow/bravura';
import { BEATS_PER_BAR, beatsOf, type RhythmEvent } from '../music/rhythm';
import { toVexAccidental, toVexKey, type SpelledNote } from '../music/notes';

interface RhythmStaffProps {
  events: readonly RhythmEvent[];
  /** WRITTEN pitch for each event (ignored for rests). */
  pitches: readonly SpelledNote[];
  /** Index of the event to colour, e.g. the one being played. */
  highlight?: number | null;
  /** Indexes of events to mark as missed. */
  missed?: readonly number[];
  label: string;
}

const HEIGHT = 120;
// Plotter ink and safety orange, as in src/index.css (VexFlow needs the values, not the tokens).
// Orange marks both the note being played and, after grading, missed notes; the two never show together.
const INK = '#0a0a0a';
const ACCENT = '#ff3d00';
const MISS = ACCENT;

/** Split a line into 4/4 bars, keeping each event's index. */
function splitBars(events: readonly RhythmEvent[]): { event: RhythmEvent; index: number }[][] {
  const bars: { event: RhythmEvent; index: number }[][] = [[]];
  let beats = 0;
  events.forEach((event, index) => {
    if (beats >= BEATS_PER_BAR) {
      bars.push([]);
      beats = 0;
    }
    bars[bars.length - 1].push({ event, index });
    beats += beatsOf(event);
  });
  return bars;
}

/** A bass clef line in 4/4 with real durations, rests, dots, beams and ties. */
export function RhythmStaff({ events, pitches, highlight = null, missed = [], label }: RhythmStaffProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (typeof document !== 'undefined' ? document.fonts.ready : Promise.resolve()).then(() => {
      if (!cancelled) setFontsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !fontsReady || width === 0) return;
    el.innerHTML = '';
    const bars = splitBars(events);
    const scale = width < 480 ? 1.15 : 1.45;
    const logicalWidth = Math.min(width / scale, 140 + bars.length * 260);
    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(logicalWidth * scale, HEIGHT * scale);
    const context = renderer.getContext();
    context.scale(scale, scale);
    context.setFillStyle(INK);
    context.setStrokeStyle(INK);

    const firstExtra = 70; // clef and time signature
    const barWidth = (logicalWidth - 8 - firstExtra) / bars.length;
    const staveNotes: StaveNote[] = [];
    let x = 4;

    bars.forEach((bar, b) => {
      const stave = new Stave(x, 14, barWidth + (b === 0 ? firstExtra : 0));
      if (b === 0) stave.addClef('bass').addTimeSignature('4/4');
      stave.setContext(context).draw();
      x += stave.getWidth();

      const notes = bar.map(({ event, index }) => {
        const pitch = pitches[index];
        const key = event.rest ? 'd/3' : toVexKey(pitch);
        const sn = new StaveNote({
          keys: [key],
          duration: `${event.duration}${event.rest ? 'r' : ''}`,
          clef: 'bass',
          autoStem: true,
        });
        if (!event.rest) {
          const acc = toVexAccidental(pitch.accidental);
          if (acc) sn.addModifier(new Accidental(acc), 0);
        }
        if (event.dotted) Dot.buildAndAttach([sn], { all: true });
        const colour = index === highlight ? ACCENT : missed.includes(index) ? MISS : INK;
        sn.setStyle({ fillStyle: colour, strokeStyle: colour });
        staveNotes[index] = sn;
        return sn;
      });

      const voice = new Voice({ numBeats: BEATS_PER_BAR, beatValue: 4 }).setMode(Voice.Mode.SOFT);
      voice.addTickables(notes);
      // Beam eighths within each beat (the default grouping in 4/4).
      const beams = Beam.generateBeams(notes);
      new Formatter().joinVoices([voice]).format([voice], stave.getNoteEndX() - stave.getNoteStartX() - 10);
      voice.draw(context, stave);
      beams.forEach((beam) => beam.setContext(context).draw());
    });

    events.forEach((e, i) => {
      if (e.tie && staveNotes[i] && staveNotes[i + 1]) {
        new StaveTie({
          firstNote: staveNotes[i],
          lastNote: staveNotes[i + 1],
          firstIndexes: [0],
          lastIndexes: [0],
        })
          .setContext(context)
          .draw();
      }
    });

    const svg = el.querySelector('svg');
    if (svg) {
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
    }
  }, [events, pitches, highlight, missed, width, fontsReady]);

  return (
    <figure
      className="m-0 flex justify-center overflow-hidden border-2 border-ink px-2 py-1"
      aria-label={label}
      role="img"
      data-testid="staff"
    >
      <div ref={containerRef} className="flex min-h-39 w-full justify-center" />
    </figure>
  );
}
