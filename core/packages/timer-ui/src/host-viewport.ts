import { useSyncExternalStore } from 'react';
import './host-viewport.css';

export interface ViewportRect { x: number; y: number; width: number; height: number }
export interface HostViewportLayout {
  bounds: ViewportRect;
  content: ViewportRect;
  bar?: ViewportRect;
  hinge?: ViewportRect;
  secondHinge?: ViewportRect;
  constrainedPane?: boolean;
  flatFoldPortrait?: boolean;
  topBar?: ViewportRect;
}

/** Native pixels relative to the WebView after the system bars have been excluded. */
export interface FoldFrame {
  width: number;
  height: number;
  expanded: boolean;
  hinge?: ViewportRect;
  secondHinge?: ViewportRect;
}

function foldViewport(frame: FoldFrame, width: number, height: number): HostViewportLayout | null {
  if (!(frame.width > 0 && frame.height > 0 && width > 0 && height > 0)) return null;
  const bounds = { x: 0, y: 0, width, height };
  const strips: ViewportRect[] = [];
  for (const crease of [frame.hinge, frame.secondHinge]) {
    if (!crease) continue;
    const horizontal = crease.width > crease.height;
    const extent = horizontal ? height : width;
    const scale = extent / (horizontal ? frame.height : frame.width);
    // A split window or keyboard can clip just part of the hinge strip.
    const origin = (horizontal ? crease.y : crease.x) * scale;
    const start = Math.max(0, origin);
    const end = Math.min(extent, origin + (horizontal ? crease.height : crease.width) * scale);
    if (end >= start && end > 0 && start < extent && (start > 0 || end < extent)) {
      strips.push(horizontal
        ? { x: 0, y: start, width, height: end - start }
        : { x: start, y: 0, width: end - start, height });
    }
  }
  // Native APIs enumerate physical hinges, which can reverse after rotation.
  strips.sort((a, b) => a.x - b.x || a.y - b.y);
  let hinge = strips.at(0);
  let secondHinge = strips.at(1);
  // A keyboard or a narrow split can leave too little room for two panes.
  // Keep both navigation and the timer in the larger continuous area then.
  let content = bounds;
  const stacked = hinge && hinge.width > hinge.height;
  const last = secondHinge ?? hinge;
  if (hinge && last && (stacked
    ? width < 360 || Math.min(hinge.y, height - last.y - last.height) < 224 ||
      (secondHinge && secondHinge.y - hinge.y - hinge.height < 224)
    : hinge.x < 264 || width - last.x - last.width < (secondHinge ? 200 : 280) || height < 224 ||
      (secondHinge && secondHinge.x - hinge.x - hinge.width < 280))) {
    content = singlePane(bounds, hinge, undefined, secondHinge);
    hinge = secondHinge = undefined;
  }
  const railTop = hinge && stacked ? hinge.y + hinge.height : content.y;
  const railHeight = (secondHinge && stacked ? secondHinge.y : content.y + content.height) - railTop;
  // On a bent phone even a top navigation row would displace the fold by its height.
  const rail = railHeight >= 224 && (hinge || (frame.expanded && content.width >= 600));
  if (!rail && !hinge && content === bounds) return null;
  return {
    bounds, hinge, secondHinge, constrainedPane: content !== bounds,
    content: rail ? { ...content, x: content.x + 64, width: content.width - 64 } : content,
    bar: rail ? { x: content.x + 6, y: railTop + 8, width: 52, height: railHeight - 16 } : undefined,
  };
}

// Native layout and browser resize can arrive in either order on a display switch.
export function observeFoldFrame() {
  let frame: FoldFrame | undefined;
  const apply = () => {
    const next = frame ? foldViewport(frame, window.innerWidth, window.innerHeight) : null;
    if (next || layout) setHostViewportLayout(next);
  };
  window.addEventListener('resize', event => { if (event.isTrusted && frame) apply(); });
  return (next: FoldFrame) => { frame = next; apply(); };
}

let layout: HostViewportLayout | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
let observing = false;

function updateSafeInsets() {
  const rect = getUsableViewport();
  const root = document.documentElement;
  const folded = Boolean(layout?.hinge || layout?.constrainedPane);
  root.toggleAttribute('data-host-pane', folded);
  root.toggleAttribute('data-host-compact-pane', folded && rect.width <= 720);
  for (const [edge, pixels] of Object.entries({
    left: rect.offsetLeft, top: rect.offsetTop,
    right: window.innerWidth - rect.offsetLeft - rect.width,
    bottom: window.innerHeight - rect.offsetTop - rect.height,
  })) root.style.setProperty(`--host-safe-${edge}`, `${Math.max(0, pixels)}px`);
}

/** Native hosts supply geometry, never product navigation or device names. */
export function setHostViewportLayout(value: HostViewportLayout | null) {
  layout = value;
  const root = document.documentElement;
  root.toggleAttribute('data-host-viewport', Boolean(value));
  root.toggleAttribute('data-host-hinge', Boolean(value?.hinge));
  const bar = value?.topBar;
  root.toggleAttribute('data-host-top-bar', Boolean(bar));
  for (const [edge, pixels] of Object.entries({
    left: bar?.x,
    width: bar?.width,
    'content-left': bar && value ? value.content.x : undefined,
    'content-right': bar && value ? value.bounds.width - value.content.x - value.content.width : undefined,
    'content-offset': bar && value ? value.content.y - bar.y : undefined,
    top: bar?.y,
    right: value && bar ? value.bounds.width - bar.x - bar.width : undefined,
    height: bar?.height,
  })) {
    if (pixels === undefined) root.style.removeProperty(`--host-top-bar-${edge}`);
    else root.style.setProperty(`--host-top-bar-${edge}`, `${pixels}px`);
  }
  if (!observing) {
    observing = true;
    window.addEventListener('resize', updateSafeInsets);
    window.visualViewport?.addEventListener('resize', updateSafeInsets);
    window.visualViewport?.addEventListener('scroll', updateSafeInsets);
  }
  updateSafeInsets();
  listeners.forEach(listener => listener());
  // Existing fixed-menu and visible-height observers also need a layout pass.
  window.dispatchEvent(new Event('resize'));
}

export function useHostViewportLayout() {
  return useSyncExternalStore(subscribe, () => layout, () => null);
}

/** Intersect native usable content with zoom/keyboard geometry, in client coordinates. */
export function getUsableViewport(anchor?: { x: number; y: number; width?: number; height?: number }) {
  const visual = window.visualViewport;
  const offsetLeft = visual?.offsetLeft ?? 0;
  const offsetTop = visual?.offsetTop ?? 0;
  const width = visual && visual.width > 0 ? visual.width : (document.documentElement.clientWidth || window.innerWidth);
  const height = visual && visual.height > 0 ? visual.height : (document.documentElement.clientHeight || window.innerHeight);
  const content = layout?.content;
  const x = Math.max(offsetLeft, content?.x ?? 0);
  const y = Math.max(offsetTop, content?.y ?? 0);
  const right = Math.min(offsetLeft + width, content ? content.x + content.width : Infinity);
  const bottom = Math.min(offsetTop + height, content ? content.y + content.height : Infinity);
  const rect = singlePane({ x, y, width: right - x, height: bottom - y }, layout?.hinge, anchor, layout?.secondHinge);
  return { offsetLeft: rect.x, offsetTop: rect.y, width: rect.width, height: rect.height };
}

/** Place a single-surface view on the anchor's side, or in the larger pane. */
export function singlePane(content: ViewportRect, hinge?: ViewportRect,
  anchor?: { x: number; y: number; width?: number; height?: number }, secondHinge?: ViewportRect): ViewportRect {
  if (!hinge) return { ...content, width: Math.max(0, content.width), height: Math.max(0, content.height) };
  const horizontal = hinge.width > hinge.height;
  let start = horizontal ? content.y : content.x;
  const end = start + (horizontal ? content.height : content.width);
  const center = anchor && (horizontal ? anchor.y + (anchor.height ?? 0) / 2 : anchor.x + (anchor.width ?? 0) / 2);
  let bestStart = start;
  let bestSize = 0;
  let bestDistance = Infinity;
  const consider = (limit: number) => {
    const size = limit - start;
    if (size <= 0) return;
    const distance = center === undefined ? 0 : Math.max(0, start - center, center - limit);
    if (distance < bestDistance || (distance === bestDistance && size > bestSize)) {
      bestStart = start;
      bestSize = size;
      bestDistance = distance;
    }
  };
  for (const strip of [hinge, secondHinge]) {
    if (!strip) continue;
    const near = horizontal ? strip.y : strip.x;
    if (near >= end) break;
    consider(near);
    start = Math.max(start, near + (horizontal ? strip.height : strip.width));
  }
  consider(end);
  return horizontal ? { ...content, y: bestStart, height: bestSize } : { ...content, x: bestStart, width: bestSize };
}
