// Test helper: run the legacy state code of `index.html` in a Node `vm` context.
// The tests compare the new core with it. Only the pure parts are loaded.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const html = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');

function cut(from: string, to: string): string {
  const i = html.indexOf(from);
  const j = html.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error(`legacy code not found: ${from}`);
  return html.slice(i, j);
}

const i18nMatch = html.match(/<script type="application\/json" id="i18n-data">([\s\S]*?)<\/script>/);
const enDict: unknown = JSON.parse(i18nMatch?.[1] ?? '{}').en;

const code = [
  "var LANGS=['en','ru','uk','tr','de'];",
  'function detectLang(){return "en"}',
  'var uidCount=0;function uid(){uidCount++;return "uid-"+uidCount}',
  cut('var TECHS=[', 'var TECH_BY_ID'),
  cut('function pad(n)', 'function fmtShort'),
  cut('function toMin(v)', 'function uid()'),
  cut('function emptyMarks()', 'function load()'),
  cut('function plannerMark(i)', 'var GLY='),
].join('\n');

export interface LegacyStats {
  overall: number;
  per: Record<string, { d: number; m: number; s: number; pct: number }>;
  planner: string[];
}

export interface LegacyResult {
  state: unknown;
  stats: LegacyStats;
}

/** Run the legacy `sanitize` with a fixed current time. Ids are `uid-1`, `uid-2`, and so on. */
export function legacy(input: unknown, now: Date): LegacyResult {
  const t = now.getTime();
  class FixedDate extends Date {
    constructor(...args: unknown[]) {
      if (args.length) super(...(args as [number]));
      else super(t);
    }
    static override now(): number {
      return t;
    }
  }
  const ctx: Record<string, unknown> = {
    Date: FixedDate,
    I18N: { en: enDict },
    INPUT: JSON.parse(JSON.stringify(input)),
  };
  vm.createContext(ctx);
  vm.runInContext(
    code +
      `\nstate=sanitize(INPUT);
      var per={};TECHS.forEach(function(tc){per[tc.id]=stats(tc.id)});
      var pl=[];for(var i=0;i<7;i++)pl.push(plannerMark(i));
      this.OUT=JSON.stringify({state:state,stats:{overall:overallPct(),per:per,planner:pl}});`,
    ctx,
  );
  return JSON.parse(ctx.OUT as string) as LegacyResult;
}
