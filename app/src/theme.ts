import { useEffect, useState } from 'react';
import type { Theme } from './core';

const QUERY = '(prefers-color-scheme: dark)';

function systemDark(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches;
  } catch {
    return false;
  }
}

/** True when the system theme is dark. It follows changes. */
export function useSystemDark(): boolean {
  const [dark, setDark] = useState(systemDark);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(QUERY);
    const onChange = () => setDark(mq.matches);
    onChange();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return dark;
}

export function isDark(theme: Theme, system: boolean): boolean {
  return theme === 'auto' ? system : theme === 'dark';
}

/** Set `data-theme` on `<html>`. The theme `auto` removes it. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
  else root.removeAttribute('data-theme');
}
