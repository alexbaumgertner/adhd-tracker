import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { defaultState, STORAGE_KEY, type Lang, type State } from '../../src/core';
import { CORRUPT_KEY, LocalStorageAdapter, MemoryAdapter } from '../../src/storage';
import { bindPageLifecycle, createStore, StoreProvider, useAppState } from '../../src/store';

const withLang = (lang: Lang) => (s: State): State => ({ ...s, lang });

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('LocalStorageAdapter', () => {
  it('loads and sanitizes a stored v1 blob', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, lang: 'de', theme: 'bad' }));
    const r = await new LocalStorageAdapter().load();
    expect(r.status).toBe('ok');
    if (r.status === 'ok') {
      expect(r.state.lang).toBe('de');
      expect(r.state.theme).toBe('auto');
    }
  });

  it('returns empty when nothing is saved', async () => {
    expect((await new LocalStorageAdapter().load()).status).toBe('empty');
  });

  it('copies broken JSON to the corrupt key', async () => {
    localStorage.setItem(STORAGE_KEY, '{broken');
    expect((await new LocalStorageAdapter().load()).status).toBe('unreadable');
    expect(localStorage.getItem(CORRUPT_KEY)).toBe('{broken');
  });

  it('reports quota and unavailable failures', async () => {
    const a = new LocalStorageAdapter();
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    spy.mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(await a.save(defaultState())).toEqual({ status: 'failed', reason: 'quota' });
    spy.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(await a.save(defaultState())).toEqual({ status: 'failed', reason: 'unavailable' });
  });

  it('delivers a storage event from another tab', () => {
    const a = new LocalStorageAdapter();
    const got: string[] = [];
    const off = a.subscribe((s) => got.push(s.lang));
    const fire = (key: string, newValue: string) =>
      window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
    fire(STORAGE_KEY, JSON.stringify({ v: 1, lang: 'tr' }));
    fire('other', '{}');
    fire(STORAGE_KEY, '{bad');
    off();
    fire(STORAGE_KEY, JSON.stringify({ v: 1, lang: 'ru' }));
    expect(got).toEqual(['tr']);
  });
});

describe('createStore', () => {
  it('loads the saved state', async () => {
    const store = createStore(new MemoryAdapter({ ...defaultState(), lang: 'uk' }));
    await store.init();
    expect(store.getSnapshot().state.lang).toBe('uk');
    expect(store.getSnapshot().ready).toBe(true);
  });

  it('debounces saves by 250 ms', async () => {
    const mem = new MemoryAdapter();
    const store = createStore(mem);
    await store.init();
    store.update(withLang('de'));
    store.update(withLang('en'));
    await vi.advanceTimersByTimeAsync(249);
    expect(mem.saves).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(mem.saves).toBe(1);
    expect(JSON.parse(mem.raw ?? '{}').lang).toBe('en');
  });

  it('flushes on pagehide and when the page is hidden', async () => {
    const mem = new MemoryAdapter();
    const store = createStore(mem);
    await store.init();
    const off = bindPageLifecycle(store);
    store.update(withLang('de'));
    window.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(0);
    expect(mem.saves).toBe(1);
    store.update(withLang('en'));
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(mem.saves).toBe(2);
    off();
  });

  it('sets storageWarning once and keeps the state in memory', async () => {
    const mem = new MemoryAdapter();
    mem.failSave = 'quota';
    const store = createStore(mem);
    await store.init();
    const warnings: unknown[] = [];
    let last: unknown = null;
    store.subscribe(() => {
      const w = store.getSnapshot().storageWarning;
      if (w !== last) warnings.push(w);
      last = w;
    });
    store.update(withLang('de'));
    await vi.advanceTimersByTimeAsync(250);
    store.update(withLang('en'));
    await vi.advanceTimersByTimeAsync(250);
    expect(warnings).toEqual(['quota']);
    expect(store.getSnapshot().state.lang).toBe('en');
  });

  it('warns when saved text is unreadable', async () => {
    const store = createStore(new MemoryAdapter('{bad'));
    await store.init();
    expect(store.getSnapshot().storageWarning).toBe('unreadable');
  });

  it('updates from another tab without saving again', async () => {
    const mem = new MemoryAdapter();
    const store = createStore(mem);
    await store.init();
    mem.emitExternal({ ...defaultState(), lang: 'tr' });
    await vi.advanceTimersByTimeAsync(500);
    expect(store.getSnapshot().state.lang).toBe('tr');
    expect(mem.saves).toBe(0);
  });

  it('shows a state from another tab in the hook', async () => {
    vi.useRealTimers();
    const store = createStore(new LocalStorageAdapter(), { debounceMs: 0 });
    function View() {
      const { state } = useAppState();
      return <p>lang:{state.lang}</p>;
    }
    render(
      <StoreProvider store={store}>
        <View />
      </StoreProvider>,
    );
    await act(async () => {
      await store.init();
      window.dispatchEvent(
        new StorageEvent('storage', { key: STORAGE_KEY, newValue: JSON.stringify({ v: 1, lang: 'de' }) }),
      );
    });
    expect(screen.getByText('lang:de')).toBeTruthy();
  });
});
