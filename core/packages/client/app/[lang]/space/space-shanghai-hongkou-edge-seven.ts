import { IcosahedronGeometry } from 'three';
import type { Vec3 } from './space-state';
import { localFace, roundedPlan } from './space-shanghai-block';
import { box, deck, second, twins, type Twins } from './space-shanghai-bund-marina-twins-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// China P&I Club's photograph shows the circular supports and greenery
// along the waterside of B13B. The curtain wall award shows the returns.
// https://www.chinapandi.com/index.php/cn/about-cpi/media-coverage-cn/5091-article-5091
// https://www.sohu.com/a/418773242_717958
// Bed lengths and planting density are estimates. Use the raised court's
// granite and timber section and break it opposite the three door pairs.
function bed({ g, m }: Twins, x: number, z: number, half: number, yaw: number) {
  const f = localFace(x, z, yaw);
  const rim = (d: number) => roundedPlan(f, .476 - d, half - d, 3.6, 32);
  // The visible court is a single sheet at +1.24. Carry the foot down to
  // the city ground, with an inset stem below that sheet.
  g.extrude({ points: rim(.096) }, -.362, deck + .365, m.kerb.material);
  g.extrude({ points: rim(0) }, deck - .01, .248, m.kerb.material);
  g.extrude({ points: rim(.021) }, deck + .23, .084, m.chestnut.material);
  g.extrude({ points: rim(.122) }, deck + .307, .066, m.trim.material);
  const rows = Math.ceil((2 * half - .54) / .244);
  for (let j = 0; j < rows; j++) {
    const along = (2 * half - .54) * ((j + .5) / rows - .5);
    for (const side of [-1, 1]) {
      const seed = j * 2.393 + side * .791 + z;
      const u = side * (.144 + .031 * Math.sin(seed));
      const v = along + side * .043;
      const height = .175 + .061 * Math.cos(2.11 * seed);
      const root = f(u, deck + .361, v);
      const centre = f(u, deck + .371 + height * .6, v);
      const clump = new IcosahedronGeometry(1, 0).scale(.234, height, .233).rotateY(seed);
      g.add(clump, m.hedge.material, centre);
      // Each folded leaf shares its foot with a stem in the planting bed.
      for (let k = 0; k < 6; k++) {
        const angle = k * 2.4 + seed;
        const c = Math.cos(angle), s = Math.sin(angle);
        const reach = .181 + .103 * Math.sin(seed + k);
        const y = deck + .483 + height + .104 * Math.cos(k - seed);
        const p = (r: number, h: number, w = 0) => f(u + r * c - w * s, h, v + r * s + w * c);
        const start = p(.082, y - .069);
        m.trim.strut(root, start, .009);
        const peak = p(reach, y + .063);
        const tip = p(reach + .075, y + .024);
        const left = p(reach * .72 + .032, y + .022, .043);
        const right = p(reach * .72 + .032, y + .012, -.043);
        const leaf = (j + k) % 3 ? m.leaf : m.hedge;
        // Split each half along its lateral diagonal, sharing only
        // the folded midrib from the stem to the peak and tip.
        leaf.quad(peak, start, left, tip);
        leaf.quad(peak, tip, right, start);
      }
    }
  }
}

function arcade({ m }: Twins) {
  const ceiling = second - .284;
  // In colonnade() the ribs reach 32.2885 while the inset east slab
  // steps back to 31.45. Close that narrow exposed strip on the same
  // underside datum. Keep the original cross strips and lenses visible.
  const north = -39.18, south = -17.02;
  const centre = (north + south) / 2, length = south - north;
  box(m.jacket, [31.888, ceiling + .082, centre], [.914, .16, length]);
  box(m.zinc, [32.338, ceiling + .067, centre], [.048, .146, length + .014]);
  box(m.chrome, [32.363, ceiling + .126, centre], [.018, .021, length]);
  for (let i = 7; i < 14; i++) {
    const z = -57.73 + i * 2.897;
    box(m.zinc, [32.301, ceiling + .004, z], [.053, .032, .032]);
  }
  // Close the open annulus over the existing 20-sided zinc shoes.
  // The jacket radius is 642 mm and the original shoe radius is 665 mm.
  for (const [x, z] of [[34.28, -40.17], [30.29, -31.58], [30.29, -23.21], [31.76, -14.88]]) {
    const p = (i: number, r: number, h: number): Vec3 => {
      const a = i * Math.PI / 10;
      return [x + r * Math.cos(a), deck + h, z + r * Math.sin(a)];
    };
    for (let i = 0; i < 20; i++) {
      const j = i + 1;
      m.chrome.quad(p(i, .636, .101), p(j, .636, .101), p(j, .67, .08), p(i, .67, .08));
      m.zinc.quad(p(i, .67, .08), p(j, .67, .08), p(j, .67, .048), p(i, .67, .048));
      m.chrome.quad(p(i, .67, .048), p(j, .67, .048), p(j, .66, .035), p(i, .66, .035));
    }
  }
}

export const sevenEdge: ShanghaiSite = {
  key: 'huishanSevenArcade',
  ways: [],
  build(lots, material, font) {
    const k = twins(lots, material, font);
    arcade(k);
    // Stay inside the B13B court. The separate 3.30 m quay is beyond it.
    bed(k, 34.67, -36.84, 1.29, .028);
    bed(k, 34.48, -31.3, .956, .028);
    bed(k, 34.35, -26.5, .956, .028);
    bed(k, 33.76, -20.54, 1.851, .222);
    const group = k.finishBlock();
    group.name = 'Huishan No. 7 east arcade and planted edge';
    return group;
  },
};
