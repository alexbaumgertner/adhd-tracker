// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  TECHS,
  clearWeek,
  defaultState,
  estStats,
  nextWeek,
  overallPct,
  plannerMark,
  sanitizeState,
  sleepStats,
  stats,
  timerStats,
  validateState,
  type State,
} from '../../src/core';
import { legacy } from '../legacy';

const NOW = new Date(2026, 11, 2, 10, 0, 0);
const input: unknown = JSON.parse(
  readFileSync(fileURLToPath(new URL('../fixtures/full-week.input.json', import.meta.url)), 'utf8'),
);
const full = (): State => sanitizeState(input, { now: NOW });

describe('stats', () => {
  it('counts done and minimal in the percentage, and not skipped', () => {
    const s = full();
    expect(stats(s, 'sleep-anchor')).toEqual({ d: 3, m: 1, s: 1, pct: 57 });
    expect(stats(s, 'time-estimate')).toEqual({ d: 1, m: 2, s: 2, pct: 43 });
    expect(stats(s, 'next-step')).toEqual({ d: 7, m: 0, s: 0, pct: 100 });
    expect(stats(s, 'distraction-delay')).toEqual({ d: 0, m: 0, s: 3, pct: 0 });
  });

  it('counts 2 or more planner checks as done and 1 check as minimal', () => {
    const s = full();
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => plannerMark(s, i))).toEqual(['d', 'd', 'm', '', 'd', 'm', '']);
    expect(stats(s, 'planner')).toEqual({ d: 3, m: 2, s: 0, pct: 71 });
  });

  it('ignores marks.planner and uses the planner checks', () => {
    const s = full();
    s.marks.planner = ['s', 's', 's', 's', 's', 's', 's'];
    expect(stats(s, 'planner').s).toBe(0);
  });

  it('gives the overall percentage of the active techniques', () => {
    expect(overallPct(full())).toBe(52);
    const none = defaultState();
    for (const tc of TECHS) none.active[tc.id] = false;
    expect(overallPct(none)).toBe(0);
  });

  it('gives the same numbers as the legacy page', () => {
    const s = full();
    const old = legacy(input, NOW).stats;
    expect(overallPct(s)).toBe(old.overall);
    for (const tc of TECHS) expect(stats(s, tc.id)).toEqual(old.per[tc.id]);
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => plannerMark(s, i))).toEqual(old.planner);
  });
});

describe('timerStats', () => {
  it('counts blocks of the day and the last 5 results', () => {
    expect(timerStats(full(), '2026-11-26')).toEqual({
      blocksToday: 4,
      last: 5,
      ok: 4,
      suggestLonger: true,
      suggestedBase: 23,
    });
    expect(timerStats(full(), '2026-11-25').blocksToday).toBe(0);
  });

  it('does not suggest a longer block with fewer than 5 results', () => {
    const s = full();
    s.timer.results = Array.from({ length: 4 }, () => ({ date: '2026-11-26', ok: true }));
    expect(timerStats(s, '2026-11-26')).toMatchObject({ last: 4, ok: 4, suggestLonger: false });
  });
});

describe('estStats', () => {
  it('gives the mean factor of rows with both values', () => {
    expect(estStats(full())).toEqual({ status: 'factor', factor: 1.75, n: 2, bufferPct: 75 });
  });

  it('gives "start" with no rows and "needBoth" with incomplete rows', () => {
    const s = defaultState();
    expect(estStats(s)).toEqual({ status: 'start' });
    s.estimates = [{ id: 'a', task: 'x', est: 10, act: '' }];
    expect(estStats(s)).toEqual({ status: 'needBoth' });
  });
});

describe('sleepStats', () => {
  it('gives the mean score and the wake matches within 15 minutes', () => {
    expect(sleepStats(full())).toEqual({ avg: 3.5, wakeMatches: 3, wakeAnchor: '06:30' });
  });

  it('gives null as the mean with no scores', () => {
    expect(sleepStats(defaultState()).avg).toBeNull();
  });
});

describe('clearWeek', () => {
  it('clears marks, planner, sleep and review and keeps the rest', () => {
    const s = full();
    const before = JSON.stringify(s);
    const out = clearWeek(s);
    const empty = defaultState();
    expect(out.marks).toEqual(empty.marks);
    expect(out.planner).toEqual(empty.planner);
    expect(out.sleep).toEqual(empty.sleep);
    expect(out.review).toEqual(empty.review);
    expect(out.timer).toEqual(s.timer);
    expect(out.parking).toEqual(s.parking);
    expect(out.weekStart).toBe(s.weekStart);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('nextWeek', () => {
  it('adds the week to past, applies keep, moves the week and clears it', () => {
    const s = full();
    const before = JSON.stringify(s);
    const out = nextWeek(s, (id) => `name:${id}`);
    expect(out.past).toHaveLength(2);
    expect(out.past[1]).toEqual({
      start: '2026-11-23',
      end: '2026-11-29',
      pct: 52,
      techs: [
        { id: 'sleep-anchor', name: 'name:sleep-anchor', pct: 57 },
        { id: 'planner', name: 'name:planner', pct: 71 },
        { id: 'time-estimate', name: 'name:time-estimate', pct: 43 },
        { id: 'next-step', name: 'name:next-step', pct: 100 },
        { id: 'distraction-delay', name: 'name:distraction-delay', pct: 0 },
        { id: 'if-then', name: 'name:if-then', pct: 43 },
      ],
    });
    expect(out.active['time-estimate']).toBe(false);
    expect(out.active['sleep-anchor']).toBe(true);
    expect(Object.values(out.keep).every((v) => v === true)).toBe(true);
    expect(out.weekStart).toBe('2026-11-30');
    expect(out.marks).toEqual(defaultState().marks);
    expect(out.planner).toEqual(defaultState().planner);
    expect(out.review).toEqual({ a: '', b: '', c: '' });
    expect(out.timer).toEqual(s.timer);
    expect(validateState(out)).toEqual([]);
    expect(JSON.stringify(s)).toBe(before);
  });
});
