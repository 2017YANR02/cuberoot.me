import type { CalloutTail } from './course-template/lesson';

// The rounded apex of the 8 px ChatBubble tail is 0.3 px in from the end.
const tailReach = 7.7;

export function calloutTipOffset(tail: CalloutTail, width: number, height: number) {
  switch (tail) {
    case 'top': return { x: width / 2, y: -tailReach };
    case 'bottom': return { x: width / 2, y: height + tailReach };
    case 'left': return { x: -tailReach, y: height / 2 };
    case 'right': return { x: width + tailReach, y: height / 2 };
  }
}
