import { defineConfig } from 'vitest/config';

// Firestore security rules tests, run inside `firebase emulators:exec` by `pnpm test:rules`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['rules/**/*.test.ts'],
    testTimeout: 20_000,
  },
});
