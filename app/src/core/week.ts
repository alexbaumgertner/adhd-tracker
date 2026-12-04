// Week actions. Port of `clearWeek` and `nextWeek` in the legacy page `index.html`.
// These functions do not change the input. They return a new state.

import { addDays } from './dates';
import { emptyMarks, emptyPlanner, emptySleep } from './state';
import { activeIds, overallPct, stats } from './stats';
import { TECHS } from './techs';
import type { State } from './types';

/** Clear the marks, the planner, the sleep log and the review. Keep all other data. */
export function clearWeek(state: State): State {
  return {
    ...state,
    marks: emptyMarks(),
    planner: emptyPlanner(),
    sleep: emptySleep(),
    review: { a: '', b: '', c: '' },
  };
}

/**
 * Close the current week and start the next one.
 * - Add a summary of the week to `past`. `techName` gives the name in the current language.
 * - Make inactive each active technique with `keep === false`. Set `keep` to true for all.
 * - Move `weekStart` 7 days forward and clear the week.
 */
export function nextWeek(state: State, techName: (id: string) => string): State {
  const ids = activeIds(state);
  const summary = {
    start: state.weekStart,
    end: addDays(state.weekStart, 6),
    pct: overallPct(state),
    techs: ids.map((id) => ({ id, name: techName(id), pct: stats(state, id).pct })),
  };
  const active = { ...state.active };
  for (const id of ids) if (state.keep[id] === false) active[id] = false;
  const keep: Record<string, boolean> = { ...state.keep };
  for (const tc of TECHS) keep[tc.id] = true;
  return clearWeek({
    ...state,
    past: [...state.past, summary],
    active,
    keep,
    weekStart: addDays(state.weekStart, 7),
  });
}
