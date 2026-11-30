import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, CalendarDays, House, Wrench, type LucideIcon } from 'lucide-react';
import { SKILLS, lessonById, lessonsFor, type Skill } from '../lessons/curriculum';
import { useProgress } from '../progress/useProgress';
import { AccountMenu } from './AccountMenu';

const TOOLS = [
  { to: '/practice', label: 'Practice' },
  { to: '/explore', label: 'Explorer' },
  { to: '/tuner', label: 'Tuner' },
];

/** The skill the current page belongs to: a skill page or one of its lessons. */
function skillOfPath(pathname: string): Skill | null {
  const learn = pathname.match(/^\/learn\/([^/]+)/);
  if (learn) return SKILLS.find((s) => s.id === learn[1])?.id ?? null;
  const lesson = pathname.match(/^\/lesson\/([^/]+)/);
  if (lesson) return lessonById(lesson[1])?.skill ?? null;
  return null;
}

function SpeakerSwitch() {
  const { progress, update } = useProgress();
  return (
    <label
      className="switch"
      title="Play everything an octave higher so laptop and phone speakers can reproduce it"
    >
      <input
        type="checkbox"
        aria-label="Small speakers: play an octave higher"
        checked={progress.settings.octaveUp}
        onChange={(e) => {
          const checked = e.target.checked;
          update((p) => ({ ...p, settings: { ...p.settings, octaveUp: checked } }));
        }}
      />
      <span className="switch__track" aria-hidden="true" />
      <span className="switch__label">Small speakers</span>
    </label>
  );
}

function SkillLinks({ current }: { current: Skill | null }) {
  const { progress } = useProgress();
  return (
    <>
      {SKILLS.map((skill) => {
        const lessons = lessonsFor(skill.id);
        const done = lessons.filter((l) => progress.lessons[l.id]?.completed).length;
        const active = current === skill.id;
        return (
          <Link
            key={skill.id}
            to={`/learn/${skill.id}`}
            className={`rail__link${active ? ' is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
            data-skill={skill.id}
          >
            <span className="tape-swatch" aria-hidden="true" />
            {skill.name}
            <span className="rail__count" aria-label={`${done} of ${lessons.length} lessons done`}>
              {done}/{lessons.length}
            </span>
          </Link>
        );
      })}
    </>
  );
}

type Sheet = 'learn' | 'tools' | null;

/** Phone navigation: four destinations, two of which open a short list above the bar. */
function TabBar({ current }: { current: Skill | null }) {
  const { pathname } = useLocation();
  // A sheet belongs to the page it was opened on, so navigating closes it.
  const [opened, setOpened] = useState<{ sheet: Sheet; path: string }>({ sheet: null, path: pathname });
  const sheet = opened.path === pathname ? opened.sheet : null;
  const setSheet = (next: Sheet | ((s: Sheet) => Sheet)) =>
    setOpened({ sheet: typeof next === 'function' ? next(sheet) : next, path: pathname });
  const sheetId = useId();
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sheet) return;
    const close = () => setOpened((o) => ({ ...o, sheet: null }));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onPointer = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [sheet]);

  const inTools = TOOLS.some((t) => pathname.startsWith(t.to));
  const tab = (Icon: LucideIcon, label: string) => (
    <>
      <Icon aria-hidden="true" size={22} strokeWidth={2} />
      <span>{label}</span>
    </>
  );
  const toggle = (which: Exclude<Sheet, null>, active: boolean) => (
    <button
      type="button"
      className={`tabbar__item${active ? ' is-active' : ''}`}
      data-skill={which === 'learn' && current ? current : undefined}
      aria-expanded={sheet === which}
      aria-controls={sheetId}
      onClick={() => setSheet((s) => (s === which ? null : which))}
    >
      {tab(which === 'learn' ? BookOpen : Wrench, which === 'learn' ? 'Learn' : 'Tools')}
    </button>
  );

  return (
    <nav className="tabbar" aria-label="Main" ref={barRef}>
      {sheet && (
        <div className="tabbar__sheet" id={sheetId}>
          {sheet === 'learn' ? (
            <SkillLinks current={current} />
          ) : (
            <>
              {TOOLS.map((t) => (
                <NavLink
                  key={t.to}
                  to={t.to}
                  className={({ isActive }) => `rail__link${isActive ? ' is-active' : ''}`}
                >
                  {t.label}
                </NavLink>
              ))}
              <div className="tabbar__setting">
                <SpeakerSwitch />
              </div>
            </>
          )}
        </div>
      )}
      <div className="tabbar__items">
        <NavLink to="/" end className={({ isActive }) => `tabbar__item${isActive ? ' is-active' : ''}`}>
          {tab(House, 'Today')}
        </NavLink>
        <NavLink to="/calendar" className={({ isActive }) => `tabbar__item${isActive ? ' is-active' : ''}`}>
          {tab(CalendarDays, 'Calendar')}
        </NavLink>
        {toggle('learn', current !== null)}
        {toggle('tools', inTools)}
      </div>
    </nav>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const current = skillOfPath(pathname);
  const railLink = ({ isActive }: { isActive: boolean }) => `rail__link${isActive ? ' is-active' : ''}`;

  return (
    <div className="app">
      <header className="rail">
        <Link to="/" className="brand" aria-label="Bass Base home">
          <span className="brand__mark" aria-hidden="true" />
          Bass Base
        </Link>
        <nav className="rail__nav" aria-label="Main">
          <NavLink to="/" end className={railLink}>
            Today
          </NavLink>
          <NavLink to="/calendar" className={railLink}>
            Calendar
          </NavLink>
          <p className="rail__group">Skills</p>
          <SkillLinks current={current} />
          <p className="rail__group">Tools</p>
          {TOOLS.map((t) => (
            <NavLink key={t.to} to={t.to} className={railLink}>
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div className="rail__foot">
          <SpeakerSwitch />
          <AccountMenu />
        </div>
      </header>
      <div className="app__body">
        <main className="main">
          <Outlet />
        </main>
        <footer className="footer">
          <NavLink to="/about">About &amp; credits</NavLink>
        </footer>
      </div>
      <TabBar current={current} />
    </div>
  );
}
