'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

type Position = { x: number; y: number };
const inset = 10;
const protectedAreas = [
  '.competition-arena-hud', '.competition-arena-board-toggle', '.competition-arena-score',
  '.competition-stage-upper', '.competition-stage-center', '.competition-stage-reading',
  '.competition-stage-dock', '.competition-arena-duel-grid', '.competition-timer-hotzone',
].join(', ');

function windowBounds(panel: HTMLElement) {
  const viewport = window.visualViewport;
  const { width, height } = panel.getBoundingClientRect();
  const left = (viewport?.offsetLeft ?? 0) + inset;
  const top = (viewport?.offsetTop ?? 0) + inset;
  return {
    left, top, width, height,
    right: Math.max(left, left + (viewport?.width ?? window.innerWidth) - 2 * inset - width),
    bottom: Math.max(top, top + (viewport?.height ?? window.innerHeight) - 2 * inset - height),
  };
}

function clampPosition(position: Position, bounds: ReturnType<typeof windowBounds>) {
  return {
    x: Math.min(bounds.right, Math.max(bounds.left, position.x)),
    y: Math.min(bounds.bottom, Math.max(bounds.top, position.y)),
  };
}

function defaultPosition(panel: HTMLElement, bounds: ReturnType<typeof windowBounds>) {
  const arena = panel.closest('.competition-arena');
  const hud = arena?.querySelector('.competition-arena-hud')?.getBoundingClientRect();
  const dock = arena?.querySelector('.competition-stage-dock')?.getBoundingClientRect();
  const rankToggle = arena?.querySelector('.competition-arena-board-toggle')?.getBoundingClientRect();
  const top = Math.max(hud?.bottom ?? bounds.top, rankToggle?.bottom ?? 0) + inset;
  const bottom = (dock?.top ?? (bounds.bottom + bounds.height)) - bounds.height - inset;
  const occupied = Array.from(arena?.querySelectorAll(protectedAreas) ?? [], area => ({
    rect: area.getBoundingClientRect(),
    weight: area.matches('.competition-timer-hotzone') ? 16
      : area.matches('.competition-stage-center, .competition-stage-reading, .competition-arena-duel-grid') ? 4 : 1,
  })).filter(({ rect }) => rect.width > 0 && rect.height > 0);
  const overlap = ({ x, y }: Position) => occupied.reduce((total, { rect: area, weight }) => {
    const width = Math.max(0, Math.min(x + bounds.width, area.right) - Math.max(x, area.left));
    const height = Math.max(0, Math.min(y + bounds.height, area.bottom) - Math.max(y, area.top));
    return total + width * height * weight;
  }, 0);
  const heights = [top, bottom, bounds.bottom, ...occupied.flatMap(({ rect }) => [
    rect.top - bounds.height - inset, rect.bottom + inset,
  ])];
  const positions = heights.flatMap(y => [bounds.right, bounds.left].map(x => clampPosition({ x, y }, bounds)));
  return positions.reduce((best, position) => overlap(position) < overlap(best) ? position : best);
}

function applyPosition(panel: HTMLElement, position: Position) {
  const left = `${Math.round(position.x)}px`;
  const top = `${Math.round(position.y)}px`;
  if (panel.style.left !== left) panel.style.left = left;
  if (panel.style.top !== top) panel.style.top = top;
}

export function CompetitionVideoWindow({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;
    const measure = () => {
      if (getComputedStyle(node).position !== 'fixed') return;
      applyPosition(node, defaultPosition(node, windowBounds(node)));
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    const stage = node.closest('.competition-arena')?.querySelector('.competition-stage-core');
    const stageObserver = typeof MutationObserver === 'undefined' ? null : new MutationObserver(measure);
    if (stage) {
      observer?.observe(stage);
      stageObserver?.observe(stage, { childList: true, subtree: true,
        attributes: true, attributeFilter: ['data-hide-scramble'] });
    }
    window.addEventListener('resize', measure);
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', measure);
    viewport?.addEventListener('scroll', measure);
    return () => {
      observer?.disconnect();
      stageObserver?.disconnect();
      window.removeEventListener('resize', measure);
      viewport?.removeEventListener('resize', measure);
      viewport?.removeEventListener('scroll', measure);
    };
  }, []);

  return <div ref={panel} className="competition-video-window" data-no-timer data-competition-timer-exempt>
    {children}
  </div>;
}
