import { ConeGeometry, LatheGeometry, RingGeometry, Vector2 } from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { bankKit, east, pair, shift, type BankKit } from './space-bund-bank-china-kit';
import { ruyi } from './space-bund-bank-china-ornament';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 23. The restoration architect's account and oblique photograph show
// the stepped copper gates and the carving on the underside of the lintel.
// https://www.shobserver.com/sgh/detail?id=1721080
// Fit the curls to the existing grille spacing. The profiles and projections
// are photographic estimates, in metres in bankEntrance's local frame.
const landing = 9 * .144, leafHeight = 3.154;
const head = landing + leafHeight;

// Inward curls in the narrow space between each pair of bars. The larger
// outward scrolls on the original leaves stay uncovered. Both faces of
// these little castings can be seen on the way through the open gates.
const tendril: Plan = [
  [.153,.022], [.32,.116], [.77,.174], [1,.222], [.99,.277],
  [.69,.312], [.34,.304], [.13,.275], [.16,.239], [.4,.22],
  [.6,.238], [.53,.256], [.39,.255], [.41,.277], [.65,.285],
  [.82,.258], [.79,.221], [.62,.194], [.1,.129], [.009,.028],
];

function grille(k: BankKit, f: Face, width: number, count: number) {
  const pitch = (width - .211) / count;
  const waist = landing + leafHeight * .502;
  for (let i = 0; i < count; ++i) {
    const x = (i + .5 - count / 2) * pitch;
    for (const s of pair) for (const t of pair) {
      const line: Plan = tendril.map(([u,v]) => [x + s * pitch * .163 * u, waist + t * v]);
      k.cutout(f, line, -.019 + s * .002, .047, k.m.bronze);
    }
  }
  for (const y of [landing + .143, head - .143])
    k.box(f, 0, y, .085, width - .19, .022, .027, k.m.bronze);
}

function finial(k: BankKit, f: Face, u: number, y: number, depth: number) {
  const profile: Plan = [
    [.038,-.016], [.061,.004], [.06,.024], [.041,.029], [.047,.047],
    [.056,.068], [.049,.096], [.027,.116],
  ];
  const bud = new LatheGeometry(profile.map(([r,h]) => new Vector2(r,h)), 10);
  k.g.add(bud, k.m.bronze, f(u,y,depth));
  // A cone makes one triangle per sector at the pole. A zero-radius
  // lathe ring would leave a collapsed triangle in every exported quad.
  k.g.add(new ConeGeometry(.027, .013, 10, 1, true), k.m.bronze, f(u,y+.1225,depth));
}

// The short fixed leaves have their own two rises. The longer crest
// already turns with the main gate and needs only its terminal post.
function gate(k: BankKit, side: number) {
  const swung = localFace(side * 2.5345, -1.43, side * Math.PI / 2);
  grille(k, shift(swung, -side * 1.2655, 0, 0), 2.531, 4);
  const post = -side * .046;
  k.box(swung, post, 4.732, .064, .083, .708, .101, k.m.bronze, true);
  finial(k, swung, post, 5.077, .064);

  const fixed = localFace(side * 4.098, -1.707, 0);
  grille(k, fixed, 1.269, 2);
  const crest: Plan = [
    [-.602,-.014], [-.602,.064], [-.29,.064], [-.189,.169],
    [.166,.169], [.279,.302], [.579,.302], [.579,.236],
    [.326,.236], [.211,.103], [-.15,.103], [-.264,-.014],
  ];
  k.cutout(fixed, crest.map(([x,y]) => [-side * x, head + y]), -.042, .104, k.m.bronze);
  k.box(fixed, -side * .585, head + .137, 0, .089, .348, .126, k.m.bronze, true);
  finial(k, fixed, -side * .585, head + .304, 0);
  for (const [u,r] of [[.025,.077], [.416,.14]]) {
    k.ring(fixed, -side * u, head + r - .008, .068, r, .033, .119, k.m.bronze, 12);
    // The original stone ring helper omits its buried face. Here it
    // looks back into the portico and is visible from the landing.
    k.g.add(new RingGeometry(r-.033, r, 12).rotateY(Math.PI), k.m.bronze,
      fixed(-side * u, head + r - .008, -.051));
  }
}

// Between the front arris and the first transverse beam. Turn the stone
// motif of the jambs onto the soffit, leaving the two column heads clear.
function soffit(k: BankKit, x: number, span: number) {
  const face: Face = (u,v,d = 0) => east(x + u, 8.369 - d, -.757 + v);
  for (const s of pair) {
    k.box(face, 0, s * .287, .006, span, .032, .034, k.m.carving);
    k.box(face, s * (span / 2 - .016), 0, .006, .032, .542, .034, k.m.carving);
  }
  for (const offset of x === 0 ? [-1.72, 0, 1.72] : [0]) {
    // The centre ring in ruyi starts 4 mm forward of its reference
    // plane. Seat it 2 mm into this soffit, which has no raised panel.
    const carving: Face = (u,v,d = 0) => face(offset + v * 1.16, -u * .78, d - .006);
    ruyi(k, carving, 0, 0, 0);
  }
}

export const bankOfChinaCraft: ShanghaiSite = {
  key: 'bankOfChinaCraft', ways: [], requires: [177995050, 177995048, 177998983],
  build(lots, material, font) {
    const k = bankKit(lots, material, font);
    for (const side of pair) {
      gate(k, side);
      soffit(k, side * 4.092, 1.204);
    }
    soffit(k, 0, 4.986);
    const group = k.bake(new Set());
    const host = group.name;
    group.name = host + ' copper gates and carved soffit';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
