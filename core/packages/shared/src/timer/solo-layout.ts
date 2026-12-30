import type { EventId } from './types';

/** Solo layout preferences. Gaps participate in flow so long scrambles
 * and enlarged previews never overlap the readout. */
const defaultSoloGeometry = {
  scrambleGap: 16,
  sourceGap: 16,
  hintGap: 16,
  timerGap: 20,
  cubeGap: 8,
  scrambleOffsetY: 0,
  sourceOffsetY: 0,
  hintOffsetY: 0,
  timerOffsetY: 0,
  cubeOffsetY: 0,
  sourceScale: 1,
  hintScale: 1,
  cubeScale: 1,
};
export const DEFAULT_SOLO_LAYOUT = {
  ...defaultSoloGeometry,
  hideCompetitionInfo: false,
  hideCubePreview: false,
};
export type SoloLayout = typeof DEFAULT_SOLO_LAYOUT;

export interface TimerSoloLayoutSettings {
  soloLayout: SoloLayout;
  timerFontScale: number;
  scrambleFontScale: number;
}

export const TIMER_SOLO_LAYOUT_REGIONS = [
  { gap: 'scrambleGap', offset: 'scrambleOffsetY', scale: 'scrambleFontScale', label: { zh: '打乱文字', en: 'Scramble' }, min: 0.6, max: 2.5 },
  { gap: 'sourceGap', offset: 'sourceOffsetY', scale: 'sourceScale', hide: 'hideCompetitionInfo',
    label: { zh: '比赛信息', en: 'Competition information' }, hideLabel: { zh: '隐藏比赛信息', en: 'Hide competition information' }, min: 0.5, max: 2 },
  { gap: 'timerGap', offset: 'timerOffsetY', scale: 'timerFontScale', label: { zh: '计时数字', en: 'Timer digits' }, min: 0.5, max: 2 },
  { gap: 'cubeGap', offset: 'cubeOffsetY', scale: 'cubeScale', hide: 'hideCubePreview',
    label: { zh: '魔方图示', en: 'Cube preview' }, hideLabel: { zh: '隐藏魔方图示', en: 'Hide cube preview' }, min: 0.5, max: 2 },
  { gap: 'hintGap', offset: 'hintOffsetY', scale: 'hintScale', label: { zh: '求解提示', en: 'Solution hint' }, min: 0.75, max: 2 },
] as const;
export type TimerSoloLayoutRegion = typeof TIMER_SOLO_LAYOUT_REGIONS[number];
export type TimerSoloHideableRegion = Extract<TimerSoloLayoutRegion, { hide: keyof SoloLayout }>['gap'];
export type TimerSoloLayoutGesture = 'move' | 'size';
export const TIMER_SOLO_LAYOUT_COPY = {
  edit: { zh: '布局调整', en: 'Layout editing' },
  reset: { zh: '恢复默认布局', en: 'Reset layout' },
  done: { zh: '完成', en: 'Done' },
  move: { zh: '上下拖动', en: 'Drag vertically' },
  size: { zh: '拖动缩放', en: 'Drag to resize' },
} as const;

export function timerSoloRegionValue(settings: TimerSoloLayoutSettings, region: TimerSoloLayoutRegion, mode: TimerSoloLayoutGesture, independentMove = false): number {
  if (mode === 'move') return settings.soloLayout[independentMove ? region.offset : region.gap];
  const key = region.scale;
  return key === 'timerFontScale' || key === 'scrambleFontScale' ? settings[key] : settings.soloLayout[key];
}

export function timerSoloRegionPatch(settings: TimerSoloLayoutSettings, region: TimerSoloLayoutRegion, mode: TimerSoloLayoutGesture, requested: number, independentMove = false): Partial<TimerSoloLayoutSettings> {
  const value = mode === 'move' ? Math.round(Math.max(independentMove ? -240 : 0, Math.min(240, requested)))
    : Math.round(Math.max(region.min, Math.min(region.max, requested)) * 100) / 100;
  if (value === timerSoloRegionValue(settings, region, mode, independentMove)) return {};
  if (mode === 'move') return { soloLayout: { ...settings.soloLayout, [independentMove ? region.offset : region.gap]: value } };
  const key = region.scale;
  return key === 'timerFontScale' || key === 'scrambleFontScale'
    ? { [key]: value } : { soloLayout: { ...settings.soloLayout, [key]: value } };
}

export function timerSoloDragValue(mode: TimerSoloLayoutGesture, startValue: number, distance: number, height: number): number {
  return startValue + (mode === 'move' ? distance : distance / Math.max(40, height) * startValue);
}

type Offset = TimerSoloLayoutRegion['offset'];
export interface SoloMoveBox {
  offset?: Offset; // Omit for fixed controls, e.g. a docked preview.
  top: number; bottom: number; left: number; right: number;
}

/** Resolve from the gesture's initial geometry so reversing a drag also
 * restores displaced neighbors. Coordinates and offsets are CSS pixels. */
export function moveSoloRegions(layout: SoloLayout, active: Offset, distance: number,
  boxes: readonly SoloMoveBox[], stage: Pick<SoloMoveBox, 'top' | 'bottom'>): SoloLayout {
  const delta = Math.round(distance);
  if (!delta) return layout;
  const direction = Math.sign(delta);
  const ordered = boxes.map(box => ({
    ...box, start: delta > 0 ? box.top : -box.bottom, end: delta > 0 ? box.bottom : -box.top,
    room: 0, shift: 0,
  })).sort((a, b) => (a.start + a.end) - (b.start + b.end));
  const first = ordered.findIndex(box => box.offset === active);
  if (first < 0) return layout;
  const edge = delta > 0 ? stage.bottom : -stage.top;
  const gap = (a: typeof ordered[number], b: typeof ordered[number]) =>
    a.right <= b.left || b.right <= a.left ? Infinity : Math.max(0, Math.floor(b.start - a.end));

  // Work back from the boundary. Each row can use its free gap plus
  // whatever space the next row can make by moving in the same direction.
  for (let i = ordered.length - 1; i >= first; i--) {
    const row = ordered[i];
    if (!row.offset) continue;
    row.room = Math.max(0, Math.floor(Math.min(edge - row.end, 240 - direction * layout[row.offset])));
    for (let j = i + 1; j < ordered.length; j++) {
      row.room = Math.min(row.room, gap(row, ordered[j]) + ordered[j].room);
    }
  }

  const result = { ...layout };
  const travel = Math.min(Math.abs(delta), ordered[first].room);
  for (let i = first; i < ordered.length; i++) {
    const row = ordered[i];
    if (!row.offset) continue;
    // Pull the whole stack down with its top scramble until a row reaches
    // the edge. Other handles only push neighbors once their gap is used.
    let shift = i === first || (active === 'scrambleOffsetY' && delta > 0) ? travel : 0;
    for (let j = first; j < i; j++) {
      shift = Math.max(shift, ordered[j].shift - gap(ordered[j], row));
    }
    row.shift = Math.min(shift, row.room);
    result[row.offset] += direction * row.shift;
  }
  return result;
}

export function normalizeSoloLayout(value: unknown): SoloLayout {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const result = { ...defaultSoloGeometry };
  for (const key of Object.keys(result) as (keyof typeof defaultSoloGeometry)[]) {
    const candidate = input[key];
    const scale = key.endsWith('Scale');
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      result[key] = Math.min(scale ? 2 : 240, Math.max(scale ? 0.5 : key.endsWith('OffsetY') ? -240 : 0, candidate));
    }
  }
  // Older layouts attached the hint to the scramble.
  if (input.hintOffsetY === undefined) result.hintOffsetY = result.scrambleOffsetY;
  result.hintScale = Math.max(0.75, result.hintScale);
  return { ...result, hideCompetitionInfo: input.hideCompetitionInfo === true, hideCubePreview: input.hideCubePreview === true };
}

export const TIMER_SOLO_STAT_RAIL_KEYS = ['count', 'best', 'ao5', 'ao12'] as const;

export function timerSoloStatRailRows(summary: { event?: EventId; count: number; solved: number; best: string; ao5: string; ao12: string }) {
  const keys = summary.event === '333mbld' ? ['count', 'best'] as const : TIMER_SOLO_STAT_RAIL_KEYS;
  return keys.map(key => key === 'count'
    ? { label: '', value: `${summary.solved}/${summary.count}` }
    : { label: key, value: summary.count === 0 || summary[key] === '—' ? '-' : summary[key] });
}
