// The storage contract. The UI never calls a storage API itself.
// A server adapter can replace the local adapter later.

import type { State } from '../core';

export type LoadResult =
  | { status: 'ok'; state: State }
  | { status: 'empty' }
  | { status: 'unreadable' }
  | { status: 'unavailable' };

export type SaveFailReason = 'quota' | 'unavailable';

export type SaveResult = { status: 'ok' } | { status: 'failed'; reason: SaveFailReason };

/** Gets the new state when another tab or device saves. */
export type StateListener = (state: State) => void;

export interface StorageAdapter {
  load(): Promise<LoadResult>;
  save(state: State): Promise<SaveResult>;
  /** Optional. Returns a function that removes the listener. */
  subscribe?(listener: StateListener): () => void;
}
