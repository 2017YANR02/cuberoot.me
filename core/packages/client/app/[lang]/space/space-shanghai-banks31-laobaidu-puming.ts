import type { Material } from 'three';
import {
  block, counterclockwise, front, localFace, panel, planPoint, scaled, sides,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Wind Information headquarters, 1480 / 1500 / 1520 Puming Road.
// https://www.sfic.cn/hyxq/122/7352
// https://www.wandedasha.cn/images/0loupantu/1.jpg
// https://www.lezubangong.com/news/891.html
const anchor: Point = [798, 4770], towerWay = 1005505089, southWay = 1005505090;
// The OSM extract only has the tower and south pavilion. The missing
// north outline is 3D-GloBFP, Yangzi Che et al., part X, 2435:615041.
// https://doi.org/10.6084/m9.figshare.28906499.v3 (CC BY 4.0)
// Converted from WGS84 to local metres, rounded to one decimetre.
const northWing: Plan = [[785.6, 4712.2], [818.7, 4721.9], [812.4, 4744], [779.3, 4734.4]];
const ground = .124;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const materials = {
    glass: batch(curtain(finish('Corner windows', 0x597777, .315, .21, .001), 'laminate')),
    foyer: batch(curtain(finish('Bronzed foyer glazing', 0x6e6151, .36, .22, .001), 'entrance')),
    clear: batch(architecturalGlass(finish('Drum door and transom', 0xa7bbbc, .26, .158, .001))),
    terracotta: batch(exteriorFinish(finish('Red ceramic piers', 0x9f4932, .094, .615, .079), 'cladding')),
    stone: batch(exteriorFinish(finish('White granite piers', 0xd3cfc4, .14, .49, .072), 'ashlar')),
    brass: batch(finish('Entrance bronze', 0x9e734c, .58, .382, .12)),
    copper: batch(finish('Patinated copper frames', 0x583b2d, .51, .385, .047)),
    black: batch(finish('Spandrel and support', 0x273035, .4, .31, .012)),
    light: batch(finish('Glazed lanterns', 0xffdb99, .124, .31, 2.34)),
    roof: batch(exteriorFinish(finish('Service screens', 0x929898, .41, .454, .047), 'louvre')),
    solar: batch(finish('Photovoltaic array', 0x244361, .28, .219, .002)),
    paving: batch(exteriorFinish(finish('Stone forecourt', 0xaaa18d, .095, .768, .057), 'promenade')),
  };
  const slab = (m: Members, points: Plan, lo: number, hi: number) => {
    g.extrude({ points }, lo, hi - lo, m.material);
  };
  const box = (m: Members, f: Face, x: number, out: number, lo: number, hi: number, w: number, d: number) =>
    panel(g, f, [w, hi - lo, d], [x, (lo + hi) / 2, out], m.material);
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, slab, box, done };
}
type Kit = ReturnType<typeof kit>;

// Hidden end caps on the repeated supports are flush with a sill and a
// lintel. The rear of a pier is buried in its curtain wall.
function pier(m: Members, f: Face, u: number, out: number, lo: number, hi: number, w: number, d: number) {
  const left = u - w / 2, right = u + w / 2, back = out - d / 2, face = out + d / 2;
  sheet(m, f, lo, hi, left, right, face);
  m.quad(f(left, lo, face), f(left, hi, face), f(left, hi, back), f(left, lo, back));
  m.quad(f(right, lo, back), f(right, hi, back), f(right, hi, face), f(right, lo, face));
  if (back > 0)
    m.quad(f(left, lo, back), f(left, hi, back), f(right, hi, back), f(right, lo, back));
}

// Short facades of the pavilions face Puming Road. The four ground
// corners stay on the footprints even where the road and lot axes differ.
function corners(outline: Plan) {
  const ring = counterclockwise(outline);
  if (ring.length !== 4) throw Error('Recheck the Wind campus footprint');
  const i = ring.findIndex(p => p[1] === Math.min(...ring.map(q => q[1])));
  const plan = [...ring.slice(i), ...ring.slice(0, i)];
  const centre: Point = [0, 0];
  for (const p of plan) { centre[0] += p[0] / 4; centre[1] += p[1] / 4; }
  const heading = Math.atan2(plan[1][1] - plan[0][1], plan[1][0] - plan[0][0]);
  return { plan, centre, axis: localFace(...centre, heading) };
}

function lantern(k: Kit, face: Face, u: number, y: number, out: number) {
  const { brass, box, light } = k;
  box(brass, face, u, out, y + .51, y + .624, .124, .96);
  box(light, face, u, out + .36, y - .48, y + .49, .39, .37);
  for (const v of [y - .53, y + .463])
    box(brass, face, u, out + .36, v, v + .087, .51, .48);
  for (const side of [-1, 1])
    box(brass, face, u + side * .19, out + .539, y - .45, y + .48, .053, .049);
}

// Brass drum set between round granite columns, with a three-leaf rotor
// visible through two stationary half screens. No opening in the collider.
// https://www.wandedasha.cn/images/0loupantu/3.jpg
// https://www.wandedasha.cn/images/0loupantu/4.jpg
function entrance(k: Kit, f: Face, half: number, top: number) {
  const { box, stone, clear, brass, light, copper } = k;
  const y = ground + 2.87, r = 1.58, offset = -.235;
  box(stone, f, 0, -6.67, ground, top, 2 * half, .18);
  box(copper, f, 0, -3.32, top - .14, top, 2 * half, 6.7);
  for (const sign of [-1, 1]) {
    const u = sign * (half - .57);
    box(stone, f, sign * half, -3.38, ground, top, .29, 6.58);
    box(stone, f, u, .371, ground, ground + 1.03, 1.14, 1.19);
    stone.strut(f(u, ground + 1, .365), f(u, top - .17, .365), .84, 12);
    for (const h of [ground + 1.03, ground + 1.23, top - .35])
      stone.strut(f(u, h, .365), f(u, h + .185, .365), 1.03, 12);
    box(stone, f, u, .371, top - .2, top, 1.12, 1.11);
    box(brass, f, sign * (half - 1.27), .038, ground, top, .19, .21);
    sheet(clear, f, ground, y, sign < 0 ? 1.16 - half : r, sign < 0 ? -r : half - 1.16, -.101);
    box(brass, f, sign * r, -.105, ground, y, .132, .191);
    lantern(k, f, sign * (half + .61), 3.37, .793);
  }
  // The backlit fins step down and up across the stone core.
  for (let j = -13; j <= 13; j++) {
    const x = j * .29, h = 3.11 + .29 * Math.abs(Math.abs(j) - 6);
    box(stone, f, x, -6.45, ground, h, .21, .32);
    box(light, f, x, -6.405, h, h + .169, .12, .16);
  }
  sheet(clear, f, y + .4, top, 1.14 - half, half - 1.14, -.116);
  box(brass, f, 0, .031, y, y + .541, 2 * half - 2.16, .29);
  for (let j = -3; j <= 3; j++)
    box(brass, f, j * 1.05, -.029, y + .48, top, .077, .115);
  for (const h of [top - 2.44, top - .48])
    box(brass, f, 0, -.047, h, h + .094, 2 * half - 2.18, .144);
  const circle = (radius: number): Plan => Array.from({ length: 24 }, (_, i) => {
    const a = Math.PI * i / 12;
    return planPoint(f, radius * Math.cos(a), offset + radius * Math.sin(a));
  });
  k.slab(brass, circle(r + .126), y, y + .74);
  for (const h of [y, y + .704]) k.slab(copper, circle(r + .181), h - .042, h + .045);
  k.slab(light, circle(r - .16), y - .061, y - .046);
  brass.strut(f(0, ground, offset), f(0, y, offset), .139, 8);
  for (let i = 0; i < 3; i++) {
    const t = .38 + i * 2 * Math.PI / 3, s = 1.533 * Math.sin(t), c = 1.533 * Math.cos(t);
    clear.quad(f(c, ground, offset + s), f(c, y, offset + s), f(0, y, offset), f(0, ground, offset));
    brass.strut(f(c, ground, offset + s), f(c, y, offset + s), .077);
    brass.strut(f(0, 1.26, offset), f(c, 1.26, offset + s), .049);
  }
  for (const sign of [-1, 1]) {
    const p = (i: number, h: number) => f(sign * r * Math.cos(i * .21), h, offset + sign * r * Math.sin(i * .21));
    for (let i = -4; i < 4; i++) {
      clear.quad(p(i, ground), p(i, y), p(i + 1, y), p(i + 1, ground));
      brass.strut(p(i, ground + .086), p(i + 1, ground + .086), .095);
    }
    for (const i of [-4, 4]) brass.strut(p(i, ground), p(i, y), .095);
  }
  box(k.paving, f, 0, 1.66, -.41, ground - .016, half * 2 + .5, 3.34);
  box(k.black, f, 0, 2.07, ground - .016, ground + .005, 5.67, 1.43);
}

function base(k: Kit, f: Face, width: number, tower: boolean, east: boolean, bays: number) {
  const { box, stone, copper } = k;
  const top = tower ? 10.86 : 5.52;
  const span = width / 2, entranceHalf = tower ? 5.28 : 2.19;
  if (east) {
    if (tower) entrance(k, f, entranceHalf, top);
    else {
      sheet(k.foyer, f, ground, top, -entranceHalf, entranceHalf, 0, 0, 0, 4, 1);
      for (let i = -1; i <= 1; i++)
        box(k.brass, f, i * 1.46, .076, ground, 3.49, .114, .151);
      box(k.brass, f, 0, .137, 3.42, 3.88, 4.51, .54);
      sheet(k.light, f, 3.47, 3.55, -2.19, 2.19, .428);
      for (const i of [-1, 1]) lantern(k, f, i * 2.76, 2.98, .791);
    }
  }
  const flank = (a: number, b: number, n: number) => {
    sheet(k.foyer, f, ground, top, a, b, 0, 0, 0, 3 * n, tower ? 2 : 1);
    for (let j = 0; j <= n; j++) {
      const x = a + (b - a) * j / n;
      const corner = Math.abs(x) > span - .1;
      const jamb = east && Math.abs(Math.abs(x) - entranceHalf) < .01;
      const post = jamb ? x + Math.sign(x) * .646 : x;
      const w = corner ? .86 : tower ? 1.35 : 1.19;
      if (corner) box(stone, f, post, .16, ground, top, w, 1.04);
      else pier(stone, f, post, .16, ground, top, w, 1.04);
      box(stone, f, post, .198, ground, ground + .72, w + .16, 1.11);
      box(stone, f, post, .212, top - .48, top, w + .086, 1.16);
      if (j < n && tower)
        copper.strut(f(x, 4.915, .113), f(x + (b - a) / n, 4.915, .113), .19, 4, .45);
    }
  };
  if (east) {
    flank(-span, -entranceHalf, tower ? 3 : 2);
    flank(entranceHalf, span, tower ? 3 : 2);
  } else flank(-span, span, bays + (tower ? 2 : 0));
  box(stone, f, 0, .18, top - .47, top + .12, width + .95, 1.11);
  box(stone, f, 0, .39, top - .74, top - .52, width + 1.13, .87);
}

// Six tall recessed bays sit inside a wrapping glass corner. Red ceramic
// cladding stops one floor short of the limestone head of the frame.
function elevation(k: Kit, f: Face, width: number, tower: boolean, side: number) {
  const { box, stone, copper, terracotta, black } = k;
  const bays = tower || width > 29 ? 6 : 3;
  const lo = tower ? 10.86 : 5.52, roof = tower ? 78.6 : 23.52;
  const n = tower ? 16 : 4, pitch = (roof - lo) / n;
  const left = -width / 2, inner = width / 2 - (tower ? 5.15 : 1.12);
  const step = 2 * inner / bays;
  const cap = tower ? roof - pitch : roof;
  const head = cap - pitch, pierWidth = tower ? 1.53 : 1.81;
  base(k, f, width, tower, side === 1, bays);
  const panes = tower ? 2 : 3;
  // Continuous glass around both corners keeps the thin sill visible in
  // glancing views from the avenue. The centre has warm copper spandrels.
  const uv = side * 29;
  sheet(k.glass, f, lo, roof, left, -inner, 0, uv, 0, uv + 3, n);
  sheet(k.glass, f, lo, roof, -inner, inner, 0, uv + 3, 0, uv + 3 + bays * panes, n);
  sheet(k.glass, f, lo, roof, inner, -left, 0, uv + 3 + bays * panes, 0, uv + 6 + bays * panes, n);
  for (let j = 1; j < n; j++) {
    const y = lo + j * pitch;
    sheet(black, f, y - .427, y + .137, left, -left, .058);
    black.strut(f(left, y - .124, .108), f(-left, y - .124, .108), .107, 4, .148);
    if (y > cap - .1) continue;
    sheet(copper, f, y - .614, y + .194, -inner, inner, .19);
    copper.strut(f(-inner, y - .504, .176), f(inner, y - .504, .176), .248, 4, .148);
  }
  for (let j = 0; j <= bays; j++) {
    const u = -inner + j * step;
    const major = !tower && (j === 0 || j === bays);
    const accent = major ? stone : terracotta;
    pier(accent, f, u, .33, lo, head, pierWidth, .84);
    pier(stone, f, u, .38, head, cap, pierWidth + .13, .92);
    box(stone, f, u, .39, cap - .16, cap + .343, pierWidth + .25, .998);
    if (major) {
      for (const d of [-1, 1])
        box(terracotta, f, u + d * .696, .762, lo + .35, head - .46, .429, .289);
    }
    for (const side of [-1, 1]) {
      const x = u + side * (pierWidth * .5 + .068);
      pier(copper, f, x, .216, lo, cap - .33, .164, .548);
      if (!tower) box(stone, f, u + side * .594, .43, lo, lo + .389, .799, 1.08);
    }
    if (j < bays) {
      for (let i = 1; i < panes; i++) {
        const x = u + pierWidth * .5 + (step - pierWidth) * i / panes;
        pier(copper, f, x, .066, lo, cap, .083, .124);
      }
      if (!tower && width > 29 && (j === 1 || j === 4)) {
        const x = u + step / 2;
        stone.strut(f(x, lo, .62), f(x, head, .62), .914, 10);
        for (const y of [lo, head - .36])
          box(stone, f, x, .62, y, y + .36, 1.25, 1.21);
      }
    }
  }
  box(stone, f, 0, .358, cap - .688, cap, inner * 2 + pierWidth, .846);
  box(black, f, 0, .054, roof - .28, roof + .12, width + .185, .326);
  if (tower) {
    for (const d of [-1, 1])
      for (let j = 1; j <= 3; j++) {
        const x = d * (inner + (-left - inner) * j / 3);
        pier(black, f, x, .061, lo, roof, .095, .171);
      }
    for (let j = 0; j <= 2 * bays; j++)
      pier(black, f, -inner + j * step / 2, .068, cap, roof, .083, .156);
  } else {
    // Overhanging, stepped cornice of the pavilions.
    box(stone, f, 0, .29, head - .427, head + .226, width + 1.4, 1.74);
    box(stone, f, 0, .41, head + .226, head + .532, width + 1.73, 1.91);
    box(copper, f, 0, .849, head - .48, head - .392, width + 1.34, .7);
    for (const sign of [-1, 1])
      box(stone, f, sign * (-left - .423), .109, lo, roof, .943, 1.019);
  }
}

function mainRoof(k: Kit, axis: Face) {
  const { box, roof, black } = k;
  box(roof, axis, -.45, -.69, 78.6, 79.68, 16.4, 19.51);
  box(black, axis, -.45, -.69, 79.68, 79.79, 16.62, 19.78);
  for (let i = 0; i < 9; i++)
    box(roof, axis, -7.81 + i * 1.84, -.69, 79.79, 80, 1.48, 19.59);
  for (const sign of [-1, 1]) {
    const x = sign * 12.42;
    box(roof, axis, x, -.72, 78.6, 79.47, 4.9, 20.35);
    for (let i = 0; i < 5; i++) {
      const z = i * 4.03 - 8.79;
      const fan: Plan = Array.from({ length: 10 }, (_, j) => {
        const a = Math.PI * j / 5;
        return planPoint(axis, x + 1.69 * Math.cos(a), z + 1.69 * Math.sin(a));
      });
      k.slab(black, fan, 79.47, 79.64);
      for (let j = -2; j <= 2; j++)
        box(roof, axis, x, z + j * .551, 79.64, 79.75, 3.14 - Math.abs(j) * .357, .087);
    }
  }
}

// The tilted panel rows over the south pavilion and the light equipment
// boxes on the main roof can be seen in the KPF aerial view looking north.
function sideRoof(k: Kit, axis: Face, south: boolean) {
  const { box, roof, black } = k;
  const side = south ? -1 : 1;
  box(roof, axis, 10.54, 0, 23.52, 25.11, 6.75, 9.06);
  box(k.stone, axis, 10.54, 0, 25.11, 25.34, 6.98, 9.29);
  for (let j = 0; j < 7; j++)
    box(black, axis, 10.54, -3.36 + j * 1.12, 25.34, 25.44, 5.69, .216);
  for (let j = 0; j < 3; j++) {
    const z = j * 4 - 5.64;
    if (south) {
      for (let i = 0; i < 9; i++) {
        const u = -13.91 + i * 2;
        k.solar.quad(axis(u, 25.09, z), axis(u, 23.98, z + 3.54),
          axis(u + 1.92, 23.98, z + 3.54), axis(u + 1.92, 25.09, z));
        roof.strut(axis(u, 25.1, z), axis(u, 23.99, z + 3.54), .098);
      }
      box(black, axis, -4.95, z, 23.52, 25.06, 18.05, .13);
      box(black, axis, -4.95, z + 3.54, 23.52, 23.98, 18.05, .15);
    } else {
      box(roof, axis, -5, z + 1.48, 23.52, 24.19, 16.85, 2.41);
      for (let i = 0; i < 12; i++)
        box(black, axis, -12.45 + i * 1.35, z + 1.48, 24.19, 24.25, 1.16, 2.11);
    }
  }
  for (let i = -7; i <= 7; i++)
    box(k.stone, axis, i * 1.95, side * 8.9, 23.52, 24.73, .32, .41);
  box(k.stone, axis, 0, side * 8.9, 24.73, 24.97, 27.62, .51);
}

function building(k: Kit, outline: Plan, role: 'tower' | 'north' | 'south') {
  const { plan, centre, axis } = corners(outline);
  const tower = role === 'tower', roof = tower ? 78.6 : 23.52;
  const skin = scaled(plan, tower ? .963 : .946, centre);
  k.slab(k.paving, skin, -.45, ground);
  k.slab(k.black, skin, roof - .27, roof);
  sides(skin, (a, b, i, width) => {
    const f = front(a, b);
    elevation(k, f, width, tower, i);
    if (i === 1) {
      const length = tower ? 13.06 : 14.26;
      k.box(k.paving, f, 0, length / 2, -.43, ground - .077, width + .9, length);
      for (const sign of [-1, 1]) {
        const u = (tower ? 6.82 : 3.55) * sign;
        k.box(k.stone, f, u, length / 2 + .63, ground - .077, ground - .05, .427, length - 1.26);
        for (let i = 0; i < 4; i++) {
          const z = 3.91 + 2.51 * i;
          k.brass.strut(f(u, ground - .05, z), f(u, .806, z), .261, 8);
          k.light.strut(f(u, .806, z), f(u, .953, z), .261, 8);
          k.box(k.brass, f, u, z, .953, .993, .273, .273);
        }
      }
    }
  });
  if (tower) mainRoof(k, axis);
  else sideRoof(k, axis, role === 'south');
}

export const pumingWind: ShanghaiSite = {
  key: 'pumingWind',
  ways: [towerWay, southWay],
  build(lots, material) {
    const site = block('Puming Road Wind Tower', anchor, lots, material);
    const k = kit(site);
    building(k, site.outline(towerWay), 'tower');
    building(k, site.outline(southWay), 'south');
    building(k, northWing.map(([x, z]) => [x - anchor[0], z - anchor[1]]), 'north');
    return k.done();
  },
};
