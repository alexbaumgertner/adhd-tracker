import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { HowTo } from './components/HowTo';
import { Nav } from './components/Nav';
import { Notice } from './components/Notice';
import { Sources } from './components/Sources';
import { overallPct, type Lang, type Theme } from './core';
import { getLang, isLang, setLang, t } from './i18n';
import { useAppState, type StorageWarning } from './store';
import { applyTheme, isDark, useSystemDark } from './theme';

// Empty places for the sections that come later. The ids match the legacy page.
const PLACEHOLDERS = ['today', 'techniques', 'tools', 'review', 'past'] as const;

function langFromUrl(): Lang | null {
  try {
    const q = (new URLSearchParams(window.location.search).get('lang') ?? '').toLowerCase().split('-')[0] ?? '';
    return isLang(q) ? q : null;
  } catch {
    return null;
  }
}

function warningText(w: StorageWarning): string | null {
  if (w === null) return null;
  return t(w === 'unreadable' ? 'warn.unreadable' : 'warn.storage') as string;
}

export function App() {
  const { state, ready, storageWarning, update, dismissWarning } = useAppState();
  const systemDark = useSystemDark();
  // The language that the page shows. It changes after the language file loads.
  const [shown, setShown] = useState<Lang>(getLang());

  // `?lang=xx` wins over the saved language. Run once, after the saved state loads.
  useEffect(() => {
    if (!ready) return;
    const fromUrl = langFromUrl();
    if (fromUrl) update((s) => (s.lang === fromUrl ? s : { ...s, lang: fromUrl }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    let cancelled = false;
    void setLang(state.lang).then(() => {
      if (cancelled) return;
      document.documentElement.lang = getLang();
      setShown(getLang());
    });
    return () => {
      cancelled = true;
    };
  }, [state.lang]);

  useEffect(() => {
    applyTheme(state.theme);
  }, [state.theme]);

  const onLang = useCallback((lang: Lang) => update((s) => (s.lang === lang ? s : { ...s, lang })), [update]);
  const onTheme = useCallback((theme: Theme) => update((s) => (s.theme === theme ? s : { ...s, theme })), [update]);
  const onHow = useCallback(
    (howOpen: boolean) => update((s) => (s.howOpen === howOpen ? s : { ...s, howOpen })),
    [update],
  );

  return (
    <>
      <Header
        lang={shown}
        dark={isDark(state.theme, systemDark)}
        weekStart={state.weekStart}
        pct={overallPct(state)}
        onLang={onLang}
        onTheme={onTheme}
      />
      <Nav />
      <main className="wrap">
        <HowTo open={state.howOpen} onToggle={onHow} />
        {PLACEHOLDERS.map((id) => (
          <section key={id} id={id}>
            <h2>{t(`nav.${id}`)}</h2>
          </section>
        ))}
        <Sources />
      </main>
      <footer className="wrap muted small">{t('footer.text')}</footer>
      <Notice message={warningText(storageWarning)} onHide={dismissWarning} />
    </>
  );
}
