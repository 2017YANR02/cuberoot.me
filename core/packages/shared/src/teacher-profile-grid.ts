import { TEACHER_IDENTITY_PRESETS, type IdentityPreset, type IdentityStyleKey, type IdentityPhotoSlot, type TeacherIdentityCard, teacherProfileBlockId, teacherWidgetSource, type ProfileGridRect, type TeacherProfileBlock, type TeacherProfileLayout } from './platform';

/*!
 * Adapted from Mellow Grid's bento-layout.ts (4efa3be26e4a2ea6a8b69047679be270476198f7).
 * Copyright (c) 2026 YuSaZh
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
export type BentoItem = ProfileGridRect & { id: string };
export type GridColumns = 2 | 4;
export type BentoContentHeights = ReadonlyMap<string, readonly number[]>;

export function contentHeight(heights: BentoContentHeights, id: string, width: number) {
  return heights.get(id)?.[width - 1] ?? .5;
}

const defaultSizes: Record<TeacherProfileBlock['kind'], [number, number]> = {
  identity: [2, 1], card: [2, 1], embed: [2, 1.5], section: [4, .5],
  about: [2, 1], courses: [2, 1.5], teaching: [2, 1.5], scripts: [1, 1], contact: [1, 1],
};

export type TileShape = 'strip' | 'compact' | 'landscape' | 'portrait' | 'square';
export type TileTier = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type TileSize = Pick<ProfileGridRect, 'w' | 'h'> & { shape: TileShape; tier: TileTier };

export function tileShape({ w, h }: Pick<ProfileGridRect, 'w' | 'h'>): TileShape {
  if (h === .5) return 'strip';
  if (w === 1 && h === 1) return 'compact';
  if (w === h && w >= 2) return 'square';
  return h > w ? 'portrait' : 'landscape';
}

export function tileSize({ w, h }: Pick<ProfileGridRect, 'w' | 'h'>): TileSize {
  const area = w * h;
  const tier = area <= 1 ? 'xs' : area <= 2 ? 'sm' : area <= 4.5 ? 'md' : area <= 6.5 ? 'lg' : 'xl';
  return { w, h, shape: tileShape({ w, h }), tier };
}

export function sameTileComposition(a: Pick<ProfileGridRect, 'w' | 'h'>, b: Pick<ProfileGridRect, 'w' | 'h'>) {
  const first = tileSize(a), second = tileSize(b);
  return first.shape === second.shape && first.tier === second.tier;
}

const contentByShape = {
  strip: { photo: [1, 1] },
  compact: { photo: [16, 9] },
  landscape: { photo: [1, 1] },
  portrait: { photo: [4, 5] },
  square: { photo: [16, 10] },
} as const satisfies Record<TileShape, { photo: readonly [number, number] }>;

export function tileContentSpec(size: Pick<ProfileGridRect, 'w' | 'h'>) {
  const shape = tileShape(size);
  // A landscape card gives roughly half its width to the photo column.
  if (shape === 'landscape' && size.w / size.h < 1.6) {
    return { ...contentByShape.landscape, photo: [2, 3] as const };
  }
  return contentByShape[shape];
}

export function tilePhotoDimensions(aspect: readonly [number, number]) {
  const [w, h] = aspect;
  const scale = 1200 / Math.max(w, h);
  return [Math.round(w * scale), Math.round(h * scale)] as const;
}

export function blockSizeLimits(block: TeacherProfileBlock, columns: GridColumns) {
  if (block.kind === 'identity') return { minW: 1, maxW: Math.min(2, columns), minH: .5, maxH: 2 };
  const minH = block.kind === 'card' && block.variant === 'cover' ? 1 : .5;
  return { minW: block.kind === 'section' ? 2 : 1, maxW: columns, minH, maxH: block.kind === 'section' ? 1 : 4 };
}

export function blockSize(block: TeacherProfileBlock, size: Pick<ProfileGridRect, 'w' | 'h'>, columns: GridColumns) {
  const { minW, maxW, minH, maxH } = blockSizeLimits(block, columns);
  const w = clamp(size.w, minW, maxW);
  return { w, h: clamp(size.h, block.kind === 'identity' && w === 1 ? 1 : minH, maxH) };
}

export function recommendedSizes(block: TeacherProfileBlock, columns: GridColumns) {
  if (block.kind === 'identity') {
    const sizes = [[2, 1], [2, 1.5], [1, 1], [2, .5], [1, 2], [2, 2], [1, 1.5]];
    return sizes.filter(([w]) => w <= columns).map(([w, h]) => ({ w, h }));
  }
  const candidates = [[1, 1], [2, .5], [2, 1], [1, 2], [2, 2], [Math.min(3, columns), 1.5]];
  const limits = blockSizeLimits(block, columns);
  return candidates.filter(([w, h]) => w >= limits.minW && w <= limits.maxW && h >= limits.minH && h <= limits.maxH)
    .sort((a, b) => (block.kind === 'courses' || block.kind === 'teaching' ? Number(b[1] === 2) - Number(a[1] === 2) : 0))
    .slice(0, 4).map(([w, h]) => ({ w, h }));
}

export function defaultBlockSize(block: TeacherProfileBlock, columns: GridColumns) {
  if (block.kind === 'identity') return identitySize(identityPreset(block), columns);
  const source = block.kind === 'embed' && block.source ? teacherWidgetSource(block.source) : null;
  const [w, h] = block.kind === 'card' && block.variant === 'cover' || source?.type === 'map' ? [2, 2] : defaultSizes[block.kind];
  return blockSize(block, { w, h }, columns);
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const gridOrder = (a: ProfileGridRect, b: ProfileGridRect) => a.y - b.y || a.x - b.x;
export const overlap = (a: ProfileGridRect, b: ProfileGridRect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function firstSpace(placed: BentoItem[], w: number, h: number, columns: GridColumns) {
  const bottom = placed.reduce((max, item) => Math.max(max, item.y + item.h), 0);
  for (let y = 0; y <= bottom; y += .5) {
    for (let x = 0; x <= columns - w; x++) {
      const rect = { x, y, w, h };
      if (!placed.some(item => overlap(item, rect))) return rect;
    }
  }
  return { x: 0, y: bottom, w, h };
}

export function addSlot(items: BentoItem[], columns: GridColumns, size = { w: 1, h: 1 }) {
  return firstSpace(items, size.w, size.h, columns);
}

function settle(item: BentoItem, placed: BentoItem[], compact = true) {
  let next = { ...item };
  let blocker;
  while ((blocker = placed.find(other => overlap(other, next)))) next.y = blocker.y + blocker.h;
  while (compact && next.y > 0) {
    const above = { ...next, y: next.y - .5 };
    if (placed.some(other => overlap(above, other))) break;
    next = above;
  }
  return next;
}

export function compactGrid(items: BentoItem[]): BentoItem[] {
  const placed: BentoItem[] = [];
  for (const item of [...items].sort(gridOrder)) placed.push(settle(item, placed));
  return placed.sort(gridOrder);
}

export function identitySize(preset: IdentityPreset, columns: GridColumns) {
  const { w, h } = TEACHER_IDENTITY_PRESETS[preset];
  return { w: Math.min(w, columns), h };
}

export function nearestIdentityPreset(w: number, h: number, cols: GridColumns, preferred: IdentityPreset = 'byline') {
  const distance = (preset: IdentityPreset) => {
    const size = identitySize(preset, cols);
    return (w - size.w) ** 2 + (h - size.h) ** 2;
  };
  return (Object.keys(TEACHER_IDENTITY_PRESETS) as IdentityPreset[]).reduce((best, current) => distance(current) < distance(best) ? current : best, preferred);
}

export function identityPreset(block?: TeacherIdentityCard): IdentityPreset {
  if (block?.preset) return block.preset;
  const old = block?.grid ?? block?.mobileGrid;
  return old ? nearestIdentityPreset(old.w, old.h, block?.grid ? 4 : 2) : 'byline';
}

export function identityVariant(block?: TeacherIdentityCard) {
  return block?.variant ?? (block?.preset === 'essay' ? 'editorial' : 'auto');
}

export type IdentityField = 'photo' | 'name' | 'alternate' | 'verified' | 'location' | 'teachingMode'
  | 'wcaId' | 'intro' | 'specialties';
export type IdentityFillItem = 'specialties' | 'lead';
type IdentityFact = 'location' | 'teachingMode' | 'wcaId';
export type IdentityLayoutSpec = {
  style: IdentityStyleKey;
  photo: { edge: 'left' | 'top' | 'full' | 'none' | 'avatar'; fraction: number; slot: IdentityPhotoSlot | null };
  nameScale: readonly [number, number];
  factsLimit: number;
  facts: readonly IdentityFact[];
  fill: readonly IdentityFillItem[];
  leadLines: number;
  alternate: boolean;
  badge: 'label' | 'icon' | 'none';
  arrangement: 'stack' | 'strip' | 'compact' | 'portrait' | 'square' | 'cover' | 'essay';
};

const place = ['location', 'teachingMode'] as const;
const credentials = [...place, 'wcaId'] as const;
const storyItems = ['specialties', 'lead'] as const;

type LayoutRow = Omit<IdentityLayoutSpec, 'style' | 'photo' | 'factsLimit'> & {
  w: number; h: number; slot: IdentityPhotoSlot; edge: IdentityLayoutSpec['photo']['edge']; fraction: number;
};

const layoutRows: readonly LayoutRow[] = [
  { w: 2, h: .5, slot: 'strip', edge: 'avatar', fraction: 1, nameScale: [16, 21], facts: place,
    fill: [], leadLines: 0, alternate: false, badge: 'icon', arrangement: 'strip' },
  { w: 1, h: 1, slot: 'compact', edge: 'avatar', fraction: .36, nameScale: [18, 25], facts: place,
    fill: [], leadLines: 0, alternate: false, badge: 'icon', arrangement: 'compact' },
  { w: 2, h: 1, slot: 'byline', edge: 'left', fraction: .35, nameScale: [20, 26], facts: place,
    fill: storyItems, leadLines: 2, alternate: true, badge: 'icon', arrangement: 'stack' },
  { w: 1, h: 1.5, slot: 'portrait', edge: 'top', fraction: .52, nameScale: [19, 26], facts: place,
    fill: [], leadLines: 0, alternate: true, badge: 'icon', arrangement: 'portrait' },
  { w: 1, h: 2, slot: 'portrait', edge: 'top', fraction: .52, nameScale: [19, 26], facts: place,
    fill: storyItems, leadLines: 2, alternate: true, badge: 'icon', arrangement: 'portrait' },
  { w: 2, h: 1.5, slot: 'feature', edge: 'left', fraction: .39, nameScale: [24, 30], facts: credentials,
    fill: storyItems, leadLines: 4, alternate: true, badge: 'label', arrangement: 'stack' },
  { w: 2, h: 2, slot: 'square', edge: 'top', fraction: .48, nameScale: [24, 32], facts: credentials,
    fill: storyItems, leadLines: 4, alternate: true, badge: 'icon', arrangement: 'square' },
];

export function identityLayoutSpec(size: TileSize, block?: TeacherIdentityCard): IdentityLayoutSpec {
  const variant = identityVariant(block);
  const { w, h } = blockSize(block ?? { kind: 'identity' }, size, 4);
  if (w === 2 && h >= 1 && variant === 'editorial') return {
    style: 'essay', photo: { edge: 'avatar', fraction: .2, slot: 'compact' },
    nameScale: [16, 20], factsLimit: 2, facts: place,
    fill: ['lead'], leadLines: h === 1 ? 3 : 6,
    alternate: false, badge: 'icon', arrangement: 'essay',
  };
  if (w === 2 && h >= 1 && variant === 'cover') return {
    style: 'cover', photo: { edge: 'full', fraction: 1, slot: 'cover' },
    nameScale: [20, 30], factsLimit: 2, facts: place,
    fill: [], leadLines: 0,
    alternate: h > 1, badge: 'icon', arrangement: 'cover',
  };
  const row = layoutRows.find(row => row.w === w && row.h === h) ?? layoutRows[2];
  const { w: _w, h: _h, edge, fraction, slot, ...layout } = row;
  return { ...layout, style: slot, photo: { edge, fraction, slot }, factsLimit: row.facts.length };
}

export function identityLayout(size: TileSize, block?: TeacherIdentityCard): IdentityStyleKey {
  return identityLayoutSpec(size, block).style;
}

export const identityPhotoReferenceSizes: Record<IdentityPhotoSlot, readonly [number, number]> = {
  strip: [2, .5], compact: [1, 1], byline: [2, 1], portrait: [1, 2],
  square: [2, 2], feature: [2, 1.5], showcase: [4, 2], cover: [2, 1],
};

export function identityPhotoAspect(size: TileSize, block?: TeacherIdentityCard, box: Pick<TileSize, 'w' | 'h'> = blockSize(block ?? { kind: 'identity' }, size, 4)): readonly [number, number] {
  const { edge, fraction } = identityLayoutSpec(size, block).photo;
  if (edge === 'avatar' || edge === 'none') return [1, 1];
  const w = box.w * (edge === 'left' ? fraction : 1);
  const h = box.h * (edge === 'top' ? fraction : 1);
  const ratio = w / h;
  // Keep upload labels readable while retaining sub-pixel accuracy at crop size.
  for (let denominator = 1; denominator <= 1000; denominator++) {
    const numerator = Math.round(ratio * denominator);
    if (numerator > 0 && Math.abs(numerator / denominator / ratio - 1) < .00005) return [numerator, denominator];
  }
  return [Math.max(1, Math.round(ratio * 1000)), 1000];
}

export type IdentityFieldState =
  | { state: 'shown'; lines?: number }
  | { state: 'hiddenBySize'; minSizes: TileSize[] }
  | { state: 'hiddenByUser' }
  | { state: 'unsupported' };

type IdentityContentContext = {
  columns: GridColumns;
  fitted?: Partial<Record<IdentityField, boolean | number>>;
};

const shown: IdentityFieldState = { state: 'shown' };
const hiddenBySize: IdentityFieldState = { state: 'hiddenBySize', minSizes: [] };
const hiddenByUser: IdentityFieldState = { state: 'hiddenByUser' };
const unsupported: IdentityFieldState = { state: 'unsupported' };

function identityFields(size: TileSize, block: TeacherIdentityCard | undefined): Record<IdentityField, IdentityFieldState> {
  const spec = identityLayoutSpec(size, block);
  const facts = spec.facts.slice(0, spec.factsLimit);
  return {
    photo: spec.photo.edge === 'none' ? unsupported : shown,
    name: shown,
    alternate: spec.alternate ? shown : hiddenBySize,
    verified: spec.badge === 'none' ? hiddenBySize : shown,
    location: facts.includes('location') ? shown : hiddenBySize,
    teachingMode: facts.includes('teachingMode') ? shown : hiddenBySize,
    wcaId: facts.includes('wcaId') ? shown : hiddenBySize,
    intro: block?.showIntro === false ? hiddenByUser : spec.leadLines > 0 ? { state: 'shown', lines: spec.leadLines } : hiddenBySize,
    specialties: block?.showSpecialties === false ? hiddenByUser : spec.fill.includes('specialties') ? shown : hiddenBySize,
  };
}

export function identityContentPlan(size: TileSize, block: TeacherIdentityCard | undefined, ctx: IdentityContentContext): Record<IdentityField, IdentityFieldState> {
  const fields = identityFields(size, block);
  const candidates = recommendedSizes(block ?? { kind: 'identity' }, ctx.columns)
    .filter(next => next.w * next.h > size.w * size.h || next.w * next.h === size.w * size.h && next.w !== size.w)
    .sort((a, b) => (a.w - size.w) ** 2 + (a.h - size.h) ** 2 - (b.w - size.w) ** 2 - (b.h - size.h) ** 2)
    .map(tileSize);
  for (const field of Object.keys(fields) as IdentityField[]) {
    const fit = ctx.fitted?.[field];
    if (fields[field].state === 'shown' && fit === false) fields[field] = hiddenBySize;
    if (fields[field].state === 'shown' && typeof fit === 'number') fields[field] = { state: 'shown', lines: fit };
    if (fields[field].state !== 'hiddenBySize') continue;
    const minSizes = candidates.filter(candidate => identityFields(candidate, block)[field].state === 'shown').slice(0, 2);
    fields[field] = { state: 'hiddenBySize', minSizes };
  }
  return fields;
}

function identityGridSize(block: TeacherIdentityCard, columns: GridColumns) {
  const stored = block.grid ?? block.mobileGrid;
  return stored ? blockSize(block, stored, columns) : defaultBlockSize(block, columns);
}

export function profileGrid(blocks: TeacherProfileBlock[], columns: GridColumns): BentoItem[] {
  const positions: BentoItem[] = [];
  const key = columns === 4 ? 'grid' : 'mobileGrid';
  const ordered = [...blocks];
  if (columns === 2) ordered.sort((a, b) => a.grid && b.grid ? gridOrder(a.grid, b.grid) : 0);
  // Explicit positions take priority over first-fit placement of new cards.
  for (const block of ordered) {
    const rect = block[key];
    if (!rect) continue;
    const size = block.kind === 'identity' ? identityGridSize(block, columns) : blockSize(block, rect, columns);
    positions.push({ id: teacherProfileBlockId(block), ...rect, w: size.w, h: size.h, x: Math.min(rect.x, columns - size.w) });
  }
  positions.sort(gridOrder);
  const arranged: BentoItem[] = [];
  for (const item of positions) {
    arranged.push(arranged.some(other => overlap(other, item)) ? settle(item, arranged) : item);
  }
  for (const block of ordered) {
    if (block[key]) continue;
    const size = block.kind === 'identity' ? identityGridSize(block, columns)
      : block.grid ? blockSize(block, block.grid, columns) : defaultBlockSize(block, columns);
    arranged.push({ id: teacherProfileBlockId(block), ...firstSpace(arranged, size.w, size.h, columns) });
  }
  return arranged.sort(gridOrder);
}

export function moveGridItem(base: BentoItem[], id: string, patch: Partial<ProfileGridRect>, columns: GridColumns) {
  const original = base.find(item => item.id === id);
  if (!original) return base;
  const next = { ...original, ...patch };
  next.w = clamp(Math.round(next.w), 1, columns);
  next.h = clamp(Math.round(next.h * 2) / 2, .5, Math.max(4, original.h));
  if (id === 'identity') Object.assign(next, blockSize({ kind: 'identity' }, next, columns));
  next.x = clamp(Math.round(next.x), 0, columns - next.w);
  // A drop just below the last row is enough to append a card.
  const bottom = base.reduce((max, item) => Math.max(max, item.y + item.h), 0);
  next.y = clamp(Math.round(next.y * 2) / 2, 0, Math.min(bottom, 192));
  return settleGridItems(base, [next], false);
}

export function settleGridItems(base: BentoItem[], anchors: BentoItem[], compact = true) {
  const placed = [...anchors];
  for (const item of [...base].sort(gridOrder)) {
    if (!anchors.some(anchor => anchor.id === item.id)) placed.push(settle(item, placed, compact));
  }
  return placed.sort(gridOrder);
}

export function fitGridContent(base: BentoItem[], cols: GridColumns, heights: BentoContentHeights) {
  let items = base;
  for (const { id } of base) {
    const tile = items.find(item => item.id === id)!;
    if (id === 'identity') continue;
    const h = contentHeight(heights, id, tile.w);
    if (h <= tile.h) continue;
    const neighbors = items.filter(item => item.id !== id);
    let best: BentoItem | undefined;
    let cost = Infinity;
    for (let w = tile.w; w <= cols; w++) {
      const height = Math.max(tile.h, contentHeight(heights, id, w));
      const yCandidates = [tile.y, ...neighbors.map(item => item.y - height)]
        .filter(y => y >= Math.max(0, tile.y + tile.h - height) && y <= tile.y);
      for (let x = Math.max(0, tile.x + tile.w - w); x <= Math.min(tile.x, cols - w); x++) {
        for (const y of yCandidates) {
          const candidate = { id, x, y, w, h: height };
          const score = w * height + .25 * (Math.abs(x - tile.x) + Math.abs(y - tile.y));
          if (score >= cost || neighbors.some(item => overlap(item, candidate))) continue;
          best = candidate;
          cost = score;
        }
      }
    }
    const next = best ?? { ...tile, h };
    items = settleGridItems(items, [next], false);
  }
  return items;
}

export function withoutLayoutJoins(layout: TeacherProfileLayout): TeacherProfileLayout {
  if (layout.joins === undefined && layout.mobileJoins === undefined) return layout;
  const next = { ...layout };
  delete next.joins;
  delete next.mobileJoins;
  return next;
}

export function applyGrid(blocks: TeacherProfileBlock[], items: BentoItem[], columns: GridColumns): TeacherProfileBlock[] {
  // Content can extend past the format's saved height limit. Both the canvas
  // and the public page add that space back at their actual viewport width.
  const positions = new Map(items.map(({ id, x, y, w, h }) => [id, { x, y: Math.min(y, 256), w, h: Math.min(h, 4) }]));
  const key = columns === 4 ? 'grid' : 'mobileGrid';
  return blocks.map(block => {
    const position = positions.get(teacherProfileBlockId(block));
    const next = { ...block, [key]: position ?? block[key] };
    if (block.kind !== 'identity' || !position) return next;

    const current = identityGridSize(block, columns);
    const stored = block[key];
    if (current.w === position.w && current.h === position.h) {
      // Moving a legacy tile preserves its saved footprint. Rendering uses the clamped size.
      return stored ? { ...next, [key]: { ...stored, x: position.x, y: position.y,
        w: position.x + stored.w <= columns ? stored.w : position.w } } : next;
    }
    const otherKey = columns === 4 ? 'mobileGrid' : 'grid';
    const other = block[otherKey];
    const otherColumns = columns === 4 ? 2 : 4;
    const size = blockSize(block, position, otherColumns);
    return other ? { ...next, [otherKey]: { ...other, ...size, x: Math.min(other.x, otherColumns - size.w) } } : next;
  });
}

export function applyIdentityPreset(blocks: TeacherProfileBlock[], preset: IdentityPreset): TeacherProfileBlock[] {
  let updated = blocks;
  for (const cols of [4, 2] as const) {
    const items = moveGridItem(profileGrid(blocks, cols), 'identity', identitySize(preset, cols), cols);
    updated = applyGrid(updated, items, cols);
  }
  return updated.map(block => block.kind === 'identity' ? { ...block, variant: preset === 'essay' ? 'editorial' : 'auto', preset } : block);
}
