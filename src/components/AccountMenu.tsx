import { useEffect, useId, useRef, useState } from 'react';
import { preloadCloud } from '../cloud/loadCloud';
import type { SyncStatus } from '../cloud/progressSync';
import { useCloud } from '../cloud/useCloud';

const STATUS_TEXT: Record<SyncStatus, string> = {
  connecting: 'Connecting…',
  saved: 'Saved to your account',
  saving: 'Saving…',
  offline: 'Offline: saved on this device, will sync when you’re back online',
  error: 'Not synced',
};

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
      <div className="account">
        <button
          type="button"
          className="button button--ghost account__signin"
          onClick={signIn}
          onPointerEnter={preloadCloud}
          onFocus={preloadCloud}
          disabled={busy}
          title="Sign in with Google to save your progress and use it on other devices"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        {state.kind === 'signed-out' && state.message && (
          <p className="account__notice" role="alert">
            {state.message}
          </p>
        )}
      </div>
    );
  }

  const initial = state.name.trim().charAt(0).toUpperCase() || '?';
  return (
    <div className="account" ref={rootRef}>
      <button
        type="button"
        className="account__avatar"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Account: ${state.name}. ${STATUS_TEXT[state.status]}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{initial}</span>
        <span className={`account__dot account__dot--${state.status}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="account__panel" id={panelId}>
          <p className="account__name">Signed in as {state.name}</p>
          <p className="account__status" role="status">
            {STATUS_TEXT[state.status]}
          </p>
          {state.message && <p className="account__message">{state.message}</p>}
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
          >
            Sign out
          </button>
          <p className="account__hint">Signing out keeps your progress on this device.</p>
        </div>
      )}
    </div>
  );
}
