import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useProgress } from '../progress/useProgress';
import { loadCloud, loadedCloud } from './loadCloud';
import { ProgressSync, type SyncStatus } from './progressSync';
import {
  CloudContext,
  rememberSignedIn,
  signInErrorMessage,
  wasSignedIn,
  type CloudContextValue,
  type CloudState,
} from './useCloud';

type CloudUser = import('./firebase').CloudUser;

const CONNECTION_FAILED = 'Couldn’t reach your saved progress. It is still saved on this device.';

export function CloudProvider({ children }: { children: ReactNode }) {
  const { progress, update } = useProgress();
  const progressRef = useRef(progress);
  const syncRef = useRef<ProgressSync | null>(null);
  const [watching, setWatching] = useState(wasSignedIn);
  const [authKnown, setAuthKnown] = useState(false);
  const [user, setUser] = useState<CloudUser | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [signedOutMessage, setSignedOutMessage] = useState<string>();
  const [sync, setSync] = useState<{ status: SyncStatus; message?: string }>({ status: 'connecting' });

  useEffect(() => {
    progressRef.current = progress;
    syncRef.current?.handleLocalChange(progress);
  }, [progress]);

  // Follow the auth state once someone has asked to sign in (now or before).
  useEffect(() => {
    if (!watching) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    loadCloud().then(
      (cloud) => {
        if (cancelled) return;
        unsubscribe = cloud.watchUser((next) => {
          setAuthKnown(true);
          setUser(next);
          rememberSignedIn(next !== null);
        });
      },
      () => {
        if (cancelled) return;
        setAuthKnown(true);
        setSignedOutMessage('Couldn’t load sign-in. Check your connection and try again.');
      },
    );
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [watching]);

  // Sync while signed in.
  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    const engine = new ProgressSync({
      write: (next) => loadCloud().then((cloud) => cloud.writeProgress(uid, next)),
      getLocal: () => progressRef.current,
      updateLocal: update,
      onStatus: (status, message) => setSync({ status, message }),
    });
    syncRef.current = engine;
    loadCloud().then((cloud) => {
      if (cancelled) return;
      unsubscribe = cloud.watchProgress(
        uid,
        (snapshot) => engine.handleSnapshot(snapshot),
        () => setSync({ status: 'error', message: CONNECTION_FAILED }),
      );
    });
    const onHide = () => {
      if (document.visibilityState === 'hidden') engine.flush();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onHide);
      engine.flush();
      engine.stop();
      unsubscribe?.();
      if (syncRef.current === engine) syncRef.current = null;
    };
  }, [uid, update]);

  const signIn = useCallback(() => {
    setSignedOutMessage(undefined);
    setSigningIn(true);
    setWatching(true);
    // If the SDK itself didn't load, the learner is almost certainly offline.
    const fail = (error: unknown) => {
      const loaded = loadedCloud();
      setSignedOutMessage(
        signInErrorMessage(loaded ? loaded.errorCode(error) : 'auth/network-request-failed'),
      );
    };
    const done = () => setSigningIn(false);
    // Call signInWithPopup synchronously when the SDK is ready, so the popup
    // isn't treated as unrequested.
    const cloud = loadedCloud();
    if (cloud) {
      cloud.signInWithGoogle().catch(fail).finally(done);
    } else {
      loadCloud()
        .then((module) => module.signInWithGoogle())
        .catch(fail)
        .finally(done);
    }
  }, []);

  const signOut = useCallback(() => {
    syncRef.current?.flush();
    rememberSignedIn(false);
    loadCloud()
      .then((cloud) => cloud.signOut())
      .catch(() => setSync({ status: 'error', message: 'Couldn’t sign out. Please try again.' }));
  }, []);

  const state: CloudState = useMemo(() => {
    if (user) return { kind: 'signed-in', name: user.name, status: sync.status, message: sync.message };
    if (signingIn || (watching && !authKnown)) return { kind: 'signing-in' };
    return { kind: 'signed-out', message: signedOutMessage };
  }, [user, sync, signingIn, watching, authKnown, signedOutMessage]);

  const value: CloudContextValue = useMemo(() => ({ state, signIn, signOut }), [state, signIn, signOut]);
  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>;
}
