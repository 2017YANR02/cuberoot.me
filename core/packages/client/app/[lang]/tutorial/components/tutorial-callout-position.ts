import type { CalloutPosition, CalloutTail } from './course-template/lesson';

// The rounded apex of the 8 px ChatBubble tail is 0.3 px in from the end.
const tailReach = 7.7;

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
  const tip = Math.max(8, Math.min(along - 8, (target - start) / scale));
  return {
    x: vertical ? target - tip * scale : x - offset.x * scale,
    y: vertical ? y - offset.y * scale : target - tip * scale,
    width: size.width, scale, tip,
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
