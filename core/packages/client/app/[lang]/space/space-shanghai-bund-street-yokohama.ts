import { ExtrudeGeometry, Vector3 } from 'three';
import { onFace, type Plan } from './space-shanghai-block';
import { axisPitch, bankKit, directions, elevation, type Kit } from './space-bund-yokohama-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Street level, No. 24. ScareCriterion12's front view of 9 March 2025:
// https://commons.wikimedia.org/wiki/File:上海横滨正金银行旧址2025.3.jpg
// Sizes estimated from the existing gate spacing and the two globe lamps.
function southPlaques(k: Kit) {
  const { m, box, rim } = k;
  const x = -7.423;
  // The dark square already in doorPlates is the old number plate. Keep
  // the opposite brass number and the bank's exchange signs untouched.
  rim(x, 2.783, .451, .209, .201, .011, .009, m.edge);
  const digits = new ExtrudeGeometry(k.font.generateShapes('24', 1),
    { depth: .006, bevelEnabled: false, curveSegments: 2 });
  digits.computeBoundingBox();
  const size = digits.boundingBox!.getSize(new Vector3());
  digits.center().scale(.147 / size.x, .105 / size.y, 1).translate(x, 2.789, .454);
  onFace(k.g, k.face, digits, m.edge);

  // Small satin direction plate below the branch plaque. Only the arrow
  // is legible. Suggest the three worn marks without inventing a caption.
  box(x, 1.392, .422, .373, .268, .045, m.edge);
  box(x, 1.392, .444, .359, .254, .004, m.white);
  box(x, 1.385, .447, .351, .006, .004, m.edge);
  for (const [dx,w,h] of [[-.107,.056,.032], [0,.039,.039], [.106,.056,.024]]) {
    box(x + dx, 1.443, .447, w, h, .004, m.edge);
    box(x + dx, 1.409, .447, .078, .006, .004, m.iron);
  }
  k.carve([[x-.084,1.331], [x-.039,1.366], [x-.039,1.338], [x+.076,1.338],
    [x+.076,1.324], [x-.039,1.324], [x-.039,1.296]], .445, .006, m.iron);
}

// The curved leaf springs sit between the six straight ribs of each
// existing cast lamp cup. Work in a radial plane through the lamp axis.
function lampCasting(k: Kit, x: number) {
  const { m, lathe } = k;
  const z = .656;
  const leaf: Plan = [
    [.082,3.004], [.119,3.026], [.165,3.097], [.189,3.185], [.194,3.268],
    [.176,3.365], [.177,3.415], [.199,3.446], [.239,3.465], [.25,3.493],
    [.236,3.531], [.202,3.55], [.162,3.531], [.187,3.507], [.211,3.513],
    [.22,3.49], [.182,3.476], [.148,3.444], [.139,3.391], [.154,3.263],
    [.151,3.196], [.127,3.114], [.089,3.066],
  ];
  for (let i = 0; i < 6; ++i) {
    const a = Math.PI * (i + .5) / 3, c = Math.cos(a), s = Math.sin(a);
    const radial = elevation(k.g, (r,y,d = 0) => k.face(x + c*r - s*d, y, z + s*r + c*d));
    radial.carve(leaf, -.031, .062, m.iron);
    radial.bar([.064,1.836,0], [.094,2.94,0], .012, m.alloy);
  }
  lathe(x, z, [[.295,3.64],[.328,3.671],[.327,3.686],[.31,3.694]], m.alloy, 16);
  lathe(x, z, [[.145,4.026],[.17,4.033],[.169,4.046],[.146,4.052]], m.alloy, 14);
}

function gateCastings(k: Kit, x: number) {
  const { box, carve, m } = k;
  // Horizontal ribs are grouped between the three original hinge straps
  // on each fixed jamb. None move into the open central passage.
  for (const s of directions) {
    const jamb = x + s * 1.355;
    for (const y of [.477, .995, 1.513, 2.357, 2.918, 3.858, 4.361, 5.268]) {
      for (let i = -2; i <= 2; ++i)
        box(jamb, y + i * .044, .168, .129, .023, .026, m.edge);
    }
    const end = x + s * 1.373;
    box(end, 5.901, .162, .126, .075, .041, m.edge);
    box(end, 6.049, .16, .118, .033, .037, m.alloy);
    // Feathered returns under the crest, between the scroll and spring.
    const feather: Plan = [
      [.449,5.958],[.531,5.946],[.724,5.88],[.914,5.841],[.848,5.825],
      [.74,5.837],[.647,5.868],[.666,5.834],[.604,5.849],[.535,5.892],
      [.527,5.856],[.487,5.873],[.46,5.909],
    ];
    carve(feather.map(([u,v]) => [x + s*u,v]), .123, .052, m.alloy);
  }
  for (const y of [5.927, 6.03, 6.085])
    box(x, y, y > 6.04 ? .189 : .236, .24, .032, .045, m.edge);
}

export const yokohamaStreet: ShanghaiSite = {
  key: 'yokohamaStreet', ways: [], requires: [177993356],
  build(lots, material, font) {
    const k = bankKit(lots, material, font);
    southPlaques(k);
    for (const side of directions) lampCasting(k, side * axisPitch / 2);
    for (const i of [-1, 0, 1]) gateCastings(k, i * axisPitch);
    const group = k.group();
    const host = group.name;
    group.name = host + ' gate castings, lamp cups and south plaques';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
