import { useState } from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { Nav } from '../../src/components/Nav';
import { Notice, NOTICE_MS } from '../../src/components/Notice';
import { defaultState, type Lang, type Theme } from '../../src/core';
import { detectLang, setLang } from '../../src/i18n';
import { MemoryAdapter } from '../../src/storage';
import { createStore, StoreProvider } from '../../src/store';

function mockDarkSystem(dark: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: dark && query.includes('dark'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );
}

async function openApp(opts: { browser?: string[]; url?: string; saved?: { lang?: Lang; theme?: Theme } } = {}) {
  window.history.replaceState({}, '', opts.url ?? '/');
  const lang = detectLang(opts.browser ?? ['en']);
  await setLang(lang);
  const adapter = new MemoryAdapter(opts.saved ? { ...defaultState(), ...opts.saved } : null);
  const store = createStore(adapter, { initial: defaultState({ lang }), debounceMs: 10 });
  render(
    <StoreProvider store={store}>
      <App />
    </StoreProvider>,
  );
  await waitFor(() => expect(store.getSnapshot().ready).toBe(true));
  return { adapter, store };
}

const savedLang = (adapter: MemoryAdapter) => (JSON.parse(adapter.raw ?? '{}') as { lang?: string }).lang;
const savedTheme = (adapter: MemoryAdapter) => (JSON.parse(adapter.raw ?? '{}') as { theme?: string }).theme;

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
  mockDarkSystem(false);
});
afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  await setLang('en');
});

describe('language', () => {
  it('uses the browser language when nothing is saved', async () => {
    await openApp({ browser: ['de-DE', 'en'] });
    await waitFor(() => expect(document.documentElement.lang).toBe('de'));
    expect(screen.getByRole('navigation', { name: 'Abschnitte' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Techniken' })).toBeTruthy();
  });

  it('falls back to en for an unknown browser language', async () => {
    await openApp({ browser: ['xx-YY'] });
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByRole('link', { name: 'Techniques' })).toBeTruthy();
  });

  it('accepts ?lang=tr and saves the choice', async () => {
    const { adapter, store } = await openApp({ url: '/?lang=tr' });
    await waitFor(() => expect(document.documentElement.lang).toBe('tr'));
    expect(screen.getByRole('link', { name: 'Teknikler' })).toBeTruthy();
    await store.flush();
    expect(savedLang(adapter)).toBe('tr');
  });

  it('lets ?lang win over the saved language', async () => {
    await openApp({ url: '/?lang=de', saved: { lang: 'ru' } });
    await waitFor(() => expect(document.documentElement.lang).toBe('de'));
  });

  it('changes the language with the list and saves it', async () => {
    const { adapter, store } = await openApp();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'ru');
    await waitFor(() => expect(document.documentElement.lang).toBe('ru'));
    expect(screen.getByRole('link', { name: 'Техники' })).toBeTruthy();
    await store.flush();
    expect(savedLang(adapter)).toBe('ru');
  });

  it('formats the progress with Intl', async () => {
    await openApp();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toMatch(/^\d+$/);
    expect(document.getElementById('overallPct')?.textContent).toMatch(/%/);
  });
});

describe('theme', () => {
  it('follows a dark system theme when the theme is auto', async () => {
    mockDarkSystem(true);
    await openApp();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(screen.getByRole('button', { name: 'Light theme' })).toBeTruthy();
  });

  it('switches the theme with the button and saves it', async () => {
    mockDarkSystem(true);
    const { adapter, store } = await openApp();
    await userEvent.click(screen.getByRole('button', { name: 'Light theme' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Dark theme' })).toBeTruthy();
    await store.flush();
    expect(savedTheme(adapter)).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: 'Dark theme' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('offers dark first when the system is light', async () => {
    await openApp();
    expect(screen.getByRole('button', { name: 'Dark theme' })).toBeTruthy();
  });
});

describe('shell', () => {
  it('has a section with the legacy id for each place', async () => {
    await openApp();
    for (const id of ['howto', 'today', 'techniques', 'tools', 'review', 'past', 'sources']) {
      expect(document.getElementById(id), id).not.toBeNull();
    }
  });

  it('shows the disclaimer with bold text and no raw tags', async () => {
    await openApp();
    const box = document.querySelector('.disclaimer');
    expect(box?.querySelector('strong')).not.toBeNull();
    expect(box?.textContent).not.toContain('<');
  });

  it('shows the storage warning', async () => {
    window.history.replaceState({}, '', '/');
    const adapter = new MemoryAdapter();
    adapter.unavailable = true;
    const store = createStore(adapter);
    render(
      <StoreProvider store={store}>
        <App />
      </StoreProvider>,
    );
    const note = await screen.findByRole('status');
    await waitFor(() => expect(note.hidden).toBe(false));
    expect(note.textContent).toContain('Saving is not available');
  });
});

describe('Nav', () => {
  it('marks the section in view with aria-current', async () => {
    let callback: IntersectionObserverCallback = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          callback = cb;
        }
        observe() {}
        disconnect() {}
      },
    );
    await setLang('en');
    document.body.insertAdjacentHTML('beforeend', '<section id="tools"></section>');
    render(<Nav />);
    const target = document.getElementById('tools') as HTMLElement;
    act(() => callback([{ isIntersecting: true, target } as unknown as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(screen.getByRole('link', { name: 'Tools' }).getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('link', { name: 'Today' }).hasAttribute('aria-current')).toBe(false);
    target.remove();
  });
});

describe('Notice', () => {
  it('hides after 9 seconds', () => {
    vi.useFakeTimers();
    const onHide = vi.fn();
    render(<Notice message="Hello" onHide={onHide} />);
    expect(screen.getByRole('status').hidden).toBe(false);
    act(() => {
      vi.advanceTimersByTime(NOTICE_MS - 1);
    });
    expect(onHide).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onHide).toHaveBeenCalledTimes(1);
  });
});

describe('ConfirmDialog', () => {
  function Host({ onYes }: { onYes?: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <ConfirmDialog
          open={open}
          message="Sure?"
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            onYes?.();
            setOpen(false);
          }}
        />
      </>
    );
  }

  it('closes with Escape and returns the focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<Host />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    await user.click(trigger);
    expect(screen.getByRole('alertdialog', { name: 'Sure?' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps the focus inside with Tab', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Confirm' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Confirm' }));
  });

  it('calls onConfirm and returns the focus', async () => {
    const user = userEvent.setup();
    const onYes = vi.fn();
    render(<Host onYes={onYes} />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onYes).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(trigger);
  });
});
