import type { ReactNode } from 'react';
import { label, lead as leadClass } from './ui';

/**
 * The system's signature mark: a heading ends in an orange full stop. A title that already ends in
 * . ? or ! gets that mark in orange; any other title gets an orange period, hidden from screen readers.
 */
export function FullStop({ children }: { children: string }) {
  const mark = /[.?!]$/.exec(children)?.[0];
  const text = mark ? children.slice(0, -1) : children;
  return (
    <>
      {text}
      {mark ? (
        <span className="text-accent">{mark}</span>
      ) : (
        <span className="text-accent" aria-hidden="true">
          .
        </span>
      )}
    </>
  );
}

/** Trailing arrow on buttons; nudges right when its button is hovered. */
export function Arrow({ glyph = '→' }: { glyph?: string }) {
  return (
    <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
      {glyph}
    </span>
  );
}

interface PageHeaderProps {
  /** Mono label on the left of the ruled strip, e.g. "Lesson 2 of 8". */
  kicker: ReactNode;
  /** Mono label on the right, after a slash, e.g. "Reading". */
  section: string;
  title: string;
  lead?: ReactNode;
}

/** Ruled label strip, a poster-scale uppercase title with the orange full stop, and an intro. */
export function PageHeader({ kicker, section, title, lead }: PageHeaderProps) {
  return (
    <header className="flex flex-col">
      <div className={`${label} flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3`}>
        <span className="text-ink/60">{kicker}</span>
        <span>/ {section}</span>
      </div>
      <h1 className="mt-6 text-[clamp(2.5rem,10vw,8rem)] leading-[0.85] font-bold tracking-[-0.03em] [overflow-wrap:anywhere] uppercase">
        <FullStop>{title}</FullStop>
      </h1>
      {lead && <p className={`${leadClass} mt-6`}>{lead}</p>}
    </header>
  );
}

interface SectionHeadingProps {
  title: string;
  id?: string;
  /** Mono metadata on the right of the rule. */
  meta?: ReactNode;
  /** Heading level; sections are h2 unless they sit inside one. */
  level?: 2 | 3;
}

/** A section's title on a 2px ink rule, with optional mono metadata on the right. */
export function SectionHeading({ title, id, meta, level = 2 }: SectionHeadingProps) {
  const Tag = level === 2 ? 'h2' : 'h3';
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-ink pb-3">
      <Tag id={id} className="text-2xl leading-none font-bold tracking-tight uppercase sm:text-3xl">
        <FullStop>{title}</FullStop>
      </Tag>
      {meta && <span className={`${label} text-ink/60`}>{meta}</span>}
    </div>
  );
}
