import { BoxGeometry, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { studio, type Studio } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { block } from './space-shanghai-block';
import { suitePlan } from './space-shanghai-jinmao-suite-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Shanghai Rambler's "Bedside table with telephone" places the phone beside
// the lighting panel. The handset, cord and 186 x 212 mm footprint are
// estimates fitted to the existing window-side drawer in the modelled suite.
// https://shanghairambler.com/sleeping-inside-jin-mao-tower-grand-hyatt-shanghai-review/
function telephone(k: Studio) {
  const { m, box, add } = k;
  const slope = .135;
  const panel = (material: typeof m.ink, x: number, h: number, z: number,
    w: number, thickness: number, d: number, edge = 0) => {
    const geo = edge ? new RoundedBoxGeometry(w, thickness, d, 1, edge) : new BoxGeometry(w, thickness, d);
    add(material, geo.translate(x, h, z).rotateX(slope), 0, .044, 0);
  };
  // The base follows the rake of the keypad and sits flat on the veneer.
  box(m.ink, 0, .006, 0, .168, .012, .19, .004);
  const base = new BoxGeometry(.18, .031, .204);
  const vertices = base.attributes.position;
  for (let i = 0; i < vertices.count; ++i) {
    vertices.setY(i, vertices.getY(i) < 0 ? .009 : .04 - vertices.getZ(i) * Math.tan(slope));
  }
  base.computeVertexNormals();
  add(m.piano, base);
  panel(m.smoke, 0, 0, 0, .186, .013, .212, .005);
  panel(m.ink, .034, .007, .004, .108, .004, .187);
  // Service directory, speed dials and the separate twelve-key pad.
  panel(m.satin, .034, .009, -.059, .098, .002, .051);
  for (const x of [.009, .057]) {
    for (let i = 0; i < 4; ++i) panel(m.smoke, x, .01, -.075 + i * .011, .032, .001, .002);
  }
  const digits = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
  const segments = [[0, -4], [2.5, -2], [2.5, 2], [0, 4], [-2.5, 2], [-2.5, -2], [0, 0]];
  for (let i = 0; i < 4; ++i) {
    panel(m.silver, -.002 + .024 * i, .011, -.021, .018, .006, .012);
    for (let j = 0; j < 3; ++j) {
      const x = .009 + j * .025, z = .006 + i * .023;
      panel(m.smoke, x, .012, z, .021, .009, .017, .003);
      const symbol = '123456789*0#'[i * 3 + j];
      if (symbol === '*') {
        for (let a = 0; a < 3; ++a) {
          const stroke = new BoxGeometry(.0011, .0008, .009).rotateY(a * Math.PI / 3);
          add(m.satin, stroke.translate(x, .0168, z).rotateX(slope), 0, .044, 0);
        }
      } else if (symbol === '#') {
        for (const d of [-.002, .002]) {
          panel(m.satin, x + d, .0168, z, .001, .0008, .009);
          panel(m.satin, x, .0168, z + d, .008, .0008, .001);
        }
      } else {
        for (const letter of digits[Number(symbol)]) {
          const [dx, dz] = segments[letter.charCodeAt(0) - 97];
          panel(m.satin, x + dx / 1000, .0168, z + dz / 1000, dx ? .001 : .005, .0008, dx ? .0039 : .001);
        }
      }
    }
  }
  // Two cradles under the receivers leave a clear finger gap below the grip.
  for (const sign of [-1, 1]) {
    panel(m.ink, -.058, .011, sign * .074, .059, .013, .05, .005);
    panel(m.piano, -.058, .034, sign * .074, .056, .038, .053, .016);
  }
  const grip = new CatmullRomCurve3([-.078, -.064, -.044, 0, .044, .064, .078]
    .map(z => new Vector3(0, .055 - .017 * (z / .078) ** 4, z)));
  const handle = new TubeGeometry(grip, 18, .012, 12).scale(1.78, 1, 1);
  add(m.piano, handle.rotateX(slope), -.058, .044, 0);
  // The handset lead curls back across the unused front lip of the drawer.
  const cable: Vec3[] = [[-.058, .061, .103], [-.058, .051, .125], [-.058, .017, .144]];
  for (let i = 0; i <= 144; ++i) {
    const a = i * Math.PI / 4;
    cable.push([-.052 + .112 * i / 144, .0068 + .005 * Math.cos(a), .157 + .005 * Math.sin(a)]);
  }
  cable.push([.068, .014, .142], [.067, .017, .1]);
  k.tube(m.ink, cable, .0018, 216);
}

export const jinmaoRoomDetail: ShanghaiSite = {
  key: 'jinmaoRoomDetail', ways: [], requires: [376075961],
  build(lots, material) {
    const { origin: [x, y, z], angle, c, s } = suitePlan();
    const site = block('Jin Mao bedside telephone', [x, z], lots, material);
    site.g.group.position.y = y;
    const k = studio(site);
    // Follow bedroom() and bedside() in the suite. The maple top is 27 mm.
    k.place(0, 0, 0, angle, () => {
      k.place(7.003 - .01, .58 + .027 / 2, 2.776 - 1.382, Math.PI / 2, () => {
        k.place(.044, 0, .222, 0, () => telephone(k));
      });
    });
    const group = site.group();
    // Match the bedside bounce in the original room.
    bakeInterior(group, [{ x: 6.682 * c - 1.129 * s, y: 1.831, z: 6.682 * s + 1.129 * c, power: .407 }]);
    return group;
  },
};
