import { camera, viewpoint } from '../../../lib/video-recon/multi/camera-fit.ts';
import { cropPixels } from '../../../lib/video-recon/engine/source-crop.ts';
import { evidenceOf, fixedReadout, samplingCaps } from '../../../lib/video-recon/multi/evidence.ts';
import { angleLoss, fitGrid } from '../../../lib/video-recon/multi/grid-fit.ts';
import { locateGrid } from '../../../lib/video-recon/multi/grid-observation.ts';
import { openTrack } from '../../../lib/video-recon/multi/grid-open-locate.ts';
import { openField, refineOpeningPose } from '../../../lib/video-recon/multi/grid-open-votes.ts';
import { cubePoseVariants, nearestCubePose } from '../../../lib/video-recon/multi/locator-orientation.ts';

// In a close-up the cube can enter the image *after* the hands have moved.
// Reject detections on a shirt or a mat before spending time on registration.
function hasColours(frame, region, side) {
  const { width, height, ink } = frame;
  const counts = new Float64Array(6);
  const step = Math.max(1, Math.round(side / 24));
  for (let y = Math.max(0, Math.floor(region.y - side)); y < Math.min(height, region.y + side); y += step) {
    for (let x = Math.max(0, Math.floor(region.x - side)); x < Math.min(width, region.x + side); x += step) {
      const code = ink[y * width + x], c = code & 15;
      if (c < 6) counts[c] += (code >>> 4) / 15;
    }
  }
  // A visible scramble normally has at least four distinct sticker colours.
  return counts.sort()[2] >= .5 * (side / (4 * step)) ** 2;
}

// Fit the rigid orientations of the *given* initial stickers. Include larger
// silhouettes shifted toward an occluded part of the puzzle. A detector box
// often surrounds just the visible rectangle as the cube is being lifted.
function register(frame, region, spot, side, model, score) {
  const seeds = [region.pose, region.refined, ...fitGrid(frame, model.n, spot, region, side)].filter(Boolean);
  const trials = [];
  for (const seed of seeds) {
    for (const pose of cubePoseVariants(seed)) {
      for (const factor of [1, 1.15, .88, 1.3, 1.45, 1.6]) {
        const step = pose.scale * 3 * (factor > 1.15 ? .12 : .075);
        for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
          const q = { ...pose, x: pose.x + dx * step, y: pose.y + dy * step, scale: pose.scale * factor, perspective: .014 };
          const value = score(q);
          if (value > 2) trials.push({ q, value });
        }
      }
    }
  }
  const kept = [];
  for (const { q } of trials.sort((a, b) => b.value - a.value)) {
    if (kept.some(p => angleLoss(p, q) < .05 && Math.hypot(p.x - q.x, p.y - q.y) < .22 * q.scale
      && Math.abs(p.scale - q.scale) < .1 * q.scale)) continue;
    kept.push(q);
    if (kept.length === 24) break;
  }
  return kept.map(q => refineOpeningPose(q, score));
}

// Keep the same support and disagreement gates as the static locator.
// Recheck the sampled colours in the target image even after a successful
// registration in the other crop. A covered sticker supplies no vote.
function assess(model, state, includeRival = false) {
  const { puzzle, n, actions } = model, cells = n * n;
  const caps = samplingCaps(puzzle), gains = new Float64Array(actions.length);
  return (frame, index, pose, fit, best) => {
    const read = fixedReadout(puzzle, caps, openTrack(frame, pose));
    const { agreement, coverage, mass } = evidenceOf(state, read);
    const weight = mass * (agreement - .42) / cells;
    if (weight <= (best?.weight ?? .27) || agreement < .67 || coverage < .32) return best;
    model.observe(read)(state, gains);
    const gain = Math.max(...gains);
    if (!includeRival && gain > .095 * cells) return best;
    const rival = includeRival ? { gain, alternative: actions[gains.indexOf(gain)].turn.token, axis: actions[gains.indexOf(gain)].axis } : {};
    return { index, pose, state, weight, agreement, coverage, mass, fit, ...rival };
  };
}

/** Fallback for a pickup from outside the frame. Unlike a static anchor,
 * it can lie after the first image change. Never advance the input state:
 * a visible turn that explains the stickers better vetoes the candidate. */
export function openPickup(frames, model, state) {
  if (frames.length < 9) return;
  const { n } = model;
  const { typical, seeds, spots } = locateGrid(frames);
  if (!(typical > n * 3.3)) return;
  const pattern = model.pattern(state), check = assess(model, state);
  let best;
  for (let i = 0; i < Math.min(62, frames.length - 8); i++) {
    const frame = frames[i], r = seeds[i];
    if (best && i > best.index + 2) break;
    if (!r?.pose || r.pose.scale * 3 < .48 * typical || !hasColours(frame, r, typical)) continue;
    const field = openField(frame, r, Math.max(r.size, typical));
    const score = model.register(field, pattern, .34);
    const candidates = register(frame, r, spots[i], typical, model, score);
    for (const { pose, score: fit } of candidates) {
      if (pose.scale * 3 < .54 * typical || pose.scale * 3 > 1.88 * typical) continue;
      best = check(frame, i, pose, fit, best);
    }
  }
  return best;
}

// The original frame is shared. Convert its pixel-centre coordinates with
// the same rounded crop edges as the decoder, including a moving box clipped
// against a video boundary. The tracker always receives the target view.
export function reprojectPickup(frames, model, state, images, from, anchor) {
  if (!anchor || (from !== 'context' && from !== 'follow')) return;
  const { index, pose } = anchor, frame = frames[index];
  if (!frame || index + 8 >= frames.length || !images.boxes[index]) return;
  const { selection: { display: [w, h], crop }, context, follow } = images;
  const rect = cropPixels(crop, w, h) ?? { x: 0, y: 0, width: w, height: h };
  const [x, y, width] = images.boxes[index];
  const fixed = { x: rect.x, y: rect.y, sx: rect.width / context.w, sy: rect.height / context.h };
  const moving = { x, y, sx: width / follow.w, sy: width / follow.h };
  const [a, b] = from === 'context' ? [fixed, moving] : [moving, fixed];
  const q = {
    ...pose,
    x: (a.x + pose.x * a.sx - b.x) / b.sx,
    y: (a.y + pose.y * a.sy - b.y) / b.sy,
    scale: pose.scale * Math.sqrt(a.sx * a.sy / (b.sx * b.sy)),
  };
  const side = 3 * q.scale, target = from === 'context' ? follow : context;
  if (!(side > .54 * target.typical && side < 1.88 * target.typical)) return;
  if (q.x < -side || q.x > frame.width + side || q.y < -side || q.y > frame.height + side) return;
  const score = model.register(openField(frame, q, side), model.pattern(state), .34);
  const check = assess(model, state);
  const direct = check(frame, index, q, score(q));
  const refined = refineOpeningPose(q, score, [.08, .05, .03, .015]);
  const best = check(frame, index, refined.pose, refined.score, direct);
  return best && { ...best, projectedFrom: from };
}

// During a lift, the first exposed face can still match after a wide turn.
// Track the camera back across a short transition to recover the previous
// pose without decoding the hand as an extra action. Adjacent observations
// constrain the camera, never the colours or the puzzle state.
function cameraCost(ref, p) {
  return 1.2 * angleLoss(ref, p)
    + .4 * ((p.x - ref.x) ** 2 + (p.y - ref.y) ** 2) / ref.scale ** 2
    + 8 * Math.log(p.scale / ref.scale) ** 2;
}

function precedingPose(ref, proposals, score) {
  const seeds = proposals.filter(Boolean).map(p => nearestCubePose(p, ref));
  const view = viewpoint(ref);
  for (const axis of ['yaw', 'pitch', 'roll']) for (const offset of [-.5, -.25, .25, .5]) {
    seeds.push(camera({ ...view, [axis]: view[axis] + offset }));
  }
  const objective = p => score(p) - cameraCost(ref, p);
  const trials = [];
  for (const p of seeds) {
    for (const scale of [.88, 1, 1.12]) for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) {
      const q = { ...p, x: p.x + x * ref.scale * .3, y: p.y + y * ref.scale * .3, scale: p.scale * scale, perspective: .014 };
      trials.push({ q, value: objective(q) });
    }
  }
  const kept = [];
  for (const { q } of trials.sort((a, b) => b.value - a.value)) {
    if (kept.some(a => angleLoss(a.q, q) < .045 && Math.hypot(a.q.x - q.x, a.q.y - q.y) < .3 * ref.scale)) continue;
    kept.push({ q, ...refineOpeningPose(q, objective) });
    if (kept.length >= 24) break;
  }
  return kept.sort((a, b) => b.score - a.score).slice(0, 3);
}

/** A second candidate for short pre-rolls. No turn is added or assumed.
 * Rewind a weak match only when a turn about the same axis would improve
 * it in consecutive images and an earlier static setup passes every gate. */
export function refinePickup(frames, model, state, anchor) {
  if (!anchor || !frames[anchor.index]) return;
  const { puzzle, n } = model;
  const { typical, seeds, spots } = locateGrid(frames);
  if (!(typical > n * 3.3)) return;
  const pattern = model.pattern(state), caps = samplingCaps(puzzle), check = assess(model, state, true);
  let ref = anchor.pose;
  const path = [];
  for (let index = anchor.index; index >= Math.max(0, anchor.index - 6); index--) {
    const frame = frames[index], r = seeds[index];
    const field = openField(frame, { x: frame.width / 2, y: frame.height / 2 }, Math.max(frame.width, frame.height));
    const score = model.register(field, pattern, .31);
    const proposals = [ref, r?.pose, r?.refined, ...fitGrid(frame, n, spots[index], r, typical, 5)];
    const candidates = precedingPose(ref, proposals, score);
    let best;
    for (const p of candidates) {
      const refine = q => {
        const sample = fixedReadout(puzzle, caps, openTrack(frame, q));
        const { mass, agreement } = evidenceOf(state, sample);
        const cost = cameraCost(ref, q);
        return mass * (agreement - .42) + .4 * score(q) - cost;
      };
      const { pose } = refineOpeningPose(p.pose, refine, [.09, .055, .032, .02, .012, .006]);
      if (pose.scale * 3 < .54 * typical || pose.scale * 3 > 1.88 * typical) continue;
      best = check(frame, index, pose, score(pose), best);
    }
    if (!best) break;
    path.push(best);
    if (best.gain <= .05 * n * n || (path.length > 1 && best.axis !== path[0].axis)) break;
    ref = candidates[0].pose;
  }
  if (!path.length) return;
  const first = path[0], earlier = path.at(-1);
  if (path.length >= 3 && earlier.axis !== first.axis && earlier.gain <= .095 * n * n
    && earlier.agreement >= first.agreement && earlier.weight >= .75 * first.weight) {
    return { ...earlier, rewoundFrom: anchor.index };
  }
  return first.gain <= .095 * n * n && first.weight > anchor.weight ? first : undefined;
}
