import { ftoActions, ftoGrips, gripPose } from './fto-actions';
import { clamp } from './fto-observation';
import { dot } from './projection';
import type { FtoPause } from './fto-states';
import type { FtoTrack } from './fto-trajectory';

const transitions = ftoGrips.map(({to:rigid}, grip) => ftoActions.map((move, action) => {
  const to = move.to.map(i => rigid[i]);
  const inverse = new Uint16Array(72);
  to.forEach((j,i) => inverse[j] = i);
  return { action, grip, to, inverse };
}));

export interface FtoLink {
  action: number;
  grip: number;
  to: Uint16Array;
  inverse: Uint16Array;
  overlap: number;
  loss: number;
  angle: number;
  score: number;
}

export function ftoLinks(track: FtoTrack[], a: FtoPause, b: FtoPause) {
  const p = track[Math.max(a.center, a.end-3)].pose;
  const q = track[Math.min(b.center, b.start+3)].pose;
  const options: FtoLink[] = [];
  for (const [r, group] of transitions.entries()) {
    const other = gripPose(q, r);
    const trace = dot(p.right, other.right) + dot(p.up, other.up) + dot(p.toward, other.toward);
    const angle = Math.acos(clamp((trace-1)/2, -1, 1));
    const motion = 1.8*angle*angle/Math.PI;
    for (const entry of group) {
      let overlap = 0, loss = 0;
      for (let i = 0; i < 72; i++) {
        const j = entry.to[i], w = Math.min(a.weight[i], b.weight[j]);
        overlap += w;
        if (a.ink[i] !== b.ink[j]) loss += w;
      }
      const score = .17 * overlap - loss - motion - (entry.action ? .68 : 0);
      options.push({ ...entry, angle, overlap, loss, score });
    }
  }
  options.sort((a,b) => b.score-a.score);
  return options.filter((option,i) => option.grip === 0 || (i < 30 && option.score >= options[0].score - 3.5));
}
