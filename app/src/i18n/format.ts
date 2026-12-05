// Format numbers and dates with `Intl`. Fall back to `en` when a locale fails.

import { addDays, parseISO } from '../core';
import { getLang, t } from './index';

function make<T>(create: (locale: string) => T): T {
  try {
    return create(getLang());
  } catch {
    return create('en');
  }
}

export function fmtNum(n: number): string {
  return make((locale) => new Intl.NumberFormat(locale).format(n));
}

export function pctText(n: number): string {
  return t('fmt.pct', { n: fmtNum(n) }) as string;
}

export function fmtShort(iso: string): string {
  return make((locale) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(parseISO(iso)));
}

/** The range of a week, for example "1 Jun – 7 Jun 2026". */
export function weekRange(weekStart: string): string {
  const end = addDays(weekStart, 6);
  return `${fmtShort(weekStart)} – ${fmtShort(end)} ${parseISO(end).getFullYear()}`;
}
