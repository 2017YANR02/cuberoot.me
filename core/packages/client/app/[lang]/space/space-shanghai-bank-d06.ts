import { Mesh } from 'three';
import { block, length, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// https://www.openstreetmap.org/way/307917290, the unnamed 25.91 x 39.51 m
// shed east of the passenger hall. OSM has neither a name nor a surveyed height.
// The low pitched roof at left in the riverside view is separated from
// the four-storey Mao Ma warehouse by the garden and a north-south path.
// https://www.thepaper.cn/newsDetail_forward_13759068
// https://imagepphcloud.thepaper.cn/pph/image/144/692/888.jpg
// https://imagepphcloud.thepaper.cn/pph/image/144/692/890.jpg
// Darker roof finish and straight outline checked against Esri World Imagery:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439112
// The dark metal, glazing and light soffits borrow from the adjacent terminal:
// https://www.meet-in-shanghai.net/cn/uploads/2025/06/12/1933042969319821313.jpg
// Eaves, ridge, portals, bay count, truss web and lighting are estimates
// relative to the 7.94 m terminal ridge. No commercial use or signage assumed.

const landing = .21, floor = .29, eaves = 6.09, ridge = 9.27;
const signs = [-1, 1] as const;

function workshop(lots: Lot, material: MaterialFactory) {
  const origin: Point = [1481.9, 175.75];
  const site = block('Qinhuangdao Road pier east wing', origin, lots, material);
  const [ne, se, sw] = site.outline(307917290);
  const angle = Math.atan2(ne[0] - se[0], se[1] - ne[1]);
  const span = length(se, sw), depth = length(ne, se);
  const verge = span / 2 - .13, limit = depth / 2;
  // The roof runs to the surveyed drip line. Keep the wall and downpipes
  // clear of the full four metres of service road 1370138601 on the south.
  const east = verge - .61, north = -limit + .96, south = limit - 1.59;
  const run = south - north, centre = (north + south) / 2;
  const { g, finish } = site;
  const m = {
    brick: new Members(g, exteriorFinish(finish('Brown brick', 0x855445, .055, .83, .066), 'brick')),
    stone: new Members(g, exteriorFinish(finish('Granite apron', 0xaaa79d, .072, .72, .068), 'court')),
    iron: new Members(g, finish('Blue black ironwork', 0x2d3940, .47, .392, .051)),
    zinc: new Members(g, exteriorFinish(finish('Folded roof', 0x525e64, .366, .478, .069), 'aluminium')),
    ash: new Members(g, finish('Ash battens', 0xb7895e, .085, .632, .127)),
    shade: new Members(g, finish('Recesses', 0x354d56, .223, .274, .053)),
    glass: new Members(g, architecturalGlass(finish('Wired glazing', 0x7393a0, .202, .203, .042))),
    lamp: new Members(g, finish('Interior lights', 0xffdea5, .052, .355, 2.37)),
    chalk: new Members(g, finish('Warm render', 0xd3ccba, .067, .747, .117)),
  };
  const straight = localFace(0, 0, 0);
  function box(b: Members, x: number, y: number, z: number, w: number, h: number, d: number, f: Face = straight) {
    const l = x - w / 2, r = x + w / 2, bottom = y - h / 2, top = y + h / 2;
    const back = z - d / 2, front = z + d / 2;
    const a = f(l, bottom, back), c = f(r, bottom, back), e = f(r, bottom, front), i = f(l, bottom, front);
    const A = f(l, top, back), C = f(r, top, back), E = f(r, top, front), I = f(l, top, front);
    b.quad(a, c, e, i);
    b.quad(A, I, E, C);
    b.quad(a, A, C, c);
    b.quad(c, C, E, e);
    b.quad(e, E, I, i);
    b.quad(i, I, A, a);
  }
  function pane(f: Face, x: number, width: number, lo: number, hi: number, d: number) {
    const a = x - width / 2, b = x + width / 2;
    m.glass.quad(f(a, lo, d), f(b, lo, d), f(b, hi, d), f(a, hi, d), 0, 0, width, hi - lo);
  }
  const roof = (x: number) => ridge - (ridge - eaves) * Math.abs(x) / verge;
  const bay = run / 8;
  const frame = (i: number) => north + i * bay;
  const northFace = localFace(0, north, Math.PI);
  const southFace = localFace(0, south, 0);
  const sideFace = (s: number) => localFace(s * east, centre, -s * Math.PI / 2);
  return { site, m, east, north, south, centre, run, bay, frame, verge, limit, roof, northFace,
    southFace, sideFace, box, pane, angle };
}
type Wing = ReturnType<typeof workshop>;

// A single high nave. Slender tie rods brace the frame under the visible
// ridge, with deeper knee braces at the columns and a timber-lined soffit.
function canopy({ m, roof, verge, east, limit, frame, box }: Wing) {
  const at = (x: number, z: number, drop = 0): Vec3 => [x, roof(x) - drop, z];
  for (const s of signs) {
    const left = s < 0 ? -verge : 0, right = s < 0 ? 0 : verge;
    m.zinc.quad(at(left, -limit), at(left, limit), at(right, limit), at(right, -limit));
    m.ash.quad(at(left, -limit, .18), at(right, -limit, .18), at(right, limit, .18), at(left, limit, .18));
    const edge = s * verge;
    box(m.iron, edge, eaves - .105, 0, .138, .254, 2 * limit + .08);
    box(m.zinc, edge + s * .078, eaves - .153, 0, .083, .163, 2 * limit);
    for (const z of [-limit, limit]) m.iron.strut(at(0, z, .079), at(edge, z, .079), .157, 4, .237);
    for (let i = 0; i < 63; i++) {
      const z = limit * (2 * (i + .5) / 63 - 1);
      m.zinc.strut(at(s * .085, z, -.021), at(edge, z, -.021), .046, 4, .077);
    }
    for (let i = 0; i < 16; i++) {
      const x = s * verge * (i + .5) / 16;
      m.ash.strut(at(x, -limit, .217), at(x, limit, .217), .103, 4, .117);
    }
  }
  box(m.zinc, 0, ridge + .014, 0, .323, .119, 2 * limit + .071);
  for (let i = 0; i <= 8; i++) {
    const z = frame(i);
    box(m.iron, 0, 5.895, z, 2 * east, .191, .176);
    for (const s of signs) {
      const heel = s * (east - .079);
      box(m.iron, heel, 3.163, z, .305, 6.255, .315);
      box(m.stone, heel, .508, z, .43, .612, .421);
      m.iron.strut(at(heel, z, .356), at(0, z, .356), .182, 4, .325);
      m.iron.strut([heel, 4.59, z], [s * (east - 1.83), 5.928, z], .115, 4, .179);
      for (let j = 0; j < 5; j++) {
        const a = j * heel / 5, b = (j + 1) * heel / 5;
        const tie: Vec3 = [a, 5.949, z];
        if (j || s > 0) m.iron.strut(tie, at(a, z, .364), .071);
        m.iron.strut(tie, at(b, z, .338), .078);
      }
    }
  }
}

function flank(k: Wing, s: number) {
  const { m, bay, run, sideFace, box, pane } = k;
  const f = sideFace(s);
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * bay, w = bay - .293;
    // The terminal joins the centre of the west wall. Avoid false windows
    // into its solid gable and leave the two exposed returns legible.
    if (s < 0 && i > 0 && i < 7) {
      box(m.brick, x, 3.22, -.16, w, 6.024, .293, f);
      continue;
    }
    const service = s > 0 && i === 1;
    const lo = service ? 3.55 : 1.168;
    if (service) {
      box(m.iron, x, 1.926, -.179, w, 3.354, .161, f);
      for (let j = 0; j < 24; j++) {
        box(m.zinc, x, .367 + j * .133, -.088, w - .16, .115, .062, f);
      }
      for (const d of signs) box(m.iron, x + d * (w / 2 - .04), 1.898, -.023, .117, 3.29, .116, f);
    } else {
      box(m.brick, x, .683, -.152, w, .92, .292, f);
      box(m.stone, x, 1.141, -.123, w + .018, .105, .439, f);
    }
    pane(f, x, w, lo, 5.61, -.129);
    for (let j = 1; j < 4; j++) {
      const u = x + (j / 4 - .5) * w;
      box(m.iron, u, (5.613 + lo) / 2, -.089, .071, 5.65 - lo, .14, f);
      box(m.zinc, u, (5.617 + lo) / 2, -.012, .034, 5.618 - lo, .023, f);
    }
    for (const y of [lo, 3.89, 5.579]) box(m.iron, x, y, -.082, w + .024, .098, .169, f);
    box(m.shade, x, 5.846, -.119, w, .491, .165, f);
    if (i % 3 === 2) {
      for (let j = 0; j < 7; j++) box(m.ash, x, 4.621 + j * .132, -.194, w + .056, .095, .056, f);
    }
  }
  box(m.iron, 0, 6.044, -.118, run + .24, .202, .253, f);
  for (const j of [-3, 3]) {
    const x = j * bay;
    m.iron.strut(f(x, .229, .24), f(x, 5.626, .24), .125, 8);
    m.iron.strut(f(x, 5.571, .24), f(x, 5.925, .632), .124, 8);
    for (const h of [.743, 2.816, 5.124]) box(m.zinc, x, h, .174, .164, .062, .273, f);
    box(m.iron, x, .369, .24, .16, .184, .152, f);
  }
}

function gable(k: Wing, f: Face, entry: boolean) {
  const { m, east, box, pane, roof } = k;
  const pitch = east * 2 / 7;
  const ceiling = (u: number) => roof(u) - .214;
  // Glazed triangular head behind the outer rake. Centre the joint over
  // the entrance so neither half interpolates across the ridge.
  for (const s of signs) {
    const a = s < 0 ? -east : 0, b = s < 0 ? 0 : east;
    m.glass.quad(f(a, 5.92, -.033), f(b, 5.92, -.033),
      f(b, ceiling(b), -.033), f(a, ceiling(a), -.033));
    m.iron.strut(f(a, ceiling(a), .021), f(b, ceiling(b), .021), .161, 4, .169);
  }
  for (let i = -10; i <= 10; i++) {
    const x = i * east / 11, top = ceiling(x);
    box(m.iron, x, (5.91 + top) / 2, .013, .064, top - 5.862, .108, f);
  }
  for (const h of [6.728, 7.513, 8.298]) {
    const w = (ridge - .214 - h) * east / (ridge - roof(east));
    box(m.iron, 0, h, .037, 2 * w, .054, .081, f);
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * pitch, w = pitch - .204;
    if (entry && !j) {
      porch(k, f, w);
    } else {
      const lo = entry ? .689 : 1.533;
      box(m.brick, x, (.224 + lo) / 2, -.131, w + .047, lo - .224, .296, f);
      box(m.stone, x, lo, -.062, w + .052, .115, .431, f);
      pane(f, x, w + .037, lo + .028, 4.614, -.155);
      for (let i = -1; i <= 1; i++) box(m.iron, x + i * w / 4, (4.61 + lo) / 2, -.101, .079, 4.613 - lo, .141, f);
      for (const h of [lo + .076, 3.314, 4.61]) box(m.iron, x, h, -.086, w + .058, .092, .186, f);
      box(m.chalk, x, 4.789, -.132, w + .047, .279, .221, f);
    }
    pane(f, x, w + .051, 4.903, 5.891, -.116);
    for (let i = -2; i <= 2; i++) {
      box(m.iron, x + i * w / 6, 5.381, -.071, .054, 1.008, .128, f);
    }
    if (j !== 3) box(m.iron, x + pitch / 2, 3.073, -.025, .211, 5.842, .348, f);
  }
  box(m.iron, 0, 4.962, -.057, east * 2, .088, .201, f);
  box(m.zinc, 0, 5.927, .092, east * 2, .176, .128, f);
}

function porch(k: Wing, f: Face, w: number) {
  const { m, box, pane } = k;
  // Recess the two leaves into the reveals. They stand open against the
  // side returns, keeping the centre free all the way into the hall.
  const head = 3.493, hinge = w / 2 - .143;
  for (const s of signs) {
    const x = s * hinge;
    box(m.brick, s * (w / 2 - .045), 1.891, -.888, .161, 3.225, 1.913, f);
    box(m.iron, x, 1.897, -1.788, .099, 3.24, .154, f);
    for (const v of [-1.716, -.249]) box(m.iron, x - s * .076, 1.84, v, .092, 3.006, .098, f);
    m.glass.quad(f(x - s * .076, .393, -1.697), f(x - s * .076, .393, -.277),
      f(x - s * .076, 3.313, -.277), f(x - s * .076, 3.313, -1.697));
    for (const h of [.399, 1.175, 3.305]) box(m.iron, x - s * .076, h, -.984, .104, .09, 1.508, f);
    box(m.zinc, x - s * .231, 1.604, -.389, .048, .882, .054, f);
    for (const h of [1.211, 1.99]) box(m.zinc, x - s * .147, h, -.389, .17, .041, .048, f);
    m.iron.strut(f(s * 1.827, 3.564, 1.398), f(s * 1.827, 4.813, .039), .055, 6);
    box(m.lamp, s * 1.004, 3.386, -.382, .117, .042, 1.612, f);
  }
  box(m.iron, 0, head, -.186, w + .874, .195, 3.26, f);
  pane(f, 0, w + .032, 3.581, 4.951, -.157);
  for (let i = -1; i <= 1; i++) box(m.iron, i * w / 4, 4.23, -.126, .072, 1.384, .143, f);
  box(m.zinc, 0, head + .046, 1.439, w + .932, .182, .16, f);
  for (let j = -11; j <= 11; j++) box(m.ash, j * .177, 3.377, -.113, .103, .085, 2.863, f);
}

function interior(k: Wing) {
  const { m, box, frame, north, south, east, run, centre } = k;
  // The block datum is -.65 m but cityGround sits at -1 m. Carry both
  // slabs below it while matching the existing terminal's yard and hall.
  const footing = -.429;
  box(m.stone, 0, (floor + footing) / 2, centre, east * 2 + .367, floor - footing, run + .448);
  box(m.stone, 0, (landing + footing) / 2, north - 1.588, east * 2 + .374, landing - footing, 2.922);
  // Run the north approach down to the open forecourt. The taper passes
  // below grade before reaching the parking aisle or neighbouring driveway.
  const apron = (x: number): Vec3 => [x, landing - .001, north - 3.036];
  const foot = (x: number): Vec3 => [x, footing, north - 10.86];
  const half = 2.419;
  m.stone.quad(foot(-half), apron(-half), apron(half), foot(half));
  m.stone.triangle(foot(-half), [-half, footing, north - 3.036], apron(-half));
  m.stone.triangle(foot(half), apron(half), [half, footing, north - 3.036]);
  // A shallow bevel joins the outdoor apron and interior slab.
  const toe = (x: number): Vec3 => [x, landing - .005, north - 1.379];
  const lip = (x: number): Vec3 => [x, floor - .001, north - .209];
  const w = 2.074;
  m.stone.quad(toe(-w), lip(-w), lip(w), toe(w));
  m.stone.triangle(toe(-w), [-w, landing - .005, north - .209], lip(-w));
  m.stone.triangle(toe(w), lip(w), [w, landing - .005, north - .209]);
  for (const s of signs) {
    const x = s * 5.845;
    box(m.iron, x, 5.017, centre, .086, .124, run - 1.642);
    for (let i = 1; i < 8; i++) {
      box(m.iron, x, 5.46, frame(i), .043, .925, .043);
      box(m.lamp, x, 4.953, frame(i), .082, .039, 2.629);
    }
    // Set back the service screens. Their breaks reveal the steelwork
    // through the side glazing without lighting the entire elevation.
    for (let i = 0; i < 4; i++) {
      const z = frame(1.26 + i * 1.78), u = s * 8.25;
      box(i % 2 ? m.chalk : m.shade, u, 1.959, z, .216, 3.387, 5.196);
      box(m.ash, u, 3.686, z, .286, .107, 5.227);
      if ((i + s) % 3) box(m.lamp, u + s * .118, 3.489, z, .055, .098, 4.674);
      for (const v of [-2.1, 2.1]) {
        box(m.iron, u, .343, z + v, .998, .147, .247);
        box(m.iron, u, 1.946, z + v, .247, 3.281, .104);
      }
    }
  }
  for (const z of [north + 5.65, south - 5.65]) {
    for (const s of signs) {
      const x = s * 4.437;
      box(m.iron, x, .531, z, 3.213, .259, .428);
      for (let j = -2; j <= 2; j++) box(m.ash, x, .706, z + j * .108, 3.39, .113, .092);
      for (const d of signs) box(m.iron, x + d * 1.392, .357, z, .171, .19, .521);
    }
  }
}

export const bankD06: ShanghaiSite = {
  key: 'bankD06', ways: [307917290],
  build(lots, material) {
    const k = workshop(lots, material);
    interior(k);
    canopy(k);
    for (const s of signs) flank(k, s);
    gable(k, k.northFace, true);
    gable(k, k.southFace, false);
    for (const b of Object.values(k.m)) b.flush();
    const group = k.site.group();
    for (const mesh of group.children) if (mesh instanceof Mesh) {
      mesh.geometry.rotateY(-k.angle);
      mesh.geometry.computeBoundingBox();
    }
    return group;
  },
};
