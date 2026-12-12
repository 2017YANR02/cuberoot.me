export type HoverPoint = { x: number; y: number };
export const MENU_AIM_DELAY = 300;

// Project the pointer onto the near edge of the open menu. For a side
// menu the two axes swap roles, but the same triangle protects the path.
export function insideFlyoutTriangle(origin: HoverPoint, point: HoverPoint,
  panel: Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>, side: 'below' | 'right' = 'below') {
  const horizontal = side === 'right';
  const depth = horizontal ? panel.left - origin.x : panel.top - origin.y;
  const advance = horizontal ? point.x - origin.x : point.y - origin.y;
  if (advance <= 0 || advance > depth) return false;
  const start = horizontal ? origin.y : origin.x;
  const projected = start + ((horizontal ? point.y : point.x) - start) * depth / advance;
  return horizontal ? projected >= panel.top && projected <= panel.bottom
    : projected >= panel.left && projected <= panel.right;
}
