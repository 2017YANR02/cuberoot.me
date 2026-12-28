import { drum } from './space-shanghai-kempinski-lobby-hall';
import { pair, pi, type Finish, type Frame, type Lobby } from './space-shanghai-kempinski-lobby-kit';
import type { Vec3 } from './space-state';

const { sin, cos } = Math;

export function lift(k: Lobby, f: Frame) {
  const { m } = k;
  f.box(m.wood, 0, 1.93, .048, 2.381, 3.86, .096);
  for (const side of pair) {
    f.box(m.trim, side * .468, 1.335, .144, .911, 2.67, .092);
    f.box(m.bronze, side * .915, 1.339, .205, .059, 2.678, .078);
    f.box(m.cream, side * 1.025, 1.557, .213, .172, 3.114, .29);
    f.box(m.gold, side * 1.123, 1.536, .392, .038, 3.072, .064);
  }
  f.box(m.lacquer, 0, 1.336, .142, .031, 2.672, .089);
  f.box(m.cream, 0, 2.897, .212, 1.889, .43, .289);
  f.box(m.dark, 0, 2.913, .372, .246, .092, .043);
  f.box(m.light, 0, 2.914, .398, .057, .044, .015);
  f.box(m.bronze, 0, 3.598, .308, 2.388, .675, .573, 0, -.111);
  f.box(m.dark, 0, 3.263, .334, 2.356, .067, .544);
  f.box(m.light, 0, 3.243, .401, 1.731, .038, .179);
  f.box(m.bronze, -1.023, 1.159, .369, .091, .443, .049);
  for (const y of [1.126, 1.215]) f.box(m.light, -1.023, y, .401, .04, .035, .02);
}

function lifts(k: Lobby, f: Frame) {
  const { m } = k;
  for (const side of pair) {
    const face = f.at(side * 2.953, 6.44, side * pi / 2);
    face.box(m.stone, 0, 3.28, -.259, 13.56, 6.56, .518);
    face.box(m.wood, -side * 7.864, 3.28, -.157, 2.505, 6.56, .314);
    for (const x of [-4.836, -1.612, 1.612, 4.836]) lift(k, face.at(x, 0));
    for (const x of [-6.448, -3.224, 0, 3.224, 6.448]) {
      face.box(m.stone, x, 3.136, .255, .812, 6.286, .51, 0, .071);
      for (const y of [1.039, 2.15, 3.261, 4.372])
        face.box(m.bronze, x, y, .518 + (y - 3.136) * .071, .811, .013, .037);
      face.disc(m.dark, x, .026, 1.007, .084, .052, .084, 9);
      face.disc(m.light, x, .435, 1.007, .023, .822, .023, 6);
      face.lamp(x, .416, .836);
    }
    for (const [x, w, mat] of [[1.466, .086, m.bronze], [1.716, .364, m.cream],
      [2.093, .093, m.dark]] as const)
      f.pad(mat, side * x - w / 2, side * x + w / 2, -8.79, 13.064, .005);
  }
  f.box(m.wood, 0, 6.267, 7.469, 6.11, .443, 15.928);
  for (const w of [1.978, 6.322, 10.666]) {
    const pendant = f.at(0, w);
    drum(k, pendant, 1.276, 1.052, 4.651, 1.024, false);
    // A luminous bow spans the gallery behind each crystal drum.
    let prev: Vec3[] = [];
    for (let j = 0; j <= 24; ++j) {
      const a = (j / 24 - .5) * 2.116, x = 3.422 * sin(a), h = 7.433 - 3.147 * cos(a);
      const z = -1.413;
      const pts: Vec3[] = [[x, h, z - .163], [x, h, z + .163], [x, h + .034, z + .168],
        [x, h + .232, z + .163], [x, h + .232, z - .163]];
      const finish = [m.light, m.gold, m.silk, m.gold, m.silk];
      if (j) for (let i = 0; i < pts.length; i++) {
        const n = (i + 1) % pts.length;
        pendant.quad(finish[i], prev[i], pts[i], pts[n], prev[n]);
      }
      prev = pts;
    }
  }
  f.box(m.wood, 0, 3.281, 15.753, 13.617, 6.562, .438);
  f.box(m.stone, 0, 2.862, 15.468, 4.462, 5.724, .292);
  for (const s of pair) f.box(m.light, s * 1.991, 2.664, 15.305, .041, 4.796, .057);
}

function scarlet(k: Lobby, f: Frame) {
  const { m } = k;
  f.disc(m.bronze, 0, .536, 0, 1.134, .119, 1.127, 32);
  f.disc(m.light, 0, .697, 0, .982, .208, 1.023, 32);
  f.disc(m.gold, 0, .812, 0, 1.166, .041, 1.08, 32);
  f.lathe(m.red, 0, 0, [[.274, .829], [.491, 1.368], [.567, 2.417],
    [.585, 3.541], [.432, 4.81], [.047, 5.448]], 21);
  for (let j = 0; j < 85; ++j) {
    const t = j / 85, a = 2.402 * j + .861 * sin(4 * j);
    const g = f.at(0, 0, a);
    let last: Vec3[] = [];
    for (let i = 0; i <= 10; ++i) {
      const u = i / 10, curl = 10.814 * u + 2.186 * j;
      const x = .228 * sin(curl) + u * .24 * cos(a);
      const y = 1.031 + t * 3.771 + .195 * cos(curl) + u * (.534 + .39 * sin(j * 2.6));
      const z = .316 + .191 * sin(t * pi) + u * (.752 + .215 * sin(5.311 * j)) + .116 * cos(6.1 * u + j);
      const w = .038 * (1.193 - u), h = .063 * (1.144 - u);
      const ring: Vec3[] = [[x + w, y, z], [x - .46 * w, y + h, z], [x - .46 * w, y - h, z]];
      if (i) for (let n = 0; n < 3; n++) {
        const next = (n + 1) % 3;
        const mat = i >= 7 && j % 4 === 2 ? m.crystal : m.red;
        g.quad(mat, last[n], last[next], ring[next], ring[n]);
      }
      last = ring;
    }
  }
  // Model the glass mass in tapered, curling clusters. Each lip narrows
  // into an individual point around the central column.
  for (let j = 0; j < 74; j++) {
    const a = j * 2.4, t = j / 74;
    const h = .872 + t * 3.63;
    const reach = .23 + .496 * sin(t * pi) + .157 * cos(j * 1.78);
    const length = .932 + .62 * (.5 + .5 * sin(j * 3.471));
    const glass = f.at(0, 0, a);
    let prev: Vec3[] = [];
    for (let i = 0; i <= 6; i++) {
      const q = i / 6, w = Math.pow(1.03 - q, .73) * .096;
      const z = .238 + reach * (.296 * q + sin(q * 2.134));
      const y = h + length * q;
      const x = .273 * q * sin(j + 6.619 * q);
      const pts: Vec3[] = [[x - w, y, z], [x, y, z + w], [x + w, y, z], [x, y, z - w]];
      if (i) for (let n = 0; n < 4; n++) {
        const next = (n + 1) % 4;
        glass.quad(j % 11 === 0 && n === 0 ? m.bloom : m.red, prev[n], pts[n], pts[next], prev[next]);
      }
      prev = pts;
    }
  }
}

function staircase(k: Lobby, f: Frame) {
  const { m } = k;
  const low = .486, rise = .166, steps = 21, top = low + rise * steps;
  f.box(m.stone, 0, low / 2, 0, 9.798, low, 8.403);
  for (let i = 0; i < 2; i++) {
    const w = 4.327 + i * .34, h = .162 * (2 - i);
    f.box(m.stone, 0, h / 2, w, 7.91, h, .346);
    f.box(m.bronze, 0, h - .026, w + .166, 7.905, .041, .045);
  }
  f.box(m.wood, 0, (top - .14) / 2, -5.262, 11.813, top - .14, 3.224);
  f.box(m.cream, 0, top - .069, -5.262, 11.77, .138, 3.224);
  for (let i = -3; i <= 3; ++i) {
    const panel = f.at(i * 1.297, -3.592);
    panel.box(m.veil, 0, 1.89, 0, 1.234, 2.718, .116);
    panel.box(m.bronze, .648, 1.92, .009, .056, 2.82, .132);
    panel.box(m.gold, 0, 2.367, .071, 1.25, .057, .045);
  }
  f.box(m.light, 0, 3.299, -3.568, 9.081, .081, .117);
  // A short fan landing joins the two arc ends. Its front edge is cut
  // to the last tread. A rectangular slab would block the upper risers.
  const l = 1.569, r = 3.596, back = -3.65;
  const u = sin(2.805), v = cos(2.805);
  f.pad(m.cream, -l * u, l * u, back, l * v, top);
  f.pad(m.cream, l * u, -l * u, back, l * v, top - .382);
  f.quad(m.gold, [-l * u, top - .382, l * v], [l * u, top - .382, l * v],
    [l * u, top, l * v], [-l * u, top, l * v]);
  f.box(m.light, 0, top - .312, l * v - .011, 2 * l * u, .075, .162);
  for (const h of [.51, .731, 1.033]) {
    f.rod(m.trim, [-l * u, top + h, l * v], [l * u, top + h, l * v], .045);
  }
  for (const sign of pair) {
    const a = sign * l * u, b = sign * r * u;
    const p: Vec3 = [a, top, l * v], q: Vec3 = [b, top, r * v];
    const j: Vec3 = [a, top, back], t: Vec3 = [b, top, back];
    if (sign > 0) f.quad(m.cream, p, q, t, j);
    else f.quad(m.cream, j, t, q, p);
    const soffit = ([x,, z]: Vec3): Vec3 => [x, top - .382, z];
    f.quad(m.stone, soffit(p), soffit(q), soffit(t), soffit(j));
    f.quad(m.stone, q, t, soffit(t), soffit(q));
    f.rod(m.bronze, [a, top, l * v], [a, top + 1.118, l * v], .052);
    f.rod(m.bronze, [b, top, r * v], [b, top + 1.118, r * v], .052);
    f.rod(m.bronze, [b, top + 1.118, r * v], [b, top + 1.118, back], .073);
  }
  f.box(m.wood, 0, 5.314, -6.8, 11.805, 2.616, .551);
  for (const s of pair) {
    for (const n of [1.199, 2.174, 3.583, 5.022, 5.831]) {
      f.rod(m.bronze, [s * n, top, back], [s * n, top + 1.113, back], .057);
    }
    for (const y of [.344, .668, 1.093]) {
      f.rod(m.gold, [s * 1.171, top + y, back], [s * 5.835, top + y, back], .05);
    }
    f.box(m.wood, s * 5.84, 5.146, -5.138, .188, 2.657, 3.244);
  }
  for (let i = -4; i <= 4; i++) {
    const wing = f.at(i * 1.173, -6.413);
    wing.box(m.veil, 0, 5.127, 0, 1.104, 2.246, .071);
    wing.box(m.bronze, .571, 5.127, .023, .072, 2.291, .148);
    wing.box(m.gold, 0, 5.727, .041, 1.131, .036, .045);
  }
  const spot = f.at(.036, 2.716);
  spot.disc(m.bronze, 0, 6.398, 0, .143, .324, .119, 10);
  spot.disc(m.beam, 0, 6.228, 0, .116, .028, .115, 10);
  spot.lamp(0, 6.13, 0);
  f.box(m.light, 0, 6.203, -6.497, 11.738, .071, .104);
  for (const sign of pair) {
    const polar = (i: number, r: number, y: number): Vec3 => {
      const t = .265 + 2.54 * i / steps;
      return [sign * r * sin(t), y, r * cos(t)];
    };
    function side(mat: Finish, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      if (sign > 0) f.quad(mat, a, b, c, d);
      else f.quad(mat, d, c, b, a);
    }
    for (let i = 0; i < steps; i++) {
      const y = low + (i + 1) * rise;
      const l = 1.569, r = 3.596;
      side(m.stone, polar(i, r, y), polar(i + 1, r, y), polar(i + 1, l, y), polar(i, l, y));
      side(m.bronze, polar(i, l, y - rise), polar(i, r, y - rise), polar(i, r, y), polar(i, l, y));
      const soffit = (j: number) => Math.max(low - .029, low + rise * j - .382);
      side(m.cream, polar(i, l, soffit(i)), polar(i + 1, l, soffit(i + 1)),
        polar(i + 1, r, soffit(i + 1)), polar(i, r, soffit(i)));
      for (const radius of [l, r]) {
        const first = radius === r ? i : i + 1, last = radius === r ? i + 1 : i;
        side(m.stone, polar(first, radius, soffit(first)), polar(last, radius, soffit(last)),
          polar(last, radius, y), polar(first, radius, y));
        if (i % 2 === 0) f.rod(m.trim, polar(i, radius, y - .123), polar(i, radius, y + .967), .055);
        for (const h of [.39, .673, .974]) {
          const w = h > .9 ? .081 : .032;
          f.rod(h > .9 ? m.bronze : m.trim, polar(i, radius, y + h),
            polar(i + 1, radius, y + h + rise), w);
        }
      }
    }
    f.box(m.gold, sign * 2.061, 5.198, -6.397, .067, 2.201, .071);
  }
  // Low rail across the front of the sculpture, between the two flights.
  for (const y of [.824, 1.195, 1.524]) {
    f.rod(m.trim, [-.411, y, 1.514], [.411, y, 1.514], .038);
  }
  f.rod(m.bronze, [0, .484, 1.511], [0, 1.55, 1.511], .056);
  scarlet(k, f);
}

// The two abstract panels at the mouth of the stair hall have independent
// compositions. Short, tapered brush strokes sit on the painted ground.
function picture(k: Lobby, art: Frame, sign: number) {
  const { m } = k;
  art.box(m.dark, 0, 0, .26, 1.699, 2.161, .12);
  art.box(m.cream, 0, 0, .336, 1.573, 2.034, .045);
  const pigment = sign > 0
    ? [m.leaf, m.straw, m.bloom, m.red, m.indigo, m.ecru, m.lacquer]
    : [m.straw, m.honey, m.indigo, m.lacquer, m.red, m.bronze, m.indigo];
  for (let i = 0; i < pigment.length; i++) {
    const phase = 1.211 * i + .347 * sign, z = .365 + i * .003;
    let left: Vec3 = [0, 0, 0], right: Vec3 = left;
    for (let j = 0; j <= 16; j++) {
      const t = j / 16, w = (.047 + .268 * (1 - i / 7)) * (.106 + .94 * sin(pi * t));
      const x = -(.683 - .046 * i) * cos(pi * t) + .021 * sin(j + phase);
      const y = .587 * sin(phase - .733 * sign + 4.59 * t + .279 * sin(7.16 * t + phase));
      const a: Vec3 = [x, y + w + .018 * cos(13.17 * t), z];
      const b: Vec3 = [x, y - w + .039 * sin(37.7 * t + phase), z];
      if (j) art.quad(pigment[i], left, right, b, a);
      left = a;
      right = b;
    }
  }
}

export function gallery(k: Lobby) {
  // The lift bank turns across the entrance axis, as shown by the three
  // public floor plans. It looks through a stone portal towards the stair.
  const f = k.frame(0, -45.035, -pi / 2);
  const { m } = k;
  lifts(k, f);
  staircase(k, f.at(0, -16.447));
  f.box(m.stone, 7.151, 3.28, -4.129, .498, 6.56, 40.264);
  f.box(m.wood, -6.235, 3.28, 7.912, .378, 6.56, 16.321);
  f.box(m.stone, -8.082, 3.28, -18.65, .347, 6.56, 11.056);
  for (const side of pair) {
    const wing = f.at(side * 4.495, -9.226);
    wing.box(m.stone, 0, 3.28, 0, 4.619, 6.56, .494);
    picture(k, wing.at(-side * .993, 0, 0, 2.031), side);
  }
  f.box(m.bronze, 0, 5.667, -9.211, 4.414, 1.786, .481);
  f.box(m.light, 0, 4.763, -9.19, 4.367, .033, .387);
}
