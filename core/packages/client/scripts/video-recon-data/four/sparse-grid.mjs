// Independent image analysis only. Cross-frame localization always runs on
// the caller after it has collected all of the original presentation times.
import { gridFrame } from '../../../lib/video-recon/multi/grid-observation.ts';
import { fitGrid } from '../../../lib/video-recon/multi/grid-fit.ts';

self.onmessage = ({ data }) => {
  if (data.pixels) {
    const frame = gridFrame(data.pixels, 384, undefined, 4);
    self.postMessage(frame, [frame.ink.buffer, frame.light.buffer]);
  } else {
    self.postMessage(data.batch.map(([frame, spot, seed]) => fitGrid(frame, 4, spot, seed, data.typical)));
  }
};
