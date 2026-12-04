// The app store: one state object, debounced saves, and a warning field.

import { defaultState, type State } from '../core';
import type { StorageAdapter } from '../storage';

export type StorageWarning = 'quota' | 'unavailable' | 'unreadable' | null;

export interface Snapshot {
  state: State;
  /** Set once when storage fails. The app keeps working in memory. */
  storageWarning: StorageWarning;
  /** True after the first load ends. */
  ready: boolean;
}

export interface StoreOptions {
  /** Delay of a save after a change, in ms. Default: 250. */
  debounceMs?: number;
  /** The state to use when nothing is saved. */
  initial?: State;
}

export interface Store {
  getSnapshot(): Snapshot;
  subscribe(listener: () => void): () => void;
  /** Load the saved state and start to listen for other tabs. */
  init(): Promise<void>;
  update(change: (state: State) => State): void;
  /** Save the pending change now. */
  flush(): Promise<void>;
  dismissWarning(): void;
  destroy(): void;
}

export const SAVE_DEBOUNCE_MS = 250;

export function createStore(adapter: StorageAdapter, opts: StoreOptions = {}): Store {
  const delay = opts.debounceMs ?? SAVE_DEBOUNCE_MS;
  let snap: Snapshot = { state: opts.initial ?? defaultState(), storageWarning: null, ready: false };
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let dirty = false;
  let queue: Promise<void> = Promise.resolve();
  let unsubscribe: (() => void) | null = null;
  let started = false;
  let destroyed = false;

  function set(next: Partial<Snapshot>): void {
    snap = { ...snap, ...next };
    for (const l of [...listeners]) l();
  }

  function warn(w: Exclude<StorageWarning, null>): void {
    if (snap.storageWarning === null) set({ storageWarning: w });
  }

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function flush(): Promise<void> {
    clearTimer();
    if (!dirty) return queue;
    dirty = false;
    const state = snap.state;
    queue = queue.then(async () => {
      const result = await adapter.save(state);
      if (result.status === 'failed') warn(result.reason);
    });
    return queue;
  }

  return {
    getSnapshot: () => snap,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async init() {
      if (started || destroyed) return;
      started = true;
      const result = await adapter.load();
      if (destroyed) return;
      if (result.status === 'ok') {
        // A change before the load ends wins over the saved state.
        set(dirty ? { ready: true } : { state: result.state, ready: true });
      } else if (result.status === 'empty') {
        set({ ready: true });
      } else {
        set({ ready: true, storageWarning: result.status });
      }
      if (adapter.subscribe) {
        unsubscribe = adapter.subscribe((state) => {
          // Another tab saved. Its state is newer. Do not save it again.
          clearTimer();
          dirty = false;
          set({ state });
        });
      }
    },

    update(change) {
      const next = change(snap.state);
      if (next === snap.state) return;
      dirty = true;
      set({ state: next });
      clearTimer();
      timer = setTimeout(() => {
        timer = null;
        void flush();
      }, delay);
    },

    flush,

    dismissWarning() {
      if (snap.storageWarning !== null) set({ storageWarning: null });
    },

    destroy() {
      destroyed = true;
      clearTimer();
      unsubscribe?.();
      unsubscribe = null;
      listeners.clear();
    },
  };
}

/** Flush on `pagehide` and when the page becomes hidden. Returns a cleanup function. */
export function bindPageLifecycle(store: Store): () => void {
  const onHide = () => {
    void store.flush();
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') onHide();
  };
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.removeEventListener('pagehide', onHide);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
