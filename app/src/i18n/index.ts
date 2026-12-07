import en from './en.json';

export const LANGS = ['en', 'ru', 'uk', 'tr', 'de'] as const;
export type Lang = (typeof LANGS)[number];
export type Value = string | string[];
export type Dict = Record<string, Value>;
export type Vars = Record<string, string | number | null | undefined>;

// English is always loaded. It is the fallback. Other languages load on demand.
const loaders: Record<Exclude<Lang, 'en'>, () => Promise<{ default: Dict }>> = {
  ru: () => import('./ru.json'),
  uk: () => import('./uk.json'),
  tr: () => import('./tr.json'),
  de: () => import('./de.json'),
};

const dicts: Partial<Record<Lang, Dict>> = { en: en as Dict };
let current: Lang = 'en';

export function isLang(value: string): value is Lang {
  return (LANGS as readonly string[]).includes(value);
}

export function detectLang(languages?: readonly string[]): Lang {
  const list =
    languages ??
    (typeof navigator === 'undefined'
      ? []
      : navigator.languages?.length
        ? navigator.languages
        : [navigator.language || 'en']);
  for (const item of list) {
    const prefix = String(item).toLowerCase().split('-')[0] ?? '';
    if (isLang(prefix)) return prefix;
  }
  return 'en';
}

// Only the newest `setLang` call may change the language. A slow older load must not win.
let latestRequest = 0;

export async function setLang(lang: Lang): Promise<void> {
  const request = ++latestRequest;
  if (!dicts[lang] && lang !== 'en') {
    try {
      dicts[lang] = (await loaders[lang]()).default;
    } catch {
      return; // Keep the current language when the file does not load.
    }
  }
  if (request !== latestRequest) return;
  current = lang;
}

export function getLang(): Lang {
  return current;
}

export function t(key: string, vars?: Vars): string | string[] {
  let value: Value | undefined = dicts[current]?.[key];
  if (value == null) value = dicts.en?.[key];
  if (value == null) return key;
  const sub = (text: string): string =>
    vars
      ? text.replace(/\{(\w+)\}/g, (match, name: string) => {
          const v = vars[name];
          return v != null ? String(v) : match;
        })
      : text;
  return Array.isArray(value) ? value.map(sub) : sub(value);
}
