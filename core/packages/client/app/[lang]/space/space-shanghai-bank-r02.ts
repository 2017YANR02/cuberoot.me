import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { between, block, front, localFace, panel, planPoint, scaled, sides, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// IMP, 58 Yaoyuan Road. The site plan places tower 3 in the SW corner,
// with the short elevation facing the Huangpu. OSM's 12 m is a fallback.
// https://www.openstreetmap.org/way/862247025
// https://zntds.021cbd.com/ (project plan, 17 storeys, 9 m lobby)
// https://www.tedahu.com/pudong/hqdh/ (4 m office pitch)
// https://www.biwuke.com/Loupan/loupanxcnei/399.html (roof and glazed fronts)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439043
// https://sghexport.shobserver.com/html/toutiao/2021/05/20/438268.html (dusk)
// The lobby spans two levels at the centre. Estimate the spandrel folds,
// occupied suites and plant enclosure from the across-river photographs.
const way = 862247025;
const officeBase = 9, levels = 15, pitch = 4, deck = officeBase + levels * pitch;
const parapet = deck + 1.1;
type Site = ReturnType<typeof block>;

function finishes({ g, finish }: Site) {
  const batch = (name: string, tint: number, metal: number, rough: number, light: number) =>
    new Members(g, finish(name, tint, metal, rough, light));
  const blue = batch('Low-E blue', 0x41657e, .38, .265, .087);
  const sky = batch('Low-E sky', 0x658295, .34, .269, .11);
  const gold = batch('Champagne spandrels', 0xbbac96, .42, .437, .245);
  exteriorFinish(gold.material, 'aluminium');
  const clear = batch('Lobby and vision panels', 0x8fbcca, .24, .229, .028);
  curtain(blue.material, 'laminate');
  curtain(sky.material, 'laminate');
  architecturalGlass(clear.material);
  return {
    blue, sky, clear, gold,
    recess: batch('Graphite reveals', 0x233746, .24, .551, .052),
    silver: batch('Anodised edges', 0xc3c9c8, .52, .319, .29),
    warm: batch('Amber offices and edge lights', 0xaa895d, .095, .393, 2.8),
    cool: batch('Ceiling luminaires', 0x89a1af, .115, .404, 2.11),
    stone: batch('Light grey stone', 0xa4a39d, .04, .756, .135),
    leaf: batch('Entrance hedge', 0x3d5d46, .025, .87, .075),
  };
}
type Palette = ReturnType<typeof finishes>;

function elevation(site: Site, f: Face) {
  const box = (m: Members, size: Vec3, at: Vec3) => panel(site.g, f, size, at, m.material);
  const plate = (m: Members, a: number, b: number, lo: number, hi: number, d: number,
    u = 0, v = 0, cols = 1, rows = 1) =>
    m.quad(f(b, lo, d), f(b, hi, d), f(a, hi, d), f(a, lo, d), u + cols, v, u, v + rows);
  return { f, box, plate };
}
type Elevation = ReturnType<typeof elevation>;

// One floor and a single integer bay per glass UV cell. Carry the suite
// grouping through the physical lit panels, so the baked view also reads
// as offices from the opposite bank. No random draw during streaming.
function office(e: Elevation, m: Palette, face: number, width: number, bays: number) {
  const { f, box, plate } = e;
  const west = face === 1, narrow = width < 40;
  const edge = narrow ? 4 : 5, bay = width / bays;
  const at = (i: number) => (i - bays / 2) * bay;
  const offset = (i: number) => i < edge || i >= bays - edge ? -.045 : west ? .286 : .157;
  const phase = 67 * face + 23;
  // Narrow vertical rails are continuous through every slab. The heavier
  // twin rails mark both sides of the projected middle field.
  for (let i = 0; i <= bays; i++) {
    const u = at(i);
    if (i === edge || i === bays - edge) {
      box(m.recess, [.254, 61.1, .635], [u, 39.55, .115]);
      for (const s of [-1, 1]) box(m.silver, [.056, 61.14, .142], [u + s * .085, 39.55, .445]);
    } else {
      const out = offset(i);
      box(m.recess, [.063, 61.03, .257], [u, 39.515, out - .09]);
      plate(m.silver, u - .021, u + .021, 9, parapet, out + .046);
    }
  }
  for (let k = 0; k < levels; k++) {
    const y = officeBase + pitch * k;
    const row = k + 9;
    for (let i = 0; i < bays; i++) {
      const l = at(i) + .025, r = at(i + 1) - .025, d = offset(i);
      const suite = Math.floor((i + (k * 7 + face) % 5) / (3 + (k + face) % 4));
      const seed = 19 * suite + 43 * k + 5 * suite * k + phase;
      const lit = (seed % 29 < 5 || (k === 13 && west && i > 5 && i < 17)) && k !== 8;
      const tint = (suite * 11 + k * 3 + phase) % 8 < 3 ? m.sky : m.blue;
      const low = y + .118, high = y + 3.044;
      const room = lit && west && i > 0 && i < bays - 1;
      const back = d - (room ? 2.28 + .147 * (suite % 4) : .15);
      plate(tint, l, r, low, high, back, i + phase, row);
      if (lit) {
        const sill = y + .65 + (seed % 5) * .21;
        const top = high - ((seed + i) % 7 === 3 ? .845 : .182);
        const light = (suite + k + phase) % 5 < 3 ? m.warm : m.cool;
        plate(light, l + .056, r - .056, sill, top, back + .04);
        plate(m.recess, l, r, sill - .12, sill, d - .095);
        plate(m.clear, l, r, low, high, d - .024);
        if ((seed + i) % 4 === 0) plate(m.gold, l, r, top, high, d - .082);
        if (room) {
          // The exposed west rooms are seen nearly head-on. Set the
          // light and ceiling strip behind separate jambs and worktops.
          const lip = d - .143;
          m.recess.quad(f(l, low, lip), f(l, low, back), f(l, high, back), f(l, high, lip));
          m.recess.quad(f(r, low, lip), f(r, high, lip), f(r, high, back), f(r, low, back));
          m.recess.quad(f(l, low, lip), f(r, low, lip), f(r, low, back), f(l, low, back));
          m.recess.quad(f(l, high, lip), f(l, high, back), f(r, high, back), f(r, high, lip));
          plate(m.cool, l + .094, r - .104, high - .255, high - .153, d - 1.44);
          if (i % 3 !== 0) plate(m.recess, l + .18, r - .346, low, y + 1.155, d - .892);
        }
      }
    }
    for (const [left, right] of [[0, edge], [edge, bays - edge], [bays - edge, bays]]) {
      const l = at(left), r = at(right), d = offset(left);
      // Face, bottom lip, deep soffit, top flashing and recessed gasket.
      plate(m.gold, l, r, y + 3.128, y + 3.94, d);
      plate(m.silver, l, r, y + 3.046, y + 3.139, d + .093);
      m.recess.quad(f(l, y + 3.046, d + .093), f(l, y + 3.046, d - .193),
        f(r, y + 3.046, d - .193), f(r, y + 3.046, d + .093));
      plate(m.recess, l, r, y + 3.94, y + 4.126, d - .033);
      m.silver.quad(f(l, y + 3.936, d + .041), f(r, y + 3.936, d + .041),
        f(r, y + 3.936, d - .198), f(l, y + 3.936, d - .198));
      if (west && left !== edge) {
        // The west corners catch two stacks of warm light at dusk. The
        // darker middle stays broken by occupied offices and drawn blinds.
        const strip = k < 7 ? .438 : .311;
        const gap = (k + left) % 7 === 0 ? .39 : .071;
        plate(m.warm, l + gap, r - gap, y + 3.63 - strip / 2, y + 3.63 + strip / 2, d + .013);
      } else if (!narrow && (face === 0 ? left === 0 : right === bays)) {
        plate(m.warm, l, r, y + 3.576, y + 3.77, d + .012);
      }
    }
  }
  plate(m.blue, -width / 2, width / 2, deck + .12, parapet - .081, -.096, phase, 24, bays, .85);
  box(m.recess, [width - .297, 1.071, .246], [0, deck + .516, -.243]);
  box(m.silver, [width + .195, .123, .695], [0, parapet - .048, .029]);
}

function canopy({ box, f }: Elevation, m: Palette, x: number, plane: number) {
  // Tension rods carry the west two-row glass canopy. The north
  // doors are already sheltered under the recessed portico.
  const width = 9.65;
  const d = plane + 2.028;
  box(m.silver, [width, .244, .238], [x, 4.69, plane + 4]);
  box(m.recess, [width, .213, .192], [x, 4.652, d]);
  for (let i = 0; i <= 8; i++) {
    const u = x + width * (i / 8 - .5);
    box(m.recess, [.114, .203, 4.152], [u, 4.648, d]);
    if (i === 2 || i === 6) m.silver.strut(f(u, 4.707, plane + 3.78), f(u, 7.718, plane), .08, 6);
  }
  box(m.clear, [width, .063, 4.03], [x, 4.737, d]);
}

function entry({ box, plate }: Elevation, m: Palette, x: number, plane: number) {
  for (const s of [-1, 1]) {
    const u = x + s * 1.392;
    box(m.silver, [2.788, .221, .838], [u, 3.48, plane + .268]);
    box(m.recess, [2.642, .139, .69], [u, 3.282, plane + .258]);
    box(m.cool, [1.551, .05, .195], [u, 3.192, plane + .458]);
    box(m.silver, [.218, 3.23, .83], [x + s * 2.692, 1.792, plane + .268]);
    for (const a of [-1, 1]) {
      box(m.silver, [.072, 3.07, .078], [u + a * 1.04, 1.72, plane + .122]);
      box(m.silver, [.04, .762, .079], [u + a * .117, 1.522, plane + .119]);
    }
    plate(m.clear, u - 1.055, u + 1.055, .202, 3.234, plane + .058);
  }
}

function lobby(site: Site, e: Elevation, m: Palette, face: number, width: number, bays: number) {
  const { box, plate, f } = e;
  const north = face === 2, west = face === 1;
  const d = north ? -3.765 : -.282;
  const span = width / bays;
  // The public court runs under the north side of the tower. Offset core
  // and pale cylindrical columns leave the approach open on three sides.
  box(m.stone, [width, .472, 1.25 - d], [0, 8.867, .39 + d * .5]);
  box(m.silver, [width, .198, .49], [0, 8.61, .214]);
  plate(m.warm, -width * .45, width * .45, 8.402, 8.581, .172);
  for (let i = 0; i <= bays; i++) {
    const u = (i - bays / 2) * span;
    box(m.recess, [.097, 8.44, .148], [u, 4.402, d + .025]);
    if (i === bays) continue;
    const l = u + .039, r = u + span - .039;
    plate(m.clear, l, r, .217, 8.5, d);
    if (Math.abs(u + span * .5) > width * .274) {
      plate(m.blue, l, r, 4.284, 8.556, d - .125, 199 + face * 71 + i, 3);
      plate(m.gold, l, r, 4.008, 4.735, d + .039);
    }
  }
  for (let k = 0; k < (north ? 5 : 4); k++) {
    const u = width * ((k + .5) / (north ? 5 : 4) - .5);
    if (north) {
      site.g.add(new CylinderGeometry(.492, .492, 8.532, 12), m.stone.material, f(u, 4.425, -.82));
      site.g.add(new CylinderGeometry(.54, .54, .468, 12), m.recess.material, f(u, .417, -.82));
    }
    box(m.warm, [width * .145, .11, .353], [u, 8.43, d - .81]);
    box(m.silver, [.193, 8.341, .398], [u, 4.359, d - 1.93]);
  }
  if (west) canopy(e, m, 0, d);
  if (west || north || face === 0) entry(e, m, west ? 0 : north ? 5.26 : -5.26, d);
  if (face === 0) {
    // Solid service return at the southern end of the lift bank.
    box(m.recess, [8.78, 5.24, .177], [5.68, 2.811, d - .18]);
    for (let j = 0; j < 12; j++) box(m.silver, [8.651, .097, .259], [5.68, .552 + .394 * j, d + .019]);
  }
}

// Aerial: one central plant rectangle, about 118 by 46 pixels against the
// 221 by 131 pixel roof. Keep the perimeter clear up to the cradle track.
function plant(site: Site, m: Palette, roof: Face) {
  const { box, f } = elevation(site, roof);
  const x = -.89, z = .31, width = 29.96, depth = 11.73;
  box(m.recess, [width, 3.786, depth], [x, deck + 1.932, z]);
  box(m.silver, [width + .19, .173, depth + .19], [x, deck + 3.888, z]);
  box(m.stone, [24.8, .728, 2.018], [x - 1.04, deck + 4.334, z + 2.486]);
  box(m.silver, [25.048, .116, 2.226], [x - 1.04, deck + 4.751, z + 2.486]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const y = 69.346 + i * .461;
      box(m.stone, [width + .123, .185, .24], [x, y, z + s * depth / 2]);
      box(m.stone, [.215, .185, depth + .031], [x + s * width / 2, y, z]);
    }
    for (let i = 0; i < 2; i++) {
      const u = x + s * (4.045 + i * 6.395);
      box(m.stone, [5.735, .597, 4.106], [u, 73.268, z - 2.61]);
      box(m.recess, [5.52, .078, 3.74], [u, 73.591, z - 2.61]);
      for (const t of [-1, 1]) {
        const p = f(u + t * 1.285, 73.752, z - 2.61);
        site.g.add(new CylinderGeometry(1.108, 1.108, .237, 12), m.silver.material, p);
        site.g.add(new CylinderGeometry(.944, .944, .264, 12), m.recess.material, p);
      }
    }
    box(m.silver, [51.753, .163, .19], [0, 69.32, s * 14.386]);
    box(m.silver, [.19, .163, 28.762], [s * 25.882, 69.32, 0]);
    for (let j = -2; j <= 2; j++) {
      box(m.recess, [.255, .155, .277], [12.81 * j, 69.188, s * 14.386]);
      box(m.recess, [.255, .155, .277], [s * 25.882, 69.188, 6.692 * j]);
    }
  }
  // Folded maintenance arm, kept below the plant silhouette.
  box(m.stone, [2.22, .914, 2.041], [x + 13.708, 69.55, z + 7.28]);
  m.silver.strut(f(x + 13.708, 69.8, z + 7.28), f(x + 13.708, 72.528, z + 7.28), .647, 8);
  m.recess.strut(f(x + 12.107, 72.432, z + 7.28), f(x + 23.82, 72.432, z + 7.28), .358);
  m.silver.strut(f(x + 13.708, 70.661, z + 7.28), f(x + 17.771, 72.391, z + 7.28), .15);
}

export const bankR02: ShanghaiSite = {
  key: 'bankR02', ways: [way],
  build(lots, material) {
    const lot = lots.get('way/' + way)!;
    const site = block('IMP Shanghai Tower 3', between(lot.points[0], lot.points[2], .5), lots, material);
    const { g, outline, group } = site;
    const m = finishes(site), plan = outline(way);
    const axis = front(plan[0], plan[1]);
    const [a, b] = [axis(0, 0), axis(1, 0)];
    const roof = localFace(0, 0, Math.atan2(b[2] - a[2], b[0] - a[0]));
    g.extrude({ points: plan }, -.458, .652, m.stone.material);
    g.extrude({ points: scaled(plan, .885) }, 8.99, deck - 8.99, m.recess.material);
    g.extrude({ points: scaled(plan, .997) }, deck - .202, .325, m.stone.material);
    const { box } = elevation(site, roof);
    box(m.stone, [33.14, 8.769, 12.18], [1.626, 4.514, 2.735]);
    box(m.recess, [32.5, 6.32, 12.269], [1.626, 3.383, 2.735]);
    for (const s of [-1, 1]) {
      box(m.gold, [31.123, .88, 1.133], [1.626, 7.386, 2.74 + s * 6.13]);
      for (let j = 0; j < 7; j++) {
        box(m.warm, [2.732, 4.76, .114], [-11.722 + j * 4.35, 3.425, 2.74 + s * 6.22]);
      }
      box(m.warm, [.201, 6.86, 9.29], [1.626 + s * 16.6, 4.081, 2.72]);
    }
    sides(plan, (p, q, i, w) => {
      const e = elevation(site, front(p, q)), bays = w < 40 ? 22 : 38;
      office(e, m, i, w, bays);
      lobby(site, e, m, i, w, bays);
    });
    plant(site, m, roof);
    // Raised approach on the two exposed street fronts. Keep the internal
    // cross-court shared with the retail pavilion to the east clear.
    box(m.stone, [6.858, .588, 7.55], [-31.442, -.119, 0]);
    box(m.gold, [.164, .048, 7.551], [-34.769, .159, 0]);
    box(m.stone, [.425, .537, 7.55], [-35.078, -.192, 0]);
    for (const s of [-1, 1]) {
      box(m.stone, [2.64, .854, 12.84], [-31.997, -.011, 10.26 * s]);
      box(m.stone, [10.82, .642, 4.37], [-5.26, -.149, 18.81 * s]);
      for (let j = 0; j < 6; j++) {
        const p = planPoint(roof, -31.98, s * (5.131 + 2.03 * j));
        g.add(new IcosahedronGeometry(1.467, 0).scale(1, .57, 1.04), m.leaf.material, [p[0], .868 + .112 * Math.sin(j * 9 + s), p[1]]);
      }
    }
    for (const materialBatch of Object.values(m)) materialBatch.flush();
    return group();
  },
};
