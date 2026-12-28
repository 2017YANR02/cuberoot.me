// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { fromSvgString, toSvgString } from '@/app/[lang]/paint/_lib/export';
import { getUtil, makeFreehand, makePath, translatePathD } from '@/app/[lang]/paint/_lib/registry';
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

it('normalizes relative quadratic, shorthand, horizontal and vertical commands into editable local coordinates', () => {
  const doc = fromSvgString('<svg><path d="m20,30 q30,60 60,0 t60,0 h10 v5" stroke="black"/></svg>');
  const s = doc.shapes[doc.order[0]];
  if (s.type !== 'path') throw Error('missing imported path');
  expect(s).toMatchObject({ x: 20, y: 0, width: 130, height: 60 });
  expect(s.d).toBe('M 0 30 C 20 70 40 70 60 30 C 80 -10 100 -10 120 30 L 130 30 L 130 35');
  expect(getUtil('path').hitTest(s, { x: 50, y: 60 }, 1)).toBe(true);
  const resized = { ...s, ...getUtil('path').resize!(s, { x: 40, y: 0, width: 260, height: 120 }) } as Shape;
  expect(parse(scene(resized)).querySelector('path')?.getAttribute('d')).toContain('M 40 60 C 80 140 120 140 160 60');
});

it('round trips pencil and pen together in their original layer order and measures actual cubic extrema', () => {
  const svg = toSvgString(scene(pencil, { ...box, type: 'rect', id: 'mid', rx: 0 }, pen));
  for (const source of [svg, svg.replaceAll('stroke-linejoin="round"', 'stroke-linejoin="round" fill="none"')]) {
    const doc = fromSvgString(source);
    const [first, middle, last] = doc.order.map(id => doc.shapes[id]);
    if (first.type !== 'path' || last.type !== 'path') throw Error('missing curves');
    expect(middle.type).toBe('rect');
    expect(first.d).toContain('C');
    expect(first.width).toBe(120);
    expect(first.height).toBeGreaterThan(30);
    expect(last).toMatchObject({ x: 30, y: 40, width: 100, height: 60 });
    expect(translatePathD(last.d, last.x, last.y)).toBe('M 30 40 C 30 120 130 120 130 40');
    expect(parse(doc).querySelectorAll('path')).toHaveLength(2);
  }
});

it('keeps nested rotations and group opacity, with children referenced only from their group', () => {
  const doc = fromSvgString(toSvgString(grouped));
  expect(doc.order).toHaveLength(1);
  const group = doc.shapes[doc.order[0]];
  if (group.type !== 'group') throw Error('missing group');
  expect(group).toMatchObject({ opacity: 0.6, rotation: 30 });
  expect(group.children.map(id => doc.shapes[id].rotation)).toEqual([0, 10]);
  expect(parse(doc).querySelectorAll('path')).toHaveLength(2);
});

it('ignores malformed paths, non-drawing content and empty groups', () => {
  expect(fromSvgString('<svg><path d="M5 10 L"/><defs><rect width="100" height="100"/></defs><g/></svg>').order).toEqual([]);
});

it('moves descendants when an imported group rotates around a point outside its bounds', () => {
  const doc = fromSvgString('<svg><g transform="translate(5,7) rotate(90)"><rect x="10" y="20" width="10" height="10"/><rect x="20" y="20" width="10" height="10"/></g></svg>');
  const group = doc.shapes[doc.order[0]];
  if (group.type !== 'group') throw Error('missing group');
  expect(group.rotation).toBe(90);
  expect(group.x).toBeCloseTo(-30);
  expect(group.y).toBeCloseTo(22);
  expect(doc.shapes[group.children[0]].x).toBeCloseTo(-30);
  expect(doc.shapes[group.children[1]].x).toBeCloseTo(-20);
});
