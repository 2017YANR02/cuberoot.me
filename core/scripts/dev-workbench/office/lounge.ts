import { armchairs, coffeeBar, couch, tea } from './layout.ts';
import type { RestPose } from './lounge-paint.ts';
import type { Point, Rect } from './navigation.ts';

export type LoungeAction = Exclude<RestPose, 'sip'>;
export const loungeActions = ['nap', 'sit', 'read'] as const;
export const loungeCenter = { x: 720, y: 651 };
const [readingChair, easyChair] = armchairs;
const tray = { x: coffeeBar.x + 34, y: coffeeBar.y + 37.5 };

// Keep the walker's collision circle on a reachable part of the floor. Only
// its pose moves onto the cushion, and it returns to this spot before walking.
export const places = {
  nap: {
    stand: { x: couch.x + couch.w - 22, y: couch.y + couch.h + 17 },
    center: { x: couch.x + couch.w / 2, y: couch.y + couch.h / 2 },
    angle: 0,
  },
  read: {
    stand: { x: readingChair.x - 54, y: readingChair.y + 29 },
    center: readingChair,
    angle: readingChair.a,
  },
  sit: {
    stand: { x: easyChair.x - 25, y: easyChair.y - 49 },
    center: easyChair,
    angle: easyChair.a,
  },
  sip: {
    stand: { x: tray.x, y: coffeeBar.y - 21 },
    // drawRestPose places the cup 42px below the hands' origin on pickup.
    center: { x: tray.x, y: tray.y - 42 },
    angle: 0,
  },
} satisfies Record<RestPose, { stand: Point; center: Point; angle: number }>;

function chair({ x, y }: Point): Rect {
  return { x: x - 32, y: y - 32, w: 64, h: 64 };
}
export const loungeSpots = [
  { name: 'sofa', action: 'nap', area: couch },
  { name: 'book', action: 'read', area: { ...tea, w: tea.w * 0.55 } },
  { name: 'reader', action: 'read', area: chair(readingChair) },
  { name: 'chair', action: 'sit', area: chair(easyChair) },
] as const;

export function isLoungeAction(value: unknown): value is LoungeAction {
  return value === 'nap' || value === 'sit' || value === 'read';
}

export function inLounge({ x, y }: Point) {
  return x >= 474 && x <= 966 && y >= 559;
}

export function nearbyFurniture(point: Point): LoungeAction | undefined {
  if (!inLounge(point)) return;
  let closest: LoungeAction | undefined;
  let best = 47;
  for (const { action, area: { x, y, w, h } } of loungeSpots) {
    const distance = Math.hypot(Math.max(0, x - point.x, point.x - x - w), Math.max(0, y - point.y, point.y - y - h));
    if (distance < best) {
      closest = action;
      best = distance;
    }
  }
  return closest;
}
