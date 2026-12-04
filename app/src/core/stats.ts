// Calculations. Port of the legacy page `index.html`.
// The legacy functions also write to the DOM. These functions only calculate.

import { toMin } from './dates';
import { TECHS } from './techs';
import type { Mark, State, Week } from './types';

/** The planner mark of day `i`: 2 or 3 checks = done, 1 check = minimal. */
export function plannerMark(state: State, i: number): Mark {
  const c = (state.planner[i] ?? []).filter(Boolean).length;
  return c >= 2 ? 'd' : c === 1 ? 'm' : '';
}

/** The 7 day marks of a technique. The planner marks come from the planner checks. */
export function getMarks(state: State, id: string): Mark[] {
  if (id === 'planner') {
    const r: Mark[] = [];
    for (let i = 0; i < 7; i++) r.push(plannerMark(state, i));
    return r;
  }
  return state.marks[id] ?? (['', '', '', '', '', '', ''] satisfies Week<Mark>);
}

export interface TechStats {
  /** Days done. */
  d: number;
  /** Days minimal. */
  m: number;
  /** Days skipped. */
  s: number;
  /** Done and minimal days as a rounded percentage of 7 days. */
  pct: number;
}

export function stats(state: State, id: string): TechStats {
  let d = 0;
  let m = 0;
  let s = 0;
  for (const v of getMarks(state, id)) {
    if (v === 'd') d++;
    else if (v === 'm') m++;
    else if (v === 's') s++;
  }
  return { d, m, s, pct: Math.round(((d + m) / 7) * 100) };
}

/** The ids of the active techniques, in the order of `TECHS`. */
export function activeIds(state: State): string[] {
  return TECHS.filter((tc) => state.active[tc.id]).map((tc) => tc.id);
}

/** Done and minimal days of all active techniques as a rounded percentage. 0 if none is active. */
export function overallPct(state: State): number {
  const ids = activeIds(state);
  if (!ids.length) return 0;
  let tot = 0;
  for (const id of ids) {
    const s = stats(state, id);
    tot += s.d + s.m;
  }
  return Math.round((tot / (ids.length * 7)) * 100);
}

export interface TimerStats {
  /** Finished blocks on `today`. */
  blocksToday: number;
  /** Number of the last results (at most 5). */
  last: number;
  /** Number of "ok" results in the last results. */
  ok: number;
  /** True when the last 5 results have 4 or more "ok". The page then suggests a longer block. */
  suggestLonger: boolean;
  /** The suggested base length in minutes. */
  suggestedBase: number;
}

/** `today` is a `YYYY-MM-DD` date. */
export function timerStats(state: State, today: string): TimerStats {
  const last = state.timer.results.slice(-5);
  const ok = last.filter((x) => x.ok).length;
  return {
    blocksToday: state.timer.blocks[today] || 0,
    last: last.length,
    ok,
    suggestLonger: last.length === 5 && ok >= 4,
    suggestedBase: state.timer.base + 3,
  };
}

export type EstStats =
  /** No rows. */
  | { status: 'start' }
  /** Rows exist, but no row has both values above 0. */
  | { status: 'needBoth' }
  | {
      status: 'factor';
      /** The mean of actual / estimate. */
      factor: number;
      /** The number of rows with both values above 0. */
      n: number;
      /** Rounded (factor - 1) * 100. The page shows a buffer only when it is above 0. */
      bufferPct: number;
    };

export function estStats(state: State): EstStats {
  const rs = state.estimates.filter((r) => Number(r.est) > 0 && Number(r.act) > 0);
  if (!rs.length) return { status: state.estimates.length ? 'needBoth' : 'start' };
  let sum = 0;
  for (const r of rs) sum += Number(r.act) / Number(r.est);
  const factor = sum / rs.length;
  return { status: 'factor', factor, n: rs.length, bufferPct: Math.round((factor - 1) * 100) };
}

export interface SleepStats {
  /** The mean sleep score, or null if no day has a score. */
  avg: number | null;
  /** Days with a wake time within 15 minutes of the wake anchor. */
  wakeMatches: number;
  /** The wake anchor, `HH:MM`. */
  wakeAnchor: string;
}

export function sleepStats(state: State): SleepStats {
  const sc = state.sleep.filter((s) => s.score).map((s) => Number(s.score));
  const a = toMin(state.settings.wake);
  let n = 0;
  if (a !== null) {
    for (const s of state.sleep) {
      const w = toMin(s.wake);
      if (w !== null && Math.abs(w - a) <= 15) n++;
    }
  }
  return {
    avg: sc.length ? sc.reduce((x, y) => x + y, 0) / sc.length : null,
    wakeMatches: n,
    wakeAnchor: state.settings.wake,
  };
}
