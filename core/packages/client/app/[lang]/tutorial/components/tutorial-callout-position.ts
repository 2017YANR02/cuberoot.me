import type { CalloutPosition, CalloutTail } from './course-template/lesson';

// The rounded apex of the 8 px ChatBubble tail is 0.3 px in from the end.
export const tailReach = 7.7;

// Fit the text on the chosen side of the anchor. Along the other axis the
// tail can slide on the bubble edge, so a line wrap never moves its tip.
export function fitCallout(point: CalloutPosition & { tail: CalloutTail }, canvas: DOMRect,
  measure: (width: number) => DOMRect) {
  const { tail } = point;
  const x = point.x * canvas.width, y = point.y * canvas.height;
  const vertical = tail === 'top' || tail === 'bottom';
  const room = tail === 'left' ? canvas.width - x : tail === 'right' ? x
    : tail === 'top' ? canvas.height - y : y;
  const extent = vertical ? canvas.width : canvas.height;
  const target = vertical ? x : y;
  const fit = (size: DOMRect) => Math.min(1, extent / (vertical ? size.width : size.height),
    room / ((vertical ? size.height : size.width) + tailReach));
  // Wrap first. For shallow spaces, one wider line can fit at a larger font
  // than shrinking a two-line note to the available height.
  const width = vertical ? canvas.width : Math.max(80, room - tailReach);
  let size = measure(width);
  if (fit(size) < 1) {
    const wider = measure(width * 1.5);
    if (fit(wider) > fit(size)) size = wider;
  }
  const along = vertical ? size.width : size.height;
  const scale = Math.max(.5, fit(size));
  const offset = calloutTipOffset(tail, size.width, size.height);
  const centered = target - along * scale / 2;
  const start = Math.max(0, Math.min(extent - along * scale, centered));
  const tip = Math.max(0, Math.min(along, (target - start) / scale));
  return {
    x: vertical ? target - tip * scale : x - offset.x * scale,
    y: vertical ? y - offset.y * scale : target - tip * scale,
    width: size.width, height: size.height, scale, tip,
  };
}

export function calloutTipOffset(tail: CalloutTail, width: number, height: number) {
  switch (tail) {
    case 'top': return { x: width / 2, y: -tailReach };
    case 'bottom': return { x: width / 2, y: height + tailReach };
    case 'left': return { x: -tailReach, y: height / 2 };
    case 'right': return { x: width + tailReach, y: height / 2 };
  }
}

// Try the author's preferred side first. Later bubbles avoid already placed
// siblings, without feeding their geometry back into earlier bubbles.
export function placeAnchoredCallout(point: CalloutPosition & { tail: CalloutTail }, canvas: DOMRect,
  measure: (width: number) => DOMRect, occupied: DOMRect[], follow = false) {
  const choices = new Set<CalloutTail>([point.tail, point.y > .5 ? 'top' : 'bottom',
    point.x > .5 ? 'left' : 'right', 'top', 'bottom', 'left', 'right']);
  let best: (ReturnType<typeof fitCallout> & { tail: CalloutTail; reach: number }) | undefined;
  let penalty = Infinity;
  for (const tail of choices) {
    const box = fitCallout({ ...point, tail }, canvas, measure);
    // Move the copy away from a tracked sticker without moving the apex.
    // The available margin also caps the tail on a small player.
    const room = tail === 'bottom' ? box.y : tail === 'top' ? canvas.height - box.y - box.height * box.scale
      : tail === 'right' ? box.x : canvas.width - box.x - box.width * box.scale;
    const extension = follow ? Math.max(0, Math.min(room - 8, Math.min(canvas.width, canvas.height) * .21)) : 0;
    const reach = tailReach + extension / box.scale;
    if (tail === 'top') box.y += extension;
    if (tail === 'bottom') box.y -= extension;
    if (tail === 'left') box.x += extension;
    if (tail === 'right') box.x -= extension;
    const right = box.x + box.width * box.scale;
    const bottom = box.y + box.height * box.scale;
    const overflow = Math.max(0, -box.x, -box.y, right - canvas.width, bottom - canvas.height);
    const overlap = occupied.reduce((sum, rect) => {
      const x = Math.min(right, rect.right - canvas.left + 5) - Math.max(box.x, rect.left - canvas.left - 5);
      const y = Math.min(bottom, rect.bottom - canvas.top + 5) - Math.max(box.y, rect.top - canvas.top - 5);
      return sum + Math.max(0, x) * Math.max(0, y);
    }, 0);
    const cost = overflow * 100000 + overlap + (1 - box.scale) * 100;
    if (cost < penalty) { best = { ...box, tail, reach }; penalty = cost; }
    if (cost === 0) break;
  }
  return best!;
}
