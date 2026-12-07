import { expect, it } from 'vitest';
import type { AssistantChart } from '@cuberoot/shared/site-assistant';
import { progressChartHeading } from '@/lib/assistant-chart-heading';

const single: AssistantChart = { kind:'progress', title:'耿暄一 · 单次', metric:'single', event:'333',
  points:[{ date:'2026-01-01', value:251, label:'2.51', person:'耿暄一' }] };
const average: AssistantChart = { ...single, metric:'average', title:'耿暄一 · 平均' };

it('shows the competitor once above consecutive PR charts', () => {
  expect(progressChartHeading(single, {kind:'table', title:'耿暄一', columns:['项目'], rows:[['三阶']]})).toBe('单次');
  expect(progressChartHeading(average, single)).toBe('平均');
});

it('identifies standalone charts and preserves meaningful names and custom titles', () => {
  expect(progressChartHeading(single)).toBe('耿暄一 单次');
  expect(progressChartHeading(single, {...average, event:'222'})).toBe('耿暄一 单次');
  const other = {...single, title:'Max Park · Single', points:[{...single.points[0], person:'Max Park'}]};
  expect(progressChartHeading(other, single)).toBe('Max Park Single');
  expect(progressChartHeading({...other, title:'Head to head'}, single)).toBe('Head to head');
});
