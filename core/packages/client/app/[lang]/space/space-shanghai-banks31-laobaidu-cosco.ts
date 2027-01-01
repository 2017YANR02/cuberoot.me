import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import {
  between, block, corners, counterclockwise, front, length, localFace, offsetPoint, panel, planPoint, scaled, sides,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// COSCO Shipping headquarters, 5299 Binjiang Avenue.
// https://scdri.scg.com.cn/scg_sheji_sybg/2021-06-07/Detail_165808.htm
// https://www.sohu.com/a/295985073_672776
// https://www.sohu.com/a/853710751_121107000
const towerWay = 1005505091, bowWay = 1005505092;
const anchor: Point = [700, 4710];
const axis = localFace(0, 0, .3), run = ([x, z]: Point) => x * Math.cos(.3) + z * Math.sin(.3);
const level = .128;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const materials = {
    glass: batch(curtain(finish('Marine blue curtain wall', 0x48647c, .402, .198, .001), 'laminate')),
    lobby: batch(curtain(finish('Foyer glazing', 0x668398, .311, .238, .003), 'entrance')),
    windows: batch(architecturalGlass(finish('Atrium glazing', 0x8daebb, .278, .187, .001))),
    metal: batch(exteriorFinish(finish('White anodised ribbons', 0xc7cdd0, .26, .359, .067), 'aluminium')),
    stone: batch(exteriorFinish(finish('Granite apron', 0xb5b4ae, .05, .76, .033), 'ashlar')),
    black: batch(finish('Shadow mullions', 0x1c2a36, .43, .36, .02)),
    silver: batch(finish('Sill and railing', 0x98a7b1, .36, .353, .09)),
    grille: batch(exteriorFinish(finish('Plant enclosures', 0x8b969a, .41, .51, .037), 'louvre')),
    bed: batch(bedding(finish('Roof garden', 0x4a622d, .006, .921, .039))),
    sign: batch(finish('Cobalt roof inscription', 0x123e82, .21, .397, 1.41)),
    red: batch(finish('Red meridians', 0xaa3039, .19, .44, 1.59)),
    light: batch(finish('Entrance and crown lighting', 0xffdc9e, .087, .31, 2.02)),
  };
  const slab = (m: Members, plan: Plan, y: number, h: number) =>
    g.extrude({ points: corners(plan) }, y, h, m.material);
  const box = (m: Members, f: Face, u: number, z: number, y: number, w: number, d: number, h: number) =>
    panel(g, f, [w, h, d], [u, y + h / 2, z], m.material);
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, g, box, slab, done };
}
type Kit = ReturnType<typeof kit>;

// Round the mapped corners in plan. Extra stations along the long flank
// of the podium carry the changing sweep and flare of its aluminium bands.
function rounded(plan: Plan, limit: number) {
  const ring = counterclockwise(plan);
  return ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const n = Math.ceil(length(p, q) / limit), inset = Math.min(.21, .54 / n);
    return Array.from({ length: n + 1 }, (_, j) => between(p, q, inset + (1 - 2 * inset) * j / n));
  });
}

function outside(plan: Plan, gap: number) {
  const ring = [plan[plan.length - 1], ...plan, plan[0]];
  return plan.map((_, i) => offsetPoint(ring, i + 1, -gap));
}

function pos([x, z]: Point, y: number): Vec3 {
  return [x, y, z];
}

// Exposed top, face and soffit. The back is inside the opaque glazing.
function belt(m: Members, glass: Plan, trim: Plan, y: number, h: number) {
  trim.forEach((a, i) => {
    const j = (i + 1) % trim.length, b = trim[j];
    m.quad(pos(a, y), pos(a, y + h), pos(b, y + h), pos(b, y));
    m.quad(pos(a, y + h), pos(glass[i], y + h), pos(glass[j], y + h), pos(b, y + h));
    m.quad(pos(a, y), pos(b, y), pos(glass[j], y), pos(glass[i], y));
  });
}

// The large elevated sign has a steel ladder behind it. Keep the lattice
// transparent. These four characters are drawn as strokes so the city font
// subset does not need any extra glyphs for 远 and 运.
function roofSign(k: Kit, font: Font) {
  const f: Face = (u, y, z = 0) => axis(14.92 + u, y, -12.96 + z);
  const { black, sign, red } = k;
  for (let i = -3; i <= 3; i++) {
    const x = i * 5.9;
    black.strut(f(x, 77.69, 0), f(x, 86.11, 0), .178);
    black.strut(f(x, 77.69, -2.86), f(x, 85.11, 0), .153);
  }
  for (let j = 0; j < 7; j++)
    black.strut(f(-18, 80.73 + .872 * j), f(18, 80.73 + .872 * j), .113);
  const letters: Plan[][] = [
    [[[.5, 0], [.5, 1]], [[.07, .22], [.93, .22], [.93, .706], [.07, .706], [.07, .22]]],
    [[[.08, .04], [.2, .19]], [[.04, .4], [.18, .4], [.18, .81], [.33, .94], [.99, .94]],
      [[.18, .81], [.025, .95]], [[.35, .093], [.867, .093]], [[.287, .327], [.952, .327]],
      [[.508, .327], [.46, .64], [.323, .79]], [[.72, .327], [.72, .778], [.931, .778], [.931, .64]]],
    [[[.08, .041], [.19, .17]], [[.033, .324], [.193, .432]], [[.175, .602], [.037, .887]],
      [[.499, 0], [.296, .297]], [[.452, .146], [.973, .146]], [[.242, .545], [1, .545]],
      [[.739, .981], [.859, .9], [.879, .337], [.445, .337], [.353, .816], [.992, .816]],
      [[.569, .38], [.675, .484]], [[.534, .604], [.636, .731]]],
    [[[.063, .035], [.202, .17]], [[.031, .397], [.187, .397], [.187, .815], [.364, .933], [.985, .933]],
      [[.187, .815], [.019, .949]], [[.36, .115], [.889, .115]], [[.285, .388], [.963, .388]],
      [[.58, .388], [.329, .765], [.882, .701]], [[.747, .549], [.936, .815]]],
  ];
  letters.forEach((glyph, index) => {
    const left = -5.67 + index * 6.12;
    for (const stroke of glyph)
      sign.chain(stroke.map(([u, v]) => f(left + 5.36 * u, 86.63 - 4.89 * v, .374)), .382);
  });
  for (const scale of [1, .494]) {
    const arc = Array.from({ length: 20 }, (_, j) => {
      const a = j * Math.PI / 10;
      return f(-12 + 4.14 * scale * Math.cos(a), 83.92 + Math.sin(a) * 3.79, .198);
    });
    red.chain(arc, .216, 4, true);
  }
  printSign(k.g, f, font, 'COSCO', [-12, 83.92, .479], 10.07, 1.983, sign.material);
}

function entrance(k: Kit, f: Face, span: number, deck: number) {
  const { box, black, metal, windows, light } = k;
  const lo = -span / 2, hi = span / 2;
  box(k.grille, f, 0, -3.16, level, span, .18, deck - level);
  box(black, f, 0, -1.59, level, span, 3.18, .043);
  box(black, f, 0, -1.59, deck - .48, span, 3.18, .12);
  for (const side of [-1, 1]) {
    box(k.stone, f, side * hi, -1.54, level, .19, 3.11, deck - level);
    box(light, f, side * 1.49, -2.93, level, .183, .17, 6.64);
    box(metal, f, side * 1.29, .03, level, .084, .15, 3.31);
    box(k.silver, f, side * .189, .146, .93, .051, .071, 1.23);
    sheet(windows, f, level, 3.42, side < 0 ? lo : 0, side < 0 ? 0 : hi, .01);
    black.strut(f(side * 3.69, 7.92, -.22), f(side * 3.69, 4.07, 4.95), .083, 6);
    box(metal, f, side * 4.97, 2.28, 3.907, .151, 5.5, .24);
  }
  box(black, f, 0, .028, level, .097, .15, 3.32);
  box(metal, f, 0, .031, 3.4, span, .217, .162);
  sheet(windows, f, 3.54, deck, lo, hi, .023);
  box(metal, f, 0, 5.01, 3.87, 10.08, .269, .326);
  box(light, f, 0, 4.936, 3.808, 9.91, .083, .068);
  for (let j = -3; j <= 3; j++)
    box(k.silver, f, j * 1.267, 2.31, 3.956, .113, 5.29, .135);
  windows.quad(f(-4.97, 4.063, -.29), f(-4.97, 4.063, 5), f(4.97, 4.063, 5), f(4.97, 4.063, -.29));
  box(k.stone, f, 0, 2.46, -.42, span + .56, 5.21, level + .42);
  box(black, f, 0, 1.04, level, span - .17, 1.89, .026);
}

function mainTower(k: Kit, plan: Plan, font: Font) {
  const { glass, lobby, black, metal, silver, box } = k;
  const deck = 9.26, top = 73.66, roof = 77.72;
  const ground = scaled(plan, .956, planPoint(axis, 7.43, -18.81));
  const strip = outside(plan, .47);
  const upper = scaled(plan, .766, planPoint(axis, 41.1, -19.7));
  k.slab(k.stone, ground, -.46, level + .46);
  k.slab(silver, plan, deck - .33, .33);
  let start = 0;
  const door = ground.findIndex((p, i) =>
    length(between(p, ground[(i + 1) % ground.length], .5), planPoint(axis, -18.4, -10.7)) < 1.37);
  if (door < 0) throw Error('Recheck COSCO atrium entrance on the western curve');
  sides(plan, (a, b, i, span) => {
    const f = front(a, b);
    const bays = Math.max(1, Math.round(span / 1.346));
    sheet(glass, f, deck, top, -span / 2, span / 2, 0, start, 0, start + bays, 15);
    start += bays;
    for (let j = 0; j < bays; j++) {
      const x = (j / bays - .5) * span;
      black.strut(f(x, deck, .033), f(x, top, .033), .094);
      // Small vent panels are staggered across alternating bays.
      if ((i + j) % 3) continue;
      const w = Math.min(.54, .404 * span / bays);
      for (let row = (i + j) % 2; row < 15; row += 3) {
        const y = deck + (row + .136) * (top - deck) / 15;
        black.quad(f(x + .058, y, .239), f(x + w, y, .239),
          f(x + w, y + .62, .063), f(x + .058, y + .62, .063));
      }
    }
    const next = (i + 1) % plan.length, base = front(ground[i], ground[next]);
    const width = length(ground[i], ground[next]);
    if (i === door) entrance(k, base, width, deck);
    else sheet(lobby, base, level, deck, -width / 2, width / 2, 0, i * 3, 0, i * 3 + bays, 2);
    if (span > 1.5) {
      box(metal, base, -width / 2, .12, level, .37, .59, deck - level);
      sheet(k.light, base, deck - .52, deck - .39, -width / 2, width / 2, .095);
    }
    const penthouse = front(upper[i], upper[next]), w = length(upper[i], upper[next]);
    sheet(glass, penthouse, top, roof, -w / 2, w / 2, 0, i * 3, 0, i * 3 + bays, 1);
    silver.strut(pos(upper[i], top), pos(upper[i], roof), .087);
  });
  for (let j = 0; j < 15; j++) {
    const y = deck + (top - deck) * j / 15;
    belt(j % 4 === 0 ? metal : silver, plan, strip, y, .223);
  }
  k.slab(metal, strip, top - .29, .29);
  k.slab(metal, outside(upper, .26), roof - .24, .24);
  const guard = outside(plan, -.78);
  guard.forEach((p, i) => {
    const q = guard[(i + 1) % guard.length];
    k.windows.quad(pos(p, top), pos(p, top + 1.19), pos(q, top + 1.19), pos(q, top));
    silver.strut(pos(p, top + 1.19), pos(q, top + 1.19), .094);
  });
  for (const x of [5.36, 20.74, 31.73]) {
    const width = x < 30 ? 10.09 : 6.33;
    box(k.grille, axis, x, -22.44, roof, width, 11.72, 1.99);
    box(metal, axis, x, -22.44, roof + 1.99, width + .18, 11.93, .24);
    for (let j = 0; j < 6; j++)
      box(black, axis, x, -26.83 + j * 1.73, roof + 2.23, width * .789, .818, .08);
  }
  roofSign(k, font);
}

// The four-storey wing flares towards the river. Its outer ribs converge
// into a Y in front of the horizontal floor plates. Build the actual caps,
// soffits and projecting lips so that the bow reads edge on from the quay.
function promenadeWing(k: Kit, hull: Plan) {
  const { black, metal, silver, box } = k;
  const sill = 5.24, deck = 21.45;
  const waterline = scaled(hull, .94, planPoint(axis, 3.81, 16.84));
  const outer = outside(hull, 1);
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const station = hull.map((p, i) => {
    const x = run(p), z = p[1] * Math.cos(.3) - p[0] * Math.sin(.3);
    const flare = clamp((-x - 22) / 25) ** 1.43;
    const top = 22.32 + 3.04 * flare + .92 * clamp((x - 11) / 35) ** 2;
    const pane = top - 3.19;
    const beam = pane - sill;
    const front = clamp((z - 9 + x * .15) / 7);
    const sweep = clamp((x + 34) / 57) ** 2.67;
    const rise = 1 - (1 - clamp((x - 21.5) / 22)) ** 1.71;
    const delta = clamp(x < 14 ? (x + .74) / 14.74 : (39.39 - x) / 25.39);
    const high = pane - beam * .427 * delta * front;
    const low = Math.min(high - .063, pane - beam * .978 * Math.min(sweep, 1 - rise) * front);
    const xy = (y: number, distance = 0): Point => {
      const [a, b] = between(p, outer[i], distance);
      const projection = (y - sill) / beam * 4.7 * flare;
      return [a - Math.cos(.3) * projection, b - Math.sin(.3) * projection];
    };
    const at = (y: number, distance = 0) => pos(xy(y, distance), y);
    return { top, pane, high, low, at, xy, front, delta };
  });
  k.slab(k.stone, waterline, -.432, level + .432);
  k.slab(k.metal, hull, sill - 1.13, 1.13);
  const roof = station.map(s => s.xy(deck, -.46));
  k.slab(silver, roof, deck - .28, .28);
  let uv = 0;
  station.forEach((a, i) => {
    const j = (i + 1) % hull.length, b = station[j];
    const base = front(waterline[i], waterline[j]);
    const w = length(waterline[i], waterline[j]), tiles = Math.max(1, Math.round(w / 1.54));
    sheet(k.lobby, base, level, sill - 1.09, -w / 2, w / 2, 0, uv, 0, uv + tiles, 1);
    black.strut(base(-w / 2, level), base(-w / 2, sill - 1.09), .106);
    sheet(k.light, base, 3.92, 3.983, -w / 2, w / 2, .076);
    k.glass.quad(a.at(sill), a.at(a.pane), b.at(b.pane), b.at(sill), uv + tiles, 0, uv, 3);
    uv += tiles;
    black.strut(a.at(sill, .054), a.at(a.pane, .054), .112);
    metal.quad(a.at(a.low, .68), a.at(a.high, .68), b.at(b.high, .68), b.at(b.low, .68));
    metal.quad(a.at(a.low), a.at(a.low, .68), b.at(b.low, .68), b.at(b.low));
    metal.quad(a.at(a.high, .68), a.at(a.high), b.at(b.high), b.at(b.high, .68));
    const rib = (lo: number, end: number, da: number, db: number) => {
      const lowerA = a.at(lo, .512), lowerB = b.at(end, .512);
      const upperA = a.at(lo + da, .512), upperB = b.at(end + db, .512);
      metal.quad(lowerA, upperA, upperB, lowerB);
      silver.quad(lowerA, lowerB, b.at(end), a.at(lo));
      silver.quad(upperB, upperA, a.at(lo + da), b.at(end + db));
    };
    for (let l = 1; l <= 7; l++) {
      const d = a.low - sill, e = b.low - sill;
      rib(sill + d * l / 8, sill + e * l / 8, Math.min(.251, d / 19), Math.min(.251, e / 19));
    }
    if (a.delta * a.front > .001 && b.delta * b.front > .001)
      for (let l = 1; l <= 2; l++) {
        const d = a.pane - a.high, e = b.pane - b.high;
        rib(a.high + d * l / 3, b.high + e * l / 3, Math.min(.22, d / 9), Math.min(.22, e / 9));
      }
    metal.quad(a.at(a.pane, .71), a.at(a.top, .71), b.at(b.top, .71), b.at(b.pane, .71));
    silver.quad(a.at(a.pane, .71), b.at(b.pane, .71), b.at(b.pane), a.at(a.pane));
    metal.quad(a.at(a.top, .71), a.at(a.top, -.46), b.at(b.top, -.46), b.at(b.top, .71));
    silver.quad(a.at(a.top, -.46), a.at(deck, -.46), b.at(deck, -.46), b.at(b.top, -.46));
  });
  // The narrow western point stays clear of equipment. The larger eastern
  // deck carries a garden court, air handlers and their connecting trunks.
  for (const x of [-13.71, -5.67, 21.72, 30.04]) {
    const z = x > 0 ? 12.61 : 20.13;
    box(black, axis, x, z, deck, 7.39, 6.51, .31);
    box(k.bed, axis, x, z, deck + .31, 7.07, 6.19, .17);
  }
  for (const x of [3.28, 12.61, 22.27]) {
    const z = x > 20 ? 20.12 : 14.46;
    box(k.grille, axis, x, z, deck, 6.13, 5.6, 1.612);
    box(metal, axis, x, z, deck + 1.612, 6.37, 5.81, .19);
    for (const u of [x - 1.48, x + 1.48])
      for (let j = -2; j <= 2; j++)
        box(black, axis, u, z + j * .94, deck + 1.802, 2.63, .592, .036);
    silver.strut(axis(x + 2, deck + .41, z), axis(x + 4.13, deck + .41, z), .69);
    silver.strut(axis(x + 4.13, deck + .41, z), axis(x + 4.13, deck + .41, 21.74), .69);
  }
  box(silver, axis, 17.04, 21.74, deck, 19.76, .88, .87);
}

function court(k: Kit) {
  const { stone, black, bed, box } = k;
  box(stone, axis, -33.33, .281, -.49, 43.52, 18.28, .541);
  for (let i = -4; i <= 4; i++)
    box(k.silver, axis, -34.36, .28 + i * 1.98, .051, 41.39, .174, .014);
  for (const side of [-1, 1]) {
    box(black, axis, -41.61, side * 7.04, .067, 21.42, 2.98, .39);
    box(bed, axis, -41.61, side * 7.04, .457, 21.02, 2.59, .421);
    for (let j = 0; j < 4; j++) {
      const x = -49.73 + j * 5.31;
      box(black, axis, x, side * 5.04, .067, .208, .208, .832);
      box(k.light, axis, x, side * 5.04, .899, .217, .217, .117);
    }
  }
  for (const x of [-36.05, -20.93, -5.81, 9.31]) {
    box(black, axis, x, 28.05, -.43, 12.64, 1.13, .92);
    box(bed, axis, x, 28.05, .49, 12.32, .881, .62);
  }
}

export const tangqiaoCosco: ShanghaiSite = {
  key: 'tangqiaoCosco',
  ways: [towerWay, bowWay],
  build(lots, material, font) {
    const site = block('Tangqiao COSCO Shipping', anchor, lots, material);
    const k = kit(site);
    mainTower(k, rounded(site.outline(towerWay), 14), font);
    promenadeWing(k, rounded(site.outline(bowWay), 4.3));
    court(k);
    return k.done();
  },
};
