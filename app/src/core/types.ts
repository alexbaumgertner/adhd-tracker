// Types of the saved data of the key `focusWeek.v1` (format v1).
// See `docs/data-format.md`.

export const LANGS = ['en', 'ru', 'uk', 'tr', 'de'] as const;
export type Lang = (typeof LANGS)[number];

export const THEMES = ['auto', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** A day mark: done, minimal, skipped, or empty (no mark). */
export type Mark = 'd' | 'm' | 's' | '';

/** Seven items, one for each day from Monday to Sunday. */
export type Week<T> = [T, T, T, T, T, T, T];

/** The three planner checks of one day: morning, midday, evening. */
export type PlannerDay = [boolean, boolean, boolean];

export interface Settings {
  /** Wake time anchor, `HH:MM`. */
  wake: string;
  /** Planner time, morning. */
  pm: string;
  /** Planner time, midday. */
  pmid: string;
  /** Planner time, evening. */
  pe: string;
}

/** `null` means "untouched": the page shows the translated default text. */
export type IfThen = [string | null, string | null, string | null];

export interface TimerResult {
  date: string;
  ok: boolean;
}

export interface Timer {
  /** Base length of a focus block in minutes, 1 to 120. */
  base: number;
  /** Count of finished blocks per date (`YYYY-MM-DD`). */
  blocks: Record<string, number>;
  /** At most 200 items, the oldest first. */
  results: TimerResult[];
}

export interface ParkingItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Estimate {
  id: string;
  task: string;
  /** Estimated minutes, or '' when empty. */
  est: number | '';
  /** Actual minutes, or '' when empty. */
  act: number | '';
}

export interface Thought {
  id: string;
  date: string;
  sit: string;
  auto: string;
  real: string;
}

export interface SleepDay {
  /** `HH:MM` or ''. */
  bed: string;
  /** `HH:MM` or ''. */
  wake: string;
  wakings: string;
  /** '1' to '5' or ''. */
  score: string;
  notes: string;
}

export interface Review {
  a: string;
  b: string;
  c: string;
}

export interface PastTech {
  id: string;
  name: string;
  pct: number;
}

export interface PastWeek {
  start: string;
  end: string;
  pct: number;
  techs: PastTech[];
}

export interface State {
  v: 1;
  lang: Lang;
  theme: Theme;
  howOpen: boolean;
  /** Monday of the current week, `YYYY-MM-DD`. */
  weekStart: string;
  active: Record<string, boolean>;
  keep: Record<string, boolean>;
  marks: Record<string, Week<Mark>>;
  planner: Week<PlannerDay>;
  settings: Settings;
  ifthen: IfThen;
  timer: Timer;
  parking: ParkingItem[];
  estimates: Estimate[];
  thoughts: Thought[];
  sleep: Week<SleepDay>;
  review: Review;
  past: PastWeek[];
}
