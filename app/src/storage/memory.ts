// An adapter in memory, for tests.

import { sanitizeState, type State } from '../core';
import type { LoadResult, SaveResult, StateListener, StorageAdapter } from './adapter';

export class MemoryAdapter implements StorageAdapter {
  /** The saved text, or null when nothing is saved. */
  raw: string | null;
  /** Set a value to make `save` fail. */
  failSave: 'quota' | 'unavailable' | null = null;
  /** Set to true to make `load` return `unavailable`. */
  unavailable = false;
  saves = 0;
  private listeners = new Set<StateListener>();

  constructor(initial?: State | string | null) {
    if (initial === undefined || initial === null) this.raw = null;
    else this.raw = typeof initial === 'string' ? initial : JSON.stringify(initial);
  }

  async load(): Promise<LoadResult> {
    if (this.unavailable) return { status: 'unavailable' };
    if (this.raw === null) return { status: 'empty' };
    try {
      return { status: 'ok', state: sanitizeState(JSON.parse(this.raw)) };
    } catch {
      return { status: 'unreadable' };
    }
  }

  async save(state: State): Promise<SaveResult> {
    this.saves++;
    if (this.failSave) return { status: 'failed', reason: this.failSave };
    this.raw = JSON.stringify(state);
    return { status: 'ok' };
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Test helper: act as if another tab saved this state. */
  emitExternal(state: State): void {
    this.raw = JSON.stringify(state);
    for (const l of this.listeners) l(state);
  }
}
