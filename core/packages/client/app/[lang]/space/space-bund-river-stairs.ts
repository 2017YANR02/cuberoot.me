import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, localFace, offsetPoint, panel, ribbon, wall,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { shanghaiShape, type CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { promenadeFinish } from './space-bund-promenade-finish';
import { financeFinish } from './space-bund-finance-finish';
import {
  bundBank, bundChainage, bundCrossBands, bundEastX, bundPlazaY, bundWestX,
} from './space-bund-promenade-grade';
import {
  financeAngle, financeLocal, financeNorth, financeOrigin, financePoint, financeSouth,
  financeTiers, jiujiangStair, northChannels, riverCourse, southChannels, terraceNorth, terraceSouth, terraceY,
  type RiverRun, type RiverSection,
} from './space-bund-river-stairs-grade';
import { grateWidth, riverStairTreads, stairBays } from './space-bund-river-stairs-treads';
import { stairRail } from './space-bund-river-stairs-rail';
import type { Vec3 } from './space-state';

type Finish = ReturnType<typeof block>['finish'];
type Material = THREE.Material;

function stairMaterials(finish: Finish) {
  const stone = (name: string, tint: number, role: 'granite' | 'paving' | 'ashlar' = 'granite') =>
    heritageFinish(finish(name, tint, .026, .808, .073), role);
  return {
    apron: stone('terrace flags', 0xb9b8b1, 'paving'),
    landing: promenadeFinish(finish('landing flags', 0xc0bdb5, .045, .77, .048), 'walk'),
    crossing: promenadeFinish(finish('landing bands', 0x85827d, .042, .70, .039), 'walk'),
    band: stone('cross courses', 0x85827d),
    wall: stone('retaining blocks', 0x979287, 'ashlar'),
    coping: stone('polished coping', 0xaaa79f),
    riser: stone('shadowed risers', 0x918d85),
    treads: [stone('pale treads', 0xcac7be), stone('silver treads', 0xc0bdb5), stone('cool treads', 0xb9b9b3)],
    edge: stone('rounded arrises', 0xd4d1c7),
    joint: stone('stone joints', 0x5a5752),
    rub: stone('friction inlay', 0x97958e),
    steel: finish('stainless grips', 0xb8bdc0, .691, .314, .095),
    enamel: finish('graphite rails', 0x303436, .422, .382, .095),
    wire: finish('tension rods', 0x838a8e, .584, .344, .09),
    rubber: finish('base isolators', 0x3c3d3e, .097, .826, .035),
    grate: promenadeFinish(finish('cast drainage ribs', 0x777c7c, .39, .57, .062), 'drain'),
    cover: heritageFinish(finish('bronze drain covers', 0x806e61, .446, .588, .064), 'bronze'),
    slot: finish('drainage slots', 0x25292b, .173, .815, .035),
    lamp: finish('inset step lights', 0xffdfaa, .067, .296, 2.65),
    glass: financeFinish(finish('opal balustrade', 0x9baeb2, .33, .26, .193), 'opal'),
    silver: finish('satin glass channels', 0xb2afa6, .59, .35, .104),
    led: finish('pavilion handrail light', 0xffe1c2, .052, .45, .66),
  };
}
type Palette = ReturnType<typeof stairMaterials>;

const local = ([x, z]: Point): Point => [x - financeOrigin[0], z - financeOrigin[1]];
const deck = (z: number, y: number, d: number): Vec3 =>
  [bundWestX(z) - d - financeOrigin[0], y, z - financeOrigin[1]];
const square = localFace(0, 0, -financeAngle);
const curb = .35, upstand = .19;
const row = ({ z, y, width }: RiverSection, d: number, lift = 0) => deck(z, y + lift, d < 0 ? width + d : d);

// On the low plaza the photographed drain covers carry a continuous
// angular fret. The worn crowns of the ribs stand just above the casting.
function drainCover(g: CityGeometry, m: Palette, a: number, b: number, v: number, y: number, sign: number) {
  const course: Plan = [
    [0, -.285], [.743, -.285], [.743, .094], [.538, .094],
    [.538, -.094], [.257, -.094], [.257, .285], [1, .285],
  ];
  const trace = course.map(([x, z]): Point => [a + x * (b - a), v + sign * z]);
  const edge = (d: number, lift: number) => trace.map((_, i) => {
    const [u, w] = offsetPoint(trace, i, d);
    return square(u, y + lift, w);
  });
  const left = edge(-.013, .005), right = edge(.013, .005);
  ribbon(g, edge(-.046, 0), left, m.joint);
  ribbon(g, left, right, m.wire);
  ribbon(g, right, edge(.046, 0), m.joint);
}

// The grating bends over the first step, in line with the dark stone
// bands. The low plaza covers stop short of the bull's stone setts.
function channel(g: CityGeometry, m: Palette, [start, v]: Point) {
  const end = financeTiers.foot - .016;
  const count = Math.round((end - start) / 1.1);
  const y = bundPlazaY + .009, edge = grateWidth / 2;
  const rim = [[start, -edge], [end, -edge], [end, edge], [start, edge]].map(([u, d]): Point => {
    const [x, , z] = square(u, y, v + d);
    return [x, z];
  });
  wall(g, rim, bundPlazaY - .005, y, m.rubber);
  const strip = (u: number, w: number, a: number, b: number, mat: Material) =>
    ribbon(g, [square(u, y, v + a), square(w, y, v + a)], [square(u, y, v + b), square(w, y, v + b)], mat);
  strip(start, end, -edge, -edge + .026, m.wire);
  strip(start, end, edge - .026, edge, m.wire);
  for (let i = 0; i < count; ++i) {
    const u = start + i * (end - start) / count, w = start + (i + 1) * (end - start) / count;
    const d = edge - .026;
    strip(u, u + .019, -d, d, m.rubber);
    strip(w - .014, w, -d, d, m.wire);
    const a = u + .019, b = w - .014;
    if (i === count - 1) {
      strip(a, b, -d, d, m.grate);
    } else {
      strip(a, b, -d, -.388, m.band);
      strip(a, b, -.388, -.371, m.slot);
      strip(a, b, -.371, .371, m.cover);
      strip(a, b, .371, .388, m.slot);
      strip(a, b, .388, d, m.band);
      drainCover(g, m, a, b, v, y, i % 2 ? -1 : 1);
    }
  }
}

// All retaining faces and caps meet at the same X offsets from the deck.
// The top landing omits the inner curb so the turn onto the deck is level.
function margins(g: CityGeometry, m: Palette, segment: RiverRun, gate: boolean) {
  const stations = riverCourse(segment).sort((a, b) => a.z - b.z);
  const outer = (d: number, h: number) => stations.map(p => deck(p.z, p.y + h, p.width + d));
  const inner = (d: number, h: number) => stations.map(p => row(p, d, h));
  ribbon(g, outer(0, .077), stations.map(p => deck(p.z, bundPlazaY - .065, p.width)), m.wall);
  ribbon(g, outer(0, .096), outer(0, .077), m.joint);
  ribbon(g, outer(0, .182), outer(0, .096), m.coping);
  ribbon(g, outer(-.008, upstand), outer(0, .182), m.edge);
  ribbon(g, outer(-curb, upstand), outer(-.008, upstand), m.coping);
  ribbon(g, outer(-curb, -.022), outer(-curb, upstand), m.riser);
  if (gate) return;
  ribbon(g, inner(0, upstand), inner(curb - .008, upstand), m.coping);
  ribbon(g, inner(curb - .008, upstand), inner(curb, .182), m.edge);
  ribbon(g, inner(curb, .182), inner(curb, -.022), m.riser);
}

function endBlock(g: CityGeometry, m: Palette, p: RiverSection, north: boolean, innerOnly: boolean) {
  for (const d of innerOnly ? [0] : [0, p.width - curb]) {
    const a = north ? d : d + curb, b = north ? d + curb : d;
    ribbon(g, [row(p, a), row(p, a, upstand)], [row(p, b), row(p, b, upstand)], m.coping);
  }
}

function causeway(g: CityGeometry, m: Palette, run: RiverRun, gate = false) {
  margins(g, m, run, gate);
  const { from, to, risers } = run;
  if (risers) {
    const direction = Math.sign(to.z - from.z);
    const half = from.width / 2;
    const frame: Face = (u, y, v = 0) => deck(from.z + direction * u, y, half + direction * v);
    riverStairTreads(g, m, frame, 0, Math.abs(to.z - from.z), from.y, to.y, risers, curb - half, half - curb);
    return;
  }

  // Granite cross bands are cut into the surface. No overlaid decals or
  // overlapping faces at ground level, including the toe of each incline.
  const course = riverCourse(run).sort((a, b) => a.z - b.z);
  for (let i = 1; i < course.length; ++i) {
    const a = course[i - 1], b = course[i];
    const p = (z: number, d: number): Vec3 => {
      const t = (z - a.z) / (b.z - a.z);
      const w = a.width + t * (b.width - a.width);
      return deck(z, a.y + (b.y - a.y) * t, d < 0 ? w + d : d);
    };
    const strip = (u: number, v: number, left: number, right: number, mat: Material) => {
      ribbon(g, [p(u, left), p(v, left)], [p(u, right), p(v, right)], mat, (run, side) => {
        const z = run ? v : u;
        return [bundChainage(z), bundEastX(z) - p(z, side ? right : left)[0] - financeOrigin[0]];
      });
    };
    const d = gate ? 0 : curb;
    strip(a.z, b.z, -curb - .112, -curb, m.coping);
    strip(a.z, b.z, -curb - .149, -curb - .112, m.slot);
    const cuts = [a.z, ...bundCrossBands.flat().filter(z => a.z < z && z < b.z), b.z];
    for (let j = 1; j < cuts.length; ++j) {
      const mid = (cuts[j - 1] + cuts[j]) / 2;
      const dark = bundCrossBands.some(([from, to]) => from < mid && mid < to);
      strip(cuts[j - 1], cuts[j], d, -curb - .149, dark ? m.crossing : m.landing);
    }
  }
}

// Carry the inclined stair kerb and handrail around the ends of the
// planted courts. The first cap joint is on the stair's X cross section.
function terraceRim(g: CityGeometry, m: Palette, north: boolean) {
  const rim = (north ? terraceNorth : terraceSouth).map(local);
  const joint = north ? 0 : rim.length - 1;
  const line = (d: number, h: number): Vec3[] => rim.map(([x, z], i) => {
    const [u, v] = i === joint ? [x + d, z] : offsetPoint(rim, i, -d);
    return [u, terraceY + h, v];
  });
  const outer = line(0, upstand), inner = line(curb, upstand);
  ribbon(g, outer, line(0, 0), m.coping);
  ribbon(g, inner, outer, m.coping);
  ribbon(g, line(curb, 0), inner, m.riser);
  const i = north ? rim.length - 1 : 0;
  const a = (north ? outer : inner)[i], b = (north ? inner : outer)[i];
  ribbon(g, [[a[0], terraceY, a[2]], a], [[b[0], terraceY, b[2]], b], m.coping);
  const centre = line(curb / 2, upstand);
  return north ? centre : centre.reverse();
}

function access(g: CityGeometry, m: Palette, site: typeof financeNorth) {
  const { incline, landing, flight } = site;
  const north = incline.from.z < incline.to.z;
  causeway(g, m, incline);
  causeway(g, m, landing, true);
  causeway(g, m, flight);
  endBlock(g, m, incline.from, north, false);
  endBlock(g, m, incline.to, !north, true);
  endBlock(g, m, flight.to, north, true);
  endBlock(g, m, flight.from, !north, true);

  const line = [...riverCourse(incline), ...riverCourse(landing).slice(1), ...riverCourse(flight).reverse().slice(1)];
  const path = [...line.map(p => row(p, -curb / 2, upstand)), ...terraceRim(g, m, north).slice(1)];
  stairRail(g, m, path, north ? 1 : -1, 'guard');
  for (const part of [incline, flight]) {
    stairRail(g, m, riverCourse(part).map(p => row(p, curb / 2, upstand)), 1, 'wall');
  }
  stairRail(g, m, riverCourse(flight).map(p => row(p, p.width / 2)), 1, 'centre', [flight.risers]);
}

function southFlight(g: CityGeometry, m: Palette) {
  for (const part of jiujiangStair) causeway(g, m, part);
  const line = [jiujiangStair[0].from, ...jiujiangStair.map(part => part.to)];
  endBlock(g, m, line[0], false, false);
  endBlock(g, m, line[line.length - 1], true, true);
  stairRail(g, m, line.map(p => row(p, -curb / 2, upstand)), -1, 'linkedGuard');
  stairRail(g, m, line.map(p => row(p, curb / 2, upstand)), 1, 'wall');
  stairRail(g, m, line.map(p => row(p, p.width / 2)), 1, 'centre', jiujiangStair.map(r => r.risers));
}

// The 2025 screen refurbishment replaced the old wire balustrade at the
// south cheek with four opal panels. The adjoining curved wall takes over
// at the head of the stair, with the same 220 mm illuminated steel cap.
function pavilionReturn(g: CityGeometry, m: Palette) {
  const { foot, head, south } = financeTiers;
  const run = head - foot, v = south[0] + .074;
  const ramp: Face = (u, h, d = 0) =>
    square(u, bundPlazaY + (u - foot) * (terraceY - bundPlazaY) / run + h, v + d);
  // A folded aluminium rim returns around the first upright. Keep the
  // light at the same two elevations as the neighbouring display wall.
  const section = (depth: number, side: number) => {
    const radius = .29 - depth, start = foot - .076 + depth * .38;
    const lip = Array.from({ length: 11 }, (_, i) => {
      const t = Math.PI * i / 20;
      return ramp(start + radius * (1 - Math.cos(t)), .78 + radius * Math.sin(t), side * .062);
    });
    return [...lip, ramp(head, 1.07 - depth, side * .062)];
  };
  const layers = [0, .063, .203, .22];
  const rim = (side: number) => layers.map(d => section(d, side));
  const front = rim(1), back = rim(-1);
  for (let i = 1; i < layers.length; ++i) {
    const mat = i === 2 ? m.led : m.silver;
    ribbon(g, front[i - 1], front[i], mat);
    ribbon(g, back[i], back[i - 1], mat);
  }
  ribbon(g, back[0], front[0], m.silver);
  ribbon(g, front[3], back[3], m.silver);
  ribbon(g, front.map(row => row[0]), back.map(row => row[0]), m.silver);
  const last = front[0].length - 1;
  ribbon(g, back.map(row => row[last]), front.map(row => row[last]), m.silver);

  // The same opal interlayer as the pavilion. Its vertical UV measures
  // depth below the lamp in units of one full-height panel (2.29 m).
  for (let i = 0; i < 4; ++i) {
    const u = foot + i * run / 4;
    for (const side of [-1, 1]) {
      const span = (h: number) => [ramp(u, h, side * .023), ramp(u + run / 4, h, side * .023)];
      const top = span(.853), bottom = span(.017);
      ribbon(g, side > 0 ? top : bottom, side > 0 ? bottom : top, m.glass, (d, t) =>
        [u - foot + d, (.217 + .836 * (side > 0 ? t : 1 - t)) / 2.29]);
    }
  }
  for (let i = 0; i <= 4; ++i) {
    const u = foot + i * run / 4;
    panel(g, ramp, [.043, .857, .068], [u, .422, 0], m.silver);
  }
  panel(g, ramp, [run, .103, .082], [(head + foot) / 2, .046, 0], m.silver);
  panel(g, ramp, [.081, .795, .117], [foot - .034, .386, 0], m.silver);
}

// Unfold the west wall in the screen's coordinates. The stepped front
// follows the road while the rear course bends twice with the riverbank.
function terrace(g: CityGeometry, m: Palette) {
  const { north, south, foot, head, risers, recess } = financeTiers;
  const back = bundBank.map(([, z]) => financeLocal(bundWestX(z), z));
  const limit = (v: number) => {
    const i = back.findIndex(([, end]) => end >= v);
    const [a, p] = back[i - 1], [b, q] = back[i];
    return a + (v - p) * (b - a) / (q - p);
  };
  const course = (left: number, right: number, u: number, mat: Material) => {
    const cuts = [left, ...back.map(([, v]) => v).filter(v => left < v && v < right), right];
    ribbon(g, cuts.map(v => square(limit(v), terraceY, v)), cuts.map(v => square(u, terraceY, v)), mat);
  };
  for (const [[a, b], channels] of [[north, northChannels], [south, southChannels]] as const) {
    riverStairTreads(g, m, square, foot, head, bundPlazaY, terraceY, risers, a, b, channels);
    for (const p of channels) channel(g, m, p);
    for (const { left, right, grille } of stairBays(a, b, channels))
      course(left, right, head, grille ? m.band : m.apron);
    const pin = a === north[0] ? a + .13 : b - .13;
    stairRail(g, m, [square(foot, bundPlazaY, pin), square(head, terraceY, pin)], 1, 'centre', [risers]);
  }
  course(north[1], south[0], recess, m.apron);
  pavilionReturn(g, m);

  const retaining = (points: Plan) => {
    const edge = points.map(local).reverse();
    wall(g, edge, bundPlazaY - .05, terraceY - .092, m.wall, edge, false);
    wall(g, edge, terraceY - .092, terraceY, m.coping, edge, false);
  };
  // Keep the equipment court open for the independently authored ECADI
  // service pavilion. Only the ends of the stair banks have railings.
  retaining([financePoint(head, north[1]), financePoint(recess, north[1]),
    financePoint(recess, south[0]), financePoint(head, south[0])]);
  for (const [outer, v, z] of [
    [terraceNorth, north[0], financeNorth.flight.from.z],
    [terraceSouth, south[1], financeSouth.flight.from.z],
  ] as const) {
    const a = financePoint(limit(v), v), b: Point = [bundWestX(z), z];
    const bends = bundBank.filter(([, t]) => (t - a[1]) * (t - z) < 0)
      .map(([, t]): Point => [bundWestX(t), t]).reverse();
    const polygon = [...outer, ...(a[1] > z ? [a, ...bends, b] : [b, ...bends, a])].map(local);
    const cap = new THREE.ShapeGeometry(shanghaiShape({ points: polygon }));
    g.add(cap.rotateX(-Math.PI / 2), m.apron, [0, terraceY, 0]);
    retaining(outer);
  }
}

export function bundRiverStairs(lots: Lot, material: MaterialFactory, _font: Font) {
  const { g, finish, group } = block('Bund promenade access', financeOrigin, lots, material);
  g.group.position.y = 0;
  const m = stairMaterials(finish);
  southFlight(g, m);
  access(g, m, financeNorth);
  access(g, m, financeSouth);
  terrace(g, m);
  return group();
}
