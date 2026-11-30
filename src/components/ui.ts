/**
 * Class strings for the controls every screen shares, so buttons, fields and answer pads look the same
 * everywhere. Layout-only classes stay inline in each component.
 *
 * The rules (see "Design" in docs/CODE_GUIDE.md): paper, ink and one orange; square corners; 2px ink
 * borders; interactive surfaces invert to ink on hover (primary actions go orange); mono for labels
 * and data, Space Grotesk for everything else.
 */

/** Mono metadata label: uppercase, wide tracking. Keep it at ink/60 or darker on paper. */
export const label = 'font-mono text-[11px] uppercase tracking-[0.2em] sm:text-xs';

/** Secondary text. */
export const muted = 'text-ink/70';

/** Body text measure and size for reading. */
export const lead = 'max-w-2xl text-lg leading-snug text-ink/80 sm:text-xl';

/** A ruled panel: the system's only container. No cards, no shadows. */
export const panel = 'min-w-0 border-2 border-ink p-4 sm:p-6';

const buttonBase =
  'group inline-flex min-h-11 items-center justify-center gap-3 border-2 font-display font-bold uppercase tracking-tight no-underline transition-colors disabled:pointer-events-none disabled:opacity-50';

export const button = {
  /** Ink slab that turns orange on hover. One per screen region. */
  primary: `${buttonBase} border-ink bg-ink px-5 py-3 text-paper hover:border-accent hover:bg-accent`,
  /** Paper with an ink outline that inverts on hover. */
  outline: `${buttonBase} border-ink bg-paper px-5 py-2.5 text-ink hover:bg-ink hover:text-paper`,
  /** Add to a button for the big call to action. */
  large: 'px-6 py-4 text-xl sm:text-2xl',
  /** Add to a button that holds only a glyph, such as ‹ or ›. */
  square: 'w-11 px-0',
};

/** Nav-strip text control: mono label that turns orange on hover. */
export const stripLink =
  'inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.18em] no-underline transition-colors hover:text-accent sm:text-xs';

export const field = 'flex min-w-0 flex-col gap-2';
export const fieldLabel = `${label} text-ink/70`;

/** Selects and other inputs: ink outline, mono text, orange border on focus. */
export const input =
  'min-h-11 max-w-full rounded-none border-2 border-ink bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-accent';

/** A checkbox shown as a toggle chip: the box is hidden, the chip turns ink when checked. */
export const chip =
  'relative inline-flex min-h-11 cursor-pointer items-center gap-2 border-2 border-ink px-3 font-mono text-xs uppercase tracking-[0.15em] transition-colors select-none hover:bg-ink/10 has-checked:bg-ink has-checked:text-paper has-disabled:cursor-default has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent';

/**
 * A transparent checkbox laid over its control (whose parent is `relative`), so the drawn control shows
 * while clicks, focus and tests still reach the real input.
 */
export const hiddenInput =
  'peer absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-default';

/** A row of radio buttons sharing one ink outline. */
export const segmented = 'inline-flex flex-wrap self-start border-2 border-ink';
export const segmentedItem =
  'min-h-11 border-r-2 border-ink px-4 font-mono text-xs uppercase tracking-[0.15em] transition-colors last:border-r-0 hover:bg-ink/10 disabled:pointer-events-none disabled:opacity-50 aria-checked:bg-ink aria-checked:text-paper';

/** Answer pads in drills. */
export const optionGrid = 'grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2';
export const optionGridNotes = 'grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2';
export const answer =
  'flex min-h-13 flex-col items-center justify-center border-2 border-ink bg-paper p-2 font-display text-lg font-bold transition-colors hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-60';
export const answerNote = 'text-xl sm:text-2xl';
/** The right answer, shown after a wrong pick. */
export const answerReveal = 'bg-ink text-paper disabled:opacity-100!';
export const answerSub = 'font-mono text-[10px] font-normal uppercase tracking-[0.15em] opacity-70';

/** Drill layout. */
export const drill = 'flex flex-col gap-4';
export const prompt = 'font-display text-2xl font-bold tracking-tight sm:text-3xl';
export const hint = `${muted} text-sm`;
/** A short error message: ink text behind an orange ⨯. */
export const errorText = "text-sm font-bold before:mr-1.5 before:text-accent before:content-['⨯']";

/** Orange callout for warnings and errors. */
export const callout =
  "border-2 border-accent bg-accent/10 px-4 py-3 font-mono text-sm before:mr-2 before:text-accent before:content-['⨯']";

/** A thin progress bar with an orange fill. */
export const meter = 'h-2 min-w-0 flex-1 bg-ink/10';
export const meterFill = 'h-full bg-accent transition-[width] duration-300';

/** The big count-in number in rhythm drills and calibration. */
export const count = 'min-h-14 text-center font-display text-5xl font-bold text-accent tabular-nums';

/** The pad tapped along with the click. */
export const tapPad =
  'min-h-28 w-full touch-manipulation border-2 border-dashed border-ink font-mono text-sm uppercase tracking-[0.15em] transition-colors select-none hover:bg-ink/10 active:border-accent active:bg-accent active:text-paper disabled:pointer-events-none disabled:opacity-50';
