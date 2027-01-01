import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { signBacking } from './space-shanghai-banks31-laobaidu-signs';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { at, both, cooler, frame, windowBay, type Kit } from './space-shanghai-banks31-laobaidu-zhendong-kit';
import { zhendong } from './space-shanghai-banks31-laobaidu-zhendong-plan';
import { length, localFace, type Face, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// The portal in the photograph reads 振东大楼. Its left wing in the
// north view has two diamond lights and a recessed notice board.
function portal(k: Kit) {
  const { tile, ivory, box, red, aluminium, charcoal, jade, amber, pane } = k;
  const { northWall, rail, surround: [x, , w, d, h] } = zhendong;
  const f = at(0, northWall, Math.PI);
  const l = -x - w / 2, end = 2.299;
  box(tile, f, -x, -.373, .371, w, h + .376, d);
  box(tile, f, 2.071, -.373, .373, .471, h + .373, d);
  box(tile, f, (l + end) / 2, 3.143, .387, end - l, h - 3.119, .801);
  box(tile, f, (l + end) / 2, 3.849, .402, end - l + .079, .372, .847);
  for (const y of [3.493, 4.129]) sheet(red, f, y, y + .087, l, end, .842);
  for (const u of [-5.876, -4.879]) {
    const p = (a: number, b: number) => f(u + a, 2.768 + b, .788);
    charcoal.quad(p(0, -.397), p(.413, 0), p(0, .397), p(-.413, 0));
    for (const s of both) for (const t of both) ivory.strut(p(0, .398 * s), p(.414 * t, 0), .052);
  }
  signBacking(ivory, f, -3.623, 1.769, .837, 3.816, .884, .089);
  for (let j = 0; j < 4; j++) {
    const u = -5.379 + j * .912;
    sheet(j % 2 ? red : jade, f, 1.979, 2.103, u, u + .757, .854);
    for (let i = 0; i < 5; i++) {
      const y = 1.473 + .093 * i;
      sheet(aluminium, f, y, y + .041, u, u + (i % 2 ? .593 : .732), .854);
    }
  }
  const door = .493;
  box(charcoal, f, door, .096, .072, 2.723, 3.184, .157);
  sheet(pane, f, .139, 2.392, -.783, 1.804, .174, 0, 0, 4, 1);
  for (const s of both) {
    const a = door + s * .863;
    box(aluminium, f, a, .122, .328, .128, 2.351, .367);
    box(aluminium, f, door + s * .041, .117, .224, .073, 2.353, .102);
    box(aluminium, f, door + s * .149, .696, .317, .047, .916, .054);
    sheet(amber, f, 1.103, 1.243, a - .038, a + .038, .518);
  }
  signBacking(ivory, f, door, 2.812, .459, 2.671, .777, .321);
  box(amber, f, door, 3.094, .609, 1.863, .066, .206);
  for (const u of [l + .317, end - .212]) {
    box(charcoal, f, u, 1.821, .808, .248, .641, .147);
    sheet(amber, f, 1.914, 2.361, u - .084, u + .084, .907);
  }
  for (const [i, ch] of [...'振东大楼'].entries()) {
    const x = door + (i - 1.5) * .542;
    if (ch === '振') glyph(red, f, ch, x, 2.884, .477, .396);
    else k.label(red, f, ch, x, 2.884, .477, .413, .397);
  }
  (['浦', '东', '南', '路'] as const).forEach((ch, i) => {
    glyph(charcoal, f, ch, door - .517 + i * .166, 2.591, .487, .142);
    glyph(ivory, f, ch, 2.627 + i * .203, 2.267, .261, .165);
  });
  [1, 4, 6, 6].forEach((n, i) => digit(charcoal, f, n, door + .089 + .104 * i, 2.591, .488, .141));
  glyph(charcoal, f, '弄', door + .553, 2.591, .487, .143);
  digit(charcoal, f, 1, door + .687, 2.591, .487, .141);
  k.label(charcoal, f, '号', door + .844, 2.591, .487, .151, .147);
  box(jade, f, 2.934, 1.844, .119, 1.044, .649, .241);
  [1, 4, 6, 6].forEach((n, i) => digit(ivory, f, n, 2.619 + i * .134, 2.017, .262, .163));
  glyph(ivory, f, '弄', 3.219, 2.017, .262, .163);
  box(tile, f, -3.387, -.081, 1.087, 11.517, .187, 2.151);
  box(aluminium, f, door, .098, .319, 2.231, .037, .769);
  const [u, v, width] = rail;
  const a = u - width / 2, b = u + width / 2;
  const atRail = (t: number) => frame(a + width * t, 1.037 - .136 * t, v);
  for (let j = 0; j <= 6; j++)
    aluminium.strut(frame(a + width * j / 6, .042, v), atRail(j / 6), .058, 8);
  aluminium.strut(atRail(0), atRail(1), .075, 8);
  aluminium.strut(frame(a, .577, v), frame(b, .441, v), .044);
  // Blue wayfinding strip at the mouth of the lane, pointing to the
  // separate hotel at no. 30. The tower itself is a housing block.
  box(jade, f, -12.128, 2.823, .139, 6.889, 1.014, .282);
  box(red, f, -12.128, 2.808, .149, 6.893, .092, .331);
  glyph(ivory, f, '汉', -14.204, 3.371, .311, .656);
  glyph(ivory, f, '庭', -13.467, 3.371, .311, .656);
  k.label(ivory, f, '酒店', -12.335, 3.371, .308, 1.339, .641);
  k.label(ivory, f, '30号', -10.976, 3.316, .309, .949, .431);
  sheet(ivory, f, 3.301, 3.363, -10.062, -9.287, .322);
  ivory.triangle(f(-9.433, 3.163, .332), f(-9.131, 3.332, .332), f(-9.433, 3.501, .332));
  for (const s of both) {
    const x = -12.428 + s * 1.689;
    windowBay(k, f, x, .743, 2.687, 1.952, 3, 8 + s, jade, true);
  }
  for (let i = 0; i <= 4; i++)
    windowBay(k, f, 4.471 + i * 2.432, .997, 1.735, 1.737, 2, 4 + i, aluminium, true);
  for (const side of both) {
    const wall = at(.336 - side * 12.306, 0, side * Math.PI / 2);
    for (let j = -1; j <= 3; j++) {
      const a = j * 3.093;
      if (j === 0) {
        box(jade, wall, a, .02, .067, 1.669, 2.672, .138);
        sheet(charcoal, wall, 1.203, 2.467, a - .609, a + .609, .149);
      } else windowBay(k, wall, side * a, 1.131, 1.749, 1.379, 2, 7 + j, aluminium);
    }
  }
  const south = at(.337, 11.302);
  for (let i = -4; i <= 4; i++) windowBay(k, south, i * 2.709, 1.188, 1.913, 1.386, 2, 12 + i, jade);
}

function stairAccess(k: Kit) {
  const { box, tile, charcoal, aluminium } = k;
  const [x, z, w, d] = zhendong.steps;
  const f = frame, a = z - d / 2, top = 3.618, landing = 1.844;
  box(tile, f, x, -.38, a + landing / 2, w, top + .38, landing);
  const n = 21;
  const stair = (i: number) => top * (n - i) / n;
  const pos = (i: number) => a + landing + (d - landing) * i / n;
  for (let j = 0; j < n; j++) {
    const h = stair(j), l = pos(j), r = pos(j + 1);
    tile.quad(f(x - w / 2, h, r), f(x + w / 2, h, r), f(x + w / 2, h, l), f(x - w / 2, h, l));
    sheet(tile, f, stair(j + 1), h, x - w / 2, x + w / 2, r);
    sheet(charcoal, f, h - .043, h, x - w / 2, x + w / 2, r + .019);
  }
  for (const s of both) {
    const u = x + s * w / 2;
    const wall = at(u, 0, -s * Math.PI / 2);
    for (let j = 0; j < n; j++) {
      const l = -s * pos(j), r = -s * pos(j + 1);
      sheet(charcoal, wall, -.375, stair(j) - .131, Math.min(l, r), Math.max(l, r), 0);
      sheet(tile, wall, stair(j) - .132, stair(j), Math.min(l, r), Math.max(l, r), .027);
    }
    const post = (v: number, y: number) => f(u - s * .061, y, v);
    const point = (i: number, h: number) => post(pos(i), stair(i) + h);
    aluminium.strut(point(0, -.187), point(n, -.187), .137, 4, .191);
    for (let i = 0; i <= n; i += 3) aluminium.strut(point(i, -.088), point(i, 1.034), .051);
    for (const h of [.564, 1.031]) {
      aluminium.strut(point(0, h), point(n, h), .074, 8);
      if (s > 0) aluminium.strut(post(a, top + h), point(0, h), .074, 8);
    }
  }
}

function westWing(k: Kit) {
  const { tile, charcoal, jade, box, aluminium } = k;
  const hall = at(-33.461, 0, -Math.PI / 2);
  box(tile, frame, -36.867, -.361, 1.706, 6.812, 8.487, 23.584);
  box(tile, frame, -27.395, -.361, -6.783, 12.133, 8.484, 6.428);
  box(aluminium, frame, -36.862, 8.104, 1.731, 7.258, .378, 24.061);
  box(aluminium, frame, -27.384, 8.097, -6.787, 12.279, .364, 6.859);
  box(charcoal, frame, -36.828, 8.437, 1.776, 6.368, .116, 23.257);
  const north = at(-30.812, -10.1, Math.PI);
  const end = at(-36.872, 13.49);
  const south = at(-27.411, -3.569);
  const side = at(-40.278, 1.727, Math.PI / 2);
  const corner = at(-21.319, -6.717, -Math.PI / 2);
  function openings(f: Face, x: number, w: number, n: number, y: number) {
    for (let j = 0; j < n; j++) {
      const u = x + (j + .5) * w / n;
      windowBay(k, f, u, y, w / n - 1.089, 1.824, 2, n * 3 + j, charcoal, true);
    }
  }
  for (let j = 0; j < 2; j++) {
    const y = 1.229 + 3.621 * j;
    openings(north, -9.076, 18.124, 5, y);
    openings(end, -3.213, 6.423, 2, y);
    openings(south, -5.781, 11.783, 3, y);
    openings(side, -11.46, 22.965, 7, y);
    openings(corner, -3.023, 6.068, 2, y);
    openings(hall, -13.141, 8.364, 3, y);
    openings(hall, -1.871, 4.566, 2, y);
    const base = 3.616 * j;
    box(jade, hall, -2.982, base + .035, .091, 1.228, 2.983, .193);
    sheet(charcoal, hall, base + .915, base + 2.827, -3.498, -2.474, .191);
  }
  for (const x of [-6.254, 2.917, 6.275]) cooler(k, north, x, 3.989, 4, 1.055);
  box(aluminium, hall, -.584, 3.348, .727, 4.758, .266, 1.547);
  for (let i = 0; i < 13; i++) {
    const x = -1.814 + i * .291;
    charcoal.strut(hall(x, 3.6, 1.421), hall(x, 4.71, 1.421), .038);
  }
  charcoal.strut(hall(-1.871, 4.711, 1.421), hall(1.691, 4.711, 1.421), .048);
  for (const x of [-12.982, -2.023, 2.416]) {
    aluminium.strut(hall(x, .139, .166), hall(x, 8.131, .166), .127, 6);
    for (const y of [1.196, 3.061, 5.697, 7.067])
      box(charcoal, hall, x, y, .124, .176, .067, .286);
  }
  for (const x of [-5.971, -.597, 5.327]) {
    box(charcoal, north, x, 3.033, .111, 1.084, .238, .267);
    sheet(k.amber, north, 3.079, 3.214, x - .39, x + .39, .257);
  }
  stairAccess(k);
}

function southShed(k: Kit) {
  const { box, jade, ivory, aluminium, charcoal, red } = k;
  const p: Plan = k.site.outline(zhendong.south);
  if (p.length !== 4) throw Error('Recheck the cycle shed behind Zhendong');
  const w = length(p[0], p[3]), d = length(p[0], p[1]);
  const angle = Math.atan2(p[3][1] - p[0][1], p[3][0] - p[0][0]);
  const f = localFace((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2, angle);
  const side = (x: number, z: number, a: number) => {
    const [u, , v] = f(x, 0, z);
    return localFace(u, v, angle + a);
  };
  const rear = side(0, -d / 2, Math.PI);
  box(ivory, f, 0, -.372, 0, w, 3.422, d);
  box(red, f, 0, 2.985, 0, w + .269, .234, d + .251);
  box(aluminium, f, 0, 3.196, 0, w + .413, .157, d + .394);
  box(jade, f, w / 2 - 2.083, 2.633, d / 2 + .473, 4.253, .151, 1.122);
  for (let j = 0; j < 10; j++) {
    const x = (.5 + j) * w / 10 - w / 2;
    box(jade, rear, x, .132, .039, w / 10 - .251, 2.382, .081);
    for (let i = 0; i < 14; i++) {
      const y = .237 + i * .156;
      sheet(aluminium, rear, y, y + .032, x - 1.261, x + 1.261, .094);
    }
    sheet(charcoal, rear, .793, .941, x - .241, x + .241, .103);
    windowBay(k, side(0, d / 2, 0), x, 1.72, 1.771, .763, 2, j, aluminium);
  }
  for (let j = 0; j < 48; j++) {
    const x = (j + .5) * w / 48 - w / 2;
    ivory.strut(f(x, 3.35, -d / 2 - .148), f(x, 3.35, d / 2 + .155), .043);
  }
  for (const s of both) {
    const end = side(s * w / 2, 0, -s * Math.PI / 2);
    box(charcoal, end, .261, .076, .029, 1.592, 2.395, .074);
    box(aluminium, end, .261, 2.475, .375, 2.118, .131, .787);
  }
}

function exercise(k: Kit) {
  const { box, red, jade, ivory, aluminium, amber } = k;
  const { bars, trainer, pedals } = zhendong;
  function pad([u, v, w, d]: readonly number[]) {
    box(aluminium, frame, u, -.044, v, w + .164, .089, d + .171);
  }
  pad(bars);
  pad(trainer);
  pad(pedals);
  const [x, y, width, depth] = bars;
  for (const s of both) {
    const z = y + s * depth * .334;
    for (const t of both) {
      const u = x + t * width * .477;
      red.strut(frame(u, -.019, z), frame(u, 1.394, z), .133, 8);
      amber.strut(frame(u, 1.377, z), frame(u - .143 * t, 1.548, z), .087, 6);
    }
    amber.strut(frame(x - width * .477 + .143, 1.548, z), frame(x + width * .477 - .143, 1.548, z), .087, 6);
  }
  function trainerFrame(u: number, v: number, cycle: boolean) {
    for (const s of both) {
      const a = u + s * .482;
      red.strut(frame(a, .065, v), frame(u, .639, v), .106, 8);
      red.strut(frame(a, .113, v - .395), frame(a, .113, v + .395), .089, 8);
      aluminium.strut(frame(u, .536, v), frame(u + .198 * s, .213, v + s * .286), .057, 6);
      box(ivory, frame, u + .247 * s, .194, v + s * .293, .393, .065, .217);
    }
    red.strut(frame(u - .193, .573, v), frame(u + .362, .573, v), .154, 8);
    if (cycle) {
      red.strut(frame(u - .058, .591, v), frame(u - .431, 1.079, v), .119, 8);
      box(jade, frame, u - .434, 1.035, v, .416, .096, .397);
      red.strut(frame(u + .301, .576, v), frame(u + .597, 1.314, v), .104, 8);
      const p = (t: number) => frame(u + .534, 1.441 + Math.sin(t) * .263, v + .263 * Math.cos(t));
      for (let j = 0; j < 12; j++) red.strut(p(j * Math.PI / 6), p((j + 1) * Math.PI / 6), .061, 6);
    }
  }
  trainerFrame(trainer[0], trainer[1], true);
  trainerFrame(pedals[0], pedals[1], false);
}

function garden(k: Kit) {
  const { tile, box, charcoal, ivory, aluminium } = k;
  const tree = courtyardTrees(k.site, 'Courtyard evergreens', 0x434e32, .021, .776);
  function strip(m: Members, l: number, r: number, a: number, b: number, y: number) {
    m.quad(frame(l, y, b), frame(r, y, b), frame(r, y, a), frame(l, y, a));
  }
  strip(aluminium, -40.412, 22.639, -14.844, 24.337, -.056);
  strip(ivory, -25.827, -15.533, 5.679, 11.976, -.038);
  for (let i = 0; i <= 25; i++) {
    const u = -25.681 + i * .403;
    strip(aluminium, u, u + .019, 5.681, 11.939, -.021);
  }
  for (let i = 0; i <= 15; i++) {
    const v = 5.797 + i * .403;
    strip(aluminium, -25.816, -15.537, v, v + .019, -.017);
  }
  strip(charcoal, -28.686, -25.861, -12.447, 17.116, -.035);
  strip(charcoal, -25.829, -18.764, -.694, 3.142, -.036);
  for (const [i, [x, v]] of zhendong.trees.entries()) {
    const s = .741 + Math.cos(i * 2.551) * .104;
    strip(charcoal, x - s, x + s, v - s, v + s, -.009);
    for (const a of both) {
      box(tile, frame, x + a * s, -.051, v, .114, .158, 2 * s + .103);
      box(tile, frame, x, -.051, v + a * s, 2 * s - .115, .158, .114);
    }
    tree([...frame(x, -.014, v), i === 4 ? 3.638 : 2.684, 4.393 + Math.cos(i * 5.057),
      i === 4 ? 2.12 : 2.433, 2.248, zhendong.heading, i === 3 ? 5 : 1, 24147 + i]);
  }
  for (const [x, z] of zhendong.hedges) {
    strip(charcoal, x - 4.938, x + 4.938, z - .451, z + .451, -.017);
    for (let i = -3; i <= 3; i++) {
      const a = x + i * 1.428;
      tree([...frame(a, -.014, z), .307, .801 + .097 * Math.cos(i), .953, .721,
        zhendong.heading, 1, Math.round(z * 1237 + i)]);
    }
    for (const s of both) box(tile, frame, x, -.034, z + s * .441, 10.013, .196, .126);
  }
  const [x, z, w, depth] = zhendong.screen;
  box(tile, frame, x, -.361, z, w, .739, depth);
  box(charcoal, frame, x, .367, z, w - .287, .081, depth - .197);
  for (let i = 0; i < 8; i++) {
    const u = x + w * ((i + .5) / 8 - .5);
    tree([...frame(u, .41, z), .271, 1.797 + .263 * Math.sin(i * 1.732), 1.732, .981,
      zhendong.heading, 1, 19172 + i]);
  }
  for (const u of [-7.841, 12.653]) {
    const p = (y: number) => frame(u, y, z);
    charcoal.strut(p(.238), p(2.486), .114, 8);
    box(k.amber, frame, u, 2.471, z, .287, .441, .277);
    box(charcoal, frame, u, 2.908, z, .465, .128, .452);
    for (const s of both) for (const t of both)
      charcoal.strut(frame(u + s * .151, 2.417, z + t * .146),
        frame(u + s * .171, 2.935, z + t * .166), .041);
  }
  for (let i = 0; i <= 5; i++) {
    const z = -6.838 + i * 3.324;
    strip(ivory, 16.594, 21.209, z, z + .079, -.032);
  }
  strip(ivory, 16.491, 16.582, -6.838, 9.841, -.029);
  exercise(k);
}

export function court(k: Kit) {
  portal(k);
  westWing(k);
  southShed(k);
  garden(k);
}
