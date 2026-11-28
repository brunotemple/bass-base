import { createContext, useContext } from 'react';
import type { SyncStatus } from './progressSync';

export type CloudState =
  | { kind: 'signed-out'; message?: string }
  | { kind: 'signing-in' }
  | { kind: 'signed-in'; name: string; status: SyncStatus; message?: string };

export interface CloudContextValue {
  state: CloudState;
  signIn: () => void;
  signOut: () => void;
}

export const CloudContext = createContext<CloudContextValue | null>(null);

export function useCloud(): CloudContextValue {
  const value = useContext(CloudContext);
  if (!value) throw new Error('useCloud must be used inside CloudProvider');
  return value;
}

/** Set while someone is signed in, so the SDK loads at startup only for them. */
export const SIGNED_IN_KEY = 'bass-base:cloud:signed-in';

export function rememberSignedIn(signedIn: boolean): void {
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN_KEY, '1');
    else localStorage.removeItem(SIGNED_IN_KEY);
  } catch {
    // Without storage the SDK just loads on the next sign-in click.
  }
}

export function wasSignedIn(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_KEY) === '1';
  } catch {
    return false;
  }
}

/** What to tell the learner when Google sign-in fails; undefined means say nothing. */
export function signInErrorMessage(code: string): string | undefined {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return undefined;
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'Sign-in isn’t enabled on this address. Use bass-base.web.app.';
    case 'auth/network-request-failed':
      return 'You seem to be offline. Your progress is saved on this device; sign in when you’re back online.';
    default:
      return 'Sign-in didn’t work. Please try again.';
  }
}
