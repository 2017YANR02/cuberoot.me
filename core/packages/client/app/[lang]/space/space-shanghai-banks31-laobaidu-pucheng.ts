import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { puchengGate, puchengRows } from './space-shanghai-banks31-laobaidu-pucheng-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { block, length, localFace, panel, planPoint, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Lane 580, Pucheng Road. The west rows have three stairwells each.
// The alley photos show a pair of semicircular lights split by a pier,
// a letter box bank and a round hood over each green steel security door.
// https://m.fang.com/xiaoqu/strategy/sh/1210789470.html
// https://m.fang.com/xiaoqu/sh/1210789470/0.html
const both = [-1, 1] as const;
const { heading } = puchengGate;
const frame = localFace(0, 0, heading);
const at = (u: number, d: number, a = 0) => localFace(...planPoint(frame, u, d), heading + a);
const pitch = 2.967, base = .328, roof = base + 6 * pitch;
const span = 58.446 / 3;
const centres = [-span, 0, span];
const north = -6.139, south = 5.841;
const stairs = at(0, north, Math.PI);
const sun = at(0, south);
type Row = typeof puchengRows[number];

function kit(site: ReturnType<typeof block>, font: Font, color: number) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const materials = {
    paint: add(finish('Render', color, .034, .795, .048)),
    stone: add(exteriorFinish(finish('Pebbledash', 0x9e9583, .083, .712, .03), 'dash')),
    cream: add(finish('Window frames', 0xece3d2, .179, .565, .066)),
    metal: add(finish('Grey surfaces', 0x70716d, .143, .694, .029)),
    charcoal: add(finish('Window reveals', 0x322f30, .139, .498, .021)),
    fir: add(finish('Green enamel', 0x17443a, .243, .472, .019)),
    gold: add(finish('Gold letters', 0xeab152, .316, .415, .453)),
    pane: add(curtain(finish('Windows', 0x3f474a, .148, .323, .009), 'apartment')),
    blue: add(finish('Stair lights', 0x395358, .217, .238, .084)),
    lamp: add(finish('Porch lights', 0xffdb9c, .081, .372, 1.328)),
  };
  function box(m: Members, face: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, face, [w, h, depth], [u, y + h / 2, d], m.material);
  }
  function label(m: Members, f: Face, text: string, x: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [x, y, d], w, h, m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, label, done, site };
}
type Kit = ReturnType<typeof kit>;

// The lower half of the circular light at the first landing is partly
// covered by the two metal cabinets. The centre stays opaque on all floors.
function stairLight(k: Kit, x: number, y: number) {
  const { paint, stone, blue } = k;
  const f = stairs, steps = 24;
  const p = (i: number, r: number, d: number) =>
    f(x + r * Math.cos(i * 2 * Math.PI / steps), y + r * Math.sin(i * 2 * Math.PI / steps), d);
  // Inscribe a broad square so the city reducer keeps a light at
  // every landing, even when the thin edge triangles disappear.
  const glass = (i: number) => p(i, .957, .021);
  blue.quad(glass(3), glass(9), glass(15), glass(21));
  for (const corner of [3, 9, 15, 21]) {
    for (let j = 1; j < 6; j++)
      blue.triangle(glass(corner), glass(corner + j), glass(corner + j + 1));
  }
  for (let i = 0; i < steps; i++) {
    stone.quad(p(i, .957, .021), p(i, .957, .136), p(i + 1, .957, .136), p(i + 1, .957, .021));
    paint.quad(p(i, .957, .136), p(i, 1.052, .136), p(i + 1, 1.052, .136), p(i + 1, .957, .136));
    stone.quad(p(i, 1.052, .136), p(i, 1.052, 0), p(i + 1, 1.052, 0), p(i + 1, 1.052, .136));
  }
}

function porch(k: Kit, u: number, number: number) {
  const { box, charcoal, paint, stone, metal, fir, cream, lamp } = k;
  const f = stairs, door = u - 1.541;
  for (let i = 0; i < 6; i++) stairLight(k, u + 1.096, 2.543 + i * pitch);
  box(paint, f, u + 1.096, .204, .086, .352, roof - .189, .176);
  charcoal.strut(f(u + 1.159, .155, .241), f(u + 1.159, roof + .173, .241), .101, 6);
  for (let i = 0; i < 6; i++) {
    const y = 1.829 + i * pitch;
    box(metal, f, u + 1.159, y, .228, .167, .086, .166);
  }
  for (const s of both) {
    const x = door + s * .796;
    box(cream, f, x, .023, .158, .227, 2.666, .335);
    box(stone, f, door, s < 0 ? .011 : .142, s < 0 ? .396 : .184, 1.971, .142, s < 0 ? .804 : .396);
    const a = door + s * .347;
    sheet(fir, f, .287, 2.669, a - .335, a + .335, .091);
    sheet(charcoal, f, .698, 2.378, a - .264, a + .264, .119);
    for (let i = -1; i <= 1; i++) {
      const t = a + i * .131;
      sheet(fir, f, .685, 2.391, t - .019, t + .019, .133);
    }
    for (const y of [1.035, 1.971]) sheet(fir, f, y, y + .057, a - .271, a + .271, .141);
  }
  box(metal, f, door + .182, 1.049, .158, .052, .276, .074);
  box(charcoal, f, door + .781, 1.218, .363, .165, .36, .086);
  sheet(cream, f, 1.347, 1.531, door + .724, door + .837, .416);
  box(fir, f, door - 1.313, 1.786, .054, .571, .393, .125);
  digit(cream, f, number, door - 1.313, 1.981, .143, .247);
  // A half-elliptical hood with an exposed aggregate fascia.
  const hood = (i: number, y: number) => {
    const a = i * Math.PI / 12;
    return f(door + Math.cos(a) * 1.394, y, Math.sin(a) * .818);
  };
  for (let i = 0; i < 12; i++) {
    const a = 2.665, b = 2.978;
    stone.quad(hood(i, a), hood(i, b), hood(i + 1, b), hood(i + 1, a));
    stone.triangle(f(door, b), hood(i + 1, b), hood(i, b));
    cream.triangle(f(door, a), hood(i, a), hood(i + 1, a));
  }
  box(lamp, f, door, 2.598, .465, .673, .073, .126);
  for (const s of both) {
    const x = u + (s < 0 ? .527 : 1.896), y = s < 0 ? .884 : 1.056;
    box(s < 0 ? fir : metal, f, x, y, .351, 1.289, .913, .251);
    for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) {
      const a = x + j * .419, b = y + i * .283;
      sheet(charcoal, f, b + .162, b + .224, a - .164, a + .164, .487);
      sheet(cream, f, b + .061, b + .123, a - .126, a - .011, .487);
    }
  }
}

// The opening is formed by a shallow raised surround. UVs address one
// apartment grid cell per light, independent of the facade orientation.
function windowBay(k: Kit, f: Face, x: number, y: number, d: number, w: number,
  h: number, count: number, phase: number, white = true) {
  const { pane, cream, charcoal, metal } = k;
  const l = x - w / 2, r = x + w / 2, b = y + h, t = d + .145;
  const trim = white ? cream : metal;
  sheet(charcoal, f, y, b, l, r, d + .036);
  sheet(pane, f, y + .084, b - .078, l + .076, r - .076, d + .054, phase, 0, phase + count, 1);
  for (const e of [l + .049, r - .049])
    sheet(trim, f, y, b, e - .047, e + .047, d + .097);
  for (const e of [y, b - .092])
    sheet(trim, f, e, e + .091, l, r, d + .103);
  for (let j = 1; j < count; j++) {
    const a = l + j * w / count;
    sheet(trim, f, y, b, a - .031, a + .031, d + .109);
  }
  sheet(trim, f, b - .413, b - .369, l, r, d + .117);
  trim.quad(f(l, y, t), f(r, y, t), f(r, y, d), f(l, y, d));
  sheet(trim, f, y - .061, y, l, r, t);
}

function grille(k: Kit, f: Face, x: number, y: number, d: number, w: number) {
  const { metal, cream } = k;
  const a = y - .048, b = y + 1.669, l = x - w / 2, r = x + w / 2;
  const depth = d + .357;
  for (const s of [l, r]) {
    metal.strut(f(s, a, d), f(s, a, depth), .041);
    metal.strut(f(s, b, d), f(s, b, depth), .041);
  }
  for (const h of [a, a + .431, b])
    sheet(metal, f, h - .035, h + .035, l, r, depth);
  const n = Math.ceil(w / .166);
  for (let j = 0; j <= n; j++) {
    const u = l + w * j / n;
    sheet(cream, f, a, b, u - .023, u + .023, depth + .009);
  }
}

function condenser(k: Kit, f: Face, x: number, y: number, d: number) {
  const { metal, cream, charcoal } = k;
  k.box(cream, f, x, y, d + .243, .846, .562, .371);
  sheet(metal, f, y + .063, y + .501, x - .382, x + .158, d + .442);
  for (let j = 0; j < 4; j++) {
    const a = y + .107 + .095 * j;
    sheet(charcoal, f, a, a + .041, x - .352, x + .133, d + .455);
  }
  for (const s of both)
    metal.strut(f(x + s * .298, y - .024, d), f(x + s * .298, y - .024, d + .465), .061);
}

function serviceSide(k: Kit, first: number) {
  const { paint, metal, charcoal, box } = k;
  const f = stairs;
  for (let i = 0; i < 3; i++) {
    const number = first + i;
    const x = centres[2 - i];
    porch(k, x, number);
    for (const s of both) {
      const wing = x + s * 6.792;
      box(paint, f, wing, .263, .177, 5.486, roof - .254, .376);
      const p = wing + s * 2.575;
      metal.strut(f(p, .024, .433), f(p, roof + .157, .433), .122, 6);
      for (let j = 0; j < 6; j++) {
        const y = base + .881 + j * pitch;
        const phase = number * 7 + s + j * 11;
        const main = wing + s * .509, casement = wing - s * 1.823;
        windowBay(k, f, main, y, .365, 2.304, 1.619, 3, phase);
        windowBay(k, f, casement, y, .365, 1.093, 1.619, 2, phase + 4, false);
        if (j || s > 0) windowBay(k, f, x + s * 3.279, y - .168, 0, 1.037, 1.674, 1, phase + 6, false);
        if (j === 0 || (j <= 2 && phase % 5 === 0)) grille(k, f, main, y, .365, 2.357);
        if (j > 0 && phase % 3) condenser(k, f, casement, y - .851, .365);
        if (j && phase % 4 === 0) box(metal, f, main, y + 1.715, .577, 2.634, .089, .442);
      }
    }
  }
  for (let j = 1; j < 6; j++)
    sheet(metal, f, base + j * pitch, base + j * pitch + .023, -29.166, 29.166, .384);
  // Bundled cables run along the building, never across the service lane.
  for (const y of [3.497, 3.576, 6.103]) {
    for (let i = -4; i < 4; i++) {
      const x = i * 7.258;
      const p = (j: number) => f(x + j * 3.629, y - (j === 1 ? .186 : 0), .662);
      charcoal.chain([p(0), p(1), p(2)], y < 4 ? .036 : .021);
    }
  }
}

function galleries(k: Kit, first: number) {
  const { paint, cream, metal, blue: awning, stone, box } = k;
  const f = sun;
  for (let i = 0; i < 3; i++) {
    const u = centres[i];
    for (const s of both) {
      const x = u + s * 4.693;
      const end = u + s * 8.284;
      box(paint, f, x, .072, .514, 4.388, roof - .059, 1.053);
      box(stone, f, x, -.367, .516, 4.391, .604, 1.068);
      const pipe = x + s * 2.298;
      metal.strut(f(pipe, .033, .143), f(pipe, roof + .203, .143), .137, 6);
      for (let j = 0; j < 6; j++) {
        const y = base + j * pitch, phase = (first + i) * 12 + 5 * j + s;
        windowBay(k, f, u + s * 1.298, y + .863, 0, 1.914, 1.691, 2, phase + 8);
        windowBay(k, f, end, y + .907, 0, 1.985, 1.674, 3, phase + 6, phase % 7 !== 0);
        windowBay(k, f, x, y + .779, 1.041, 4.138, 1.964, 5, phase, phase % 4 !== 0);
        box(cream, f, x, y + .062, .535, 4.548, .163, 1.107);
        if (j === 0) grille(k, f, end, y + .907, 0, 2.029);
        if (phase % 4 === 0) condenser(k, f, end, y + .139, 0);
        if (j > 0 && phase % 5) {
          for (const a of [x - 1.638, x + 1.638])
            metal.strut(f(a, y + 2.489, 1.071), f(a, y + 2.531, 1.804), .053);
          metal.strut(f(x - 1.834, y + 2.539, 1.641), f(x + 1.834, y + 2.539, 1.641), .039);
        }
        if (phase % 7 === 0) {
          const a = x - 2.119, b = x + 2.119;
          awning.quad(f(a, y + 2.398, 1.817), f(b, y + 2.398, 1.817),
            f(b, y + 2.804, 1.061), f(a, y + 2.804, 1.061));
          sheet(awning, f, y + 2.232, y + 2.398, a, b, 1.817);
        }
      }
    }
  }
}

function shell(k: Kit, first: number) {
  const { box, paint, stone, metal, cream, charcoal } = k;
  const c = (north + south) / 2, depth = south - north, w = span * 3;
  box(stone, frame, 0, -.371, c, w + .051, .667, depth + .057);
  box(paint, frame, 0, .207, c, w, roof - .207, depth);
  for (const s of both) {
    const f = at(-s * w / 2, 0, s * Math.PI / 2);
    const p = s * 4.926;
    metal.strut(f(p, .137, .082), f(p, roof + .209, .082), .123, 6);
    for (let j = 0; j < 6; j++) {
      const y = base + .833 + j * pitch;
      const x = s * .771, phase = first + 8 * j + s;
      windowBay(k, f, x, y, 0, 2.042, 1.581, 3, phase);
      if (phase % 3 === 0) condenser(k, f, x + s * 1.923, y - .346, 0);
      if (!j) grille(k, f, x, y, 0, 2.127);
      for (let i = 0; i < 4; i++) {
        const a = y - .806 + i * pitch / 4;
        sheet(stone, f, a, a + .371, s * 5.258 - .396, s * 5.258 + .396, .039);
      }
    }
    box(paint, frame, s * (w / 2 - .114), roof, .224, .236, .787, 13.479);
    box(stone, frame, s * (w / 2 - .114), roof + .781, .224, .351, .118, 13.546);
  }
  box(stone, frame, 0, roof - .127, .224, w + .423, .327, 13.494);
  box(metal, frame, 0, roof + .197, .224, w - .172, .062, 13.132);
  for (const z of [-6.411, 6.872]) {
    box(paint, frame, 0, roof + .127, z, w, .661, .218);
    box(stone, frame, 0, roof + .779, z, w, .128, .287);
  }
  for (const u of centres) {
    box(paint, frame, u, roof + .218, -2.451, 4.224, 1.838, 4.861);
    box(stone, frame, u, roof + 2.023, -2.451, 4.529, .207, 5.163);
    const f = at(u, -.019);
    box(charcoal, f, -.694, roof + .271, .04, 1.029, 1.673, .093);
    for (let j = 0; j < 6; j++) {
      const y = roof + 1.062 + .138 * j;
      sheet(metal, f, y, y + .071, .449, 1.614, .078);
    }
    for (const s of both) {
      const x = u + s * 5.951;
      box(paint, frame, x, roof + .196, 2.681, 1.044, .929, .969);
      box(cream, frame, x, roof + 1.106, 2.681, 1.218, .137, 1.163);
      for (const v of [-2.467, .527, 4.492])
        metal.strut(frame(u, roof + .248, v), frame(x, roof + .248, v), .081);
    }
  }
}

function entrance(k: Kit) {
  const { box, stone, metal, charcoal, cream, fir, lamp, gold } = k;
  const { gate: [u, v], posts, post, booth: [a, b, w, depth], leafInset } = puchengGate;
  const f = at(u, v, Math.PI / 2);
  for (const s of both) {
    const x = s * posts;
    box(charcoal, f, x, -.371, 0, post + .083, 6.352, post + .035);
    box(metal, f, x, .584, 0, post + .106, 5.021, post + .066);
    for (let j = 0; j < 7; j++) {
      const y = .597 + .713 * j;
      sheet(charcoal, f, y, y + .695, x - .478, x + .478, .525);
    }
    box(stone, f, x, 5.597, 0, post + .193, .244, post + .164);
    const leaf = at(u + 1.609, v + s * (posts - leafInset));
    for (let i = -7; i <= 7; i++) box(fir, leaf, i * .177, .058, 0, .043, 2.062, .047);
    for (const h of [.069, .663, 1.831, 2.039]) box(fir, leaf, 0, h, 0, 2.572, .074, .113);
    box(stone, f, x, 1.116, .565, .554, .927, .084);
    for (let i = 0; i <= 5; i++) sheet(cream, f, 1.813 - i * .089, 1.849 - i * .089, x - .209, x + .209, .619);
    box(lamp, f, x, 4.831, .603, .175, .396, .206);
  }
  box(charcoal, f, 0, 5.813, 0, 8.497, 1.257, 1.226);
  for (let i = -3; i <= 3; i++) box(metal, f, i * 1.187, 5.859, .632, 1.161, 1.161, .043);
  box(stone, f, 0, 7.051, 0, 8.714, .124, 1.288);
  (['浦', '城', '小', '区'] as const).forEach((ch, i) => {
    const x = (i - 1.5) * 1.463;
    glyph(charcoal, f, ch, x + .051, 6.404, .694, .964);
    glyph(gold, f, ch, x, 6.466, .739, .964);
  });
  // The low tiled gatehouse shares the north post with the sign.
  box(stone, frame, a, -.362, b, w, 4.004, depth);
  box(metal, frame, a, 3.537, b, w + .818, .153, depth + .4);
  box(cream, frame, a, 3.679, b, w + .952, .168, depth + .534);
  const front = at(a - w / 2, b, Math.PI / 2);
  for (const h of [.273, 1.285, 2.473])
    sheet(charcoal, front, h, h + .118, -depth / 2, depth / 2, .018);
  windowBay(k, front, -.942, .893, .021, 2.163, 1.528, 3, 1);
  windowBay(k, at(a, b + depth / 2), .022, 1.126, 0, 2.461, 1.419, 3, 2);
  box(fir, front, 1.171, 1.864, .051, 1.632, .571, .114);
  [5, 8, 0].forEach((n, i) => digit(cream, front, n, .726 + .282 * i, 2.141, .144, .323));
  k.label(cream, front, '弄', 1.624, 2.141, .144, .326, .329);
  const back = at(a + w / 2, b, -Math.PI / 2);
  box(fir, back, -.668, .119, .038, 1.231, 2.377, .098);
  sheet(charcoal, back, 1.119, 2.249, -1.145, -.191, .094);
}

function lane(k: Kit, { first, stations, across }: Row) {
  const { box, stone, cream, charcoal, metal } = k;
  const tree = courtyardTrees(k.site, 'Lane trees', 0x445338, .025, .732);
  const west = across - 2.872;
  const front = first === 1 ? -6.756 : -7.229;
  const end = first === 1 ? 23.861 : first === 4 ? 22.905 : 8.318;
  function strip(m: Members, l: number, r: number, a: number, b: number, h: number) {
    m.quad(frame(l, h, b), frame(r, h, b), frame(r, h, a), frame(l, h, a));
  }
  strip(metal, west, 29.394, front, end, -.041);
  strip(stone, west, -29.657, front, end, -.027);
  if (first === 1) strip(stone, west, -29.657, -18.927, -12.196, -.027);
  for (let j = 0; j < stations.length; j++) {
    const z = stations[j], height = 5.561 + Math.sin(first + j * .567) * .926;
    strip(charcoal, across - .867, across + .867, z - .893, z + .893, -.016);
    for (const s of both) {
      box(stone, frame, across + s * .896, -.043, z, .112, .133, 1.916);
      box(stone, frame, across, -.043, z + s * .896, 1.717, .133, .112);
    }
    tree([...frame(across, -.013, z), 3.196, height, 2.844, 3.058, heading, 2, 12394 + first + j]);
  }
  if (first === 7) return;
  for (const u of centres) {
    const left = u - 7.752;
    strip(cream, left, left + 15.511, 8.517, 8.614, -.024);
    for (let j = 0; j <= 6; j++) {
      const x = left + 2.569 * j;
      strip(cream, x, x + .095, 8.615, 13.121, -.024);
    }
    strip(stone, u - 9.687, u + 9.687, end - 1.296, end, -.023);
    strip(charcoal, u - 9.687, u + 9.687, end - 1.464, end - 1.327, -.022);
    for (let j = -8; j <= 8; j++) {
      const x = u + j * 1.083;
      strip(metal, x, x + .049, end - 1.464, end - 1.327, -.012);
    }
  }
}

export const puchengSites: ShanghaiSite[] = puchengRows.map(row => ({
  key: row.key,
  ways: [row.way],
  build(lots, material, font) {
    const { first, way, origin, render } = row;
    const site = block('Pucheng Lane 580 No ' + first, origin, lots, material);
    const outline = site.outline(way);
    const corners: Point[] = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
    if (outline.length !== 4 ||
      corners.some(([x, z], i) => length(outline[i], planPoint(frame, x * span * 1.5, z * 7.067)) > .149))
      throw Error('Recheck the west stairwells on Lane 580');
    const k = kit(site, font, render);
    shell(k, first);
    serviceSide(k, first);
    galleries(k, first);
    lane(k, row);
    if (first === 1) entrance(k);
    return k.done();
  },
}));
