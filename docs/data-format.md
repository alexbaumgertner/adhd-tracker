# Data format v1

The page saves all user data as one JSON object in `localStorage`. The key is `focusWeek.v1`. The data never leaves the browser.

The legacy page (`index.html`, functions `defaultState` and `sanitize`) and the new core (`app/src/core/state.ts`, functions `defaultState` and `sanitizeState`) read this format. The types are in `app/src/core/types.ts`. The validator is in `app/src/core/schema.ts`.

## Rules for reading

- The page runs every saved object through `sanitize` (legacy) or `sanitizeState` (new app) before use.
- The function starts with the default state. It copies only valid values from the saved object.
- It ignores a bad value and keeps the default value. It does not throw.
- It drops unknown keys.
- A date is a local calendar day `YYYY-MM-DD`. The check accepts overflow, for example `2026-02-31`.
- A time is `H:MM` or `HH:MM`. The check does not check the range, for example `25:99` is accepted.
- If the stored text is not valid JSON, the page uses the default state.

## Fields

| Field | Type | Default | Read rule |
|---|---|---|---|
| `v` | `1` | `1` | Always `1`. The stored value is ignored. |
| `lang` | `"en"`, `"ru"`, `"uk"`, `"tr"`, `"de"` | language of the browser, else `"en"` | Other values are ignored. |
| `theme` | `"auto"`, `"light"`, `"dark"` | `"auto"` | Other values are ignored. |
| `howOpen` | boolean | `true` | Only a boolean. |
| `weekStart` | date | Monday of the current week | Only a valid date. |
| `active` | object: technique id → boolean | `true` for the 4 starter techniques, else `false` | Only the ids of `TECHS`. Only booleans. |
| `keep` | object: technique id → boolean | `true` for all | Only the ids of `TECHS`. Only booleans. `false` means: make the technique inactive at the next week. |
| `marks` | object: technique id → 7 marks | `""` for all | A mark is `"d"` (done), `"m"` (minimal), `"s"` (skipped) or `""`. Other values give `""`. Only the first 7 items are read. |
| `planner` | 7 days × 3 booleans | all `false` | Checks: morning, midday, evening. Each value is converted to a boolean (`!!x`). |
| `settings` | `{wake, pm, pmid, pe}` | `07:00`, `07:15`, `12:45`, `21:45` | Only valid times. `wake` is the wake time anchor. `pm`, `pmid`, `pe` are the planner times. |
| `ifthen` | 3 × (string or `null`) | `[null, null, null]` | `null` means "untouched": the page shows the translated default text. A string that equals the old English default text gives `null`. |
| `timer.base` | integer 1 to 120 | `15` | A number from 1 to 120 is rounded. Other values are ignored. |
| `timer.blocks` | object: date → number above 0 | `{}` | Count of finished blocks per day. Only valid dates and numbers above 0. |
| `timer.results` | list of `{date, ok}` | `[]` | Only items with a valid date. At most 200 items: the newest are kept. |
| `parking` | list of `{id, text, done}` | `[]` | Only items with a string `text`. A missing id gets a new id. |
| `estimates` | list of `{id, task, est, act}` | `[]` | `est` and `act` are minutes: a number, or `""` for empty. 0 and text that is not a number give `""`. |
| `thoughts` | list of `{id, date, sit, auto, real}` | `[]` | An invalid date gives the current day. The texts are converted to strings. |
| `sleep` | 7 × `{bed, wake, wakings, score, notes}` | all `""` | `bed` and `wake` are valid times or `""`. `score` is `"1"` to `"5"` or `""`. |
| `review` | `{a, b, c}` | all `""` | Only strings. |
| `past` | list of `{start, end, pct, techs}` | `[]` | One item for each closed week. Only items with a valid `start`. An invalid `end` gives `start` + 6 days. `techs` is a list of `{id, name, pct}`. `name` is the technique name in the language at the time of the close. |

The technique ids are: `sleep-anchor`, `planner`, `time-estimate`, `next-step`, `distraction-delay`, `stimulus-control`, `wip-limit`, `if-then`, `reward-after`, `abc-priorities`, `visualize`, `thought-record`, `mindfulness`, `movement-break`, `bad-day`.

Lists other than `timer.results` have no size limit.

## Calculations

- A percentage is `round((done + minimal) / 7 * 100)`. Skipped days do not count.
- The `planner` technique does not use `marks.planner`. Its marks come from the planner checks: 2 or 3 checks give done, 1 check gives minimal.
- The overall percentage uses all active techniques: `round(sum of (done + minimal) / (active count * 7) * 100)`. With no active technique it is 0.

## Next week

When the user closes a week, the page:

1. Adds an item to `past` with the overall percentage and the percentage of each active technique.
2. Makes inactive each active technique with `keep: false`. Then it sets `keep` to `true` for all techniques.
3. Moves `weekStart` 7 days forward.
4. Clears `marks`, `planner`, `sleep` and `review`. All other fields stay.

## Example

```json
{
  "v": 1,
  "lang": "en",
  "theme": "auto",
  "howOpen": true,
  "weekStart": "2026-11-30",
  "active": { "sleep-anchor": true, "planner": true, "...": false },
  "keep": { "sleep-anchor": true, "planner": true, "...": true },
  "marks": { "sleep-anchor": ["d", "m", "s", "", "", "", ""], "...": [] },
  "planner": [[true, true, false], [false, false, false], "... 7 days"],
  "settings": { "wake": "07:00", "pm": "07:15", "pmid": "12:45", "pe": "21:45" },
  "ifthen": [null, "If I skip the morning, then I start at noon.", null],
  "timer": { "base": 15, "blocks": { "2026-11-30": 2 }, "results": [{ "date": "2026-11-30", "ok": true }] },
  "parking": [{ "id": "p1", "text": "Call the bank", "done": false }],
  "estimates": [{ "id": "e1", "task": "Write the report", "est": 30, "act": 45 }],
  "thoughts": [{ "id": "t1", "date": "2026-11-30", "sit": "...", "auto": "...", "real": "..." }],
  "sleep": [{ "bed": "23:00", "wake": "07:00", "wakings": "1", "score": "4", "notes": "" }, "... 7 days"],
  "review": { "a": "", "b": "", "c": "" },
  "past": [{ "start": "2026-11-23", "end": "2026-11-29", "pct": 52, "techs": [{ "id": "planner", "name": "Planner", "pct": 71 }] }]
}
```

Full examples are in `app/tests/fixtures/`.

## Changes to the format

A change to the format needs a new version and a migration. Old saved data must still load.
