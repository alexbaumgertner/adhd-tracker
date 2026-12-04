import { describe, expect, it } from 'vitest';
import de from './de.json';
import en from './en.json';
import ru from './ru.json';
import tr from './tr.json';
import uk from './uk.json';
import { detectLang, getLang, LANGS, setLang, t } from './index';

type Value = string | string[];
const all: Record<string, Record<string, Value>> = { en, ru, uk, tr, de };
const MIN_KEYS = 50;
// Keys whose text may stay the same as English (names, symbols).
const SAME_AS_EN_OK = new Set<string>([]);

const parts = (value: Value): unknown[] => (Array.isArray(value) ? value : [value]);
const placeholders = (text: string): string =>
  [...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',');

describe('translation files', () => {
  it('has exactly the supported languages', () => {
    expect(Object.keys(all).sort()).toEqual([...LANGS].sort());
  });

  it('has enough English keys', () => {
    expect(Object.keys(en).length).toBeGreaterThanOrEqual(MIN_KEYS);
  });

  describe.each(LANGS)('%s', (lang) => {
    const dict = all[lang] ?? {};

    it('has no empty or non-string text', () => {
      for (const [key, value] of Object.entries(dict)) {
        for (const part of parts(value)) {
          expect(typeof part, `[${lang}] ${key}: a value is not a string`).toBe('string');
          expect((part as string).trim(), `[${lang}] ${key}: empty text`).not.toBe('');
        }
      }
    });

    if (lang === 'en') return;

    it('has the same keys as en', () => {
      const keys = Object.keys(dict).sort();
      const enKeys = Object.keys(en).sort();
      expect(
        enKeys.filter((k) => !(k in dict)),
        `[${lang}] missing keys`,
      ).toEqual([]);
      expect(
        keys.filter((k) => !(k in en)),
        `[${lang}] keys not in en`,
      ).toEqual([]);
    });

    it('has the same type, array length and placeholders as en', () => {
      for (const [key, a] of Object.entries(en as Record<string, Value>)) {
        const b = dict[key];
        if (b === undefined) continue;
        expect(Array.isArray(b), `[${lang}] ${key}: type differs from en`).toBe(Array.isArray(a));
        if (Array.isArray(a) && Array.isArray(b)) {
          expect(b.length, `[${lang}] ${key}: array length differs from en`).toBe(a.length);
        }
        const as = parts(a);
        const bs = parts(b);
        as.forEach((text, index) => {
          const other = bs[index];
          if (typeof text !== 'string' || typeof other !== 'string') return;
          expect(placeholders(other), `[${lang}] ${key}: placeholders differ from en`).toBe(
            placeholders(text),
          );
        });
      }
    });

    it('has no untranslated long text', () => {
      const untranslated: string[] = [];
      for (const [key, a] of Object.entries(en as Record<string, Value>)) {
        const b = dict[key];
        if (b === undefined || SAME_AS_EN_OK.has(key)) continue;
        const bs = parts(b);
        parts(a).forEach((text, index) => {
          if (typeof text !== 'string') return;
          if (text.length >= 25 && /\s/.test(text) && text === bs[index]) untranslated.push(key);
        });
      }
      expect(untranslated, `[${lang}] texts look untranslated`).toEqual([]);
    });
  });
});

describe('t()', () => {
  it('returns the key when the text is missing', async () => {
    await setLang('en');
    expect(t('no.such.key')).toBe('no.such.key');
  });

  it('replaces placeholders and keeps unknown ones', async () => {
    await setLang('en');
    expect(t('fmt.pct', { n: 5 })).toBe(String(en['fmt.pct' as keyof typeof en]).replace('{n}', '5'));
    expect(t('fmt.pct', {})).toBe(en['fmt.pct' as keyof typeof en]);
  });

  it('loads another language on demand', async () => {
    await setLang('de');
    expect(getLang()).toBe('de');
    expect(t('app.subtitle')).toBe(de['app.subtitle']);
    await setLang('en');
  });

  it('supports array texts', async () => {
    await setLang('en');
    const key = Object.keys(en).find((k) => Array.isArray(en[k as keyof typeof en]));
    if (key) expect(Array.isArray(t(key))).toBe(true);
  });
});

describe('detectLang()', () => {
  it('picks the first supported language', () => {
    expect(detectLang(['fr-FR', 'de-AT', 'ru'])).toBe('de');
    expect(detectLang(['fr'])).toBe('en');
  });
});
