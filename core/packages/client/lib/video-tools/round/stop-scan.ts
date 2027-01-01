import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { scanFrames } from './scan-frames';
import { sceneCutTime } from './timing';
import { hz } from './locate';
import { turnMotion } from './turn-signals';
import type { Source } from './project';

export async function scan(source: Source, signal: AbortSignal, progress: (time: number) => void, withTurns = false) {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(source.file) });
  const motion: number[] = [], cuts: number[] = [];
  try {
    const width = 64, height = 36;
    const measure = withTurns ? turnMotion(width, height) : undefined;
    const turns: number[] = [];
    const last = new Uint8Array(width * height);
    for await (const frame of scanFrames(input, source, { width, height, fps: hz, start: 0, stop: source.duration }, signal)) {
      if (measure) turns.push(frame ? measure(frame.pixels) : 0);
      if (!frame) { motion.push(0); continue; }
      const { pixels } = frame;
      let energy = 0, changed = 0;
      for (let k = 0; k < last.length; k++) {
        const gray = (pixels[k * 4] + 2 * pixels[k * 4 + 1] + pixels[k * 4 + 2]) >> 2;
        const diff = Math.abs(gray - last[k]);
        last[k] = gray;
        if (diff > 24) changed++;
        // Favour the table over the background and spectators.
        if (k >= width * 21 && k < width * 34 && k % width >= 8 && k % width < 56) energy += diff;
      }
      if (motion.length && changed > last.length * .32) {
        cuts.push(sceneCutTime(source.timeline, frame.timestamp, motion.length / hz));
      }
      motion.push(!motion.length || changed > last.length * .32 ? 0 : energy / (48 * 13));
      if (motion.length % hz === 0) progress(motion.length / hz);
    }
    return { motion, cuts, turns };
  } finally { input.dispose(); }
}
