'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { GripVertical, Plus, Minimize2 } from '@app-foundation/icons/lucide';
import { teacherCardImageIds, teacherProfileBlockId, teacherWidgetSource, type ProfileGridRect, type TeacherProfileBlock, type TeacherPageStyle } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';
import { compactGrid, addSlot, identityLayout, blockSize, blockSizeLimits, contentHeight, gridOrder, moveGridItem, fitTeacherGrid, isCourseFeed, sameTileComposition, tileContentSpec, tileSize, type BentoContentHeights, type BentoItem, type GridColumns, type TileSize } from '@/lib/teacher-bento-layout';
import { TeacherTileFace } from './TeacherTileFace';
import './teacher-bento.css';

export type BentoControls = {
  selectedId: string;
  focused?: boolean;
  focusHost?: RefObject<HTMLDivElement | null>;
  onFocusEditor?: (focused: boolean) => void;
  edit: (id: string, columns: GridColumns) => void;
  add?: (cols: GridColumns, slot: ProfileGridRect) => void;
  change: (items: BentoItem[], columns: GridColumns) => void;
  onSizing?: (sizing: BentoSizing) => void;
};
export type BentoSizing = { cols: GridColumns; heights: BentoContentHeights; pitch?: number; gap?: number };
export type BentoSection = {
  block: TeacherProfileBlock; title: string; content: ReactNode | ((size: TileSize, expanded: boolean, columns: GridColumns, editing?: boolean) => ReactNode);
  empty: boolean; hasMore?: (size: TileSize) => boolean;
  expandEditor?: (size: TileSize) => boolean;
};
const edges = ['n', 'e', 's', 'w', 'nw', 'ne', 'se', 'sw'] as const;
type ResizeEdge = typeof edges[number];
type Gesture = {
  base: BentoItem[]; item: BentoItem; cols: GridColumns; pointer: number; sx: number; sy: number;
  tile: HTMLElement; initialWidth: number; initialHeight: number; gap: number;
  snapW?: number; snapH?: number;
  step: number; left: number; top: number; edge: ResizeEdge | null; moved: boolean; result?: BentoItem[];
};

function gridColumns(element: HTMLElement): GridColumns {
  return getComputedStyle(element).getPropertyValue('--bento-columns').trim() === '2' ? 2 : 4;
}

function itemStyle(wide: ProfileGridRect, small: ProfileGridRect): CSSProperties {
  return {
    '--tile-x': wide.x, '--tile-y': wide.y, '--tile-w': wide.w, '--tile-h': wide.h,
    '--mobile-x': small.x, '--mobile-y': small.y, '--mobile-w': small.w, '--mobile-h': small.h,
  } as CSSProperties;
}

const emptyHeights: BentoContentHeights = new Map();

function measureContent(grid: HTMLDivElement, width: number, cols: GridColumns, saved: BentoContentHeights) {
  const gap = parseFloat(getComputedStyle(grid).getPropertyValue('--tile-gap'));
  const pitch = (width + gap) / cols;
  const tiles = [...grid.querySelectorAll<HTMLElement>(':scope > .teacher-bento-tile')];
  const minimums = new Map(tiles.map(tile => [tile.id, [] as number[]]));
  grid.dataset.measuring = 'true';
  for (let w = 1; w <= cols; w++) {
    grid.style.setProperty('--measure-width', `${w * pitch - gap}px`);
    for (const tile of tiles) {
      // Compact previews and headings keep their chosen footprints.
      // Overflow is handled by the tile's expanded view.
      if (tile.dataset.shape === 'compact' || tile.dataset.profileKind === 'identity' ||
        tile.dataset.profileKind === 'card' && tile.dataset.heading) continue;
      if (tile.dataset.selected && !tile.querySelector('[data-slot-position]') &&
        (!tile.dataset.widthFlow || tile.querySelector('.teacher-embed-editor'))) {
        const fixedStrip = tile.dataset.profileKind === 'embed' && tile.dataset.shape === 'strip';
        minimums.get(tile.id)!.push(fixedStrip ? .5 : saved.get(tile.id)?.[w - 1] ?? .5);
        continue;
      }
      const face = tile.querySelector('.teacher-bento-face');
      if (!face) continue;
      const borders = tile.offsetHeight - tile.clientHeight;
      const height = face.getBoundingClientRect().height + borders;
      minimums.get(tile.id)!.push(Math.max(.5, Math.ceil(2 * (height + gap) / pitch) / 2));
    }
  }
  grid.style.removeProperty('--measure-width');
  // Restore the actual dimensions before enabling their transitions again.
  grid.getBoundingClientRect();
  delete grid.dataset.measuring;
  return minimums;
}

export function TeacherBentoGrid({ blocks, sections, controls, contentKey, compact, surface }: {
  blocks: TeacherProfileBlock[]; compact?: boolean; sections: BentoSection[]; controls?: BentoControls;
  contentKey?: string; surface?: TeacherPageStyle['surface'];
}) {
  const t = useT();
  const grid = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState<string | null>(null);
  const returnTo = useRef<{ id: string; scroll: number; focus: HTMLElement | null; anchor?: HTMLElement } | null>(null);
  const readingId = !controls && sections.some(section => teacherProfileBlockId(section.block) === reading) ? reading : null;
  const openTile = (id: string, editing: boolean) => {
    if (editing) { controls?.onFocusEditor?.(true); return; }
    returnTo.current = { id, scroll: window.scrollY, focus: document.activeElement instanceof HTMLElement ? document.activeElement : null };
    setReading(id);
  };
  useLayoutEffect(() => {
    if (readingId) {
      const tile = document.getElementById(readingId);
      tile?.querySelector<HTMLButtonElement>('.bento-return')?.focus({ preventScroll: true });
      tile?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    } else if (returnTo.current) {
      const { id, scroll, focus, anchor } = returnTo.current;
      returnTo.current = null;
      setReading(null);
      if (anchor) anchor.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      else {
        const trigger = focus?.isConnected ? focus : document.getElementById(id)?.querySelector<HTMLElement>('.bento-read-more, .bento-frame-hit, .teacher-bento-hit');
        trigger?.focus({ preventScroll: true });
        window.scrollTo({ top: scroll, behavior: 'instant' });
      }
    }
  }, [readingId]);
  useEffect(() => {
    if (!readingId) return;
    const close = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open], [aria-modal="true"]')) setReading(null);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [readingId]);
  const gesture = useRef<Gesture | null>(null);
  const lastCanvasMeasurement = useRef<{ width: number; cols: GridColumns; contentKey?: string; placementKey: string; heights: BentoContentHeights }>(undefined);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<{ items: BentoItem[]; id: string; cols: GridColumns; resize: boolean; offsetX: number; offsetY: number } | null>(null);
  const [displayCols, setDisplayCols] = useState<GridColumns>(4);
  const [measuredSizing, setSizing] = useState<BentoSizing & { placementKey: string }>();
  const placementKey = JSON.stringify(blocks.map(block => [
    teacherProfileBlockId(block), block.grid, block.mobileGrid, 'variant' in block && block.variant, 'mediaPosition' in block && block.mediaPosition,
  ]));
  // A saved drag needs the minimum for the new composition. Applying the
  // previous card's minimum first could turn a new landscape into a portrait.
  const sizing = measuredSizing?.placementKey === placementKey ? measuredSizing : undefined;
  const heights = sizing?.cols === displayCols ? sizing.heights : emptyHeights;
  const visibleIds = sections.map(section => teacherProfileBlockId(section.block)).join(' ');
  const visibleBlocks = useMemo(() => {
    if (!compact) return blocks;
    const ids = new Set(visibleIds.split(' '));
    return blocks.filter(block => ids.has(teacherProfileBlockId(block)));
  }, [blocks, compact, visibleIds]);
  const wide = useMemo(() => {
    const items = fitTeacherGrid(visibleBlocks, 4, sizing?.cols === 4 ? sizing.heights : emptyHeights);
    return compact ? compactGrid(items, 4) : items;
  }, [visibleBlocks, sizing, compact]);
  const small = useMemo(() => {
    const items = fitTeacherGrid(visibleBlocks, 2, sizing?.cols === 2 ? sizing.heights : emptyHeights);
    return compact ? compactGrid(items, 2) : items;
  }, [visibleBlocks, sizing, compact]);
  const onSizing = controls?.onSizing;
  const editing = Boolean(controls);
  useLayoutEffect(() => {
    if (sizing) onSizing?.(sizing);
  }, [onSizing, sizing]);
  const cancel = useCallback(() => {
    const g = gesture.current;
    if (g?.edge) {
      delete g.tile.dataset.resizing;
      g.tile.style.removeProperty('--live-left');
      g.tile.style.removeProperty('--live-top');
      g.tile.style.removeProperty('--live-width');
      g.tile.style.removeProperty('--live-height');
    }
    gesture.current = null;
    setDrag(null);
  }, []);
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      // A queued resize can arrive after React has cleared or replaced this ref.
      if (grid.current !== el) return;
      const cols = gridColumns(el);
      const g = gesture.current;
      if (g && (g.cols !== cols || Math.abs(el.getBoundingClientRect().width - (g.step * cols - g.gap)) > 1)) {
        suppressClick.current = true;
        cancel();
      }
      setDisplayCols(cols);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [cancel]);
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el || readingId) return;
    let frame = 0;
    let lastWidth = 0;
    let measuredTiles: BentoContentHeights = emptyHeights;
    const measure = () => {
      frame = 0;
      if (grid.current !== el || gesture.current) return;
      const width = el.getBoundingClientRect().width;
      if (!width) return;
      const cols = gridColumns(el);
      if (cols !== displayCols) return;
      const saved = lastCanvasMeasurement.current;
      const cached = saved?.width === width && saved.cols === cols && saved.contentKey === contentKey
        && saved.placementKey === placementKey ? saved.heights : emptyHeights;
      const next = measureContent(el, width, cols, cached);
      // Some compositions still depend on height. Keep their floor within this
      // measurement cycle, while width-driven content can shrink immediately.
      if (width === lastWidth) {
        for (const tile of el.querySelectorAll<HTMLElement>(':scope > .teacher-bento-tile:not([data-width-flow])')) {
          const values = next.get(tile.id);
          const previous = measuredTiles.get(tile.id);
          if (values && previous) next.set(tile.id, values.map((value, index) => Math.max(value, previous[index] ?? value)));
        }
      }
      lastCanvasMeasurement.current = { width, cols, contentKey, placementKey, heights: next };
      lastWidth = width;
      measuredTiles = next;
      const gap = parseFloat(getComputedStyle(el).getPropertyValue('--tile-gap')) || 0;
      const pitch = (width + gap) / cols;
      setSizing(current => current?.pitch === pitch && current.gap === gap && current.placementKey === placementKey && current.cols === cols && current.heights.size === next.size
        && [...next].every(([id, values]) => values.every((value, index) => current.heights.get(id)?.[index] === value))
        ? current : { cols, heights: next, placementKey, pitch, gap });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      if (grid.current === el && el.getBoundingClientRect().width !== lastWidth) schedule();
    });
    const mutation = new MutationObserver(records => {
      if (records.some(record => (record.target instanceof Element ? record.target : record.target.parentElement)?.closest('.teacher-bento-face')
        || record.type === 'attributes' && record.target instanceof Element && record.target.matches('.teacher-bento-tile')
        || record.target === el && [...record.addedNodes, ...record.removedNodes].some(node =>
          node instanceof Element && node.matches('.teacher-bento-tile') && measuredTiles.has(node.id) !== (node.parentNode === el)))) schedule();
    });
    resize?.observe(el);
    mutation.observe(el, { subtree: true, childList: true, characterData: true, attributeFilter: ['data-shape', 'data-tier', 'data-identity-preset', 'data-resizing', 'data-selected'] });
    el.addEventListener('load', schedule, true);
    document.fonts?.addEventListener('loadingdone', schedule);
    measure();
    return () => {
      resize?.disconnect();
      mutation.disconnect();
      el.removeEventListener('load', schedule, true);
      document.fonts?.removeEventListener('loadingdone', schedule);
      cancelAnimationFrame(frame);
    };
  }, [readingId, editing, contentKey, placementKey, displayCols]);
  const positions = (cols: GridColumns) => cols === 4 ? wide : small;
  const blocksById = new Map(blocks.map(block => [teacherProfileBlockId(block), block]));
  useEffect(() => {
    if (!editing) return;
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && gesture.current) { suppressClick.current = true; cancel(); }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [editing, cancel]);

  const start = (e: PointerEvent<HTMLElement>, id: string, edge: ResizeEdge | null, handle = false) => {
    suppressClick.current = false;
    if (!controls || !grid.current || e.button !== 0 || gesture.current || (e.pointerType === 'touch' && !handle && !edge)) return;
    const cols = gridColumns(grid.current), base = positions(cols);
    const gap = parseFloat(getComputedStyle(grid.current).getPropertyValue('--tile-gap'));
    const bounds = grid.current.getBoundingClientRect();
    const tile = document.getElementById(id);
    if (!tile) return;
    const item = base.find(item => item.id === id)!;
    const step = (bounds.width + gap) / cols;
    gesture.current = { tile, initialWidth: item.w * step - gap, initialHeight: item.h * step - gap,
      gap, base, item, cols, pointer: e.pointerId,
      sx: e.clientX, sy: e.clientY, step, left: bounds.left, top: bounds.top, edge, moved: false };
    // A resize handle has no native click or drag-and-drop action.
    if (edge) e.preventDefault();
    (edge ? grid.current : e.currentTarget).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - g.sx + g.left - bounds.left, dy = e.clientY - g.sy + g.top - bounds.top;
    if (!g.moved && Math.max(Math.abs(dx), Math.abs(dy)) < (g.edge ? 1 : 5)) return;
    g.moved = true;
    if (g.edge) {
      // The surface follows every pointer sample. Only changes of occupied cells reflow the grid.
      const west = g.edge.includes('w'), east = g.edge.includes('e');
      const north = g.edge.includes('n'), south = g.edge.includes('s');
      const right = g.item.x + g.item.w, bottom = g.item.y + g.item.h;
      const block = blocksById.get(g.item.id)!;
      const { minW, maxW, minH, maxH } = blockSizeLimits(block, g.cols);
      let w = west || east ? Math.max(minW, Math.min(maxW, west ? right : g.cols - g.item.x,
        (g.initialWidth + (west ? -dx : dx) + g.gap) / g.step)) : g.item.w;
      const ceiling = Math.max(maxH, g.item.h);
      let h = north || south ? Math.max(minH, Math.min(north ? Math.min(ceiling, bottom) : ceiling,
        (g.initialHeight + (north ? -dy : dy) + g.gap) / g.step)) : g.item.h;
      const widthOnlyCourseResize = isCourseFeed(block) && !north && !south;
      const heightAtSize = (size: TileSize) => {
        const minimum = blockSize(block, { w: size.w, h: minH }, g.cols).h;
        return !widthOnlyCourseResize && sameTileComposition(g.item, size)
          ? Math.max(minimum, contentHeight(heights, g.item.id, size.w)) : minimum;
      };
      const snap = () => tileSize({ w: Math.round(w), h: Math.round(h * 2) / 2 });
      while (w < g.item.w && heightAtSize(snap()) > h) w = Math.min(g.item.w, Math.floor(w) + 1);
      const heightFloor = heightAtSize(snap());
      h = Math.max(h, heightFloor);
      if (north) h = Math.min(h, bottom);
      const size = { w: Math.round(w), h: Math.round(h * 2) / 2 };
      const snapW = size.w;
      const snapH = Math.max(size.h, heightFloor);
      g.tile.dataset.resizing = 'true';
      g.tile.style.setProperty('--live-left', `${(west ? right - w : g.item.x) * g.step}px`);
      g.tile.style.setProperty('--live-top', `${(north ? bottom - h : g.item.y) * g.step}px`);
      g.tile.style.setProperty('--live-width', `${w * g.step - g.gap}px`);
      g.tile.style.setProperty('--live-height', `${h * g.step - g.gap}px`);
      if (g.snapW !== snapW || g.snapH !== snapH) {
        g.snapW = snapW;
        g.snapH = snapH;
        g.result = snapW === g.item.w && snapH === g.item.h ? g.base
          : moveGridItem(g.base, g.item.id, { x: west ? right - snapW : g.item.x, y: north ? bottom - snapH : g.item.y, w: snapW, h: snapH }, g.cols);
        setDrag({ items: g.result, id: g.item.id, cols: g.cols, resize: true, offsetX: 0, offsetY: 0 });
      }
      return;
    }
    const x = Math.round(dx / g.step), y = Math.round(dy / g.step * 2) / 2;
    g.result = x === 0 && y === 0 ? g.base : moveGridItem(g.base, g.item.id, { x: g.item.x + x, y: g.item.y + y }, g.cols);
    const snapped = g.result.find(item => item.id === g.item.id)!;
    setDrag({ items: g.result, id: g.item.id, cols: g.cols, resize: false,
      offsetX: dx - (snapped.x - g.item.x) * g.step, offsetY: dy - (snapped.y - g.item.y) * g.step,
    });
  };
  const finish = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    if (g.moved) move(e);
    suppressClick.current = g.moved && !g.edge;
    if (g.result && g.result !== g.base) controls?.change(g.result, g.cols);
    cancel();
  };
  const keyboard = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -.5], ArrowDown: [0, .5] };
    const change = delta[e.key];
    if (!change || e.altKey || !controls || !grid.current) return;
    e.preventDefault();
    const cols = gridColumns(grid.current), base = positions(cols), item = base.find(v => v.id === id)!;
    const [dx, dy] = change;
    const block = blocksById.get(id)!;
    const size = blockSize(block, { w: item.w + dx, h: item.h + dy }, cols);
    if (item.h > 4) size.h = Math.min(item.h, item.h + dy);
    if (e.shiftKey && (size.w === item.w && size.h === item.h
      || !(dx && isCourseFeed(block)) && sameTileComposition(item, size) && size.h < contentHeight(heights, id, size.w))) return;
    controls.change(moveGridItem(base, id, e.shiftKey ? size : { x: item.x + dx, y: item.y + dy }, cols), cols);
  };
  const previewPositions = (cols: GridColumns) => drag?.cols === cols ? drag.items : positions(cols);
  const wideSlot = addSlot(previewPositions(4), 4), smallSlot = addSlot(previewPositions(2), 2);
  const visible = new Set(sections.map(({ block }) => teacherProfileBlockId(block)));
  const bottom = (items: BentoItem[], slot: ProfileGridRect) =>
    items.filter(item => controls || visible.has(item.id)).reduce((max, item) => Math.max(max, item.y + item.h), controls?.add ? slot.y + slot.h : 0);
  const readingOrder = new Map(positions(displayCols).map(item => [item.id, item]));
  const ordered = [...sections].sort((a, b) => gridOrder(readingOrder.get(teacherProfileBlockId(a.block))!, readingOrder.get(teacherProfileBlockId(b.block))!));
  const focusHost = controls?.focusHost?.current;
  const focusedSection = focusHost && controls?.focused
    ? sections.find(({ block }) => teacherProfileBlockId(block) === controls.selectedId) : undefined;
  const focusedSize = focusedSection && readingOrder.get(controls!.selectedId);
  const focusLayer = focusHost && focusedSection && focusedSize && createPortal(
    <div className="teacher-profile teacher-profile-focus" data-template="bento" data-surface={surface}>
      <button type="button" tabIndex={-1} className="teacher-focus-scrim" aria-label={t('收起编辑', 'Collapse editor')}
        onClick={() => controls?.onFocusEditor?.(false)} />
      <section className="teacher-bento-tile teacher-focus-card" data-focused data-expanded
        data-profile-kind={focusedSection.block.kind} data-tone={focusedSection.block.tone ?? 'surface'}
        data-wide={focusedSection.block.kind === 'identity' || focusedSection.block.kind === 'card' && teacherCardImageIds(focusedSection.block).length > 1 || undefined}
        aria-label={focusedSection.title}>
        <button type="button" className="platform-button teacher-focus-collapse" aria-label={t('收起', 'Collapse')}
          onClick={() => controls?.onFocusEditor?.(false)}><Minimize2 size={17} aria-hidden /></button>
        <TeacherTileFace title={focusedSection.title} editing selecting={false} expanded open={() => {}}>
          {typeof focusedSection.content === 'function' ? focusedSection.content(tileSize(focusedSize), true, displayCols, true) : focusedSection.content}
        </TeacherTileFace>
      </section>
    </div>, focusHost);
  return <div className="teacher-bento-host">
    <div className="teacher-bento-grid" ref={grid} inert={Boolean(focusLayer) || undefined} data-reading={readingId || undefined} data-editing={controls ? true : undefined}
      style={{ '--canvas-rows': bottom(previewPositions(4), wideSlot), '--mobile-rows': bottom(previewPositions(2), smallSlot) } as CSSProperties}
      onClickCapture={e => {
        if (!readingId || !returnTo.current || !(e.target instanceof Element)) return;
        const link = e.target.closest('a[href]');
        if (!(link instanceof HTMLAnchorElement) || !link.hash || link.origin !== location.origin || link.pathname !== location.pathname) return;
        const anchor = document.getElementById(link.hash.slice(1));
        if (!anchor || !grid.current?.contains(anchor) || anchor.id === readingId) return;
        returnTo.current.anchor = anchor;
        setReading(null);
      }}
      onDragStart={event => { if (gesture.current?.edge) event.preventDefault(); }}
      onPointerMove={move} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={() => { if (gesture.current) cancel(); }}>
      {ordered.map(({ block, title, content, empty, hasMore, expandEditor }) => {
        const id = teacherProfileBlockId(block);
        const rect = (cols: GridColumns) => previewPositions(cols).find(item => item.id === id)!;
        const expanded = readingId === id;
        const size = tileSize(rect(displayCols));
        const { shape, tier } = size;
        const spec = tileContentSpec(rect(displayCols));
        const live = drag?.resize && drag.id === id;
        const sizeLabel = shape === 'strip' ? t('横条', 'Strip') : tier === 'xl' ? t('全景展示', 'Showcase')
          : shape === 'compact' ? t('小方卡', 'Compact') : shape === 'square' ? t('方卡', 'Square')
          : shape === 'portrait' ? t('竖卡', 'Portrait') : t('横幅', 'Landscape');
        const editingContent = controls?.selectedId === id;
        const showEditor = Boolean(editingContent && !focusLayer);
        const widthFlow = block.kind === 'courses' || block.kind === 'about' || block.kind === 'teaching' ||
          block.kind === 'scripts' || block.kind === 'embed' && teacherWidgetSource(block.source ?? '')?.type === 'cuberoot';
        const heading = block.kind === 'section' || block.kind === 'card' && block.variant === 'heading';
        const open = () => {
          if (!suppressClick.current && grid.current) controls?.edit(id, gridColumns(grid.current));
          suppressClick.current = false;
        };
        return <section key={id} id={id} tabIndex={block.kind === 'identity' && editingContent ? -1 : undefined} data-profile-section data-expanded={expanded || undefined} data-profile-kind={block.kind} data-empty={empty || undefined} data-identity-preset={block.kind === 'identity' ? identityLayout(size, block) : undefined}
          data-width-flow={widthFlow || undefined} data-heading={heading || undefined} data-large-heading={heading && size.h >= 1 || undefined}
          data-shape={shape} data-tier={tier} data-tone={block.tone ?? 'surface'}
          data-selected={controls?.selectedId === id || undefined} data-moving={(drag?.id === id && !drag.resize) || undefined} className="teacher-bento-tile"
          style={{ ...itemStyle(rect(4), rect(2)), '--tile-photo-ratio': spec.photo.join(' / '),
            ...(drag?.id === id && {
            '--lift-x': `${drag.offsetX}px`, '--lift-y': `${drag.offsetY}px`,
          }) } as CSSProperties} aria-label={title}>
          {expanded && <button type="button" className="bento-return platform-button" onClick={() => setReading(null)}>
            {t('返回主页', 'Back to profile')}
          </button>}
          <TeacherTileFace title={title} compact={shape === 'compact' && block.kind !== 'identity'} editing={showEditor} selecting={Boolean(controls && !showEditor)}
            expanded={expanded} hasMore={showEditor ? expandEditor?.(size) : !controls && hasMore?.(size)} open={() => openTile(id, showEditor)}>
            {typeof content === 'function' ? content(size, expanded, displayCols, showEditor) : content}
          </TeacherTileFace>
          {controls && !expanded && <>
            {!editingContent && <button type="button" className="teacher-bento-hit" aria-label={t(`编辑${title}`, `Edit ${title}`)}
              onPointerDown={e => start(e, id, null)} onKeyDown={e => keyboard(e, id)} onClick={open} />}
            {!showEditor && <button type="button" className="teacher-bento-grip"
              aria-description={t('方向键移动，Shift 加方向键调整尺寸。', 'Use arrow keys to move, or Shift and an arrow key to resize.')} aria-label={t(`移动${title}`, `Move ${title}`)}
              onPointerDown={e => start(e, id, null, true)} onKeyDown={e => keyboard(e, id)} onClick={editingContent ? undefined : open}><GripVertical size={17} /></button>}
            {!showEditor && !heading && <span className="bento-resize-corner" aria-hidden />}
            {live && <output className="bento-resize-label"><span>{size.w} × {size.h}</span>{sizeLabel}</output>}
            {edges.map(edge => <span key={edge} aria-hidden="true" className="teacher-bento-edge" data-edge={edge}
              onPointerDown={e => start(e, id, edge)} />)}
          </>}
        </section>;
      })}
      {controls?.add && <button className="teacher-bento-add" type="button" style={itemStyle(wideSlot, smallSlot)}
        onClick={() => {
          if (!grid.current) return;
          const cols = gridColumns(grid.current);
          controls.add?.(cols, addSlot(positions(cols), cols));
        }}>
        <Plus size={22} />{t('添加组件', 'Add a block')}
      </button>}
    </div>
    {focusLayer}
  </div>;
}
