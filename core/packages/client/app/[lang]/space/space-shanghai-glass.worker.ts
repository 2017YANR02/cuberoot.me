import { projectGlass, type SkylineInput } from './space-shanghai-glass-rays';

self.onmessage = ({ data }: MessageEvent<SkylineInput>) => {
  const pixels = projectGlass(data);
  self.postMessage(pixels, { transfer: [pixels.buffer] });
};
