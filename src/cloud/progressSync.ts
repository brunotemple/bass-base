/**
 * Keeps local progress and the signed-in user's cloud copy in step.
 *
 * Local progress (localStorage) stays the source the app reads, so everything
 * works offline. This class only decides when to merge and when to write; the
 * Firestore calls are injected, so it is tested with fakes.
 *
 * The rule that prevents data loss: a write replaces the whole cloud document,
 * so we only write after the server has shown us its current copy and we have
 * merged it in. Snapshots served from the offline cache don't count.
 */
import type { Progress } from '../progress/progress';
import {
  mergeIntoLocal,
  mergeSynced,
  parseRemote,
  sameSynced,
  toSynced,
  type SyncedProgress,
} from '../progress/sync';

export interface RemoteSnapshot {
  /** Document data, or undefined if it doesn't exist yet. */
  data: unknown;
  fromCache: boolean;
  hasPendingWrites: boolean;
}

export type SyncStatus = 'connecting' | 'saved' | 'saving' | 'offline' | 'error';

export interface ProgressSyncOptions {
  write: (progress: SyncedProgress) => Promise<void>;
  getLocal: () => Progress;
  /** Apply a change to local progress (the React state updater). */
  updateLocal: (change: (current: Progress) => Progress) => void;
  onStatus: (status: SyncStatus, message?: string) => void;
  debounceMs?: number;
}

export const NEWER_VERSION_MESSAGE =
  'Your cloud progress was saved by a newer version of Bass Base. Reload the page to update.';
export const WRITE_FAILED_MESSAGE = 'Couldn’t save to your account. Progress is still saved on this device.';

export class ProgressSync {
  private readonly options: ProgressSyncOptions;
  /** Last server-confirmed cloud copy; undefined until the server has answered. */
  private remote: SyncedProgress | null | undefined = undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stopped = false;

  constructor(options: ProgressSyncOptions) {
    this.options = options;
    options.onStatus('connecting');
  }

  /** Feed every cloud snapshot here, including metadata-only changes. */
  handleSnapshot(snapshot: RemoteSnapshot): void {
    if (this.stopped) return;
    if (snapshot.fromCache) {
      this.options.onStatus(snapshot.hasPendingWrites ? 'saving' : 'offline');
      return;
    }
    const parsed = parseRemote(snapshot.data);
    if (parsed.kind === 'newer') {
      this.stop();
      this.options.onStatus('error', NEWER_VERSION_MESSAGE);
      return;
    }
    const remote = parsed.kind === 'ok' ? parsed.progress : null;
    this.remote = remote;
    const local = toSynced(this.options.getLocal());
    const merged = remote ? mergeSynced(local, remote) : local;
    if (remote && !sameSynced(merged, local)) {
      this.options.updateLocal((current) => mergeIntoLocal(current, remote));
    }
    if (!remote || !sameSynced(merged, remote)) this.schedule();
    this.options.onStatus(snapshot.hasPendingWrites || this.timer !== undefined ? 'saving' : 'saved');
  }

  /** Call after every local progress change. */
  handleLocalChange(progress: Progress): void {
    if (this.stopped || this.remote === undefined) return;
    if (this.remote && sameSynced(toSynced(progress), this.remote)) return;
    this.schedule();
    this.options.onStatus('saving');
  }

  /** Write any pending change now (before sign-out or when the page is hidden). */
  flush(): void {
    if (this.timer === undefined) return;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.writeNow();
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private schedule(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.writeNow();
    }, this.options.debounceMs ?? 1500);
  }

  private writeNow(): void {
    if (this.stopped) return;
    // Merge once more: local state may have changed since the last snapshot.
    const local = toSynced(this.options.getLocal());
    const next = this.remote ? mergeSynced(local, this.remote) : local;
    if (this.remote && sameSynced(next, this.remote)) return;
    this.remote = next;
    this.options.write(next).catch(() => {
      if (!this.stopped) this.options.onStatus('error', WRITE_FAILED_MESSAGE);
    });
  }
}
