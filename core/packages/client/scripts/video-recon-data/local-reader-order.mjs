import { sparseRate } from '../../lib/video-recon/multi/native/reader-order.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const probe = promisify(execFile);

export { sparseRate };

/** Sparse recordings leave very few frames between turns. Give the
 * independent four-layer reader the full budget in that case. A missing
 * rate is never a reason to reject a recording or skip the grid reader. */
export async function fourFirst(movie, signal) {
  signal?.throwIfAborted();
  try {
    const { stdout } = await probe('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate',
      '-of', 'default=noprint_wrappers=1:nokey=1', movie,
    ], { signal, timeout: 2000, maxBuffer: 4096 });
    const [frames, seconds] = stdout.trim().split('/').map(Number);
    return sparseRate(frames / seconds);
  } catch {
    signal?.throwIfAborted();
    return false;
  }
}
