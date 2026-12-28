import { IcosahedronGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, counterclockwise, front, length, localFace, offsetPoint, panel, planPoint, scaled, wordmark,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 86 Wujin Road. The IMCC occupies part of the 2017 medical tower. The
// seven-storey 1993 centre and the 2023 clinical tower are different sites.
// TJAD: 15 storeys / 61.6 m, 5-storey podium / 22 m, school / 16.4 m.
// https://news.zhuyitai.com/17/1124/1185ad45de854aa39926b5b0f520fad9.html
// Plan, south balconies, 2.76 m school modules and radial emergency hall:
// https://www.sohu.com/a/430165821_681890
// East two-storey recess, plant at 5, nursing floors and historic sections:
// https://www.toutiao.com/article/7193544267405591075/
// Ward setbacks, window sizes, equipment and lighting are estimated from
// the design photographs and the surveyed Wujin/Jiulong/Harbin road edges.
const siteId = 'relation/2371171', podiumId = 1296379695;
const anchor: Point = [-1378, -280];
const footing = -.435, podium = 22, crown = 61.6;
const both = [-1, 1] as const;

function layout(lots: Lot, material: MaterialFactory) {
  const kit = block('Hongkou medical centre 12', anchor, lots, material);
  const { g, finish } = kit;
  const footprint = kit.outline(podiumId);
  const local = (p: Plan): Plan => p.slice(0, -1).map(([x, z]) => [x - anchor[0], z - anchor[1]]);
  const campus = lots.get(siteId)!;
  const outer = local(campus.points), garden = local(campus.holes![0]);
  if (footprint.length !== 5 || outer.length !== 23 || garden.length !== 13 ||
      Math.abs(length(footprint[3], footprint[2]) - 83.59) > .15)
    throw Error('Check the Wujin Road hospital and former Hongkou School surveys');
  const [a, b, c, d, e] = footprint;
  const heading = Math.atan2(c[1] - d[1], c[0] - d[0]);
  const at = localFace(d[0], d[1], heading);
  const point = (u: number, v: number) => planPoint(at, u, v);

  // The old OSM relation traces the campus perimeter, including the open
  // western court. Fit the retained classroom wing along the north bend
  // alone. 7.05 m rooms, 2.8 m corridor and external walls give 1,453 m².
  const north = [between(outer[13], outer[14], .39), outer[14], outer[16], outer[18],
    outer[20], between(outer[22], outer[21], .28)];
  const line = (d: number) => north.map((_, i) => offsetPoint(north, i, -d));
  const court = line(14.34);
  const school = counterclockwise([...line(4.3), ...court.slice().reverse()]);
  // Carry the atrium skin just into both facades. Its two sides follow
  // their different grids, with a nearly 550 m² fan of glazing above.
  const hall = counterclockwise([between(court[5], court[4], .7), court[4], between(court[4], court[3], .98),
    between(e, a, .85), e]);
  const ground = [a, between(a, b, .759), between(d, c, .864), d, e];

  const member = (name: string, color: number, metal: number, rough: number, light = 0) =>
    new Members(g, finish(name, color, metal, rough, light));
  const m = {
    ivory: member('Ivory floor edges', 0xe5e1d6, .043, .64, .081),
    sand: member('Sand coloured piers', 0xc3ad8c, .045, .74, .052),
    ochre: member('Bronze ceramic fins', 0x99765c, .158, .52),
    trim: member('Dark window beads', 0x303a40, .412, .397),
    slate: member('Grey roof plant', 0x828986, .19, .68),
    blue: member('Deep blue glass', 0x344f65, .38, .21, .072),
    cool: member('Cool clinical glazing', 0x77989f, .226, .29, .315),
    warm: member('Lit ward glazing', 0xc4ad85, .178, .315, 1.095),
    opal: member('Opal soffit luminaires', 0xfce8bf, .11, .365, 1.47),
    leaf: member('Planted roof', 0x546c45, .012, .934),
  };
  const slab = (p: Plan, y: number, top: number, mat: Members) =>
    g.extrude({ points: p }, y, top - y, mat.material);
  function complete() {
    Object.values(m).forEach(part => part.flush());
    return kit.group();
  }
  return { g, m, slab, complete, footprint, outer, garden, ground, school, hall, at, point };
}
type Campus = ReturnType<typeof layout>;

function edges(p: Plan) {
  return p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    return { f: front(a, b), w: length(a, b), i };
  });
}

// Sweep profiles around the rounded tower without open corner seams.
function belt(p: Plan) {
  const chain = [p[p.length - 1], ...p, p[0]];
  const rings = new Map<number, Plan>();
  const ring = (depth: number) => {
    if (!rings.has(depth)) rings.set(depth, p.map((_, i) => offsetPoint(chain, i + 1, -depth)));
    return rings.get(depth)!;
  };
  return (m: Members, y: number, d: number, top: number, out = d) => {
    const a = ring(d), b = ring(out);
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      m.quad([a[j][0], y, a[j][1]], [a[i][0], y, a[i][1]],
        [b[i][0], top, b[i][1]], [b[j][0], top, b[j][1]]);
    }
  };
}

function plane(m: Members, f: Face, a: number, b: number, y: number, h: number, d = 0, top = d) {
  m.quad(f(a, y, d), f(b, y, d), f(b, h, top), f(a, h, top));
}

function fin(m: Members, f: Face, x: number, w: number, y: number, h: number, d: number, tip: number) {
  const a = x - w / 2, b = x + w / 2;
  m.quad(f(a, y, d), f(a, y, tip), f(a, h, tip), f(a, h, d));
  plane(m, f, a, b, y, h, tip);
  m.quad(f(b, y, tip), f(b, y, d), f(b, h, d), f(b, h, tip));
}

function room(m: Campus['m'], bay: number, row: number) {
  const state = (bay * bay * 3 + row * bay + 5 * row * row + 17 * bay + row) % 29;
  return state < 5 ? m.warm : state < 11 ? m.cool : m.blue;
}

function wardTower(k: Campus) {
  const { slab, point, g, m, at } = k;
  // The two north edges follow the corresponding sides of the podium.
  // The south ward wall turns away from Wujin Road at its western end,
  // leaving a broad wedge of roof garden in front of the inpatient wing.
  const vertices = [point(5, -26.6), point(50, -38.2), point(79, -7.5),
    point(79, -1), point(5, -15)];
  const plan: Plan = [];
  const radii = [4.6, 6.3, 2.66, 3.74, 5.12];
  vertices.forEach((b, i) => {
    const a = vertices[(i + 4) % 5], c = vertices[(i + 1) % 5], r = radii[i];
    const l = between(b, a, r / length(a, b)), u = between(b, c, r / length(b, c));
    for (let n = 0; n <= 3; n++) {
      const t = n / 3;
      plan.push(between(between(l, b, t), between(b, u, t), t));
    }
  });
  const band = belt(plan);
  const faces = edges(plan);
  slab(plan, 21.88, 22.28, m.trim);
  // The first occupied level is a continuous blue glass reveal. Above it,
  // nine white bands project over a dark window ribbon and inset balconies.
  const floors = [22.16, ...Array.from({ length: 10 }, (_, i) => 26.31 + i * 3.696)];
  const roof = floors[10];
  for (let row = 0; row < 10; row++) {
    const y = floors[row], h = floors[row + 1];
    const sill = y + (row === 0 ? .12 : .52), lintel = h - (row ? .59 : .218);
    band(m.ivory, y, .30, sill, .30);
    band(m.slate, sill, .30, sill, 0);
    band(m.trim, lintel, 0, lintel, .30);
    band(m.ivory, lintel, .30, h, .30);
    for (const { f, w, i } of faces) {
      const arc = i % 4 !== 3;
      const south = i === 15, north = i === 3 || i === 7;
      const n = arc ? 1 : south ? 16 : Math.max(1, Math.round(w / 3.56));
      const step = w / n;
      for (let j = 0; j < n; j++) {
        const a = -w / 2 + step * j, b = a + step, x = (a + b) / 2;
        const pane = row === 0 ? m.blue : room(m, 23 * i + j, row);
        plane(pane, f, a, b, sill, lintel);
        if (south && row > 0) {
          // Small individual balconies behind low glass guards. Pair the
          // vertical screens without carrying them through the floor slab.
          const side = j % 2 ? -1 : 1;
          const u = x + side * step * .214;
          fin(m.trim, f, x - side * .53, .069, sill, lintel, 0, .103);
          fin(m.sand, f, x + side * (step / 2 - .194), .37, sill, lintel, 0, .258);
          const l = u - .622, r = u + .622;
          plane(m.cool, f, l, r, sill, sill + .591, .282);
          plane(m.trim, f, l, r, sill + .591, sill + .657, .282);
          for (const s of both) {
            const end = u + s * .598;
            plane(m.trim, f, end - .022, end + .022, sill, sill + .618, .284);
          }
        } else if (north && row > 0 && j % 3 === 1) {
          // Horizontal sunshades cross selected stacks of vertical windows.
          plane(m.sand, f, a + .21, b - .21, lintel - .36, lintel - .25, 0, .71);
          plane(m.ivory, f, a + .21, b - .21, lintel - .25, lintel - .135, .71);
        }
      }
    }
  }
  for (const { f, w, i } of faces) {
    if (i % 4 !== 3) {
      // Additional full height beads keep the curved ribbon legible in
      // the river view. The floor edges conceal their intermediate joints.
      fin(m.trim, f, 0, .086, 22.244, roof - .082, 0, .108);
      continue;
    }
    const south = i === 15, north = i === 3 || i === 7;
    const n = south ? 16 : Math.max(1, Math.round(w / 3.56));
    for (let j = 1; j < n; j++) {
      const x = w * (j / n - .5);
      fin(north ? m.sand : m.ochre, f, x, north ? 1.967 : .184, 26.38, roof - .043, 0, .273);
      fin(m.trim, f, x, .077, 22.216, 26.14, 0, .108);
    }
  }
  band(m.ivory, roof, .3, 60.43, .324);
  band(m.ivory, 60.43, .324, 60.714, .531);
  band(m.slate, 60.714, .531, 60.786, 0);
  slab(plan, 60.708, 60.786, m.slate);
  // Two low screened service clusters leave the silhouette flat.
  for (const x of [28, 51]) {
    panel(g, at, [10.417, .861, 5.43], [x, crown - .4305, -21.79], m.slate.material);
    for (let n = 0; n < 3; n++) {
      const u = x + (n - 1) * 3.38;
      panel(g, at, [2.77, .489, .119], [u, 61.185, -19.054], m.trim.material);
      for (const h of [61.023,61.196,61.365])
        panel(g, at, [2.716, .053, .102], [u, h, -18.981], m.ivory.material);
    }
  }
}

// The old teaching wing has closely spaced concrete uprights. Its upper
// storeys keep the original 3.6 m pitch and shaded, south-facing gallery.
function teachingWing({ m, school, slab, g }: Campus) {
  const bands = belt(school);
  const faces = edges(school);
  const levels = [.127, 4.47, 8.07, 11.67, 15.27];
  slab(school, footing, .146, m.slate);
  for (let row = 0; row < 4; row++) {
    const base = levels[row], h = levels[row + 1];
    const low = base + (row ? .701 : .855), high = h - (row ? .597 : .741);
    bands(row ? m.sand : m.slate, base, .193, low);
    bands(m.ivory, low, .193, low, 0);
    bands(m.sand, high, 0, high, .193);
    bands(m.ivory, high, .193, h);
    for (const { f, i, w } of faces) {
      const n = Math.max(1, Math.round(w / 2.76));
      const pitch = w / n;
      for (let j = 0; j < n; j++) {
        const x = (j + .5 - n / 2) * pitch, a = x - pitch / 2, b = x + pitch / 2;
        plane(room(m, i * 47 + j, row + 2), f, a, b, low, high);
        plane(m.trim, f, x - .041, x + .041, low, high, .043);
        plane(m.trim, f, a, b, high - .52, high - .455, .054);
        if (!row) {
          fin(m.ivory, f, a + .131, .251, .133, 15.268, 0, .166);
          fin(m.ivory, f, b - .131, .251, .133, 15.268, 0, .166);
        }
      }
    }
  }
  bands(m.ivory, 15.27, .193, 15.46, .367);
  bands(m.ochre, 15.46, .367, 15.56, .107);
  bands(m.sand, 15.56, .107, 16.314, .107);
  bands(m.ivory, 16.314, .107, 16.4, .161);
  bands(m.ivory, 16.4, .161, 16.4, -.22);
  bands(m.slate, 16.4, -.22, 15.66);
  slab(school, 15.587, 15.66, m.slate);
  // Low strips of planting on the staff terrace follow the retained roof.
  for (const { f, i, w } of faces) {
    if (i < 7 || i > 10 || w < 9) continue;
    panel(g, f, [w - 4.65,.37,1.655], [0,15.803,-4.114], m.sand.material);
    panel(g, f, [w - 4.93,.304,1.377], [0,16.103,-4.122], m.leaf.material);
  }
}

// A stepped concrete frame frees the two-storey IMCC entrance on the
// tapered east end. The two plans share three walls but have different
// corner posts, so the upper floor is carried on its own full-depth plate.
function clinic(k: Campus, font: Font) {
  const { m, slab, footprint, ground, g, at } = k;
  slab(footprint, -.409, .148, m.slate);
  slab(footprint, 8.761, 9.038, m.ivory);
  const storeys = [.131, 4.766, 8.802, 13.207, 17.637, 21.573];
  for (const [p, first, end] of [[ground,0,2],[footprint,2,5]] as const) {
    const bands = belt(p);
    const sides = edges(p);
    for (let row: number = first; row < end; row++) {
      const lower = storeys[row], height = storeys[row + 1], plant = row === 4;
      const low = lower + (row === 0 ? .512 : .864), high = height - .776;
      bands(row === 0 ? m.slate : m.sand, lower, .243, low);
      bands(m.ivory, low, .243, low, 0);
      bands(m.ochre, high, 0, high, .243);
      bands(m.sand, high, .243, height);
      for (const { f, i, w } of sides) {
        const gate = i === 1 && first === 0;
        const n = Math.max(1, Math.round(w / (gate ? 2.065 : 3.037)));
        const pitch = w / n;
        if (gate) {
          plane(row ? m.blue : m.cool, f, -w / 2, w / 2, low, high);
          for (let j = 1; j < n; j++)
            fin(m.trim, f, (j - n / 2) * pitch, .113, low, high, 0, .179);
          continue;
        }
        const glazed = i === 3 || i === 2 && first === 2;
        for (let j = 0; j < n; j++) {
          const x = (j + .5 - n / 2) * pitch, a = x - pitch / 2, b = x + pitch / 2;
          const skin = plant ? m.trim : room(m, i * 13 + j, row + 6);
          plane(skin, f, a, b, low, high);
          if (!plant) {
            plane(m.trim, f, x - .055, x + .055, low, high, .071);
            plane(m.trim, f, a, b, high - .589, high - .502, .076);
          }
          if (row === first) {
            const width = glazed ? .437 : .978;
            if (j) fin(m.sand, f, a, width, lower + .006, storeys[end] - .012, 0, .207);
            else fin(m.sand, f, a + width / 4, width * .5, lower + .009, storeys[end] - .017, 0, .203);
            if (j === n - 1) fin(m.sand, f, b - width / 4, width * .5, lower + .007, storeys[end] - .013, 0, .206);
          }
        }
        if (plant) for (let j = 0; j < 7; j++) {
          const h = low + .176 + j * .332;
          plane(m.slate, f, -w / 2, w / 2, h, h + .103, .01, .119);
        }
      }
    }
  }
  const parapet = belt(footprint);
  parapet(m.ivory, 21.573, .243, 21.805, .375);
  parapet(m.slate, 21.805, .375, podium, 0);
  slab(footprint, 21.586, podium, m.slate);
  // The return of the small east bay carries the individual letters above
  // the sliding doors. The ground slab continues under both exterior piers.
  const gate = front(ground[1], ground[2]);
  const east = front(footprint[1], footprint[2]);
  for (const s of both) {
    panel(g, east, [.676, 8.703, .718], [s * 2.676,4.451,-.935], m.ivory.material);
    panel(g, gate, [1.975, 3.214, .214], [s * 1.056,1.741,.286], m.trim.material);
    panel(g, gate, [1.823, 2.973, .097], [s * 1.056,1.738,.39], m.blue.material);
    panel(g, gate, [1.797, .092, .045], [s * 1.056,1.239,.438], m.ivory.material);
  }
  panel(g, gate, [6.643,.942,1.179], [0,3.786,.572], m.ochre.material);
  wordmark(g, gate, font, 'IMCC', [0,3.768,1.15], 2.978, .575, m.opal.material,
    { depth: .074, spacing: .101, weight: 0, curveSegments: 2 });
  for (const z of [2.68, 4.48, 6.28])
    panel(g, gate, [6.743,.073,.172], [0,8.747,z], m.opal.material);
  // The roof garden is widest at the west end. Keep the walkway clear
  // between the ward wall and a staggered row of planted beds.
  for (const [x, z, width, depth] of [[9.6,-6.1,12.44,5.62],[23,-5.96,10.62,4.355],
    [36.1,-3.542,11.1,2.121],[48.56,-2.717,8.429,1.673],[60.4,-1.921,8.733,1.173]]) {
    panel(g, at, [width,.457,depth], [x,22.187,z], m.ivory.material);
    panel(g, at, [width-.319,.313,depth-.333], [x,22.511,z], m.leaf.material);
    if (depth > 1.9) for (let i = 0; i < 4; i++) {
      const u = x + (i - 1.5) * width * .2;
      const top = .421 + .127 * ((i + Math.round(x)) % 3);
      g.add(new IcosahedronGeometry(1, 0).scale(.86, top, .667), m.leaf.material,
        at(u, 22.631 + .265 * top, z - .09 * depth));
    }
  }
  const terrace = front(footprint[2], footprint[3]);
  // The narrow coping and two steel rails span the southern garden edge.
  const w = length(footprint[2], footprint[3]) - .956;
  for (const y of [22.525, 23.104])
    panel(g, terrace, [w + .065, .069, .087], [0,y,-.273], m.slate.material);
  for (let i = 0; i <= 30; i++) {
    const u = w * (i / 30 - .5);
    m.trim.strut(terrace(u,21.932,-.273), terrace(u,23.111,-.273), .054);
  }
  for (let i = 0; i < 4; i++) {
    panel(g, at, [1.972,.133,.562], [3.08 + i * 2.578,22.252,-10.159], m.ochre.material);
    panel(g, at, [1.337,.251,.39], [3.08 + i * 2.578,22.071,-10.159], m.slate.material);
  }
}

function emergencyHall({ g, m, slab, hall }: Campus) {
  // The west side of the glass link faces the ambulance court. Its outer
  // returns terminate against the two pre-existing building lines.
  const chain = [hall[4], ...hall, hall[0]];
  const skirt = hall.map((_, i) => offsetPoint(chain, i + 1, -.095));
  slab(skirt, -.414, .155, m.slate);
  const west = front(hall[4], hall[0]);
  const east = front(hall[2], hall[3]);
  for (const [f, w] of [[west,length(hall[0],hall[4])],[east,length(hall[2],hall[3])]] as const) {
    const n = 7, pitch = w / n;
    for (let j = 0; j < n; j++) {
      const u = (j - n / 2) * pitch;
      for (let floor = 0; floor < 3; floor++) {
        const lo = .144 + 4.814 * floor, hi = lo + 4.814;
        plane((j + floor) % 3 ? m.blue : m.cool, f, u, u + pitch, lo, hi);
      }
      if (j) fin(m.trim, f, u, .082, .15, 14.57, 0, .113);
    }
    for (const y of [4.957,9.771,14.521])
      panel(g, f, [w,.189,.226], [0,y,.084], m.ivory.material);
  }
  panel(g, west, [10.841,.247,3.312], [0,4.046,1.468], m.sand.material);
  for (const s of both) {
    panel(g, west, [2.924,3.802,.451], [s * 1.509,2.021,.199], m.trim.material);
    panel(g, west, [2.761,3.556,.149], [s * 1.509,2.006,.41], m.cool.material);
    panel(g, west, [2.737,.067,.058], [s * 1.509,1.086,.48], m.opal.material);
  }
  // The radial blades are visible from the inpatient floors and from the
  // river approach. Their high end converges over the narrower east span.
  slab(skirt, 14.548, 14.819, m.blue);
  const origin = between(hall[2], hall[3], .5);
  for (let i = 0; i <= 18; i++) {
    const a = between(hall[4], hall[0], i / 18);
    const b = between(a, origin, .808);
    m.slate.strut([a[0],14.81,a[1]], [b[0],14.864,b[1]], .114);
  }
}

export const bankK07: ShanghaiSite = {
  key: 'bankK07',
  ways: [podiumId, siteId],
  build(lots, factory, font) {
    const k = layout(lots, factory);
    // Preserve both surveyed campus rings as paving. Extruding this entire
    // plot as a building would block the western emergency forecourt.
    k.g.extrude({ points: k.outer, holes: [k.garden] }, -.424, .23, k.m.slate.material);
    k.slab(scaled(k.garden, 1.012), -.39, -.108, k.m.slate);
    teachingWing(k);
    clinic(k, font);
    emergencyHall(k);
    wardTower(k);
    return k.complete();
  },
};
