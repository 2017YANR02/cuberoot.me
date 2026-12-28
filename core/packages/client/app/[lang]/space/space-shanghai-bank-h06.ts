import { ShapeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, localFace, onFace, panel, planPoint, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// COMAC HQ, Expo plot B03A-03. Only the main tower owns way 524064453.
// https://www.openstreetmap.org/way/524064453
// https://www.sdili.com/single_case.php?id=93 (26 storeys, 119.9 m)
// TJAD / gmp plans and Zhang Yong's photos show the east porte-cochere,
// 600 mm deep reveals, the two-storey stone grid and 21 m high sky hall.
// https://mt.sohu.com/20170811/n506431993.shtml
// https://commons.wikimedia.org/wiki/File:中国商飞总部.jpg (entrance at night)
const way = 524064453;
const grade = .21, roof = grade + 119.9, sky = roof - 21, lobby = sky - 19 * 4.5;
const level = (i: number) => i < 3 ? grade + (lobby - grade) * i / 3
  : i < 22 ? lobby + (i - 3) * 4.5 : sky + (i - 22) * (roof - sky) / 4;

function headquarters(lots: Lot, material: MaterialFactory) {
  const { g, outline, finish, group } = block('COMAC Expo headquarters', [-1716.63, 7594.35], lots, material);
  // The extra node on the east kerb splits a single straight wall.
  const [nw, ne, , se, sw] = outline(way);
  const [x, z] = between(between(nw, se, .5), between(sw, ne, .5), .5);
  const yaw = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
  const w = (length(nw, ne) + length(sw, se)) / 2;
  const d = (length(ne, se) + length(nw, sw)) / 2;
  const axis = localFace(x, z, yaw);
  const east = localFace(...planPoint(axis, w / 2), yaw - Math.PI / 2);
  const west = localFace(...planPoint(axis, -w / 2), yaw + Math.PI / 2);
  const south = localFace(...planPoint(axis, 0, d / 2), yaw);
  const north = localFace(...planPoint(axis, 0, -d / 2), yaw + Math.PI);
  const m = {
    stone: new Members(g, exteriorFinish(finish('pale limestone fins', 0xd9d8d0, .04, .63, .085), 'ashlar')),
    vent: new Members(g, exteriorFinish(finish('perforated returns', 0x58636e, .45, .47, .033), 'louvre')),
    trim: new Members(g, finish('anodised glazing caps', 0x98a4aa, .64, .32, .053)),
    dark: new Members(g, finish('charcoal soffits and spandrels', 0x293440, .36, .43, .017)),
    pane: new Members(g, curtain(finish('recessed office windows', 0x35495d, .28, .24, .012), 'laminate')),
    clear: new Members(g, architecturalGlass(finish('atrium glass', 0x7892a4, .16, .16, .012))),
    wood: new Members(g, finish('bronze and oak', 0x946740, .28, .49, .19)),
    amber: new Members(g, finish('warm ceiling light', 0xffd59c, .07, .34, 1.14)),
    white: new Members(g, finish('cool white lamps and sign', 0xe2f0ff, .08, .35, 1.36)),
  };
  const box = (mat: Members, f: Face, u: number, y: number, offset: number, span: number, h: number, depth: number) =>
    panel(g, f, [span, h, depth], [u, y, offset], mat.material);
  const complete = () => {
    for (const member of Object.values(m)) member.flush();
    return group();
  };
  return { g, m, w, d, axis, east, west, north, south, box, complete };
}
type Kit = ReturnType<typeof headquarters>;

// The normal points toward the street. Unit UV cells address individual
// office bays in the existing Shanghai day/night curtain wall shader.
function sheet(mat: Members, f: Face, l: number, r: number, lo: number, hi: number, out: number,
  u = 0, v = 0, columns = 1, rows = 1) {
  mat.quad(f(r, lo, out), f(r, hi, out), f(l, hi, out), f(l, lo, out), u, v, u + columns, v + rows);
}

function occupied({ m, box }: Kit, f: Face, l: number, r: number, lo: number, hi: number,
  seed: number, sharedLeft: boolean) {
  const mid = (r + l) / 2, span = r - l;
  const lamp = seed % 3 ? m.amber : m.white;
  sheet(m.clear, f, l, r, lo, hi, -.6);
  sheet(seed % 2 ? m.wood : m.vent, f, l, r, lo, hi, -3.82);
  // Adjacent illuminated suites share a single partition at the bay line.
  for (const u of sharedLeft ? [r] : [l, r]) box(m.dark, f, u, (lo + hi) / 2, -2.2, .096, hi - lo, 3.23);
  box(m.dark, f, mid, lo + .13, -2.19, span, .25, 3.22);
  box(m.trim, f, mid, hi - .26, -2.2, span, .2, 3.21);
  box(lamp, f, mid, hi - .41, -2.11, span - .68, .12, .61);
  sheet(lamp, f, l + .11, r - .11, hi - 1.24, hi - .49, -3.78);
  box(m.wood, f, mid, lo + .98, -1.91, span * .72, .12, .85);
  if (seed % 2) box(m.dark, f, mid + .64, lo + 1.31, -2, .83, .56, .086);
  if (seed % 5 < 2) sheet(m.trim, f, l + .08, mid, hi - 1.8, hi - .2, -.71);
}

// Two different jambs share the same front stone. A view towards the
// river sees limestone, while the opposite oblique view sees dark vents.
function offices(k: Kit, f: Face, l: number, r: number, bays: number, start: number, end: number, id: number) {
  const { m, box } = k;
  const pitch = (r - l) / bays, lo = level(start), hi = level(end);
  for (let i = 0; i <= bays; i++) {
    const x = l + pitch * i;
    const a = i === 0 ? l : x - (i === bays ? .7 : .362);
    const b = i === bays ? r : x + (i === 0 ? .7 : .362);
    sheet(m.stone, f, a, b, lo, hi, 0);
    if (i) m.vent.quad(f(a, lo), f(a, hi), f(a, hi, -.66), f(a, lo, -.66));
    if (i < bays) m.stone.quad(f(b, lo, -.66), f(b, hi, -.66), f(b, hi), f(b, lo));
  }
  for (let floor = start; floor < end; floor++) {
    const y = level(floor), top = level(floor + 1);
    let sharedLeft = false;
    for (let i = 0; i < bays; i += 4) {
      // Stop each room inside the outer corner pier, including partitions.
      const n = Math.min(4, bays - i);
      const a = l + pitch * i + (i === 0 ? .632 : 0);
      const b = l + pitch * (i + n) - (i + n === bays ? .632 : 0);
      const seed = (id * 109 + floor * 53 + i * 7 + floor * i * 3) % 127;
      const lit = seed < 14 && floor > 2;
      if (lit) occupied(k, f, a, b, y, top, seed, sharedLeft);
      else sheet(m.pane, f, a, b, y, top, -.6, id * 32 + i, floor, n);
      sharedLeft = lit;
    }
    sheet(m.dark, f, l + .65, r - .65, y + .11, y + .69, -.581);
    sheet(m.trim, f, l + .65, r - .65, y + 1.02, y + 1.075, -.574);
    if ((floor - start) % 2 === 0) {
      box(m.stone, f, (l + r) / 2, y + .118, -.307, r - l, .236, .672);
    }
  }
  box(m.stone, f, (l + r) / 2, hi - .115, -.314, r - l, .23, .692);
}

// Tall lobby and upper lounge glazing turns the corners of the stone
// wings. Mullions pass uninterrupted across the double-height rooms.
function glazing({ m, box }: Kit, f: Face, l: number, r: number, lo: number, hi: number, bays: number, rows: number) {
  sheet(m.clear, f, l, r, lo, hi, -.095);
  for (let i = 0; i <= bays; i++) {
    const u = l + (r - l) * i / bays, major = i % 4 === 0;
    box(major ? m.dark : m.trim, f, u, (lo + hi) / 2, -.14, major ? .17 : .074, hi - lo, major ? .38 : .156);
  }
  for (let j = 1; j < rows; j++) {
    box(m.trim, f, (l + r) / 2, lo + (hi - lo) * j / rows, -.061, r - l, .11, .165);
  }
}

function ends(k: Kit, f: Face, facingSouth: boolean) {
  const { m, w, box } = k;
  const dir = facingSouth ? 1 : -1, a = w / 6, b = w / 2;
  const id = facingSouth ? 3 : 5;
  offices(k, f, dir > 0 ? -b : a, dir > 0 ? -a : b, 6, 0, 22, id);
  offices(k, f, dir > 0 ? a : -b, dir > 0 ? b : -a, 6, 3, 26, id + 1);
  glazing(k, f, dir > 0 ? -a : -b, dir > 0 ? b : a, grade, lobby, 16, 3);
  glazing(k, f, dir > 0 ? -b : -a, dir > 0 ? a : b, sky, roof, 16, 5);
  sheet(m.pane, f, -a, a, lobby, sky, -.14, id * 33, 3, 8, 19);
  for (let i = -4; i <= 4; i++) box(m.trim, f, i * a / 4, (sky + lobby) / 2, -.07, .073, sky - lobby, .154);
  for (let j = 3; j <= 22; j++) {
    box(j % 2 ? m.dark : m.trim, f, 0, level(j), -.105, 2 * a, j % 2 ? .195 : .075, .233);
  }
}

function canopy(k: Kit, f: Face, span: number, depth: number, panels: number) {
  const { m, box } = k;
  const h = level(2);
  box(m.dark, f, 0, h, depth / 2 - .12, span, .38, depth + .4);
  box(m.trim, f, 0, h + .205, depth / 2, span + .23, .091, depth + .68);
  box(m.vent, f, 0, h - .176, depth + .27, span + .08, .184, .115);
  for (let i = 0; i < panels; i++) {
    const u = span * ((i + .5) / panels - .5);
    box(m.vent, f, u, h - .21, depth / 2, span / panels - .36, .09, depth - .42);
    for (const z of [.33, .76]) box(m.amber, f, u, h - .27, depth * z, .34, .036, .27);
  }
}

function arrival(k: Kit) {
  const { m, box, east, south, axis, w, d } = k;
  box(m.dark, axis, 0, grade - .39, 0, w + .1, .78, d + .1);
  box(m.stone, axis, 0, grade - .078, 0, w + .88, .18, d + .88);
  box(m.stone, east, 0, grade - .185, 5.7, d - 1, .367, 11.68);
  box(m.stone, south, 0, grade - .195, 2.9, 15.4, .38, 6.2);
  // The hall turns onto the south plaza. A second gallery sits above
  // the reception wall, under a continuous soffit with recessed lights.
  glazing(k, east, -d / 2, d / 2, grade, lobby, 40, 3);
  box(m.stone, axis, 0, lobby - .16, 0, w - .24, .32, d - .24);
  box(m.wood, axis, -3.15, grade + 6.43, 0, 6.58, 12.85, d - 9.6);
  for (const z of [-17, -8.5, 0, 8.5, 17]) {
    box(m.stone, axis, 1.02, 6.8, z, 2.25, 13.22, 3.9);
    box(m.amber, axis, 2.2, 6.52, z, .095, 11.96, .135);
    box(m.dark, east, z, 6.8, -1.5, .55, 13.2, .64);
  }
  for (const z of [-1, 1]) {
    box(m.stone, axis, 4.85, level(2), z * 11.7, 6.05, .53, 19.5);
    box(m.clear, axis, 7.91, level(2) + .84, z * 11.7, .075, 1.17, 19.5);
    box(m.amber, axis, 7.68, level(2) - .31, z * 11.7, .25, .106, 19.28);
  }
  for (let i = -8; i <= 8; i++) {
    box(m.vent, east, 3 * i, lobby - .4, -7, 2.77, .15, 12.9);
    box(m.amber, east, 3 * i, lobby - .54, -5.14, .215, .19, 4.27);
  }
  canopy(k, east, 36.8, 6.15, 9);
  canopy(k, south, w / 3 + .25, 4, 3);
  for (const u of [-4.15, 4.15]) {
    // Half-round revolving door drums project from the main window wall.
    const point = (i: number, y: number) => east(u + 1.51 * Math.cos(i * Math.PI / 10), y, -.11 + 1.51 * Math.sin(i * Math.PI / 10));
    for (let i = 0; i < 10; i++) {
      m.clear.quad(point(i, grade), point(i, 3.59), point(i + 1, 3.59), point(i + 1, grade));
      m.trim.quad(point(i, 3.59), point(i, 3.95), point(i + 1, 3.95), point(i + 1, 3.59));
      m.dark.triangle(point(i, 3.95), east(u, 3.95, -.11), point(i + 1, 3.95));
    }
    for (const i of [0, 3, 7, 10]) m.trim.strut(point(i, grade), point(i, 3.59), .084);
  }
  for (const u of [-4.44, 0, 4.44]) {
    m.trim.strut(east(u, grade, 9.14), east(u, u === 0 ? 16.6 : 15.86, 9.14), .153, 8);
    box(m.vent, east, u, grade + .24, 9.14, .34, .48, .34);
  }
  box(m.stone, east, 0, grade + 1, 10.1, 12.7, 2, .58);
}

function skyHall(k: Kit) {
  const { m, axis, west, w, d, box } = k;
  glazing(k, west, -d / 2, d / 2, sky, roof, 34, 5);
  box(m.stone, axis, 0, sky - .18, 0, w - .34, .36, d - .33);
  // The three upper galleries overlook the north-south skylit hall.
  box(m.wood, axis, 6.74, (sky + roof - .48) / 2, 0, 4.11, roof - sky - .48, d - 2.2);
  for (let i = 0; i < 4; i++) {
    const y = level(22 + i);
    if (i) box(m.stone, axis, 2, y, 0, 6.08, .44, d - 4.4);
    box(m.clear, axis, -1.07, y + .78, 0, .072, 1.25, d - 4.45);
    box(m.trim, axis, -1.09, y + 1.47, 0, .14, .13, d - 4.45);
    box(m.amber, axis, 4.55, y + 4.65, 0, .29, .14, d - 4.72);
  }
  for (let i = -3; i <= 3; i++) {
    box(m.stone, axis, -11.42, (sky + roof - .45) / 2, i * 7.78, 1.24, roof - sky - .45, 1.47);
    box(m.trim, axis, -10.71, (sky + roof - .45) / 2, i * 7.78, .195, roof - sky - .45, 1.62);
  }
  for (const side of [-1, 1]) {
    box(m.dark, axis, side * (w / 2 - 6.5), roof - .37, 0, 13, .66, d - .17);
  }
  const half = w / 2 - 13;
  box(m.clear, axis, 0, roof - .16, 0, half * 2, .12, d);
  for (let i = 0; i <= 24; i++) box(m.trim, axis, 0, roof - .064, d * (i / 24 - .5), half * 2 + .2, .184, .145);
  for (let i = -3; i <= 3; i++) box(m.dark, axis, half * i / 3, roof - .31, 0, .093, .24, d);
  // The rooftop plant screen and air handlers are estimated from the
  // elevated east photo. Leave the full-width centre skylight unobstructed.
  for (const side of [-1, 1]) {
    const x = side * (half + 6.2);
    for (const sign of [-1, 1]) {
      box(m.vent, axis, x + sign * 4.6, roof + 1.52, 0, .105, 3.04, 26);
      box(m.vent, axis, x, roof + 1.52, sign * 13, 9.31, 3.04, .132);
      for (let j = -6; j <= 6; j++) {
        box(m.dark, axis, x + sign * 4.65, roof + 1.56, j * 2.15, .177, 3.12, .156);
      }
    }
    for (const z of [-8, 0, 8]) {
      box(m.trim, axis, x, roof + 1.03, z, 5.7, 2.04, 6.2);
      for (const s of [-1, 1]) {
        const fan = (i: number) => axis(x + s * 1.34 + 1.05 * Math.cos(i * Math.PI / 7), roof + 2.078, z + 1.05 * Math.sin(i * Math.PI / 7));
        for (let i = 0; i < 14; i++) m.dark.triangle(fan(i), axis(x + s * 1.34, roof + 2.078, z), fan(i + 1));
      }
    }
  }
}

// The short bilingual east crown inscription and the wing emblem are
// physical strokes. The site font has no glyph for the final character.
function inscription({ g, m, east, d }: Kit, font: Font) {
  const cx = -d / 2 + 9.5, y = roof - 7.6;
  function line(mat: Members, x: number, base: number, scale: number, depth: number, width: number, path: number[]) {
    if (mat === m.white) line(m.dark, x, base, scale, depth - .04, width + .065, path);
    for (let i = 2; i < path.length; i += 2) {
      const a = path[i - 2], b = path[i - 1], c = path[i], e = path[i + 1];
      const r = width * .5 / Math.hypot(c - a, e - b), dx = (e - b) * r, dy = (a - c) * r;
      const pt = (u: number, v: number) => east(x + scale * u, base + scale * v, depth);
      mat.quad(pt(a + dx, b + dy), pt(c + dx, e + dy), pt(c - dx, e - dy), pt(a - dx, b - dy));
    }
  }
  const zh = [
    [[0,.79,1,.79,1,.28,0,.28,0,.79],[.5,1,.5,0]],
    [[0,.94,1,.94,1,.04,0,.04,0,.94],[.18,.72,.82,.72],[.5,.72,.5,.24],[.21,.49,.79,.49],[.16,.24,.84,.24],[.68,.43,.8,.32]],
    [[.4,1,.54,.88],[0,.86,1,.86],[.25,.82,.35,.68],[.76,.82,.64,.68],[.08,0,.08,.65,.92,.65,.92,.02,.8,.02],[.39,.64,.19,.43],[.58,.64,.81,.45],[.32,.37,.68,.37,.68,.13,.32,.13,.32,.37]],
    [[0,.91,.52,.91,.53,.52,.61,.24,.85,.03,.98,.03,1,.22],[.91,.84,.56,.57,.97,.33]],
  ];
  const c = [1,.83,.8,1,.19,1,0,.8,0,.19,.19,0,.81,0,1,.19];
  const en = [[c], [[.2,0,0,.2,0,.8,.2,1,.8,1,1,.8,1,.2,.8,0,.2,0]],
    [[0,0,0,1,.5,.37,1,1,1,0]], [[0,0,.46,1,.54,1,1,0],[.21,.38,.79,.38]], [c]];
  const logo = [[-2.8,1.66,-.27,0,2.82,1.87],[.15,1.19,1.49,2.04]];
  for (const p of logo) {
    line(m.white, cx, y + 3.1, 1.17, .2, .62, p);
    line(m.wood, -4.48, grade + .94, .462, 10.41, .62, p);
  }
  for (const [i, glyph] of zh.entries()) for (const p of glyph) {
    line(m.white, cx + (i - 1.5) * 2.12 - .83, y + .54, 1.66, .2, .095, p);
  }
  for (const [i, glyph] of en.entries()) for (const p of glyph) {
    line(m.white, cx + (i - 2) * 1.69 - .636, y - 1.32, 1.272, .2, .18, p);
    line(m.wood, -4.48 + (i - 2) * .543 - .201, grade + .29, .402, 10.41, .18, p);
  }
  // Flush bronze inlay on the stone plinth. The three absent glyphs in
  // the shared sign font use the same stroke construction as the crown.
  if (!font) return;
  const missing: Record<string, number[][]> = {
    飞: zh[3],
    责: [[.08,.9,.92,.9],[.14,.76,.86,.76],[0,.62,1,.62],[.5,1,.5,.62],
      [.18,.16,.18,.51,.82,.51,.82,.16],[.5,.42,.48,.2,.08,0],[.55,.2,.95,0]],
    任: [[.32,1,.04,.53],[.21,.79,.21,0],[.37,.79,.92,.94],[.65,.86,.65,.08],[.31,.49,1,.49],[.35,.08,.96,.08]],
  };
  const inlay = (text: string, x: number, y: number, w: number, h: number) => {
    const glyph = new ShapeGeometry(font.generateShapes(text, 1), 1);
    glyph.computeBoundingBox();
    const { min, max } = glyph.boundingBox!;
    glyph.translate(-min.x, -min.y, 0).scale(w / (max.x - min.x), h / (max.y - min.y), 1);
    onFace(g, east, glyph.translate(x, y, 10.412), m.wood.material);
  };
  for (const [i, c] of [...'中国商用飞机有限责任公司'].entries()) {
    const x = -2.62 + i * .715;
    if (missing[c]) for (const p of missing[c]) line(m.wood, x, grade + 1.09, .565, 10.412, .076, p);
    else inlay(c, x, grade + 1.09, .565, .565);
  }
  inlay('Commercial Aircraft Corporation of China, Ltd.', -2.62, grade + .31, 8.42, .49);
}

export const bankH06: ShanghaiSite = {
  key: 'bankH06',
  ways: [way],
  build(lots, material, font) {
    const k = headquarters(lots, material);
    offices(k, k.east, -k.d / 2, k.d / 2, 26, 3, 26, 1);
    offices(k, k.west, -k.d / 2, k.d / 2, 26, 0, 22, 2);
    ends(k, k.south, true);
    ends(k, k.north, false);
    arrival(k);
    skyHall(k);
    inscription(k, font);
    return k.complete();
  },
};
