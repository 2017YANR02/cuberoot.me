// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { toSvgString } from '@/app/[lang]/paint/_lib/export';
import { makeFreehand, makePath } from '@/app/[lang]/paint/_lib/registry';
import type { PaintDoc, Shape } from '@/app/[lang]/paint/_lib/types';

const box = { x: 20, y: 30, width: 100, height: 80, fill: 'red', stroke: 'black', strokeWidth: 2, opacity: 1, rotation: 0 };
const scene = (...shapes: Shape[]): PaintDoc => ({
  shapes: Object.fromEntries(shapes.map(s => [s.id, s])), order: shapes.map(s => s.id), paper: '#ffffff',
});
const grouped = scene(
  { ...box, id: 'group', type: 'group', opacity: 0.6, rotation: 30, children: ['star', 'triangle', 'hidden', 'missing'] },
  { ...box, id: 'star', type: 'star', points: 5, innerRatio: 0.4 },
  { ...box, id: 'triangle', type: 'polygon', sides: 3, rotation: 10 },
  { ...box, id: 'hidden', type: 'rect', rx: 0, hidden: true },
);
grouped.order = ['group'];
const pencil = makeFreehand([[0, 0], [30, 60], [60, 0], [120, 0]], 0)!;
const pen = makePath([{ pt: [30, 40], hOut: [30, 120] }, { pt: [130, 40], hIn: [130, 120] }], false)!;
const parse = (doc: PaintDoc) => new DOMParser().parseFromString(toSvgString(doc), 'image/svg+xml');

it('emits real polygon vertices inside rotated groups and skips hidden and missing descendants', () => {
  const svg = parse(grouped);
  expect(svg.querySelector('rect, parsererror')).toBeNull();
  const polygons = svg.querySelectorAll('g[transform] g[opacity="0.6"] polygon');
  expect(Array.from(polygons, p => p.getAttribute('points')!.split(' ').length)).toEqual([10, 3]);
  const rounded = parse(scene({ ...box, id: 'poly', type: 'polygon', sides: 6, rx: 3 }));
  expect(rounded.querySelector('path')?.getAttribute('d')).toContain('Q');
});

it('exports well-formed XML for unfilled pen, pencil and line strokes', () => {
  const svg = parse(scene(pen, pencil, { ...box, id: 'line', type: 'line' }));
  expect(svg.querySelector('parsererror')).toBeNull();
  expect(svg.querySelectorAll('[fill="none"]')).toHaveLength(3);
});
