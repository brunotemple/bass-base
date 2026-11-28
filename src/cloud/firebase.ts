/**
 * Firebase Auth and Firestore. Import this module only with `loadCloud()`, so
 * the SDK downloads only for people who sign in.
 *
 * The web config below is public by design: it identifies the project, and
 * access is enforced by `firestore.rules` (each user reads and writes only
 * `users/{their uid}`).
 */
import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { SyncedProgress } from '../progress/sync';
import type { RemoteSnapshot } from './progressSync';

const app = initializeApp({
  apiKey: 'AIzaSyDTxNn5ofm3XVQxZoUPZwAHSPIcEPbFicg',
  authDomain: 'bass-base.firebaseapp.com',
  projectId: 'bass-base',
  storageBucket: 'bass-base.firebasestorage.app',
  messagingSenderId: '363464946687',
  appId: '1:363464946687:web:11478fc9ec909fe1d26dca',
});

const auth = getAuth(app);
// Memory cache only: local progress already lives in localStorage, and
// ProgressSync never trusts cached snapshots anyway.
const db = getFirestore(app);

// `VITE_FIREBASE_EMULATORS=true pnpm dev` talks to local emulators instead of
// the real project (see README, "Cloud save").
if (import.meta.env.VITE_FIREBASE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export interface CloudUser {
  uid: string;
  name: string;
}

export function watchUser(callback: (user: CloudUser | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback(user ? { uid: user.uid, name: user.displayName || user.email || 'your account' } : null);
  });
}

export async function signInWithGoogle(): Promise<void> {
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

function progressDoc(uid: string) {
  return doc(db, 'users', uid);
}

export function watchProgress(
  uid: string,
  onChange: (snapshot: RemoteSnapshot) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    progressDoc(uid),
    { includeMetadataChanges: true },
    (snap) =>
      onChange({
        data: snap.data(),
        fromCache: snap.metadata.fromCache,
        hasPendingWrites: snap.metadata.hasPendingWrites,
      }),
    onError,
  );
}

export async function writeProgress(uid: string, progress: SyncedProgress): Promise<void> {
  await setDoc(progressDoc(uid), { progress, updatedAt: serverTimestamp() });
}

/** Firebase error code, e.g. "auth/popup-closed-by-user". */
export function errorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
}
