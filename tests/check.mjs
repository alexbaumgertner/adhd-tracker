// Static checks for index.html. No dependencies. Run: npm test
//
// What this script checks:
//   1. The translation block: same languages, same keys, same types,
//      same placeholders, no empty or untranslated texts.
//   2. Every translation key that the page uses exists.
//   3. The page scripts have valid syntax.
//   4. The page makes no network requests and loads no external resources.
//   5. The privacy rules (no employer, no medicine names or doses).
//   6. The size limit.
// It does not test the layout. Check the layout in a browser.

import { readFileSync, statSync } from 'node:fs';
import vm from 'node:vm';

const FILE = new URL('../index.html', import.meta.url);
const LANGS = ['en', 'ru', 'uk', 'tr', 'de'];
const MAX_BYTES = 400 * 1024;
const MIN_KEYS = 50;
// Keys whose text may stay the same as English (names, symbols).
const SAME_AS_EN_OK = new Set([]);

const html = readFileSync(FILE, 'utf8');
const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);
const short = (items, max = 8) =>
  items.slice(0, max).join(', ') + (items.length > max ? ` (+${items.length - max} more)` : '');

// ---------------------------------------------------------------- scripts
const scripts = [];
let i18nText = null;
for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  const attrs = match[1];
  const body = match[2];
  if (/\bsrc\s*=/i.test(attrs)) {
    fail('External script found (<script src>). The page must be self-contained.');
  } else if (/type\s*=\s*["']application\/json["']/i.test(attrs)) {
    if (/\bid\s*=\s*["']i18n-data["']/i.test(attrs)) i18nText = body;
  } else {
    scripts.push(body);
  }
}

scripts.forEach((code, index) => {
  try {
    new vm.Script(code, { filename: `index.html (script ${index + 1})` });
  } catch (error) {
    fail(`Syntax error in script ${index + 1}: ${error.message}`);
  }
});

// ----------------------------------------------------------- translations
let data = null;
if (i18nText === null) {
  fail('Translation block not found: <script type="application/json" id="i18n-data">.');
} else {
  try {
    data = JSON.parse(i18nText);
  } catch (error) {
    fail(`Translation block is not valid JSON: ${error.message}`);
  }
}

const placeholders = (text) =>
  [...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',');

let keyCount = 0;
if (data) {
  const languages = Object.keys(data).sort();
  if (languages.join(',') !== [...LANGS].sort().join(',')) {
    fail(`Languages must be exactly ${LANGS.join(', ')}. Found: ${languages.join(', ')}.`);
  }

  const en = data.en;
  if (!en || typeof en !== 'object') {
    fail('The "en" translations are missing.');
  } else {
    keyCount = Object.keys(en).length;
    if (keyCount < MIN_KEYS) fail(`Only ${keyCount} English keys. Expected at least ${MIN_KEYS}.`);

    const parts = (value) => (Array.isArray(value) ? value : [value]);

    for (const lang of LANGS) {
      const dict = data[lang];
      if (!dict) continue;
      for (const [key, value] of Object.entries(dict)) {
        for (const part of parts(value)) {
          if (typeof part !== 'string') fail(`[${lang}] ${key}: a value is not a string.`);
          else if (part.trim() === '') fail(`[${lang}] ${key}: empty text.`);
        }
      }
    }

    for (const lang of LANGS.filter((l) => l !== 'en')) {
      const dict = data[lang];
      if (!dict) continue;

      const missing = Object.keys(en).filter((k) => !(k in dict));
      const extra = Object.keys(dict).filter((k) => !(k in en));
      if (missing.length) fail(`[${lang}] missing ${missing.length} keys: ${short(missing)}.`);
      if (extra.length) fail(`[${lang}] ${extra.length} keys not in "en": ${short(extra)}.`);

      const untranslated = [];
      for (const key of Object.keys(en)) {
        if (!(key in dict)) continue;
        const a = en[key];
        const b = dict[key];
        if (Array.isArray(a) !== Array.isArray(b)) {
          fail(`[${lang}] ${key}: type differs from "en" (string or array).`);
          continue;
        }
        if (Array.isArray(a) && a.length !== b.length) {
          fail(`[${lang}] ${key}: array length ${b.length}, expected ${a.length}.`);
          continue;
        }
        const as = parts(a);
        const bs = parts(b);
        as.forEach((text, index) => {
          const other = bs[index];
          if (typeof text !== 'string' || typeof other !== 'string') return;
          if (placeholders(text) !== placeholders(other)) {
            fail(
              `[${lang}] ${key}: placeholders differ. en: {${placeholders(text)}}, ${lang}: {${placeholders(other)}}.`,
            );
          }
          const isLong = text.length >= 25 && /\s/.test(text);
          if (isLong && text === other && !SAME_AS_EN_OK.has(key)) untranslated.push(key);
        });
      }
      if (untranslated.length) {
        fail(`[${lang}] ${untranslated.length} texts look untranslated: ${short(untranslated)}.`);
      }
    }

    // Keys that the page uses must exist.
    const used = new Map();
    const use = (key, where) => {
      if (!used.has(key)) used.set(key, where);
    };
    for (const m of html.matchAll(/data-i18n(?:-html|-attr-[a-z-]+)?\s*=\s*["']([^"']+)["']/g)) {
      use(m[1], 'data-i18n attribute');
    }
    // Only literal keys can be checked. Skip a key that is a prefix, for example
    // t('tech.' + id + '.name'): the page builds the full key at run time.
    for (const code of scripts) {
      for (const m of code.matchAll(/(?<![\w$])t\(\s*(['"`])([A-Za-z0-9_.\-]+)\1\s*([^\s])?/g)) {
        if (m[3] === '+' || m[2].endsWith('.')) continue;
        use(m[2], 't() call');
      }
    }
    const unknown = [...used.keys()].filter((k) => !(k in en));
    if (unknown.length) fail(`${unknown.length} keys used by the page do not exist: ${short(unknown)}.`);
  }
}

// ----------------------------------------------------- network and privacy
const code = scripts.join('\n');
const noNetwork = [
  [/\bfetch\s*\(/, 'fetch()'],
  [/XMLHttpRequest/, 'XMLHttpRequest'],
  [/sendBeacon/, 'navigator.sendBeacon'],
  [/new\s+WebSocket\b/, 'WebSocket'],
  [/new\s+EventSource\b/, 'EventSource'],
  [/\bimportScripts\b/, 'importScripts'],
  [/(?<![\w$.])import\s*\(/, 'dynamic import()'],
];
for (const [pattern, name] of noNetwork) {
  if (pattern.test(code)) fail(`The page must not make network requests, but the script uses ${name}.`);
}
if (/(?<![\w$.])(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(code)) {
  fail('Do not use alert(), confirm() or prompt(). Use an in-page dialog. Give your own helper another name.');
}

const external = [
  [/<(?:img|iframe|source|video|audio|embed)\b[^>]*\bsrc\s*=\s*["']\s*(?:https?:)?\/\//i, 'an external src'],
  [/<link\b[^>]*\bhref\s*=\s*["']\s*(?:https?:)?\/\//i, 'an external <link>'],
  [/url\(\s*["']?\s*(?:https?:)?\/\//i, 'an external url() in CSS'],
  [/@import\b/i, '@import in CSS'],
];
for (const [pattern, name] of external) {
  if (pattern.test(html)) fail(`The page must be self-contained, but it has ${name}.`);
}

const banned = [
  [/\bEPAM\b/i, 'employer name'],
  [/atomox|atomoks|атомоксет/i, 'medicine name'],
  [/\bAtex\b/i, 'medicine brand name'],
  [/(?<![\p{L}\d])\d+(?:[.,]\d+)?\s?(?:mg|мг)(?![\p{L}])/iu, 'medicine dose'],
];
for (const [pattern, name] of banned) {
  const found = html.match(pattern);
  if (found) fail(`Privacy rule: found a ${name}: "${found[0]}".`);
}

// ------------------------------------------------------------------- shell
if (!/<html\b[^>]*\blang\s*=/i.test(html)) fail('The <html> element needs a lang attribute.');
if (!/<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*width\s*=\s*device-width/i.test(html)) {
  fail('Missing <meta name="viewport" content="width=device-width, ...">.');
}
if (/text-transform\s*:\s*uppercase/i.test(html)) {
  warn('text-transform: uppercase found. It breaks Turkish "i" and "I" when the lang attribute is wrong.');
}

const size = statSync(FILE).size;
if (size > MAX_BYTES) fail(`index.html is ${Math.round(size / 1024)} KB. The limit is ${MAX_BYTES / 1024} KB.`);

// ------------------------------------------------------------------ result
for (const message of warnings) console.warn(`warning: ${message}`);
if (errors.length) {
  console.error(`\n${errors.length} problem(s) in index.html:\n`);
  for (const message of errors) console.error(`  - ${message}`);
  console.error('');
  process.exit(1);
}
console.log(
  `OK: ${LANGS.length} languages, ${keyCount} keys each, ${scripts.length} script(s), ${Math.round(size / 1024)} KB.`,
);
