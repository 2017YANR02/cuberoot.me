import * as THREE from 'three';
import { wordmark } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { intercity, signs, twoPi, way, type IC } from './space-shanghai-west-intercity-kit';
import type { Vec3 } from './space-state';

// Intercity Hotel Shanghai Xuhui Binjiang West Bund, breakfast photo 11.
// https://intercity-xuhui-binjiang-international-media-port.shanghaicityhotels.com/data/Photos/OriginalPhoto/17016/1701646/1701646566/shanghai-intercity-hotel-shanghai-xuhui-binjiang-west-bund-photo-11.JPEG
// Estimate the oak trays against the 34.9 cm ledge on the window side
// of the existing breakfast island. The arrangement is illustrative.
const z = 10.107, base = 1.0545, board = base + .013;

function tray(k: IC, x: number, label: string) {
  const { box, m } = k;
  box(m.oak, x, base + .006, z, .452, .014, .273);
  for (const s of signs) {
    box(m.oak, x + s * .221, base + .028, z, .012, .041, .254);
    box(m.oak, x, base + .029, z + s * .131, .456, .045, .012);
  }
  // The chalk labels clip to the front of the brass rack behind the bread.
  box(m.black, x, 1.251, 9.937, .317, .092, .017);
  const letters = (ink: Members, text: string, y: number, d: number, w: number, h: number) =>
    wordmark(k.g, (a, b, c = 0) => [a, b, c], k.font, text, [x, y, d], w, h,
      ink.material, { depth: .002, weight: 0, curveSegments: 1 });
  letters(m.china, label, 1.251, 9.945, .276, .052);
  if (label === 'PRETZEL') letters(m.black, 'ORIGINALS', base + .028, z + .1365, .322, .032);
}

function pretzel(k: IC, crust: Members, x: number, d: number) {
  // Lift one arm over the other at the knot. The outer loops rest on the tray.
  const path = [[-.053,.024,0],[0,.035,0],[.053,.024,0],[.066,-.004,0],
    [.054,-.03,0],[.03,-.035,.007],[0,-.012,.022],[-.017,.003,.021],
    [-.018,.021,.019],[0,.032,.018],[.018,.021,.017],[.017,.003,.009],
    [0,-.012,0],[-.03,-.035,0],
    [-.054,-.03,0],[-.066,-.004,0]];
  const curve = new THREE.CatmullRomCurve3(path.map(([u,v,h]) =>
    new THREE.Vector3(x + u, board + .007 + h, d + v)), true);
  k.g.add(new THREE.TubeGeometry(curve, 48, .0085, 7, true), crust.material);
}

function croissant(gold: Members, crust: Members, x: number, d: number) {
  // A tapered crescent with raised overlapping turns of pastry.
  const at = (i: number, j: number): Vec3 => {
    const u = i / 9 - 1, angle = twoPi * j / 8;
    const r = (.008 + .025 * (1 - u * u)) * (i % 3 === 0 ? .82 : 1);
    return [x + u * .083, board + .006 + .023 * (1 - u * u) + r * Math.cos(angle),
      d + .042 * u * u - .017 + r * Math.sin(angle)];
  };
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 18; i++) {
      const layer = i % 3 === 0 ? crust : gold;
      layer.quad(at(i,j), at(i,j+1), at(i+1,j+1), at(i+1,j));
    }
    for (const s of signs) {
      const i = s > 0 ? 18 : 0;
      gold.triangle([x + s * .083, board + .006, d + .025], at(i,j), at(i,j+s));
    }
  }
}

export const westRoomsIntercity: ShanghaiSite = {
  key: 'westBundIntercityBreakfast',
  ways: [],
  requires: [way],
  build(lots, material, font) {
    const k = intercity(lots, material, font, 'Breakfast display');
    const bread = (name: string, color: number) => {
      const surface = material(color, .015, .71, .24);
      surface.name = name;
      return new Members(k.g, surface);
    };
    const crust = bread('Baked rye crust', 0x974321);
    const gold = bread('Golden pastry', 0xde9141);
    const center = -10.672, pitch = .494;
    tray(k, center - pitch, 'BAGUETTE');
    tray(k, center, 'PRETZEL');
    tray(k, center + pitch, 'CROISSANT');
    for (const s of signs) for (const t of signs) {
      pretzel(k, crust, center + s * .094, z + t * .057);
      croissant(gold, crust, center + pitch + s * .102, z + t * .056);
    }
    for (const i of [-1, 0, 1]) {
      const x = center - pitch, d = z + i * .079;
      k.ellipse(gold, x, board + .026, d, .193, .031, .034, 14);
      for (const j of [-1, 0, 1])
        k.ellipse(crust, x + j * .086, board + .055 - Math.abs(j) * .004, d,
          .026, .005, .007, 8, -.68);
    }
    gold.flush();
    crust.flush();
    return k.end();
  },
};
