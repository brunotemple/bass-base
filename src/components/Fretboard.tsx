import type { KeyboardEvent } from 'react';
import { FRET_COUNT, STRINGS, type FretPosition } from '../music/fretboard';

export type MarkerTone = 'root' | 'note' | 'active' | 'correct' | 'wrong' | 'hint';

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
}

const LABEL_W = 20;
const NUT_X = 66;
const FRET_W = 58;
const STRING_GAP = 30;
const TOP = 22;
const WIDTH = NUT_X + FRET_COUNT * FRET_W + 10;
const HEIGHT = TOP * 2 + STRING_GAP * (STRINGS.length - 1) + 16;
const INLAYS = [3, 5, 7, 9];

/** Y of a string; the G string is drawn on top, as in tab. */
function stringY(stringIndex: number): number {
  return TOP + (STRINGS.length - 1 - stringIndex) * STRING_GAP;
}

/** Centre X of a fret cell; fret 0 sits left of the nut. */
function fretX(fret: number): number {
  return fret === 0 ? (LABEL_W + NUT_X - 4) / 2 : NUT_X + (fret - 0.5) * FRET_W;
}

function positionName(pos: FretPosition): string {
  const string = STRINGS[pos.string].name;
  return pos.fret === 0 ? `${string} string, open` : `${string} string, fret ${pos.fret}`;
}

/** Interactive four-string bass neck, frets 0–12. */
export function Fretboard({ markers = [], onSelect, disabled = false, label }: FretboardProps) {
  const interactive = Boolean(onSelect) && !disabled;
  const bottom = stringY(0);

  const handleKey = (event: KeyboardEvent, pos: FretPosition) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect?.(pos);
    }
  };

  return (
    <div className="fretboard" data-interactive={interactive}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role={interactive ? 'group' : 'img'}
        aria-label={label}
        className="fretboard__svg"
      >
        <rect
          x={NUT_X}
          y={TOP - 10}
          width={FRET_COUNT * FRET_W}
          height={bottom - TOP + 20}
          className="fb-wood"
          rx="4"
        />
        {INLAYS.map((f) => (
          <circle key={f} cx={fretX(f)} cy={(TOP + bottom) / 2} r="6" className="fb-inlay" />
        ))}
        <circle cx={fretX(12)} cy={TOP + STRING_GAP * 0.5} r="6" className="fb-inlay" />
        <circle cx={fretX(12)} cy={bottom - STRING_GAP * 0.5} r="6" className="fb-inlay" />
        {Array.from({ length: FRET_COUNT }, (_, i) => i + 1).map((f) => (
          <line
            key={f}
            x1={NUT_X + f * FRET_W}
            x2={NUT_X + f * FRET_W}
            y1={TOP - 10}
            y2={bottom + 10}
            className="fb-fret"
          />
        ))}
        <rect x={NUT_X - 4} y={TOP - 10} width="6" height={bottom - TOP + 20} className="fb-nut" />
        {STRINGS.map((s) => (
          <g key={s.index}>
            <line
              x1={LABEL_W}
              x2={WIDTH}
              y1={stringY(s.index)}
              y2={stringY(s.index)}
              className="fb-string"
              strokeWidth={1.5 + (3 - s.index) * 0.7}
            />
            <text x={4} y={stringY(s.index) + 4} className="fb-string-name">
              {s.name}
            </text>
          </g>
        ))}
        {[3, 5, 7, 9, 12].map((f) => (
          <text key={f} x={fretX(f)} y={HEIGHT - 4} className="fb-fret-number" textAnchor="middle">
            {f}
          </text>
        ))}

        {markers.map((m) => (
          <g
            key={`${m.string}-${m.fret}-${m.tone}`}
            className={`fb-marker fb-marker--${m.tone}`}
            aria-hidden="true"
          >
            <circle cx={fretX(m.fret)} cy={stringY(m.string)} r="12" />
            {m.label && (
              <text x={fretX(m.fret)} y={stringY(m.string) + 4} textAnchor="middle">
                {m.label}
              </text>
            )}
          </g>
        ))}

        {interactive &&
          STRINGS.flatMap((s) =>
            Array.from({ length: FRET_COUNT + 1 }, (_, fret) => {
              const pos = { string: s.index, fret };
              const x = fret === 0 ? LABEL_W : NUT_X + (fret - 1) * FRET_W;
              const w = fret === 0 ? NUT_X - 4 - LABEL_W : FRET_W;
              return (
                <rect
                  key={`${s.index}-${fret}`}
                  x={x}
                  y={stringY(s.index) - STRING_GAP / 2}
                  width={w}
                  height={STRING_GAP}
                  className="fb-hit"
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
