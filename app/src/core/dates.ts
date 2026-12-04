// Date helpers. Port of the legacy page `index.html`.
// A date is a local calendar day in the form `YYYY-MM-DD`.

function pad(n: number): string {
  return (n < 10 ? '0' : '') + n;
}

/** Format a Date as a local `YYYY-MM-DD` string. */
export function iso(d: Date): string {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

/** Parse `YYYY-MM-DD` as a local date. Overflow rolls over, as in `new Date(y, m, d)`. */
export function parseISO(s: string): Date {
  const p = String(s).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

/** Add `n` days to a `YYYY-MM-DD` date. */
export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

/** The Monday of the week of `d`, as `YYYY-MM-DD`. */
export function mondayOf(d: Date): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - wd);
  return iso(x);
}

/**
 * True for a string in the form `YYYY-MM-DD` that gives a date.
 * Like the legacy page, it accepts overflow such as `2026-02-30`.
 */
export function validISO(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseISO(s).getTime());
}

/**
 * Minutes after midnight for `H:MM` or `HH:MM`. Null for other values.
 * Like the legacy page, it does not check the range (`99:99` gives 6039).
 */
export function toMin(v: unknown): number | null {
  if (typeof v !== 'string' || !/^\d{1,2}:\d{2}$/.test(v)) return null;
  const p = v.split(':');
  return Number(p[0]) * 60 + Number(p[1]);
}
