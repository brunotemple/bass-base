import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyProgress, recordLesson, recordPractice, type Progress } from '../progress/progress';
import { toSynced, type SyncedProgress } from '../progress/sync';
import { NEWER_VERSION_MESSAGE, ProgressSync, WRITE_FAILED_MESSAGE, type SyncStatus } from './progressSync';

const now = new Date('2026-11-28T12:00:00');

function setup(initial: Progress = emptyProgress(), write = vi.fn(async (_p: SyncedProgress) => {})) {
  let local = initial;
  const statuses: { status: SyncStatus; message?: string }[] = [];
  const sync = new ProgressSync({
    write,
    getLocal: () => local,
    updateLocal: (change) => {
      local = change(local);
    },
    onStatus: (status, message) => statuses.push({ status, message }),
    debounceMs: 100,
  });
  return {
    sync,
    write,
    statuses,
    get local() {
      return local;
    },
    setLocal(next: Progress) {
      local = next;
      sync.handleLocalChange(next);
    },
  };
}

const server = (data: unknown, hasPendingWrites = false) => ({ data, fromCache: false, hasPendingWrites });
const cached = (data: unknown, hasPendingWrites = false) => ({ data, fromCache: true, hasPendingWrites });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('ProgressSync', () => {
  it('uploads local progress when the account has none yet', async () => {
    const local = recordLesson(emptyProgress(), 'reading-1', 1, true, now);
    const t = setup(local);
    t.sync.handleSnapshot(server(undefined));
    await vi.advanceTimersByTimeAsync(100);
    expect(t.write).toHaveBeenCalledTimes(1);
    expect(t.write).toHaveBeenCalledWith(toSynced(local));
  });

  it('merges cloud progress in, and writes back only what the cloud is missing', async () => {
    const remote = toSynced(recordLesson(emptyProgress(), 'ear-1', 1, true, now));
    const t = setup(recordLesson(emptyProgress(), 'reading-1', 1, true, now));
    t.sync.handleSnapshot(server({ progress: remote }));
    expect(Object.keys(t.local.lessons).sort()).toEqual(['ear-1', 'reading-1']);
    await vi.advanceTimersByTimeAsync(100);
    expect(t.write).toHaveBeenCalledTimes(1);
    expect(Object.keys(t.write.mock.calls[0][0].lessons).sort()).toEqual(['ear-1', 'reading-1']);
  });

  it('does not write when the cloud already has everything', async () => {
    const local = recordLesson(emptyProgress(), 'reading-1', 1, true, now);
    const t = setup(local);
    t.sync.handleSnapshot(server({ progress: toSynced(local) }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(t.write).not.toHaveBeenCalled();
    expect(t.statuses.at(-1)?.status).toBe('saved');
  });

  it('never writes before the server has answered, so it cannot overwrite unseen progress', async () => {
    const t = setup();
    t.sync.handleSnapshot(cached(undefined));
    t.setLocal(recordPractice(t.local, 'interval:2', true, now));
    await vi.advanceTimersByTimeAsync(1000);
    expect(t.write).not.toHaveBeenCalled();
    expect(t.statuses.at(-1)?.status).toBe('offline');
  });

  it('debounces local changes into one write', async () => {
    const t = setup();
    t.sync.handleSnapshot(server({ progress: toSynced(emptyProgress()) }));
    t.setLocal(recordPractice(t.local, 'interval:2', true, now));
    t.setLocal(recordPractice(t.local, 'interval:2', false, now));
    t.setLocal(recordPractice(t.local, 'interval:2', true, now));
    expect(t.statuses.at(-1)?.status).toBe('saving');
    await vi.advanceTimersByTimeAsync(100);
    expect(t.write).toHaveBeenCalledTimes(1);
    expect(t.write.mock.calls[0][0].practice['interval:2']).toEqual({ correct: 2, total: 3 });
  });

  it('ignores the echo of its own write', async () => {
    const t = setup();
    t.sync.handleSnapshot(server({ progress: toSynced(emptyProgress()) }));
    t.setLocal(recordPractice(t.local, 'interval:2', true, now));
    await vi.advanceTimersByTimeAsync(100);
    t.sync.handleSnapshot(cached({ progress: t.write.mock.calls[0][0] }, true));
    t.sync.handleSnapshot(server({ progress: t.write.mock.calls[0][0] }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(t.write).toHaveBeenCalledTimes(1);
    expect(t.statuses.at(-1)?.status).toBe('saved');
  });

  it('flush writes a pending change immediately', () => {
    const t = setup();
    t.sync.handleSnapshot(server({ progress: toSynced(emptyProgress()) }));
    t.setLocal(recordPractice(t.local, 'interval:2', true, now));
    t.sync.flush();
    expect(t.write).toHaveBeenCalledTimes(1);
  });

  it('stops syncing when the cloud copy is from a newer app', async () => {
    const t = setup(recordLesson(emptyProgress(), 'reading-1', 1, true, now));
    t.sync.handleSnapshot(server({ progress: { version: 2 } }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(t.write).not.toHaveBeenCalled();
    expect(t.statuses.at(-1)).toEqual({ status: 'error', message: NEWER_VERSION_MESSAGE });
  });

  it('reports a failed write', async () => {
    const write = vi.fn(async () => {
      throw new Error('permission-denied');
    });
    const t = setup(recordLesson(emptyProgress(), 'reading-1', 1, true, now), write);
    t.sync.handleSnapshot(server(undefined));
    await vi.advanceTimersByTimeAsync(100);
    expect(t.statuses.at(-1)).toEqual({ status: 'error', message: WRITE_FAILED_MESSAGE });
  });
});
