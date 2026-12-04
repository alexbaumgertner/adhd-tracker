// The default state and `sanitizeState`. Port of `defaultState` and
// `sanitize` in the legacy page `index.html`.

import { addDays, iso, mondayOf, toMin, validISO } from './dates';
import { TECHS } from './techs';
import {
  LANGS,
  type Estimate,
  type Lang,
  type Mark,
  type ParkingItem,
  type PastWeek,
  type PlannerDay,
  type SleepDay,
  type State,
  type Thought,
  type Week,
} from './types';

export const STORAGE_KEY = 'focusWeek.v1';

/** Maximum number of saved timer results. */
export const MAX_TIMER_RESULTS = 200;

/**
 * The English default if-then texts of the legacy page.
 * Old saves stored these texts. `sanitizeState` turns them into `null`.
 * Keep these values even if the English translation changes later.
 */
export const LEGACY_IFTHEN_EN: readonly [string, string, string] = [
  'If it is 9:00 on a workday and my coffee is ready, then I open my next-step note and start the timer.',
  'If I skipped yesterday, then today I do the minimal 10-minute version and do not catch up.',
  'If I reach for video or social media, then I write it in the parking lot.',
];

export interface StateOptions {
  /** The current time. It sets the default week and the fallback date. Default: `new Date()`. */
  now?: Date;
  /** The language of a new state. The caller detects it. Default: 'en'. */
  lang?: Lang;
  /** Makes an id for an item that has no id. Default: the legacy `uid()`. */
  uid?: () => string;
}

export function legacyUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function week<T>(make: () => T): Week<T> {
  return [make(), make(), make(), make(), make(), make(), make()];
}

export function emptyMarks(): Record<string, Week<Mark>> {
  const m: Record<string, Week<Mark>> = {};
  for (const tc of TECHS) m[tc.id] = week<Mark>(() => '');
  return m;
}

export function emptyPlanner(): Week<PlannerDay> {
  return week<PlannerDay>(() => [false, false, false]);
}

export function emptySleep(): Week<SleepDay> {
  return week<SleepDay>(() => ({ bed: '', wake: '', wakings: '', score: '', notes: '' }));
}

export function defaultState(opts: StateOptions = {}): State {
  const active: Record<string, boolean> = {};
  const keep: Record<string, boolean> = {};
  for (const tc of TECHS) {
    active[tc.id] = !!tc.starter;
    keep[tc.id] = true;
  }
  return {
    v: 1,
    lang: opts.lang ?? 'en',
    theme: 'auto',
    howOpen: true,
    weekStart: mondayOf(opts.now ?? new Date()),
    active,
    keep,
    marks: emptyMarks(),
    planner: emptyPlanner(),
    settings: { wake: '07:00', pm: '07:15', pmid: '12:45', pe: '21:45' },
    ifthen: [null, null, null],
    timer: { base: 15, blocks: {}, results: [] },
    parking: [],
    estimates: [],
    thoughts: [],
    sleep: emptySleep(),
    review: { a: '', b: '', c: '' },
    past: [],
  };
}

// ---- safe conversions. For JSON input they give the same result as `+x` and `String(x)`.

type Loose = Record<string, unknown>;

/** `x[key]`, or undefined when `x` is null or undefined. */
function get(x: unknown, key: string | number): unknown {
  if (x === null || x === undefined) return undefined;
  return (x as Loose)[key];
}

function isObject(x: unknown): x is Loose {
  return typeof x === 'object' && x !== null;
}

function num(x: unknown): number {
  try {
    return Number(x);
  } catch {
    return NaN;
  }
}

function text(x: unknown): string {
  try {
    return String(x);
  } catch {
    return '';
  }
}

/** Like the legacy `+x || 0`, but a non-finite number also gives 0. */
function finiteOr0(x: unknown): number {
  const n = num(x);
  return Number.isFinite(n) ? n : 0;
}

/** Like the legacy `x === '' || x == null ? '' : +x || ''`, but a non-finite number also gives ''. */
function minutesOrEmpty(x: unknown): number | '' {
  if (x === '' || x === null || x === undefined) return '';
  const n = num(x);
  return n && Number.isFinite(n) ? n : '';
}

/**
 * Turn any input into a valid state. Bad values are ignored and the defaults stay.
 * It never throws for a value from `JSON.parse`.
 */
export function sanitizeState(raw: unknown, opts: StateOptions = {}): State {
  const s = defaultState(opts);
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Loose;
  const uid = opts.uid ?? legacyUid;
  const today = iso(opts.now ?? new Date());

  if (typeof r.lang === 'string' && (LANGS as readonly string[]).includes(r.lang)) s.lang = r.lang as Lang;
  if (r.theme === 'light' || r.theme === 'dark' || r.theme === 'auto') s.theme = r.theme;
  if (typeof r.howOpen === 'boolean') s.howOpen = r.howOpen;
  if (validISO(r.weekStart)) s.weekStart = r.weekStart;

  for (const tc of TECHS) {
    const a = get(r.active, tc.id);
    if (typeof a === 'boolean') s.active[tc.id] = a;
    const k = get(r.keep, tc.id);
    if (typeof k === 'boolean') s.keep[tc.id] = k;
    const m = get(r.marks, tc.id);
    const target = s.marks[tc.id];
    if (Array.isArray(m) && target) {
      for (let i = 0; i < 7; i++) {
        const v: unknown = m[i];
        target[i] = v === 'd' || v === 'm' || v === 's' ? v : '';
      }
    }
  }

  if (Array.isArray(r.planner)) {
    for (let i = 0; i < 7; i++) {
      const row: unknown = r.planner[i];
      const day = s.planner[i];
      if (Array.isArray(row) && day) for (let j = 0; j < 3; j++) day[j] = !!row[j];
    }
  }

  if (isObject(r.settings)) {
    for (const k of ['wake', 'pm', 'pmid', 'pe'] as const) {
      const v = r.settings[k];
      if (toMin(v) !== null) s.settings[k] = v as string;
    }
  }

  if (Array.isArray(r.ifthen)) {
    for (let k = 0; k < 3; k++) {
      const pv: unknown = r.ifthen[k];
      // null = untouched (show the translated default). Old saves stored the English default text.
      if (typeof pv === 'string' && pv !== LEGACY_IFTHEN_EN[k]) s.ifthen[k] = pv;
    }
  }

  if (isObject(r.timer)) {
    const t = r.timer;
    const b = num(t.base);
    if (b >= 1 && b <= 120) s.timer.base = Math.round(b);
    if (isObject(t.blocks)) {
      const blocks = t.blocks;
      for (const k of Object.keys(blocks)) {
        const n = num(blocks[k]);
        if (validISO(k) && n > 0 && Number.isFinite(n)) s.timer.blocks[k] = n;
      }
    }
    if (Array.isArray(t.results)) {
      s.timer.results = t.results
        .filter((x: unknown) => !!x && validISO(get(x, 'date')))
        .map((x: unknown) => ({ date: get(x, 'date') as string, ok: !!get(x, 'ok') }))
        .slice(-MAX_TIMER_RESULTS);
    }
  }

  if (Array.isArray(r.parking)) {
    s.parking = r.parking
      .filter((x: unknown) => !!x && typeof get(x, 'text') === 'string')
      .map(
        (x: unknown): ParkingItem => ({
          id: text(get(x, 'id') || uid()),
          text: get(x, 'text') as string,
          done: !!get(x, 'done'),
        }),
      );
  }

  if (Array.isArray(r.estimates)) {
    s.estimates = r.estimates.filter(isObject).map(
      (x): Estimate => ({
        id: text(x.id || uid()),
        task: text(x.task || ''),
        est: minutesOrEmpty(x.est),
        act: minutesOrEmpty(x.act),
      }),
    );
  }

  if (Array.isArray(r.thoughts)) {
    s.thoughts = r.thoughts.filter(isObject).map(
      (x): Thought => ({
        id: text(x.id || uid()),
        date: validISO(x.date) ? x.date : today,
        sit: text(x.sit || ''),
        auto: text(x.auto || ''),
        real: text(x.real || ''),
      }),
    );
  }

  if (Array.isArray(r.sleep)) {
    for (let q = 0; q < 7; q++) {
      const o: unknown = r.sleep[q];
      if (isObject(o)) {
        s.sleep[q] = {
          bed: toMin(o.bed) !== null ? (o.bed as string) : '',
          wake: toMin(o.wake) !== null ? (o.wake as string) : '',
          wakings: text(o.wakings || ''),
          score: /^[1-5]$/.test(text(o.score)) ? text(o.score) : '',
          notes: text(o.notes || ''),
        };
      }
    }
  }

  if (isObject(r.review)) {
    for (const k of ['a', 'b', 'c'] as const) {
      const v = r.review[k];
      if (typeof v === 'string') s.review[k] = v;
    }
  }

  if (Array.isArray(r.past)) {
    s.past = r.past
      .filter((x: unknown) => !!x && validISO(get(x, 'start')))
      .map((x: unknown): PastWeek => {
        const start = get(x, 'start') as string;
        const end = get(x, 'end');
        const techs = get(x, 'techs');
        return {
          start,
          end: validISO(end) ? end : addDays(start, 6),
          pct: finiteOr0(get(x, 'pct')),
          techs: Array.isArray(techs)
            ? techs
                .filter((tt: unknown) => tt !== null && tt !== undefined)
                .map((tt: unknown) => ({
                  id: text(get(tt, 'id')),
                  name: text(get(tt, 'name')),
                  pct: finiteOr0(get(tt, 'pct')),
                }))
            : [],
        };
      });
  }

  return s;
}
