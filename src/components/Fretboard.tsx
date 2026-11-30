import { useEffect, useRef, type KeyboardEvent } from 'react';
import { FRET_COUNT, stringName, type Bass, type FretPosition } from '../music/fretboard';
import { useBass } from '../progress/useBass';

export type MarkerTone = 'root' | 'note' | 'active' | 'correct' | 'wrong' | 'hint';

/** Dot and label colours per tone. Green is a mark colour only: it never leaves the fretboard. */
const TONE: Record<MarkerTone, { dot: string; text: string }> = {
  root: { dot: 'fill-ink stroke-paper stroke-2', text: 'fill-paper' },
  note: { dot: 'fill-paper stroke-ink stroke-2', text: 'fill-ink' },
  active: { dot: 'fill-accent stroke-paper stroke-3', text: 'fill-paper' },
  correct: { dot: 'fill-good stroke-paper stroke-2', text: 'fill-paper' },
  wrong: { dot: 'fill-accent stroke-paper stroke-2', text: 'fill-paper' },
  hint: { dot: 'fill-transparent stroke-paper stroke-3 [stroke-dasharray:4_3]', text: 'fill-paper' },
};

export interface FretMarker extends FretPosition {
  tone: MarkerTone;
  /** Short text inside the dot, e.g. a degree or note name. */
  label?: string;
}

interface FretboardProps {
  markers?: readonly FretMarker[];
  /** When given, every fret position becomes a button. */
  onSelect?: (pos: FretPosition) => void;
  disabled?: boolean;
  /** Short description of what the fretboard shows, for screen readers. */
  label: string;
  /** The bass to draw; defaults to the one chosen in settings. */
  bass?: Bass;
}

const LABEL_W = 20;
const NUT_X = 66;
const FRET_W = 58;
const STRING_GAP = 30;
const TOP = 22;
const WIDTH = NUT_X + FRET_COUNT * FRET_W + 10;
const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
const FRET_NUMBERS = [3, 5, 7, 9, 12, 15, 17, 19, 21];

/** Centre X of a fret cell; fret 0 sits left of the nut. */
function fretX(fret: number): number {
  return fret === 0 ? (LABEL_W + NUT_X - 4) / 2 : NUT_X + (fret - 0.5) * FRET_W;
}

function positionName(pos: FretPosition): string {
  const string = stringName(pos.open);
  return pos.fret === 0 ? `${string} string, open` : `${string} string, fret ${pos.fret}`;
}

/**
 * Interactive bass neck, frets 0–22, with the strings of the chosen bass (4 or 5).
 * The neck is wider than most screens, so it scrolls sideways and brings the
 * markers into view when they change.
 */
export function Fretboard({
  markers = [],
  onSelect,
  disabled = false,
  label,
  bass: bassProp,
}: FretboardProps) {
  const chosen = useBass();
  const bass = bassProp ?? chosen;
  const strings = bass.strings;
  const interactive = Boolean(onSelect) && !disabled;
  const height = TOP * 2 + STRING_GAP * (strings.length - 1) + 16;
  // The highest string is drawn on top, as in tab.
  const rowY = (row: number) => TOP + (strings.length - 1 - row) * STRING_GAP;
  const stringY = (open: number) => rowY(strings.findIndex((s) => s.openMidi === open));
  const bottom = rowY(0);
  const shown = markers.filter((m) => strings.some((s) => s.openMidi === m.open));
  const scroller = useRef<HTMLDivElement>(null);
  const shownFrets = shown.map((m) => m.fret);
  const firstFret = shownFrets.length ? Math.min(...shownFrets) : 0;
  const lastFret = shownFrets.length ? Math.max(...shownFrets) : 0;

  useEffect(() => {
    const el = scroller.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const scale = el.scrollWidth / WIDTH;
    const centre = ((fretX(firstFret) + fretX(lastFret)) / 2) * scale;
    el.scrollLeft = Math.max(0, centre - el.clientWidth / 2);
  }, [firstFret, lastFret]);

  const handleKey = (event: KeyboardEvent, pos: FretPosition) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect?.(pos);
    }
  };

  return (
    <div className="overflow-x-auto border-2 border-ink" ref={scroller}>
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        role={interactive ? 'group' : 'img'}
        aria-label={label}
        // Keeps each of the 22 frets about 46px wide, the size the 12-fret neck had.
        className="block h-auto w-full min-w-[1080px] select-none"
      >
        <rect
          x={NUT_X}
          y={TOP - 10}
          width={FRET_COUNT * FRET_W}
          height={bottom - TOP + 20}
          className="fill-wood"
        />
        {INLAYS.map((f) => (
          <circle key={f} cx={fretX(f)} cy={(TOP + bottom) / 2} r="6" className="fill-inlay opacity-75" />
        ))}
        <circle cx={fretX(12)} cy={TOP + STRING_GAP * 0.5} r="6" className="fill-inlay opacity-75" />
        <circle cx={fretX(12)} cy={bottom - STRING_GAP * 0.5} r="6" className="fill-inlay opacity-75" />
        {Array.from({ length: FRET_COUNT }, (_, i) => i + 1).map((f) => (
          <line
            key={f}
            x1={NUT_X + f * FRET_W}
            x2={NUT_X + f * FRET_W}
            y1={TOP - 10}
            y2={bottom + 10}
            className="stroke-fret stroke-[2.5]"
          />
        ))}
        <rect x={NUT_X - 4} y={TOP - 10} width="6" height={bottom - TOP + 20} className="fill-nut" />
        {strings.map((s, row) => (
          <g key={s.openMidi}>
            <line
              x1={LABEL_W}
              x2={WIDTH}
              y1={rowY(row)}
              y2={rowY(row)}
              className="stroke-string"
              strokeWidth={1.5 + (strings.length - 1 - row) * 0.7}
            />
            <text x={4} y={rowY(row) + 4} className="fill-ink/70 font-mono text-xs font-bold">
              {s.name}
            </text>
          </g>
        ))}
        {FRET_NUMBERS.map((f) => (
          <text
            key={f}
            x={fretX(f)}
            y={height - 4}
            className="fill-ink/70 font-mono text-xs font-bold"
            textAnchor="middle"
          >
            {f}
          </text>
        ))}

        {shown.map((m) => (
          <g
            key={`${m.open}-${m.fret}-${m.tone}`}
            className="pointer-events-none"
            data-tone={m.tone}
            aria-hidden="true"
          >
            <circle cx={fretX(m.fret)} cy={stringY(m.open)} r="12" className={TONE[m.tone].dot} />
            {(m.label ?? (m.tone === 'wrong' ? '✕' : undefined)) && (
              <text
                x={fretX(m.fret)}
                y={stringY(m.open) + 4}
                textAnchor="middle"
                className={`text-[11px] font-bold ${TONE[m.tone].text}`}
              >
                {m.label ?? '✕'}
              </text>
            )}
          </g>
        ))}

        {interactive &&
          strings.flatMap((s, row) =>
            Array.from({ length: FRET_COUNT + 1 }, (_, fret) => {
              const pos = { open: s.openMidi, fret };
              const x = fret === 0 ? LABEL_W : NUT_X + (fret - 1) * FRET_W;
              const w = fret === 0 ? NUT_X - 4 - LABEL_W : FRET_W;
              return (
                <rect
                  key={`${s.openMidi}-${fret}`}
                  x={x}
                  y={rowY(row) - STRING_GAP / 2}
                  width={w}
                  height={STRING_GAP}
                  className="cursor-pointer fill-transparent outline-none hover:fill-white/15 focus-visible:fill-accent/30 focus-visible:stroke-accent focus-visible:stroke-2"
                  role="button"
                  tabIndex={0}
                  aria-label={positionName(pos)}
                  onClick={() => onSelect?.(pos)}
                  onKeyDown={(e) => handleKey(e, pos)}
                />
              );
            }),
          )}
      </svg>
    </div>
  );
}
