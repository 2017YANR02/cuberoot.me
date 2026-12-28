import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wordmark } from './space-shanghai-block';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade } from './space-xuhui-elements';
import { plot, type Plot } from './space-xuhui-plot';
import { right } from './space-xuhui-survey';
import { axis, gallery, gate } from './space-xuhui-theatre-arcade';

// Gate Four owns the bridge to No. 2. Stay on its two green stone faces,
// clear of the walking surface and the existing strip lights underneath.
const x = 41.837, north = 56.288, south = 67.978, halfWidth = 4.32 / 2;
const mid = (north + south) / 2, length = south - north;

// THLA, Elevated Walk, https://architizer.com/projects/the-gate-m-west-bund-dream-center/
// Letter sizes and folded trim estimated against the 666 mm stone fascia.
// The reverse face reads from the river, so south is on the viewer's left.
function bridgeFace(p: Plot, font: Font, side: 1 | -1) {
  const yaw = axis + side * right;
  const f = facade(p, ...gate(x - side * halfWidth, mid), yaw);
  const y = gallery - .417;
  const ink = p.finishMaterial('light');
  // The small lettering only needs one segment per quadratic font curve.
  const label = (text: string, u: number, h: number, w: number, height: number) =>
    wordmark(p.g, (a, b, c = 0) => p.point(...f.at(a, b, c)), font, text,
      [u, h, -.004], w, height, ink, { depth: .042, weight: 0, curveSegments: height > .2 ? 2 : 1 });
  for (const direction of [-1, 1]) {
    const u = direction * 1.475;
    const number = direction * side < 0 ? '2' : '4';
    label(number, u - .225, y, .371, .444);
    label('NO', u + .202, y + .113, .326, .149);
    label(signs.gateMTowers, u + .202, y - .092, .399, .168);

    // One continuous perimeter keeps the arrowhead flush with the shaft.
    const profile = [[0, -.035], [.516, -.035], [.414, -.137], [.463, -.186],
      [.649, 0], [.463, .186], [.414, .137], [.516, .035], [0, .035]];
    const shape = new THREE.Shape(profile.map(([a, b]) => new THREE.Vector2(direction * a, b)));
    const arrow = new THREE.ExtrudeGeometry(shape, { depth: .042, bevelEnabled: false });
    p.g.add(arrow.rotateY(-yaw), ink, p.point(...f.at(direction * .183, y, -.004)));
  }

  f.box('zinc', 0, gallery - .711, -.024, length - .072, .032, .083);
  f.box('liner', 0, gallery - .742, -.052, length - .109, .038, .094);
  // The existing screenRail insets both ends and spaces its uprights
  // between the end panes. Fit the outside clips to those exact centres.
  const rail = length - 2 * .083, count = Math.ceil(rail / 1.568);
  for (let i = 0; i <= count; i++) {
    const u = rail * ((i + .054) / (count + .108) - .5);
    for (const level of [.194, 1.018]) {
      f.box('zinc', u, gallery + level, -.054, .118, .067, .046);
      f.box('liner', u, gallery + level, -.029, .032, .033, .011);
    }
  }
}

export const westDreamCraft: ShanghaiSite = {
  key: 'westDreamBridgeSigns',
  ways: [],
  requires: [863990745, 863990756],
  build(lots, material, font, roads) {
    return plot('Gate M skybridge signs 2 and 4', gate(x, mid), p => {
      bridgeFace(p, font, 1);
      bridgeFace(p, font, -1);
    })(lots, material, font, roads);
  },
};
