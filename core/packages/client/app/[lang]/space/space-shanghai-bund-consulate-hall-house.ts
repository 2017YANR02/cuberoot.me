import type { Plan } from './space-shanghai-block';
import { belt, coping, lower, pitch, frontage } from './space-bund-waitanyuan-kit';
import { both, east, floor, gallery, high, lid, lightWell, pi, stair, west, type Frame, type House, type Paint } from './space-shanghai-bund-consulate-hall-kit';

export const rectangle = (x1: number, z1: number, x2: number, z2: number): Plan =>
  [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
export const arc = (radius: number, rise: number, spring: number, n = 16): Plan =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = pi * i / n;
    return [-radius * Math.cos(a), spring + rise * Math.sin(a)];
  });

function door(f: Frame, m: House['m']) {
  const top = 4.966, bar = top - (top - floor) * .233;
  const width = 2.011, h = bar - floor - .061;
  const head = f.at(0, bar, -.055);
  head.face(m.glass, 0, (top - bar) / 2, .049, width, top - bar);
  head.box(m.enamel, 0, 0, -.011, width + .042, .092, .159);
  head.box(m.enamel, 0, top - bar - .043, -.014, width, .083, .15);
  head.box(m.enamel, 0, (top - bar) * .5, -.013, width - .067, .033, .066);
  for (const x of [-.429, 0, .429]) head.box(m.enamel, x, (top - bar) / 2, .011, x ? .031 : .082, top - bar - .078, .092);
  for (const s of both) {
    f.box(m.enamel, s * (width / 2 - .042), (floor + top) / 2, -.077, .084, top - floor, .131);
    f.box(m.dark, s * .993, floor + h / 2, .198, .052, h, .404);
    f.box(m.brass, s * 1.013, floor + h / 2, .39, .036, h, .039);
    // Each leaf turns into the room. The hinges and latch travel with it.
    const leaf = f.at(s * .91, floor + .012, -.018, -s * 1.42);
    const panel = leaf.at(-s * .448, 0, 0);
    panel.face(m.glass, 0, (h + .398) * .5, .013, .82, h - .444);
    for (const t of both) panel.box(m.enamel, t * .415, h / 2, 0, .065, h, .09);
    for (const v of [.048, .405, h - .04]) panel.box(m.enamel, 0, v, .002, .774, .079, .093);
    panel.box(m.enamel, 0, .224, 0, .769, .304, .058);
    panel.box(m.mould, 0, .224, -.035, .641, .211, .031);
    panel.box(m.enamel, 0, (h + .405) * .5, 0, .031, h - .463, .059);
    for (let j = 1; j <= 3; j++) panel.box(m.enamel, 0, .405 + (h - .405) * j / 4, .001, .769, .029, .064);
    for (const t of both) {
      panel.box(m.brass, -s * .404, 1.055, t * .051, .052, .309, .021);
      panel.line(m.brass, [-s * .403, 1.056, .069 * t], [-s * .403, 1.056, .136 * t], .031);
      panel.line(m.gilding, [-s * .404, 1.056, .133 * t], [-s * .279, 1.056, .133 * t], .024, .024, true);
    }
    for (const v of [.282, 1.491, 2.49]) leaf.turn(m.brass, 0, v, 0, [[.018, 0], [.021, .009], [.02, .11]], 7);
  }
  f.box(m.stair, 0, floor - .012, .186, 1.846, .037, .664);
  f.box(m.brass, 0, floor + .009, .416, 1.83, .012, .031);
}

// Retain all eighteen fixed sets of casement bars from the old model. The
// portico on the west has four low windows. The garden side has French doors.
function entrances({ main: p, m }: House) {
  for (const isWest of [false, true]) {
    const f = p.at(0, 0, isWest ? west : east, isWest ? pi : 0);
    for (let j = -2; j <= 2; ++j) {
      const frame = f.at(j * pitch, 0, 0);
      const window = isWest && j !== 0;
      const w = window ? 1.894 : 2.011, sill = window ? lower + .757 : floor;
      if (j === 0) door(frame, m);
      else frame.face(m.glass, 0, (sill + 4.966) / 2, -.006, w, 4.966 - sill);
      if (window) {
        frame.box(m.wall, 0, (sill + lower) * .5, .248, w, sill - lower, .495);
        frame.box(m.tile, 0, sill - .038, .293, w + .094, .076, .538);
      }
      if (isWest) frame.face(m.glass, 0, (gallery + 9.912) / 2, -.035, 1.927, 9.912 - gallery);
      else frame.face(m.glass, 0, (7.145 + 10.295) * .5, -2.153, 1.585, 3.15);
      const pan = (width: number, top: number, cap: number, bottom: number, d: number) => {
        const border = (pitch - width) / 2;
        for (const s of both) {
          frame.box(m.wall, s * (width + border) / 2, (bottom + top) / 2, d / 2, border - .0007, top - bottom, d);
          frame.box(m.mould, s * (width + .088) / 2, (bottom + top) / 2, d + .04, .105, top - bottom, .083);
          frame.box(m.gauze, s * (width + .238) / 2, (bottom + top) / 2, d + .029, .022, top - bottom, .054);
        }
        frame.box(m.wall, 0, (top + cap) / 2, d / 2, pitch - .001, cap - top, d);
        frame.box(m.mould, 0, top + .051, d + .058, width + .29, .104, .121);
        frame.box(m.mould, 0, top + .154, d + .083, width + .398, .053, .169);
      };
      pan(w, 4.966, belt, lower, .496);
      if (isWest) {
        pan(1.927, 9.912, 11.14, belt, .413);
      } else {
        // The old ashlar stops at 6.882. Bring the recessed lower panel
        // forward to the room and run the timber skirting under each bay.
        const a = frame.at(0, gallery, 6.882 - east);
        const h = 7.145 - gallery;
        a.box(m.wall, 0, h * .5, -.009, 1.676, h, .081);
        a.box(m.tile, 0, h - .04, .022, 1.976, .081, .329);
        a.box(m.mould, 0, h - .119, .057, 1.873, .078, .104);
        a.box(m.dark, 0, .11, .044, pitch - .001, .22, .093);
        a.box(m.timber, 0, .226, .058, pitch - .002, .042, .127);
        pictureFrame(a.at(0, h + 1.612, .043), m.mould, 1.862, 3.367, .094, .112);
        pictureFrame(a.at(0, h + 1.606, .097), m.gauze, 1.898, 3.413, .026, .049);
        a.box(m.mould, 0, 4.307, .084, 2.085, .103, .176);
        pictureFrame(a.at(0, .524, .053), m.mould, 1.383, .411, .039, .047);
      }
    }
  }
}

function floors({ main: p, m }: House) {
  // The retained granite plinth ends at lower. Both doors have a 34 mm
  // threshold. The underside of the little stair landing is independent.
  p.box(m.stair, 0, lower + .016, 28.292, 14.824, .033, west - east);
  p.tile(m.tile, 0, floor, 28.292, 14.743, west - east, .58);
  const flight = rectangle(stair.x - 2.39, stair.start - .027, stair.x + 2.39, 25.079);
  const atrium = rectangle(-5.03, lightWell - 3.68, 5.03, lightWell + 3.68);
  p.plate(m.mould, rectangle(-7.76, 6.512, 7.76, 49.994), lid, gallery - lid - .021, [flight, atrium]);
  p.plate(m.parquet, rectangle(-7.614, 6.716, 7.614, 49.985), gallery - .024, .024, [flight, atrium]);
  // Recess the diffuser behind the cornice. It sits below the retained
  // barrel light and leaves the outer copper framework and hip tiles intact.
  for (const [a, b] of [[6.7, 25.442], [32.798, 47.47]]) {
    p.tile(m.mould, 0, high, (a + b) / 2, 15.39, b - a, 1.22, true);
  }
  for (const s of both) p.tile(m.mould, s * 6.3475, high, lightWell, 2.695, 7.362, 1.15, true);
  for (const [a, b] of [[9.96, 15.91], [16.79, 24.75], [33.19, 36.67], [37.31, 46.485]]) {
    const z = (a + b) / 2;
    for (const [margin, w, mat] of [[0, .084, m.inlay], [.146, .031, m.inlay], [.224, .033, m.brass]] as const) {
      const x = 6.91 - margin, rz = (b - a) / 2 - margin;
      for (const sign of both) {
        p.tile(mat, 0, floor + .003, z + sign * rz, 2 * x + w, w);
        p.tile(mat, sign * x, floor + .003, z, w, rz * 2 - w);
      }
    }
  }
  for (let i = -8; i <= 8; i++) for (let j = 0; j <= 47; j++) {
    const d = 10.59 + j * .753, x = i * .746;
    if ((d < 25.48 && d > 16.89 && x < -1.75) || (d >= 25 && d < 33.05 && Math.abs(x) < 5.21)) continue;
    if ([16.31, 33, 37].some(t => Math.abs(t - d) < .25)) continue;
    const a = p.at(x, floor + .004, d, pi / 4);
    a.tile(m.inlay, 0, 0, 0, .123, .123);
  }
}

export function trim(f: Frame, m: House['m'], w: number, h: number) {
  f.box(m.dark, 0, .111, .037, w, .222, .073);
  f.box(m.timber, 0, .234, .052, w, .038, .106);
  f.box(m.mould, 0, 1.104, .024, w, .081, .059);
  f.box(m.gauze, 0, 1.15, .038, w, .022, .079);
  for (const [y, t, depth] of [[.385, .042, .067], [.29, .11, .104], [.208, .062, .146], [.086, .171, .224]]) {
    f.box(m.mould, 0, h - y, depth / 2, w, t, depth);
  }
}

export function pictureFrame(f: Frame, mat: Paint, w: number, h: number, line: number, depth: number) {
  for (const s of both) {
    f.box(mat, 0, s * (h - line) / 2, 0, w, line, depth);
    f.box(mat, s * (w - line) / 2, 0, 0, line, h - line * 2, depth);
  }
}

function returns(h: House) {
  const { main: p, m } = h;
  const width = frontage - .856;
  for (const s of both) {
    // Only three outboard faces of each former blind are needed. Recess
    // cuts at the centreline keep the original dark wing window backing.
    const inner = 7.91;
    p.box(m.shade, s * (width - .06), (coping + lower) * .5, 26.825, .12, coping - lower, 33.708);
    for (const d of [10.031, 43.619]) p.box(m.shade, s * (inner + width) * .5, (coping + lower) * .5, d,
      width - inner, coping - lower, .12);
    for (const [start, end, w, y, top] of [[east + .496, west - .496, 7.35, floor, lid],
      [6.87, 15.742, 7.5, gallery, high], [15.742, 37.15, 7.35, gallery, high],
      [37.15, west - .413, 7.35, gallery, high]]) {
      const f = p.at(s * w, y, (start + end) / 2, s * pi / 2);
      const t = end - start;
      f.box(m.wall, 0, (top - y) / 2, -.16, t, top - y, .32);
      trim(f, m, t, top - y);
    }
    p.box(m.wall, s * 7.661, (high + gallery) / 2, 48.5, .515, high - gallery, 2.259);
  }
}

export function house(h: House) {
  entrances(h);
  floors(h);
  returns(h);
}
