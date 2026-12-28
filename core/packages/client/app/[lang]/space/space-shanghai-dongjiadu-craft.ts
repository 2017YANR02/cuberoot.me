import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { cubic, francisKit, front, indexes, pi, pier, piers, signs, type Workshop } from './space-shanghai-bund-francis-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';

// Dongjiadu, St Francis Xavier. Shanghai's account identifies the Chinese
// scrollwork on the gable and the five auspicious motifs on the capitals.
// https://mzzj.sh.gov.cn/2021xwzx_ztzl/20260825/06cae64539574646a732090292284fa5.html
// Their arrangement and projection are estimates fitted to the existing
// blank stucco fields. Leave the inscription and arcade frieze untouched.

// A tapered crease in lime plaster. Both flanks start just inside the
// backing. Mirroring the path before computing the normals keeps the two
// halves outward-facing, even in the exporter with backface culling.
function relief(m: Members, f: Face, side = 1) {
  return (path: Plan, width: number, rise: number) => {
    const last = path.length - 1;
    const stations = path.map(([u, y], i) => {
      const [x0, y0] = path[Math.max(0, i - 1)];
      const [x1, y1] = path[Math.min(last, i + 1)];
      const dx = side * (x1 - x0), dy = y1 - y0;
      const v = Math.sin(pi * i / last) ** .68;
      const d = width * v * .5 / Math.hypot(dx, dy);
      return {
        right: f(side * u + dy * d, y - dx * d, -.001),
        peak: f(side * u, y, -.001 + rise * v),
        left: f(side * u - dy * d, y + dx * d, -.001),
      };
    });
    const a = stations[1], b = stations[last - 1];
    m.triangle(stations[0].peak, a.right, a.peak);
    m.triangle(stations[0].peak, a.peak, a.left);
    for (let i = 1; i < last - 1; i++) {
      const p = stations[i], q = stations[i + 1];
      m.quad(p.right, q.right, q.peak, p.peak);
      m.quad(p.peak, q.peak, q.left, p.left);
    }
    m.triangle(b.right, stations[last].peak, b.peak);
    m.triangle(b.peak, stations[last].peak, b.left);
  };
}

function pediment({ m }: Workshop) {
  // The stucco plane in crown() is at -.364 + .645. Stay between the
  // .663 m edge of the cartouche and the stepped curved outer moulding.
  const f: Face = (x, y, z = 0) => front(x, y, .281 + z);
  for (const s of signs) {
    const carve = relief(m.stone, f, s);
    const tendril = [
      ...cubic([1.273, 18.93], [.654, 18.514], [.847, 17.879], [1.322, 17.545]),
      ...cubic([1.322, 17.545], [1.883, 17.174], [1.702, 16.542], [1.178, 16.614]).slice(1),
      ...cubic([1.178, 16.614], [.833, 16.721], [1.107, 17.163], [1.308, 16.905]).slice(1),
    ];
    carve(tendril, .128, .091);
    carve(cubic([1.155, 17.697], [1.498, 17.647], [1.743, 18.111], [1.594, 18.495]), .207, .073);
    carve(cubic([1.156, 17.708], [1.199, 18.063], [1.44, 18.214], [1.288, 18.628]), .159, .094);
    carve(cubic([1.476, 17.419], [1.705, 17.59], [1.756, 17.808], [1.811, 18.037]), .117, .071);
    carve(cubic([1.425, 17.368], [1.083, 17.508], [.856, 17.251], [.817, 16.73]), .164, .074);
    carve(cubic([1.506, 16.7], [1.926, 16.708], [1.755, 17.171], [2.181, 17.218]), .187, .086);
    carve(cubic([1.507, 16.693], [1.994, 16.534], [2.176, 17.079], [2.507, 16.942]), .163, .061);
    carve(cubic([1.492, 16.651], [1.936, 16.376], [2.265, 16.766], [2.665, 16.623]), .129, .073);
  }
}

function pairedCoins(k: Workshop, f: Face) {
  // Linked round coins with actual square holes and a raised bevel.
  for (const s of signs) {
    const ring = indexes(16).map(i => {
      const t = i * pi / 8;
      const x = Math.cos(t), y = Math.sin(t);
      const at = (r: number, z: number) => f(.134 * s + x * r, y * r, z);
      const top = s > 0 ? .043 : .027;
      return {
        outside: at(.183, -.001), shoulder: at(.157, top),
        rim: at(.13, top + .007), lip: at(.109, top),
        hole: at(.049 / Math.max(Math.abs(x), Math.abs(y)), top - .007),
        inside: at(.046 / Math.max(Math.abs(x), Math.abs(y)), -.001),
      };
    });
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      k.m.grey.quad(a.outside, b.outside, b.shoulder, a.shoulder);
      k.m.trim.quad(a.shoulder, b.shoulder, b.rim, a.rim);
      k.m.trim.quad(a.rim, b.rim, b.lip, a.lip);
      k.m.grey.quad(a.lip, b.lip, b.hole, a.hole);
      k.m.trim.quad(a.hole, b.hole, b.inside, a.inside);
    });
  }
}

function lotus({ m }: Workshop, f: Face) {
  relief(m.grey, f)([[0, -.163], [0, -.039], [0, .091], [0, .207]], .162, .065);
  for (const s of signs) {
    const petal = relief(m.grey, f, s);
    petal(cubic([0, -.159], [.024, .018], [.166, .07], [.195, .172], 5), .112, .058);
    petal(cubic([.024, -.151], [.102, -.042], [.307, -.027], [.357, .078], 5), .097, .054);
    relief(m.trim, f, s)(cubic([0, -.147], [.144, -.161], [.302, -.106], [.382, -.074], 5), .075, .059);
  }
}

function crane({ m }: Workshop, f: Face, direction: number) {
  const feather = relief(m.grey, f, direction);
  feather([[-.217, -.073], [-.066, -.038], [.081, -.048], [.19, .002]], .115, .053);
  feather(cubic([.087, -.053], [.297, -.052], [.159, .144], [.317, .102]), .042, .044);
  feather([[.246, .086], [.294, .108], [.421, .061]], .068, .036);
  for (const i of indexes(4)) {
    const u = -.285 + i * .077;
    feather(cubic([.068, -.041], [u + .143, .083], [u + .051, .038], [u, .188], 5), .057, .042 + .006 * i);
  }
  for (const s of signs) {
    feather([[-.096, -.059], [-.245, -.102 + s * .014], [-.421, -.148 + s * .035]], .026, .029);
  }
}

function gourd({ m }: Workshop, f: Face, direction: number) {
  const fruit = relief(m.grey, f, direction);
  fruit([[-.054, -.191], [-.046, -.154], [-.03, -.102], [-.021, -.04], [.005, .023]], .225, .067);
  fruit([[-.019, -.009], [.014, .061], [.031, .106], [.048, .151]], .146, .059);
  fruit(cubic([.031, .119], [.059, .222], [.182, .214], [.155, .132], 6), .023, .036);
  for (const s of signs) {
    relief(m.trim, f, s)(cubic([0, .007], [.218, .067], [.188, -.18], [.355, -.097], 7), .049, .039);
    fruit(cubic([s * .13, -.048], [s * .231, .029], [s * .179, .089], [s * .31, .107], 5), .079, .043);
  }
}

function sword({ m }: Workshop, f: Face, direction: number) {
  const blade = relief(m.grey, f, direction);
  const guard: Point = [.165, .048];
  blade([[-.394, -.136], [-.286, -.097], [.107, .032], [.192, .058]], .076, .056);
  blade([[.109, .166], [.135, .076], guard, [.202, -.006], [.203, -.074]], .061, .068);
  blade([guard, [.227, .069], [.31, .095], [.363, .112]], .06, .048);
  blade([[.284, .079], [.337, .104], [.391, .123]], .089, .061);
  relief(m.trim, f, direction)(cubic([.332, .108], [.436, -.059], [.235, -.039], [.339, -.17]), .042, .041);
}

function capitals(k: Workshop) {
  // Face the centre of the nave. Each 2.484 m wide capital has a .481 m
  // high uncarved face, directly under the projecting cornice.
  const emblems = [[lotus, .91], [crane, .83], [pairedCoins, 1], [gourd, .94], [sword, .88]] as const;
  for (const side of signs) piers.forEach((z, i) => {
    const face = localFace(side * pier, z, side * pi / 2);
    const f: Face = (u, h, out = 0) => face(u, 8.6145 + h, 1.242 + out);
    // The volutes below project .36 m into the nave and mask the middle
    // from floor level. Use the exposed cheeks either side of the .891 m
    // impost, reserving the middle for the vine seen from the choir loft.
    const [emblem, width] = emblems[i];
    for (const s of signs) {
      const cheek: Face = (u, h, out) => f(.851 * s + u * width, h, out);
      emblem(k, cheek, -s);
      const carve = relief(k.m.grey, f, s);
      carve(cubic([.003, -.134], [.106, .172], [.266, .187], [.466, .045], 6), .061, .043);
      carve(cubic([.052, -.024], [.215, -.099], [.287, .023], [.381, -.042], 5), .071, .037);
      relief(k.m.trim, f, s)(cubic([.023, -.121], [.119, -.139], [.293, -.04], [.42, -.167], 5), .068, .044);
    }
  });
}

export const dongjiaduCraft: ShanghaiSite = {
  key: 'dongjiaduCraft', ways: [], requires: [206159773],
  build(lots, material, font) {
    const k = francisKit(lots, material, font);
    pediment(k);
    capitals(k);
    const group = k.complete();
    group.name = 'Dongjiadu St Francis Xavier gable and nave reliefs';
    for (const part of group.children) part.name += ' relief';
    return group;
  },
};
