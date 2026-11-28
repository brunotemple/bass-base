import { useEffect, useRef, useState } from 'react';
import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow/bravura';
import { toVexAccidental, toVexKey, type SpelledNote } from '../music/notes';

interface StaffProps {
  /** WRITTEN pitches, drawn left to right as whole notes. */
  notes: readonly SpelledNote[];
  /** Index of a note to draw in the accent colour (e.g. while it plays). */
  highlight?: number | null;
  /** Description for screen readers. Do not give away quiz answers here. */
  label: string;
}

const HEIGHT = 120;
const INK = '#1d1a16';
const ACCENT = '#c2410c';

/** Bass clef staff rendered with VexFlow on a paper-coloured card. */
export function Staff({ notes, highlight = null, label }: StaffProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    (fonts ? fonts.ready : Promise.resolve()).then(() => {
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
    const single = notes.length <= 1;
    // Draw at a larger scale than VexFlow's default so notes read easily.
    const scale = width < 480 ? 1.3 : 1.6;
    const desired = single ? 170 : 110 + notes.length * 52;
    const logicalWidth = Math.min(width / scale, desired);

    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(logicalWidth * scale, HEIGHT * scale);
    const context = renderer.getContext();
    context.scale(scale, scale);
    context.setFillStyle(INK);
    context.setStrokeStyle(INK);

    const stave = new Stave(4, 18, logicalWidth - 8);
    stave.addClef('bass');
    if (single) stave.setNoteStartX(stave.getNoteStartX() + 36);
    stave.setContext(context).draw();

    if (notes.length > 0) {
      const staveNotes = notes.map((note, i) => {
        const sn = new StaveNote({ keys: [toVexKey(note)], duration: 'w', clef: 'bass' });
        const accidental = toVexAccidental(note.accidental);
        if (accidental) sn.addModifier(new Accidental(accidental), 0);
        const colour = i === highlight ? ACCENT : INK;
        sn.setStyle({ fillStyle: colour, strokeStyle: colour });
        return sn;
      });
      const voice = new Voice({ numBeats: notes.length * 4, beatValue: 4 }).setMode(Voice.Mode.SOFT);
      voice.addTickables(staveNotes);
      const available = stave.getNoteEndX() - stave.getNoteStartX() - 16;
      new Formatter().joinVoices([voice]).format([voice], single ? 0 : available);
      voice.draw(context, stave);
    }

    const svg = el.querySelector('svg');
    if (svg) {
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
    }
  }, [notes, highlight, width, fontsReady]);

  return (
    <figure className="staff" aria-label={label} role="img">
      <div ref={containerRef} className="staff__canvas" />
    </figure>
  );
}
