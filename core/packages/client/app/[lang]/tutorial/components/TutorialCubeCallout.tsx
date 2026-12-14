'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import ChatBubble, { type ChatBubbleProps, type ChatBubbleTail } from '@/components/ChatBubble';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import type { CalloutPosition, CalloutTail } from './course-template/lesson';
import { calloutTipOffset, fitCallout } from './tutorial-callout-position';
import './tutorial-cube-callout.css';

type Placement = 'left' | 'right' | 'above' | 'below' | 'hidden';
const tailByPlacement: Record<Placement, ChatBubbleTail> = {
  left: 'right', right: 'left', above: 'bottom', below: 'top', hidden: 'none',
};

const placementByTail = { top: 'below', bottom: 'above', left: 'right', right: 'left' } satisfies Record<CalloutTail, Placement>;

const gutter = 8; // Leave room for the bubble's tail at the pane boundary.

export default function TutorialCubeCallout({
  side = 'right', anchorY = .5, cubeRadiusRatio = .39, player, targetStickers, paneRef, requireAnchor,
  followRotation = true, preferBelowForLowerTarget = false, keepInsideCanvas = false, fixedPosition, ...props
}: Omit<ChatBubbleProps, 'tail' | 'ref'> & {
  side?: 'left' | 'right';
  anchorY?: number;
  cubeRadiusRatio?: number;
  player?: RefObject<AlgPlayerHandle | null> | (() => AlgPlayerHandle | null);
  targetStickers?: readonly string[];
  paneRef?: RefObject<HTMLElement | null>;
  requireAnchor?: boolean;
  followRotation?: boolean;
  preferBelowForLowerTarget?: boolean;
  keepInsideCanvas?: boolean;
  fixedPosition?: CalloutPosition;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement>('hidden');
  const targetKey = targetStickers?.join(',');

  useLayoutEffect(() => {
    const layer = overlay.current;
    const note = bubble.current;
    const pane = paneRef?.current ?? layer?.closest('.lbl-demonstration, .f2l-video-viewport, .f2l-case-introduction');
    const canvas = layer?.closest('.sim-stage') ?? pane?.querySelector('[data-selected="true"] .sim-stage, .f2l-concept-cube .sim-stage');
    if (!layer || !note || !pane || !canvas) return;
    const caption = pane.querySelector('.f2l-concept-caption, .f2l-case-narration');
    const owner = canvas.ownerDocument;
    const view = owner.defaultView;
    const viewport = view?.visualViewport;
    let frame = 0;
    const stickers = targetKey ? targetKey.split(',') : [];
    const getPlayer = () => typeof player === 'function' ? player() : player?.current;
    // Keep the first projection in canvas coordinates so a resize can refit the bubble.
    let anchor: { x: number; y: number } | null | undefined;

    const update = () => {
      frame = 0;
      const origin = layer.offsetParent?.getBoundingClientRect();
      const cube = canvas.getBoundingClientRect();
      const bounds = keepInsideCanvas ? cube : pane.getBoundingClientRect();
      const copy = caption?.getBoundingClientRect();
      if (!origin || !cube.width || !cube.height) {
        setPlacement('hidden');
        return;
      }

      const cx = cube.left + cube.width / 2;
      const cy = cube.top + cube.height / 2;
      // The renderer centers the cube in the canvas with transparent space around it.
      const radius = Math.min(cube.width, cube.height) * cubeRadiusRatio;
      const vx = viewport?.offsetLeft ?? 0;
      const vy = viewport?.offsetTop ?? 0;
      const left = Math.max(bounds.left, vx) + gutter;
      const top = Math.max(bounds.top, vy) + gutter;
      let right = Math.min(bounds.right, vx + (viewport?.width ?? owner.documentElement.clientWidth)) - gutter;
      let bottom = Math.min(bounds.bottom, vy + (viewport?.height ?? owner.documentElement.clientHeight)) - gutter;
      if (copy?.width && copy.height) {
        if (copy.left > cx) right = Math.min(right, copy.left - gutter);
        else if (copy.top > cy) bottom = Math.min(bottom, copy.top - gutter);
      }

      const measure = (width: number) => {
        layer.style.width = `${Math.max(1, Math.floor(width))}px`;
        return note.getBoundingClientRect();
      };
      // ChatBubble's SVG extends beyond its border box to draw the tail.
      const fitsWidth = () => note.scrollWidth <= note.clientWidth + gutter + 1;
      const place = (next: Placement, x: number, y: number, width: number) => {
        layer.style.width = `${Math.ceil(width)}px`;
        layer.style.left = `${x - origin.left}px`;
        layer.style.top = `${y - origin.top}px`;
        setPlacement(next);
      };

      layer.style.transform = '';
      layer.style.removeProperty('--tutorial-tip');
      if (fixedPosition?.tail && keepInsideCanvas) {
        // Saved positions are canvas-relative. Scrolling the page or showing
        // browser chrome must not change the anchor or the wrapping budget.
        const box = fitCallout({ ...fixedPosition, tail: fixedPosition.tail }, cube, measure);
        layer.style.transformOrigin = 'top left';
        layer.style.transform = `scale(${box.scale})`;
        layer.style.setProperty('--tutorial-tip', `${box.tip}px`);
        place(placementByTail[fixedPosition.tail], cube.left + box.x, cube.top + box.y, box.width);
        return;
      }

      const placeInCanvas = (point: CalloutPosition) => {
        const minX = Math.max(left, cube.left + gutter);
        const maxX = Math.min(right, cube.right - gutter);
        const minY = Math.max(top, cube.top + gutter);
        const maxY = Math.min(bottom, cube.bottom - gutter);
        const size = measure(maxX - minX);
        const offset = point.tail ? calloutTipOffset(point.tail, size.width, size.height) : { x: size.width / 2, y: size.height / 2 };
        const x = Math.max(minX, Math.min(maxX - size.width, cube.left + point.x * cube.width - offset.x));
        const y = Math.max(minY, Math.min(maxY - size.height, cube.top + point.y * cube.height - offset.y));
        place(point.tail ? placementByTail[point.tail] : point.y > .63 ? 'below' : 'above', x, y, size.width);
      };

      if (fixedPosition) {
        placeInCanvas(fixedPosition);
        return;
      }

      if (stickers.length && (followRotation || anchor === undefined)) {
        const projected = getPlayer()?.getStickerAnchor?.(stickers);
        anchor = projected
          ? { x: (projected.x - cube.left) / cube.width, y: (projected.y - cube.top) / cube.height }
          : null;
      }
      if (requireAnchor && !anchor) {
        place('hidden', origin.left, origin.top, 0);
        return;
      }
      const targetX = anchor ? cube.left + cube.width * anchor.x : cx;
      const targetY = cube.top + cube.height * (anchor?.y ?? anchorY);
      const lowerTarget = preferBelowForLowerTarget && anchor && anchor.y > .65;
      if (lowerTarget) {
        const size = measure(right - left);
        const stageBottom = Math.min(bottom, cube.bottom - gutter / 2);
        const y = Math.min(stageBottom - size.height, Math.max(cy + radius + gutter, targetY + gutter));
        if (y >= targetY && size.width <= right - left && fitsWidth()) {
          const x = Math.min(right - size.width, Math.max(left, targetX - size.width / 2));
          place('below', x, y, size.width);
          return;
        }
      }
      let fallback: { placement: Placement; x: number; y: number; width: number } | undefined;
      const preferredSides = anchor ? [side, side === 'right' ? 'left' : 'right'] as const : [side];
      for (const direction of preferredSides) {
        const nearEdge = cx + (radius + gutter) * (direction === 'right' ? 1 : -1);
        const sideWidth = direction === 'right' ? right - nearEdge : nearEdge - left;
        if (sideWidth <= 0) continue;
        const size = measure(sideWidth);
        const text = getComputedStyle(note);
        const maxSideLines = Number(text.getPropertyValue('--tutorial-callout-side-lines')) || 2;
        const sideHeight = maxSideLines * parseFloat(text.lineHeight) + parseFloat(text.paddingTop) + parseFloat(text.paddingBottom);
        if (size.height <= sideHeight + 1 && size.height <= bottom - top && fitsWidth()) {
          const centered = targetY - size.height / 2;
          const y = Math.min(bottom - size.height, Math.max(top, centered));
          const x = direction === 'right' ? nearEdge : nearEdge - size.width;
          if (!anchor || Math.abs(centered - y) < 1) {
            place(direction, x, y, size.width);
            return;
          }
          fallback ??= { placement: direction, x, y, width: size.width };
        }
      }

      if (!lowerTarget) {
        const aboveBottom = Math.min(bottom, cy - radius - gutter);
        const size = measure(right - left);
        if (size.width <= right - left && size.height <= aboveBottom - top && fitsWidth()) {
          const centered = targetX - size.width / 2;
          const x = Math.min(right - size.width, Math.max(left, centered));
          if (!fallback || Math.abs(centered - x) < 1) {
            place('above', x, aboveBottom - size.height, size.width);
            return;
          }
        }
      }
      if (fallback) {
        place(fallback.placement, fallback.x, fallback.y, fallback.width);
        return;
      }
      if (keepInsideCanvas) {
        placeInCanvas({ x: anchor?.x ?? .5, y: lowerTarget ? .87 : .13 });
        return;
      }
      place('hidden', origin.left, origin.top, 0);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const unsubscribe = followRotation && stickers.length ? getPlayer()?.subscribeRenderedView?.(schedule) : undefined;
    const observer = new ResizeObserver(schedule);
    observer.observe(pane);
    observer.observe(canvas);
    observer.observe(note);
    if (caption) observer.observe(caption);
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    view?.addEventListener('resize', schedule);
    update();
    return () => {
      unsubscribe?.();
      observer.disconnect();
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      view?.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [side, anchorY, cubeRadiusRatio, player, targetKey, paneRef, requireAnchor, followRotation, preferBelowForLowerTarget, keepInsideCanvas, fixedPosition]);

  return <div className="tutorial-cube-callout" ref={overlay} data-placement={placement}>
    <ChatBubble {...props} ref={bubble} tail={fixedPosition?.tail ?? tailByPlacement[placement]} />
  </div>;
}
