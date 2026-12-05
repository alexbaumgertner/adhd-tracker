// The adapter for the browser. This is the only file that calls the browser
// storage API. Every access is in try/catch.

import { sanitizeState, STORAGE_KEY, type State } from '../core';
import type { LoadResult, SaveResult, StateListener, StorageAdapter } from './adapter';

export const CORRUPT_KEY = STORAGE_KEY + '.corrupt';

function getStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isQuotaError(e: unknown): boolean {
  // Do not use `instanceof`: a DOMException can come from another realm.
  if (typeof e !== 'object' || e === null) return false;
  const { name, code } = e as { name?: unknown; code?: unknown };
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014;
}

/** Parse saved text. Returns null if it is not valid JSON or not an object. */
function parse(raw: string): State | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    return sanitizeState(data);
  } catch {
    return null;
  }
}

export class LocalStorageAdapter implements StorageAdapter {
  async load(): Promise<LoadResult> {
    const store = getStore();
    if (!store) return { status: 'unavailable' };
    let raw: string | null;
    try {
      raw = store.getItem(STORAGE_KEY);
    } catch {
      return { status: 'unavailable' };
    }
    if (raw === null) return { status: 'empty' };
    const state = parse(raw);
    if (state) return { status: 'ok', state };
    // Keep the raw text before a save replaces it.
    try {
      store.setItem(CORRUPT_KEY, raw);
    } catch {
      // The copy failed. The load result is still `unreadable`.
    }
    return { status: 'unreadable' };
  }

  async save(state: State): Promise<SaveResult> {
    const store = getStore();
    if (!store) return { status: 'failed', reason: 'unavailable' };
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(state));
      return { status: 'ok' };
    } catch (e) {
      return { status: 'failed', reason: isQuotaError(e) ? 'quota' : 'unavailable' };
    }
  }

  subscribe(listener: StateListener): () => void {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.newValue === null) return;
      const state = parse(e.newValue);
      if (state) listener(state);
    };
    try {
      window.addEventListener('storage', onStorage);
    } catch {
      return () => {};
    }
    return () => {
      try {
        window.removeEventListener('storage', onStorage);
      } catch {
        // Nothing to remove.
      }
    };
  }
}
