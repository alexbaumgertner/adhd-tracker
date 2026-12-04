// Strict validator for a sanitized state of format v1.
// `sanitizeState` repairs any input. This validator only checks a result.
// It accepts no unknown keys and no missing keys.

import { toMin, validISO } from './dates';
import { TECH_IDS } from './techs';
import { LANGS, THEMES, type State } from './types';

type Check = (value: unknown, path: string, out: string[]) => void;

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

const str: Check = (x, p, out) => {
  if (typeof x !== 'string') out.push(`${p}: expected a string`);
};
const bool: Check = (x, p, out) => {
  if (typeof x !== 'boolean') out.push(`${p}: expected a boolean`);
};
const finite: Check = (x, p, out) => {
  if (typeof x !== 'number' || !Number.isFinite(x)) out.push(`${p}: expected a finite number`);
};
const date: Check = (x, p, out) => {
  if (!validISO(x)) out.push(`${p}: expected a date YYYY-MM-DD`);
};
const time: Check = (x, p, out) => {
  if (toMin(x) === null) out.push(`${p}: expected a time HH:MM`);
};
const oneOf =
  (values: readonly unknown[]): Check =>
  (x, p, out) => {
    if (!values.includes(x)) out.push(`${p}: expected one of ${JSON.stringify(values)}`);
  };
const optTime: Check = (x, p, out) => {
  if (x !== '') time(x, p, out);
};
const strOrNull: Check = (x, p, out) => {
  if (x !== null) str(x, p, out);
};
const numOrEmpty: Check = (x, p, out) => {
  if (x !== '') finite(x, p, out);
};

const obj =
  (shape: Record<string, Check>): Check =>
  (x, p, out) => {
    if (!isObj(x)) {
      out.push(`${p}: expected an object`);
      return;
    }
    for (const key of Object.keys(x)) {
      if (!Object.hasOwn(shape, key)) out.push(`${p}.${key}: unknown key`);
    }
    for (const [key, check] of Object.entries(shape)) {
      if (!Object.hasOwn(x, key)) out.push(`${p}.${key}: missing`);
      else check(x[key], `${p}.${key}`, out);
    }
  };
const tuple =
  (length: number, item: Check): Check =>
  (x, p, out) => {
    if (!Array.isArray(x) || x.length !== length) {
      out.push(`${p}: expected an array of length ${length}`);
      return;
    }
    x.forEach((v, i) => item(v, `${p}[${i}]`, out));
  };
const list =
  (item: Check, max = Infinity): Check =>
  (x, p, out) => {
    if (!Array.isArray(x)) {
      out.push(`${p}: expected an array`);
      return;
    }
    if (x.length > max) out.push(`${p}: more than ${max} items`);
    x.forEach((v, i) => item(v, `${p}[${i}]`, out));
  };
const perTech = (item: Check): Check =>
  obj(Object.fromEntries(TECH_IDS.map((id) => [id, item])));
const record =
  (keyCheck: Check, item: Check): Check =>
  (x, p, out) => {
    if (!isObj(x)) {
      out.push(`${p}: expected an object`);
      return;
    }
    for (const [key, v] of Object.entries(x)) {
      keyCheck(key, `${p} key "${key}"`, out);
      item(v, `${p}.${key}`, out);
    }
  };

const positive: Check = (x, p, out) => {
  finite(x, p, out);
  if (typeof x === 'number' && !(x > 0)) out.push(`${p}: expected a number above 0`);
};
const base: Check = (x, p, out) => {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < 1 || x > 120) {
    out.push(`${p}: expected an integer from 1 to 120`);
  }
};

const MARK = oneOf(['d', 'm', 's', '']);

const stateCheck = obj({
  v: oneOf([1]),
  lang: oneOf(LANGS),
  theme: oneOf(THEMES),
  howOpen: bool,
  weekStart: date,
  active: perTech(bool),
  keep: perTech(bool),
  marks: perTech(tuple(7, MARK)),
  planner: tuple(7, tuple(3, bool)),
  settings: obj({ wake: time, pm: time, pmid: time, pe: time }),
  ifthen: tuple(3, strOrNull),
  timer: obj({
    base,
    blocks: record(date, positive),
    results: list(obj({ date, ok: bool }), 200),
  }),
  parking: list(obj({ id: str, text: str, done: bool })),
  estimates: list(obj({ id: str, task: str, est: numOrEmpty, act: numOrEmpty })),
  thoughts: list(obj({ id: str, date, sit: str, auto: str, real: str })),
  sleep: tuple(
    7,
    obj({ bed: optTime, wake: optTime, wakings: str, score: oneOf(['', '1', '2', '3', '4', '5']), notes: str }),
  ),
  review: obj({ a: str, b: str, c: str }),
  past: list(
    obj({ start: date, end: date, pct: finite, techs: list(obj({ id: str, name: str, pct: finite })) }),
  ),
});

/** Return a list of problems. An empty list means that `x` is a valid state. */
export function validateState(x: unknown): string[] {
  const out: string[] = [];
  stateCheck(x, 'state', out);
  return out;
}

export function isState(x: unknown): x is State {
  return validateState(x).length === 0;
}
