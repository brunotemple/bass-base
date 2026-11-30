import { useEffect, useId, useRef, useState } from 'react';
import { preloadCloud } from '../cloud/loadCloud';
import type { SyncStatus } from '../cloud/progressSync';
import { useCloud } from '../cloud/useCloud';
import { button, stripLink } from './ui';

const STATUS_TEXT: Record<SyncStatus, string> = {
  connecting: 'Connecting…',
  saved: 'Saved to your account',
  saving: 'Saving…',
  offline: 'Offline: saved on this device, will sync when you’re back online',
  error: 'Not synced',
};

const DOT: Record<SyncStatus, string> = {
  connecting: 'bg-ink/40',
  saved: 'bg-ink',
  saving: 'bg-ink/40',
  offline: 'bg-ink/40',
  error: 'bg-accent',
};

const popover =
  'absolute top-[calc(100%+2px)] right-0 z-20 w-[min(280px,calc(100vw-40px))] border-2 border-ink bg-paper font-display text-base normal-case tracking-normal';

/** Sign in with Google to save progress to the cloud; shows sync status once signed in. */
export function AccountMenu() {
  const { state, signIn, signOut } = useCloud();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (state.kind !== 'signed-in') {
    const busy = state.kind === 'signing-in';
    return (
      <div className="relative">
        <button
          type="button"
          className={`${stripLink} font-bold disabled:opacity-50`}
          onClick={signIn}
          onPointerEnter={preloadCloud}
          onFocus={preloadCloud}
          disabled={busy}
          title="Sign in with Google to save your progress and use it on other devices"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        {state.kind === 'signed-out' && state.message && (
          <p
            className={`${popover} px-3 py-2 font-display text-sm before:mr-1.5 before:text-accent before:content-['⨯']`}
            role="alert"
          >
            {state.message}
          </p>
        )}
      </div>
    );
  }

  const initial = state.name.trim().charAt(0).toUpperCase() || '?';
  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="relative inline-grid size-11 place-items-center border-2 border-ink font-display text-base font-bold transition-colors hover:bg-ink hover:text-paper aria-expanded:bg-ink aria-expanded:text-paper"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Account: ${state.name}. ${STATUS_TEXT[state.status]}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{initial}</span>
        <span
          className={`absolute -right-1 -bottom-1 size-3 rounded-full border-2 border-paper ${DOT[state.status]}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className={`${popover} flex flex-col items-start gap-2 p-4`} id={panelId}>
          <p className="font-bold [overflow-wrap:anywhere]">Signed in as {state.name}</p>
          <p className="font-mono text-xs tracking-[0.15em] text-ink/70 uppercase" role="status">
            {STATUS_TEXT[state.status]}
          </p>
          {state.message && (
            <p className="text-sm before:mr-1.5 before:text-accent before:content-['⨯']">{state.message}</p>
          )}
          <button
            type="button"
            className={`${button.outline} mt-1`}
            onClick={() => {
              setOpen(false);
              signOut();
            }}
          >
            Sign out
          </button>
          <p className="text-sm text-ink/70">Signing out keeps your progress on this device.</p>
        </div>
      )}
    </div>
  );
}
