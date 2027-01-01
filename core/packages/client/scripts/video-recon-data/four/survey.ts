import { createFocusPilot, focusBox } from '../../../lib/video-recon/multi/four-focus';
import type { PixelFrame } from '../../../lib/video-recon/multi/types';

export function createSurvey(start: number, end: number) {
  const pilot = createFocusPilot();
  const skip = (end - start) / Math.min(157, Math.ceil((end - start) * 8));
  let next = start;
  let frames = 0;
  function select(time: number) {
    frames++;
    if (time < next - 1e-6) return false;
    next += skip;
    return true;
  }
  return {
    select,
    sample: pilot.add,
    add(frame: PixelFrame) {
      if (select(frame.time)) pilot.add(frame);
    },
    finish: () => ({
      frames,
      crop: focusBox(pilot) ?? { x: 0, y: 0, width: 1, height: 1 },
      summary: pilot.summarize(),
    }),
  };
}
