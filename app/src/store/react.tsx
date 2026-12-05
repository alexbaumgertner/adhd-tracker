import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import type { State } from '../core';
import { bindPageLifecycle, type Snapshot, type Store } from './store';

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ store, children }: { store: Store; children: ReactNode }) {
  useEffect(() => {
    void store.init();
    return bindPageLifecycle(store);
  }, [store]);
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export interface AppState extends Snapshot {
  update: (change: (state: State) => State) => void;
  dismissWarning: () => void;
}

export function useAppState(): AppState {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useAppState needs a StoreProvider.');
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { ...snap, update: store.update, dismissWarning: store.dismissWarning };
}
