import type { Group } from 'three';
import { makeConeField } from './cone';
import { finishBox } from './finish-box';
import type { Slalom } from './slalom';

/** Draw only cones currently sliding, tipping, or newly reset. */
export function slalomField(track: Group, course: Slalom) {
  const { box, cones } = course;
  const field = makeConeField(cones);
  track.add(field.root, finishBox(box.z, box.width, box.length));
  const painted = new Float64Array(cones.length).fill(-1);
  const friction = 9.81 * .68;
  return (now: number) => {
    let moving = false;
    for (let i = 0; i < cones.length; ++i) {
      const { impact, heading, slide } = cones[i];
      if (impact === null) {
        if (painted[i] !== -1) field.setPose(i, 0, 0, 0, 0);
        painted[i] = -1;
        continue;
      }
      if (painted[i] === impact) continue;
      const age = Math.max(0, now - impact);
      const t = Math.min(age, slide / friction);
      const distance = (slide - friction * t * .5) * t;
      // A soft cone pivots on its base, then loses the remaining angular
      // energy in a short bounce. Sliding and tipping have separate clocks.
      const drop = .34 / (1 + .22 * slide);
      const rebound = Math.max(0, (age - drop) / .13);
      const tilt = Math.PI / 2 * Math.min(1, (age / drop) ** 1.5)
        - (rebound < 1 ? .16 * Math.sin(rebound * Math.PI) : 0);
      field.setPose(i, tilt, heading, Math.sin(heading) * distance, -Math.cos(heading) * distance);
      if (age >= slide / friction && rebound >= 1) painted[i] = impact;
      else moving = true;
    }
    return moving;
  };
}

// The rubber base thumps once, followed by the thin shell flexing back
// and scraping the tarmac. Cached on the trial mixer after the first hit.
export function coneStrike(ctx: BaseAudioContext) {
  const clip = ctx.createBuffer(1, Math.ceil(.32 * ctx.sampleRate), ctx.sampleRate);
  const samples = clip.getChannelData(0);
  let seed = 17, low = 0;
  for (let i = 0; i < samples.length; ++i) {
    const t = i / ctx.sampleRate;
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    const grain = seed / 2147483648;
    low += .21 * (grain - low);
    const base = Math.sin(2 * Math.PI * (92 - 94 * t) * t) * Math.exp(-34 * t);
    const flex = Math.sin(2 * Math.PI * (276 - 426 * t) * t) * Math.exp(-24 * t);
    const bounce = Math.max(0, t - .082);
    const scuff = (grain - low) * (Math.exp(-60 * t) + Math.sin(10 * bounce) * Math.exp(-15 * bounce));
    samples[i] = .56 * base + .22 * flex + .3 * scuff + .29 * low * Math.exp(-7 * t);
  }
  return clip;
}
