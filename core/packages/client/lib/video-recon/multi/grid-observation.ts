import { cornerRGB, localize } from './corner-observation';
import { locatePuzzleCandidates } from './locator-model';
import { estimateCubePose, type CubePoseEstimate } from './locator-pose';
import { refineCubePose } from './locator-refine';
import { measureFrame, type Observation, type Region } from './pixels';
import type { PixelFrame } from './types';

export type GridRegion = Region & { pose?: CubePoseEstimate; refined?: CubePoseEstimate };
export interface GridFrame extends Observation {
  candidates: GridRegion[];
}

/** On large stickerless cubes the tiny caps can be severely clipped on one
 * face and in shadow on its neighbour. Retain dark blue and green plastic,
 * separate specular yellow from white and downweight very pale highlights. */
export function gridRGB(r: number, g: number, b: number) {
  if (r > 218 && g > 219 && Math.abs(r - g) < 16 && b < Math.min(r, g) - 13) {
    const grade = Math.min(255, Math.round(3.5 * (Math.min(r, g) - b) + 82));
    return (grade << 8) | 3;
  }
  if (b > 24 && b < 130 && b - r >= 12 && b - g >= 10 && g - r >= -7 && g - r <= b * .49 && r <= b * .75) {
    return (Math.round(Math.min(255, 55 + 6 * (b - r))) << 8) | 5;
  }
  if (g > 36 && g < 130 && g - r > 18 && g - b > 16) {
    return (Math.round(Math.min(255, 40 + 4 * (g - r))) << 8) | 2;
  }
  if (r > g && g > b && (g - b) / (r - b) < .43 && r < 158 && g > .27 * r) return 15;
  const code = cornerRGB(r, g, b);
  if (!(code & 15) && r > 230 && g > 230 && b >= 215) return 0x6800;
  return code;
}

export function gridFrame(frame: PixelFrame, edge: number, candidates = locatePuzzleCandidates(frame), order?: number): GridFrame {
  const sample = measureFrame(frame, edge, gridRGB);
  const ratio = sample.width / frame.width;
  return { ...sample, candidates: candidates.map(r => {
    const candidate: GridRegion = { x: r.x * ratio, y: r.y * ratio, size: r.size * ratio, confidence: r.confidence };
    const pose = estimateCubePose(frame, r);
    if (pose) {
      candidate.pose = { ...pose, x: pose.x * ratio, y: pose.y * ratio, scale: pose.scale * ratio };
      const p = order && refineCubePose(frame, order, pose);
      if (p) candidate.refined = { ...p, x: p.x * ratio, y: p.y * ratio, scale: p.scale * ratio };
    }
    return candidate;
  }) };
}

/** Suppress persistent coloured objects with a second, independent location
 * pass. Unlike the detector this uses the complete sequence and never uses
 * a logo or a second cube as the sole reference for the scale. */
export function locateGrid(frames: GridFrame[]) {
  const { side, spots } = localize(frames);
  const seeds = frames.map((row, i) => {
    let value = -Infinity, best: GridRegion | undefined;
    for (const r of row.candidates) {
      if (!r.pose) continue;
      const ratio = Math.abs(Math.log(r.size / side));
      const score = r.confidence + .12 * r.pose.confidence - .36 * ratio
        - Math.hypot(r.x - spots[i].x, r.y - spots[i].y) / side;
      if (score > value) { best = r; value = score; }
    }
    return best;
  });
  const sizes = seeds.flatMap(c => c?.pose ? [3 * c.pose.scale] : []).sort((a, b) => a - b);
  const typical = sizes[Math.floor(.52 * sizes.length)] || .8 * side;
  return { spots, seeds, typical };
}
