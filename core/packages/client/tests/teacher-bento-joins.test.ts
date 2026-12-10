import { expect, it } from 'vitest';
import { normalizeTeacherProfileLayout } from '@cuberoot/shared/platform';
import { fitGridContent, fitTeacherGrid, moveGridItem, withoutLayoutJoins, type BentoItem } from '@/lib/teacher-bento-layout';

const tile = (id: string, x: number, y: number, w = 1, h = 1): BentoItem => ({ id, x, y, w, h });

it('fits content into an adjacent free column before shifting any neighbors', () => {
  const base = [tile('about', 1, 0), tile('courses', 1, 1), tile('teaching', 3, 2)];
  expect(fitGridContent(base, 4, new Map([['about', [2, 1, 1, 1]]])))
    .toEqual([tile('about', 1, 0, 2), base[1], base[2]]);
});

it.each([2, 4] as const)('widens a contact card into free space to its left on %s columns', cols => {
  const base = [tile('contact', cols - 1, 0), tile('teaching', 0, 2)];
  const fitted = fitGridContent(base, cols, new Map([['contact', [2.5, 1, 1, 1]]]));
  expect(fitted).toEqual([tile('contact', cols - 2, 0, 2), base[1]]);
  expect(fitGridContent(base, cols, new Map([['contact', [1, 1, 1, 1]]]))).toEqual(base);
});

it('grows contact downward and pushes only blocking cards if both neighboring columns are occupied', () => {
  const base = [
    tile('about', 0, 0), tile('contact', 1, 0), tile('teaching', 2, 0), tile('courses', 1, 1), tile('scripts', 3, 1),
  ];
  const fitted = fitGridContent(base, 4, new Map([['contact', [2.5, 1, 1, 1]]]));
  expect(fitted).toContainEqual(tile('contact', 1, 0, 1, 2.5));
  expect(fitted).toContainEqual(tile('courses', 1, 2.5));
  for (const item of [base[0], base[2], base[4]]) expect(fitted).toContainEqual(item);
});

it('expands one card and shifts only the cards in its way', () => {
  const base = [tile('identity', 0, 0, 2), tile('about', 2, 0, 2), tile('contact', 2, 1, 2), tile('teaching', 0, 2, 2)];
  const fitted = fitGridContent(base, 4, new Map([['about', [2.5, 1.5]]]));
  expect(fitted).toContainEqual(tile('about', 2, 0, 2, 1.5));
  expect(fitted).toContainEqual(tile('contact', 2, 1.5, 2));
  expect(fitted).toContainEqual(base[0]);
  expect(fitted).toContainEqual(base[3]);
});

it('lets a card move next to another without moving or attaching its neighbor', () => {
  const base = [tile('about', 0, 2), tile('contact', 2, 2)];
  expect(moveGridItem(base, 'about', { x: 1 }, 4)).toEqual([tile('about', 1, 2), base[1]]);
});

it('reads legacy joins and strips them for the next save without changing placements', () => {
  const legacy = {
    template: 'bento',
    blocks: [
      { kind: 'about', grid: { x: 0, y: 0, w: 1, h: 1 }, mobileGrid: { x: 0, y: 0, w: 1, h: 1 } },
      { kind: 'contact', grid: { x: 1, y: 0, w: 1, h: 1 }, mobileGrid: { x: 0, y: 1, w: 1, h: 1 } },
    ],
    joins: [['about', 'contact']],
    mobileJoins: [['about', 'contact']],
  };
  const layout = normalizeTeacherProfileLayout(legacy);
  expect(layout).toEqual(legacy);
  const cleaned = withoutLayoutJoins(layout!);
  expect(cleaned).toEqual({ template: legacy.template, blocks: legacy.blocks });
  expect(cleaned.blocks).toBe(layout!.blocks);
  expect(withoutLayoutJoins(cleaned)).toBe(cleaned);
  expect(layout!.joins).toEqual(legacy.joins);
});

it.each([2, 4] as const)('grows either course feed at the authored width on %s columns', columns => {
  for (const block of [
    { kind: 'courses' } as const,
    { kind: 'embed', id: 'feed', source: 'cuberoot:courses', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' } as const,
  ]) {
    const id = block.kind === 'courses' ? 'courses' : 'profile-block-feed';
    const authored = { ...block, grid: { x: 0, y: 0, w: 2, h: 1.5 }, mobileGrid: { x: 0, y: 0, w: 2, h: 1.5 } };
    expect(fitTeacherGrid([authored], columns, new Map([[id, [5, 2.5, 1.5, 1.5]]])))
      .toEqual([tile(id, 0, 0, 2, 2.5)]);
    expect(fitTeacherGrid([authored], columns, new Map([[id, [1, 1, 1, 1]]])))
      .toEqual([tile(id, 0, 0, 2, 1.5)]);
  }
});
