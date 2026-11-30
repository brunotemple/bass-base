import { NavLink, Outlet } from 'react-router-dom';
import { useBass } from '../progress/useBass';
import { useProgress } from '../progress/useProgress';
import { AccountMenu } from './AccountMenu';
import { hiddenInput, label, stripLink } from './ui';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/calendar', label: 'Calendar' },
  { to: '/learn/reading', label: 'Reading' },
  { to: '/learn/scales', label: 'Scales' },
  { to: '/learn/ear', label: 'Ear' },
  { to: '/learn/chords', label: 'Chords' },
  { to: '/practice', label: 'Practice' },
  { to: '/explore', label: 'Explorer' },
  { to: '/tuner', label: 'Tuner' },
];

const gutter = 'px-5 sm:px-8';

export function Layout() {
  const { progress, update } = useProgress();
  const bass = useBass();
  const octaveUp = progress.settings.octaveUp;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b-2 border-ink bg-paper">
        <div
          className={`${gutter} flex items-center justify-between gap-4 border-b-2 border-ink font-mono text-[11px] tracking-[0.18em] uppercase sm:text-xs`}
        >
          <div className="flex min-w-0 items-center gap-2 sm:gap-5">
            <NavLink
              to="/"
              className="inline-flex min-h-11 items-center font-bold"
              aria-label="Bass Base home"
            >
              BASS<span className="text-accent">.</span>BASE
            </NavLink>
            <span className="hidden text-ink/60 sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden truncate text-ink/60 sm:inline">{bass.name}</span>
          </div>
          <div className="flex items-center gap-4 sm:gap-5">
            <label
              className="relative inline-flex min-h-11 cursor-pointer items-center gap-2"
              title="Play everything an octave higher so laptop and phone speakers can reproduce it"
            >
              <input
                type="checkbox"
                className={hiddenInput}
                aria-label="Small speakers: play an octave higher"
                checked={octaveUp}
                onChange={(e) => {
                  const checked = e.target.checked;
                  update((p) => ({ ...p, settings: { ...p.settings, octaveUp: checked } }));
                }}
              />
              <span
                aria-hidden="true"
                className="relative h-5 w-9 flex-none border-2 border-ink transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent after:absolute after:top-0.5 after:left-0.5 after:size-3 after:bg-ink after:transition-transform peer-checked:after:translate-x-4 peer-checked:after:bg-accent"
              />
              <span className="hidden sm:inline">Small speakers</span>
            </label>
            <AccountMenu />
          </div>
        </div>
        <nav
          className={`${gutter} flex [scrollbar-width:none] gap-1 overflow-x-auto sm:gap-2`}
          aria-label="Main"
        >
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `${stripLink} shrink-0 px-2 font-bold whitespace-nowrap ${
                  isActive ? 'bg-ink text-paper hover:text-paper' : ''
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className={`${gutter} mx-auto w-full max-w-7xl flex-1 py-10 sm:py-16`}>
        <Outlet />
      </main>
      <footer
        className={`${gutter} ${label} flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink text-ink/60`}
      >
        <span className="py-3">
          BASS<span className="text-accent">.</span>BASE / Learn bass
        </span>
        <NavLink to="/about" className={`${stripLink} text-ink`}>
          About &amp; credits
        </NavLink>
      </footer>
    </div>
  );
}
