/**
 * Security rules tests. They need the Firestore emulator (Java), so they run
 * with `pnpm test:rules` rather than `pnpm test`.
 */
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-bass-base',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});

const progress = { progress: { version: 1, lessons: {}, practice: {}, streak: { lastDay: null, count: 0 } } };

describe('users/{uid}', () => {
  it('lets a user read and write their own progress', async () => {
    const db = env.authenticatedContext('ana').firestore();
    await assertSucceeds(setDoc(doc(db, 'users/ana'), progress));
    await assertSucceeds(getDoc(doc(db, 'users/ana')));
  });

  it('keeps other users out', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'users/ana'), progress));
    const db = env.authenticatedContext('bo').firestore();
    await assertFails(getDoc(doc(db, 'users/ana')));
    await assertFails(setDoc(doc(db, 'users/ana'), progress));
  });

  it('keeps signed-out visitors out', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'users/ana')));
    await assertFails(setDoc(doc(db, 'users/ana'), progress));
  });

  it('denies everything outside users/', async () => {
    const db = env.authenticatedContext('ana').firestore();
    await assertFails(setDoc(doc(db, 'other/ana'), progress));
    await assertFails(getDoc(doc(db, 'users/ana/private/x')));
  });
});
