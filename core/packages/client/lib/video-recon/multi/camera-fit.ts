import { EMPTY, type PuzzleGeometry, type Vec3 } from './geometry';
import { dot, rotate, type CameraPose } from './projection';
import { cubePoseVariants, nearestCubePose } from './locator-orientation';
import { ftoPoseVariants, nearestFtoPose } from './fto-pose-frame';
import { HIDDEN, SEAM, seamField, smoothField, type Observation, type Region } from './pixels';

const degree = Math.PI / 180;
export interface Viewpoint {
  x: number;
  y: number;
  scale: number;
  yaw: number;
  pitch: number;
  roll: number;
  perspective: number;
}
export function viewpoint(pose: CameraPose, prior?: Viewpoint): Viewpoint {
  const { x, y, scale, perspective, right, up, toward } = pose;
  const wrap = (a: number, center = 0) => a + Math.round((center - a) / (2 * Math.PI)) * 2 * Math.PI;
  // At a pole only the combined roll and yaw are observable. Hold yaw
  // fixed and recover the remaining rotation from the horizontal basis.
  const pole = Math.hypot(toward[0], toward[2]) < 1e-8;
  const yaw = pole ? prior?.yaw ?? 0 : wrap(Math.atan2(toward[0], -toward[2]), prior?.yaw);
  const roll = pole ? Math.atan2(toward[1] * right[2], -right[0]) + toward[1] * yaw
    : Math.atan2(right[1], up[1]);
  return {
    x, y, scale, perspective, yaw,
    pitch: Math.asin(Math.max(-1, Math.min(1, toward[1]))),
    roll: wrap(roll, prior?.roll),
  };
}
export function camera(view: Viewpoint): CameraPose {
  const { x, y, scale, yaw, roll, pitch, perspective } = view;
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const toward: Vec3 = [sy * cp, sp, -cy * cp];
  return {
    x, y, scale, perspective, toward,
    right: rotate([-cy, 0, -sy], toward, roll),
    up: rotate([-sy * sp, cp, cy * sp], toward, roll),
  };
}

interface Surface {
  normal: Vec3;
  depth: number;
  color: number;
  area: number;
  /** Inset test points on the printed cap, then test points at the gap. */
  inside: Float32Array;
  rim: Float32Array;
}

function points(center: Vec3, vertices: readonly Vec3[], t: number, mid: boolean) {
  const out: number[] = [];
  const step = Math.max(1, Math.round(vertices.length / 7));
  for (let k = 0; k < vertices.length; k += step) {
    const v = vertices[k], w = mid ? vertices[(k + 1) % vertices.length] : v;
    for (let j = 0; j < 3; j++) out.push(center[j] * (1 - t) + (v[j] + w[j]) * t * .5);
  }
  return out;
}

/** The optical axis is not required to go through the puzzle. Fit translation,
 * silhouette size, three angles and inverse distance on the visible faces. */
export function buildSurfaces(puzzle: PuzzleGeometry) {
  const surfaces: Surface[] = [];
  let radius = 0;
  for (const [i, slot] of puzzle.slots.entries()) {
    if (puzzle.solved[i] === EMPTY) continue;
    const { vertices, center, normal } = slot;
    let area = 0;
    for (let j = 0; j < vertices.length; j++) {
      const a = vertices[j], b = vertices[(j + 1) % vertices.length];
      area += normal[0] * (a[1] * b[2] - a[2] * b[1]) + normal[1] * (a[2] * b[0] - a[0] * b[2])
        + normal[2] * (a[0] * b[1] - a[1] * b[0]);
      radius = Math.max(radius, Math.hypot(...a));
    }
    const inside = new Float32Array([...center, ...points(center, vertices, .64, false)]);
    const border = points(center, vertices, 1.055, true);
    for (let j = 0; j < vertices.length; j++) {
      const a = vertices[j], b = vertices[(j + 1) % vertices.length];
      for (const distance of [.24, .76]) for (let k = 0; k < 3; k++) {
        border.push((a[k] * distance + b[k] * (1 - distance)) * 1.04 - .04 * center[k]);
      }
    }
    const rim = new Float32Array(border);
    surfaces.push({ normal, color: puzzle.solved[i], area: Math.abs(area) * .5, depth: dot(center, normal), inside, rim });
  }
  return { surfaces, radius, id: puzzle.id, colors: puzzle.palette.length };
}
export type ObjectModel = ReturnType<typeof buildSurfaces>;

function support(frame: Observation, colorCount: number, radius: number) {
  const { width, ink } = frame;
  const fields = Array.from({ length: colorCount + 1 }, () => new Uint8Array(ink.length));
  for (let i = 0; i < ink.length; i++) {
    const code = ink[i], c = code & 15;
    if (c < SEAM) fields[colorCount][i] = fields[c][i] = (code & 240) + 15;
  }
  return fields.map(field => smoothField(field, width, radius));
}

/** Reward explaining observed sticker area as well as fitting each projected
 * sample. Without this term, hiding a second face behind the first can
 * improve the average likelihood even when both are plainly visible. */
function colorMass(frame: Observation, colors: number, region: Region) {
  const { width, height, ink } = frame;
  const mass = new Float32Array(colors);
  const lo = Math.max(0, Math.floor(region.x - region.size * .68));
  const hi = Math.min(width, Math.ceil(region.x + region.size * .68));
  const end = Math.min(height, Math.ceil(region.y + region.size * .68));
  for (let y = Math.max(0, Math.floor(region.y - region.size * .68)); y < end; y++) {
    for (let x = lo; x < hi; x++) {
      const code = ink[y * width + x], label = code & 15;
      if (label < colors) mass[label] += ((code & 240) + 15) / 255;
    }
  }
  return mass;
}

function quality(model: ObjectModel, frame: Observation, edges: Uint8Array, masks?: Uint8Array[], mass?: Float32Array) {
  const { width: w, height: h, ink } = frame;
  const all = masks?.[model.colors];
  const samples = model.surfaces;
  const visible = mass && new Float32Array(mass.length);
  const sum = mass?.reduce((n, x) => n + x, 0) ?? 0;
  return (view: Viewpoint, solved: boolean, dense: boolean, seamWeight: number) => {
    visible?.fill(0);
    const { x, y, scale, perspective: p, right: r, up: u, toward: z } = camera(view);
    let evidence = 0, total = 0;
    for (let s = 0; s < samples.length; s++) {
      const surface = samples[s];
      const facing = dot(surface.normal, z) - p * surface.depth;
      if (facing <= .03) continue;
      const { color, inside, rim } = surface;
      const mask = masks?.[color];
      const inv = 1 / (1 - p * (inside[0] * z[0] + inside[1] * z[1] + inside[2] * z[2]));
      const weight = surface.area * (.25 + facing) * inv * inv * inv;
      const length = dense ? inside.length : 3;
      let hit = 0, boundary = 0, overlap = 0;
      for (let j = 0; j < length; j += 3) {
        const a = inside[j], b = inside[j + 1], c = inside[j + 2];
        const k = scale / (1 - p * (a * z[0] + b * z[1] + c * z[2]));
        const px = Math.floor(x + k * (a * r[0] + b * r[1] + c * r[2]));
        const py = Math.floor(y - k * (a * u[0] + b * u[1] + c * u[2]));
        if (px < 0 || py < 0 || px >= w || py >= h) { hit -= 1; continue; }
        const index = py * w + px;
        if (mask && all) {
          hit += solved ? (1.78 * mask[index] - .78 * all[index]) / 255 : all[index] / 255;
          overlap += mask[index] / 255;
        } else {
          const code = ink[index], label = code & 15;
          hit += label === HIDDEN ? -.11 : label === SEAM ? -.35 :
            (solved && color !== label ? -1.12 : 1) * ((code & 240) + 15) / 255;
          if (label === color) overlap += ((code & 240) + 15) / 255;
        }
      }
      if (seamWeight) for (let j = 0; j < rim.length; j += 3) {
        const a = rim[j], b = rim[j + 1], c = rim[j + 2];
        const k = scale / (1 - p * (a * z[0] + b * z[1] + c * z[2]));
        const px = Math.floor(x + k * (a * r[0] + b * r[1] + c * r[2]));
        const py = Math.floor(y - k * (a * u[0] + b * u[1] + c * u[2]));
        if (px >= 0 && py >= 0 && px < w && py < h) boundary += edges[py * w + px];
      }
      evidence += weight * (hit * 3 / length + (seamWeight ? seamWeight * boundary * 3 / (255 * rim.length) : 0));
      if (visible) visible[color] += surface.area * facing * inv * inv * inv * overlap * 3 / length;
      total += weight;
    }
    const mean = evidence / Math.max(.001, total);
    if (!solved || !mass || !visible || !sum) return mean;
    let explained = 0;
    for (let i = 0; i < mass.length; i++) explained += Math.min(mass[i], visible[i] * scale * scale);
    return mean + 1.05 * (explained / sum - .75);
  };
}

const params = ['x', 'y', 'scale', 'yaw', 'pitch', 'roll', 'perspective'] as const;
function improve(initial: Viewpoint, score: (view: Viewpoint) => number, sizes: number[], adjustDistance: boolean) {
  const view = { ...initial };
  let best = score(view);
  for (const size of sizes) {
    const d = size * initial.scale;
    const increments = [d, d, d * .52, size * .6, size * .6, size * .48, size * .085];
    for (let k = 0; k < (adjustDistance ? params.length : params.length - 1); k++) {
      const name = params[k], saved = view[name];
      let chosen = saved;
      for (let side = -1; side <= 1; side += 2) {
        const next = saved + side * increments[k];
        if (name === 'scale' && next < 3 || name === 'perspective' && (next < .004 || next > .16)) continue;
        view[name] = next;
        const value = score(view);
        if (value > best) { best = value; chosen = next; }
      }
      view[name] = chosen;
    }
  }
  return { view, score: best };
}

function regions(frame: Observation): Region[] {
  const { width: w, height: h, region } = frame;
  const side = Math.min(w, h);
  const candidates: Region[] = [];
  if (region && region.size > 16 && region.confidence > .18) candidates.push(region);
  if (!candidates.length || !region || region.size > side * .47 || region.confidence < .75) {
    candidates.push({ x: w * .5, y: h * .5, size: side * .71, confidence: .45 });
  }
  if (!region || region.confidence < .34) {
    const columns = new Uint32Array(w), rows = new Uint32Array(h);
    let total = 0;
    for (let i = 0; i < frame.ink.length; i++) {
      if ((frame.ink[i] & 15) >= SEAM || frame.ink[i] < 120) continue;
      columns[i % w]++; rows[Math.floor(i / w)]++; total++;
    }
    function quantile(values: Uint32Array, amount: number) {
      let threshold = total * amount;
      for (let i = 0; i < values.length; i++) if ((threshold -= values[i]) <= 0) return i;
      return 0;
    }
    const l = quantile(columns, .02), r = quantile(columns, .98), t = quantile(rows, .02), b = quantile(rows, .98);
    if (total > 70) candidates.push({ x: (l + r) / 2, y: (t + b) / 2, size: Math.max(r - l, b - t) * 1.12, confidence: .3 });
  }
  return candidates;
}

function prior(view: Viewpoint, area: Region, width: number) {
  const dx = (view.x - area.x) / area.size, dy = (view.y - area.y) / area.size;
  const scale = Math.log(view.scale * width / area.size);
  const tilt = Math.sin(view.roll * .5);
  return -(1.1 + area.confidence) * (3 * (dx * dx + dy * dy) + 1.18 * scale * scale)
    + Math.min(.055, scale * .39) - .07 * tilt * tilt;
}

/** Estimate orientation using only observed face colours at a solved end.
 * Search the sphere as well as the common upright, across-the-table views. */
export function locateSolved(model: ObjectModel, frame: Observation, broad = true) {
  const width = Math.min(4.5, model.radius * 1.93);
  const areas = regions(frame);
  const edges = seamField(frame);
  const masks = support(frame, model.colors, Math.max(2, Math.round(areas[0].size * .046)));
  // The shape-changing atlas is sparse. Use area only when a dark
  // Square-1 face occupies much of the region. A single bright flank
  // can otherwise dominate a shadowed black top.
  const measured = colorMass(frame, model.colors, areas[0]);
  const mass = model.id === 'sq1' && measured[0] < .23 * areas[0].size ** 2 ? undefined : measured;
  const coarse = quality(model, frame, edges, masks, mass);
  const softEdges = smoothField(edges, frame.width, Math.max(1, Math.round(areas[0].size * .018)));
  const medium = quality(model, frame, softEdges, undefined, mass);
  const sharpEdges = smoothField(edges, frame.width, 1);
  const fine = quality(model, frame, sharpEdges, undefined, mass);
  type Seed = { view: Viewpoint; score: number; area: Region };
  let best: Seed[] = [];
  for (const area of areas) {
    const estimate = area.size / width;
    const seed = (yaw: number, pitch: number, roll: number, scale: number) => {
      const view = { x: area.x, y: area.y, scale: estimate * scale, perspective: Math.min(.1, estimate / (.96 * Math.max(frame.width, frame.height))),
        yaw: degree * yaw, pitch: degree * pitch, roll: degree * roll };
      best.push({ view, score: coarse(view, true, true, 0) + prior(view, area, width) * .54, area });
    };
    for (const yaw of [-30, -12, 12, 24, 36]) for (const pitch of [5, 20, 32, 45]) {
      seed(yaw, pitch, 0, 1);
      seed(yaw, pitch, 6, 1);
      seed(yaw, pitch, -6, 1);
      seed(yaw, pitch, 0, .83);
    }
    if (broad) {
      for (let yaw = -165; yaw < 180; yaw += 30) for (let pitch = -75; pitch <= 75; pitch += 30) {
        for (let roll = -180; roll < 180; roll += 45) seed(yaw, pitch, roll, 1);
      }
    }
  }
  if (frame.estimate) {
    const area = areas[0];
    const variants = model.id === 'fto' ? ftoPoseVariants : cubePoseVariants;
    for (const pose of variants(frame.estimate)) {
      const view = viewpoint(pose);
      best.push({ view, score: coarse(view, true, true, 0) + prior(view, area, width) * .54, area });
    }
  }
  best.sort((a, b) => b.score - a.score);
  const distinct: Seed[] = [];
  for (const candidate of best) {
    const v = candidate.view;
    if (distinct.some(({ view: p }) => Math.abs(p.yaw - v.yaw) + Math.abs(p.pitch - v.pitch)
        + Math.abs(p.roll - v.roll) < .31 && Math.abs(p.scale / v.scale - 1) < .22)) continue;
    distinct.push(candidate);
    if (distinct.length === (broad ? 11 : 6)) break;
  }
  const base = areas.find(a => a.confidence === .45) ?? areas[0];
  for (const a of [base, areas[0]]) {
    distinct.push({ area: a, score: 0, view: { x: a.x, y: a.y, scale: a.size / width, perspective: Math.min(.1, a.size / width / Math.max(frame.width, frame.height)),
      yaw: 22 * degree, pitch: 33 * degree, roll: 0 } });
  }
  best = distinct.map(({ view, area }) => {
    const local = (v: Viewpoint) => prior(v, area, width) * .51 + prior(v, base, width) * .24;
    const soft = improve(view, v => coarse(v, true, true, 0) + local(v), [.2, .115, .08, .05], true);
    const middle = improve(soft.view, v => medium(v, true, true, 1.8) + local(v), [.07, .04, .025], true);
    const sharp = improve(middle.view, v => fine(v, true, true, 1.7) + local(v), [.044, .026, .015, .008], true);
    return { ...sharp, area };
  }).sort((a, b) => b.score - a.score);
  const { view } = best[0];
  const pure = quality(model, frame, sharpEdges);
  return { view, score: pure(view, true, true, 0), alignment: pure(view, false, true, 1) };
}

export function followPose(model: ObjectModel, frame: Observation, prediction: Viewpoint, solved: boolean, anchor = prediction, flow = false) {
  const { region } = frame;
  const edge = smoothField(seamField(frame), frame.width, 1);
  const score = quality(model, frame, edge);
  let start = prediction;
  // A CNN detection may jump to a logo, a second puzzle, or an exposed
  // corner. Let each new hypothesis compete against the tracked silhouette
  // before moving the origin, especially on a densely striped large cube.
  const initialScore = (v: Viewpoint) => score(v, solved, true, 2.2);
  let best = initialScore(start);
  function suggest(candidate: Viewpoint, penalty: number) {
    const value = initialScore(candidate) - penalty;
    if (value > best) { best = value; start = candidate; }
  }
  if (anchor !== prediction) suggest(anchor, flow ? .22 : .11);
  if (region && region.confidence > .55) {
    const weight = Math.min(.8, Math.max(0, Math.hypot(start.x - region.x, start.y - region.y) / start.scale - .18));
    if (weight > 0) suggest({ ...start, x: start.x + weight * (region.x - start.x),
      y: start.y + weight * (region.y - start.y) }, flow ? .22 : .11);
  }
  if (frame.estimate) {
    const nearest = model.id === 'fto' ? nearestFtoPose : nearestCubePose;
    const seed = viewpoint(nearest(frame.estimate, camera(prediction)), prediction);
    const displacement = Math.hypot(seed.x - prediction.x, seed.y - prediction.y) / prediction.scale;
    const change = .5 * Math.abs(Math.log(seed.scale / prediction.scale)) +
      .1 * Math.hypot(seed.yaw - prediction.yaw, seed.pitch - prediction.pitch, seed.roll - prediction.roll);
    suggest(seed, (flow ? .28 : .12) + .55 * displacement + change);
  }
  const rate = (model.id === 'sq1' && !solved ? 2.6 : 1) * (flow ? 2.3 : 1);
  const result = improve(start, v => {
    const dx = (v.x - start.x) / start.scale, dy = (v.y - start.y) / start.scale;
    const ds = v.scale / start.scale - 1, da = v.yaw - start.yaw, db = v.pitch - start.pitch, dr = v.roll - start.roll;
    const ds0 = v.scale / anchor.scale - 1, ax = (v.x - anchor.x) / anchor.scale, ay = (v.y - anchor.y) / anchor.scale;
    const da0 = v.yaw - anchor.yaw, db0 = v.pitch - anchor.pitch, dr0 = v.roll - anchor.roll;
    return score(v, solved, true, 2.4) - rate * (4.9 * (dx * dx + dy * dy) + 22 * ds * ds + 5.8 * (da * da + db * db + dr * dr))
      - 8.4 * ds0 * ds0 - .42 * (ax * ax + ay * ay) - .65 * (da0 * da0 + db0 * db0 + dr0 * dr0);
  }, [.053, .03, .016, .008], false);
  return { view: result.view, score: score(result.view, solved, true, 0), alignment: score(result.view, false, true, 1) };
}

export function extrapolate(a: Viewpoint, b: Viewpoint, fraction: number) {
  const output = { ...a };
  for (const name of params) output[name] += (b[name] - a[name]) * fraction;
  return output;
}
