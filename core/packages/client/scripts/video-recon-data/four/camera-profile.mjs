import { sparseRate } from '../../../lib/video-recon/multi/native/reader-order.mjs';

// Preserve the ordinary bidirectional reader for low-rate footage. At higher
// frame rates, try the sustained pickup in the view that has enough detail
// for it. Use the same geometry test as the guided reader.
export function cameraProfile(times, { frames, w, h, typical }) {
  if (times?.length !== frames || frames < 75 || frames > 2400) return;
  const fps = (frames - 1) / (times.at(-1) - times[0]);
  if (!(fps > 0 && fps <= 60.5) || sparseRate(fps)) return;
  if (Math.abs(w - h) > 1) return 'steady';
  return Math.min(w, h) / typical >= 7 ? 'expanded' : 'motion';
}

export function sustained(profile) {
  return profile === 'motion' || profile === 'steady';
}
