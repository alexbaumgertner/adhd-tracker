// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import {
  LEGACY_IFTHEN_EN,
  MAX_TIMER_RESULTS,
  defaultState,
  sanitizeState,
  validateState,
  type StateOptions,
} from '../../src/core';
import { legacy } from '../legacy';

const NOW = new Date(2026, 11, 2, 10, 0, 0); // Wednesday 2026-12-02, local time
const FIXTURES = ['default', 'full-week', 'old-english-ifthen', 'hostile'] as const;

function fixture(name: string): unknown {
  const url = new URL(`../fixtures/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf8'));
}

function opts(): StateOptions {
  let n = 0;
  return { now: NOW, lang: 'en', uid: () => `uid-${++n}` };
}

describe('sanitizeState with fixtures', () => {
  describe.each(FIXTURES)('%s', (name) => {
    const input = fixture(`${name}.input`);
    const expected = fixture(`${name}.expected`);

    it('gives the expected JSON', () => {
      expect(sanitizeState(input, opts())).toEqual(expected);
    });

    it('gives a valid state', () => {
      expect(validateState(sanitizeState(input, opts()))).toEqual([]);
    });

    it('gives the same result as the legacy page', () => {
      expect(legacy(input, NOW).state).toEqual(expected);
    });
  });
});

describe('sanitizeState with hostile input', () => {
  const cases: [string, unknown][] = [
    ['undefined', undefined],
    ['a number', 42],
    ['a string', 'focus'],
    ['an array', [1, 2, 3]],
    ['an empty object', {}],
    ['all fields null', Object.fromEntries(Object.keys(defaultState()).map((k) => [k, null]))],
    ['all fields numbers', Object.fromEntries(Object.keys(defaultState()).map((k) => [k, 7]))],
    ['all fields strings', Object.fromEntries(Object.keys(defaultState()).map((k) => [k, '2026-12-01']))],
    ['all fields arrays', Object.fromEntries(Object.keys(defaultState()).map((k) => [k, [null, {}, 'x']]))],
  ];

  it.each(cases)('does not throw and gives a valid state for %s', (_name, input) => {
    const out = sanitizeState(input, opts());
    expect(validateState(out)).toEqual([]);
  });

  it('keeps the last 200 timer results of a huge array', () => {
    const results = Array.from({ length: 10000 }, (_, i) => ({ date: '2026-11-30', ok: i % 2 === 0 }));
    results.push({ date: '2026-12-01', ok: true });
    const out = sanitizeState({ timer: { results } }, opts());
    expect(out.timer.results).toHaveLength(MAX_TIMER_RESULTS);
    expect(out.timer.results.at(-1)).toEqual({ date: '2026-12-01', ok: true });
    expect(validateState(out)).toEqual([]);
  });

  it('keeps all items of other huge arrays, as the legacy page does', () => {
    const parking = Array.from({ length: 5000 }, (_, i) => ({ id: `p${i}`, text: 'x', done: false }));
    const out = sanitizeState({ parking }, opts());
    expect(out.parking).toHaveLength(5000);
  });

  it('drops unknown keys', () => {
    const out = sanitizeState({ hacked: true, timer: { evil: 1 } }, opts()) as unknown as Record<string, unknown>;
    expect(out.hacked).toBeUndefined();
    expect(out.timer).toEqual({ base: 15, blocks: {}, results: [] });
  });

  it('does not change Object.prototype for a "__proto__" key', () => {
    const raw: unknown = JSON.parse('{"__proto__":{"polluted":true},"timer":{"blocks":{"__proto__":{"x":1}}}}');
    sanitizeState(raw, opts());
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('does not throw for objects without a prototype', () => {
    const bad = Object.create(null) as Record<string, unknown>;
    const raw = { timer: { base: bad }, estimates: [{ est: bad, task: bad }], sleep: [{ score: bad }] };
    expect(validateState(sanitizeState(raw, opts()))).toEqual([]);
  });
});

describe('sanitizeState: known differences from the legacy page', () => {
  it('ignores a time that is an array (the legacy page throws and resets all data)', () => {
    const raw = { settings: { wake: ['06:00'] }, sleep: [{ bed: ['23:00'] }], review: { a: 'kept' } };
    const out = sanitizeState(raw, opts());
    expect(out.settings.wake).toBe('07:00');
    expect(out.sleep[0]?.bed).toBe('');
    expect(out.review.a).toBe('kept');
  });

  it('skips a null technique in past weeks (the legacy page throws and resets all data)', () => {
    const out = sanitizeState({ past: [{ start: '2026-11-02', techs: [null, { id: 'planner', name: 'P', pct: 50 }] }] }, opts());
    expect(out.past[0]?.techs).toEqual([{ id: 'planner', name: 'P', pct: 50 }]);
  });

  it('treats a number too large for JSON (Infinity) as invalid', () => {
    const raw: unknown = JSON.parse(
      '{"timer":{"blocks":{"2026-12-01":1e999}},"estimates":[{"id":"e","est":1e999,"act":5}],"past":[{"start":"2026-11-02","pct":1e999}]}',
    );
    const out = sanitizeState(raw, opts());
    expect(out.timer.blocks).toEqual({});
    expect(out.estimates[0]?.est).toBe('');
    expect(out.past[0]?.pct).toBe(0);
    expect(validateState(out)).toEqual([]);
  });
});

describe('if-then defaults', () => {
  it('keeps the legacy English texts equal to the current English translation', () => {
    expect(LEGACY_IFTHEN_EN).toEqual([en['ift.default.1'], en['ift.default.2'], en['ift.default.3']]);
  });

  it('stores null for the English default text and keeps own text', () => {
    const out = sanitizeState({ ifthen: [LEGACY_IFTHEN_EN[0], 'Own text', ''] }, opts());
    expect(out.ifthen).toEqual([null, 'Own text', '']);
  });
});

describe('defaultState', () => {
  it('starts the week on the Monday of the current day', () => {
    expect(defaultState({ now: new Date(2026, 11, 6) }).weekStart).toBe('2026-11-30');
    expect(defaultState({ now: new Date(2026, 11, 7) }).weekStart).toBe('2026-12-07');
  });

  it('uses the given language', () => {
    expect(defaultState({ lang: 'tr' }).lang).toBe('tr');
  });
});

describe('validateState', () => {
  it('reports unknown and missing keys and wrong values', () => {
    const s = { ...defaultState(), extra: 1, theme: 'neon' } as Record<string, unknown>;
    delete s.review;
    const problems = validateState(s);
    expect(problems).toContain('state.extra: unknown key');
    expect(problems).toContain('state.review: missing');
    expect(problems.some((p) => p.startsWith('state.theme:'))).toBe(true);
  });
});
