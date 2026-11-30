import { NavLink, Outlet } from 'react-router-dom';
import { useProgress } from '../progress/useProgress';
import { AccountMenu } from './AccountMenu';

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

export function Layout() {
  const { progress, update } = useProgress();
  const octaveUp = progress.settings.octaveUp;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <NavLink to="/" className="brand" aria-label="Bass Base home">
            <span className="brand__mark" aria-hidden="true">
              𝄢
            </span>
            Bass Base
          </NavLink>
          <div className="topbar__actions">
            <label
              className="switch"
              title="Play everything an octave higher so laptop and phone speakers can reproduce it"
            >
              <input
                type="checkbox"
                aria-label="Small speakers: play an octave higher"
                checked={octaveUp}
                onChange={(e) => {
                  const checked = e.target.checked;
                  update((p) => ({ ...p, settings: { ...p.settings, octaveUp: checked } }));
                }}
              />
              <span className="switch__track" aria-hidden="true" />
              <span className="switch__label">Small speakers</span>
            </label>
            <AccountMenu />
          </div>
        </div>
        <nav className="nav" aria-label="Main">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="nav__link">
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <NavLink to="/about">About &amp; credits</NavLink>
      </footer>
    </div>
  );
}
