/** Product variants have fixed hardware combinations. The two digits in
 * the version name refer to the ball-core magnet count, not the total. */
export type WeiLongVersion = {
  id: string;
  core: 0 | 8 | 20;
  edgeRepulsion: boolean;
  picube: boolean;
  ferrocore: boolean;
  carbon: boolean;
  spring: boolean;
  ai: boolean;
  guided: boolean;
  se: boolean;
  anniversary: boolean;
  finish: 'uv' | 'matte';
  color: 'white' | 'clear' | 'blue' | 'pink' | 'black' | 'grey';
};

const standard = {
  id: '20m', core: 20, spring: false, ai: false, guided: false, se: false,
  anniversary: false, finish: 'uv', color: 'white', edgeRepulsion: true, picube: false, ferrocore: false, carbon: false,
} as const satisfies WeiLongVersion;
const spring = { ...standard, core: 0, spring: true, edgeRepulsion: false } as const;
const picube = { ...spring, core: 8, se: true, picube: true, color: 'blue' } as const;
const pink = { ...picube, core: 20, edgeRepulsion: true, color: 'pink' } as const;
const se = { ...standard, se: true, color: 'black' } as const;
const seSpring = { ...spring, se: true, color: 'black', finish: 'matte' } as const;
const ferrocore = { ...standard, color: 'grey', spring: true, ferrocore: true } as const;
const ai = { ...standard, core: 8, ai: true } as const;
export const WEILONG_VERSIONS = [
  standard,
  { ...spring, id: '8m', core: 8 },
  { ...spring, id: 'magnetic', finish: 'matte' },
  { ...spring, id: 'magnetic-uv' },
  { ...spring, id: 'transparent-blue', color: 'blue', finish: 'matte' },
  { ...standard, id: '18th', anniversary: true, color: 'clear' },
  { ...spring, id: 'sapphire', color: 'blue', finish: 'matte' },
  { ...ferrocore, id: 'ferrocore-v2', finish: 'matte' },
  { ...ferrocore, id: 'ferrocore-v2-uv' },
  { ...se, id: 'se' },
  { ...seSpring, id: 'se-magnetic' },
  { ...se, id: 'se-cf', carbon: true },
  { ...seSpring, id: 'se-cf-magnetic', carbon: true },
  { ...seSpring, id: 'se-cf-magnetic-uv', carbon: true, finish: 'uv' },
  { ...picube, id: 'picube-8m' },
  { ...picube, id: 'picube-8m-repel', edgeRepulsion: true },
  { ...pink, id: 'picube-20m' },
  { ...pink, id: 'picube-20m-maglev', spring: false },
  { ...picube, id: 'picube-8m-maglev', spring: false },
  { ...picube, id: 'picube-8m-maglev-repel', spring: false, edgeRepulsion: true },
  { ...ai, id: 'ai' },
  { ...ai, id: 'ai-18th', anniversary: true, color: 'clear' },
  { ...ai, id: 'ai-guided', guided: true, core: 0, edgeRepulsion: false, color: 'clear' },
] as const satisfies readonly WeiLongVersion[];

export type WeiLongId = typeof WEILONG_VERSIONS[number]['id'];

export const weiLongVersion = (id?: string): typeof WEILONG_VERSIONS[number] =>
  WEILONG_VERSIONS.find(item => item.id === id) ?? standard;
