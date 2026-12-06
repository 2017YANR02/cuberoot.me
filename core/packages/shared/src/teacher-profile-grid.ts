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
  const minH = block.kind === 'card' && block.variant === 'cover' ? 1 : .5;
  return { minW: block.kind === 'section' ? 2 : 1, maxW: columns, minH, maxH: block.kind === 'section' ? 1 : 4 };
}

export function blockSize(block: TeacherProfileBlock, size: Pick<ProfileGridRect, 'w' | 'h'>, columns: GridColumns) {
  const { minW, maxW, minH, maxH } = blockSizeLimits(block, columns);
  const w = clamp(size.w, minW, maxW);
  return { w, h: clamp(size.h, block.kind === 'identity' && w === 1 ? 1 : minH, maxH) };
}

export function recommendedSizes(block: TeacherProfileBlock, columns: GridColumns) {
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

export function identityLayout(size: TileSize, block?: TeacherIdentityCard): IdentityStyleKey {
  const variant = identityVariant(block);
  if (variant === 'editorial') return 'essay';
  if (size.shape === 'strip') return 'strip';
  if (variant === 'cover') return 'cover';
  if (size.shape !== 'landscape') return size.shape;
  if (size.h === 1) return 'byline';
  return size.tier === 'xl' ? 'showcase' : 'feature';
}

export type IdentityPhotoTarget = IdentityPhotoSlot | 'showcaseExtras';
export const identityExtraAspect = [4, 3] as const;

const identityAspects = {
  strip: [1, 1], compact: [1, 1], byline: [1, 1], portrait: [3, 4],
  square: [16, 10], feature: [3, 4], showcase: [3, 4],
} as const;

export function identityPhotoAspect(slot: IdentityPhotoSlot, size: Pick<ProfileGridRect, 'w' | 'h'>): readonly [number, number] {
  return slot === 'cover' ? [size.w, size.h] : identityAspects[slot];
}

export function identityStory(size: TileSize | undefined, block: TeacherIdentityCard | undefined, hasAbout: boolean, expanded = false) {
  const style = size && identityLayout(size, block);
  const wideByline = style === 'byline' && size!.w >= 3;
  const full = expanded || size?.tier === 'xl' || style === 'portrait' && size!.h >= 2.5;
  const available = !size || expanded || wideByline || style === 'essay' || style === 'cover'
    || style === 'square' || style === 'feature' || style === 'showcase' || full;
  const defaults = Boolean(full || wideByline || style === 'essay' || !hasAbout);
  return {
    full, wideByline,
    showIntro: available && (block?.showIntro ?? defaults),
    showSpecialties: available && (block?.showSpecialties ?? defaults),
    available,
  };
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
    const size = blockSize(block, rect, columns);
    positions.push({ id: teacherProfileBlockId(block), ...rect, w: size.w, h: size.h, x: Math.min(rect.x, columns - size.w) });
  }
  positions.sort(gridOrder);
  const arranged: BentoItem[] = [];
  for (const item of positions) {
    arranged.push(arranged.some(other => overlap(other, item)) ? settle(item, arranged) : item);
  }
  for (const block of ordered) {
    if (block[key]) continue;
    const size = block.grid ? blockSize(block, block.grid, columns) : defaultBlockSize(block, columns);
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
    const h = contentHeight(heights, id, tile.w);
    if (h <= tile.h) continue;
    const neighbors = items.filter(item => item.id !== id);
    let best: BentoItem | undefined;
    let cost = Infinity;
    for (let w = tile.w; w <= cols; w++) {
      // Let the author choose the width and photo slot of the identity card.
      if (id === 'identity' && w !== tile.w) break;
      const height = Math.max(tile.h, contentHeight(heights, id, w));
      const yCandidates = [tile.y, ...neighbors.map(item => item.y - height)]
        .filter(y => y >= Math.max(0, tile.y + tile.h - height) && y <= tile.y);
      for (let x = Math.max(0, tile.x + tile.w - w); x <= Math.min(tile.x, cols - w); x++) {
        for (const y of yCandidates) {
          const candidate = { id, x, y, w, h: height };
          const score = w * height + Math.abs(x - tile.x) + Math.abs(y - tile.y);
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
  return blocks.map(block => ({ ...block, [key]: positions.get(teacherProfileBlockId(block)) ?? block[key] }));
}

export function applyIdentityPreset(blocks: TeacherProfileBlock[], preset: IdentityPreset): TeacherProfileBlock[] {
  let updated = blocks;
  for (const cols of [4, 2] as const) {
    const items = moveGridItem(profileGrid(blocks, cols), 'identity', identitySize(preset, cols), cols);
    updated = applyGrid(updated, items, cols);
  }
  return updated.map(block => block.kind === 'identity' ? { ...block, variant: preset === 'essay' ? 'editorial' : 'auto', preset } : block);
}
