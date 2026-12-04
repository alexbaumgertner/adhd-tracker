// The technique table. Port of `TECHS` in the legacy page `index.html`.
// The texts of each technique live in the i18n files under `tech.<id>.*`.

export type TechCategory = 'sleep' | 'time' | 'start' | 'attn' | 'motiv' | 'think' | 'body';
export type Evidence = 'strong' | 'moderate' | 'limited';
export type ToolLink = 'tool-estimate' | 'tool-timer' | 'tool-thought';

export interface Tech {
  readonly id: string;
  readonly cat: TechCategory;
  readonly ev: Evidence;
  /** Active in a new state. */
  readonly starter?: true;
  /** The id of the tool section that belongs to the technique. */
  readonly link?: ToolLink;
}

export const TECHS: readonly Tech[] = [
  { id: 'sleep-anchor', cat: 'sleep', ev: 'moderate', starter: true },
  { id: 'planner', cat: 'time', ev: 'strong', starter: true },
  { id: 'time-estimate', cat: 'time', ev: 'strong', starter: true, link: 'tool-estimate' },
  { id: 'next-step', cat: 'start', ev: 'strong', starter: true },
  { id: 'distraction-delay', cat: 'attn', ev: 'strong', link: 'tool-timer' },
  { id: 'stimulus-control', cat: 'attn', ev: 'strong' },
  { id: 'wip-limit', cat: 'start', ev: 'moderate' },
  { id: 'if-then', cat: 'start', ev: 'moderate' },
  { id: 'reward-after', cat: 'motiv', ev: 'moderate' },
  { id: 'abc-priorities', cat: 'time', ev: 'moderate' },
  { id: 'visualize', cat: 'motiv', ev: 'limited' },
  { id: 'thought-record', cat: 'think', ev: 'strong', link: 'tool-thought' },
  { id: 'mindfulness', cat: 'attn', ev: 'moderate' },
  { id: 'movement-break', cat: 'body', ev: 'moderate' },
  { id: 'bad-day', cat: 'start', ev: 'moderate' },
];

export const TECH_IDS: readonly string[] = TECHS.map((tc) => tc.id);

export const TECH_BY_ID: Readonly<Record<string, Tech>> = Object.fromEntries(
  TECHS.map((tc) => [tc.id, tc]),
);
