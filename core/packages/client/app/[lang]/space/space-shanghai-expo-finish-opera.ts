import { Box2, CylinderGeometry, type Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, front, length, onFace, panel, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { operaSite, type Opera } from './space-shanghai-shanghai-grand-opera-kit';

// Completed glazed lobby and the framed, laminated curtain-wall system:
// https://www.snohetta.com/projects/shanghai-grand-opera-house
// https://sghexport.shobserver.com/html/baijiahao/2024/03/04/1267215.html
// The original entrance decals sit 13 mm off the glass. Wrap the edges,
// including the counter of the 6, without a second cap on either surface.
function returns({ m, quad }: Opera, frame: Face, font: Font, digit: string) {
  const paths = font.generateShapes(digit, 1).flatMap(s => [s, ...s.holes]);
  const rings = paths.map(path => {
    const points = path.getPoints(3);
    if (points[0].distanceTo(points[points.length - 1]) < 1e-6) points.pop();
    return points.filter((p, i) => {
      const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
      return Math.abs((p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x)) > 1e-7;
    });
  });
  const { min, max } = new Box2().setFromPoints(rings.flat());
  const at = (p: Vector2, d: number) => frame(
    ((p.x - min.x) / (max.x - min.x) - .5) * 1.06,
    ((p.y - min.y) / (max.y - min.y) - .5) * 1.28 + 4.18, d,
  );
  for (const ring of rings) ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    quad(m.seam, at(a, 0), at(a, .013), at(b, .013), at(b, 0));
  });
}

function gate(k: Opera, font: Font, digit: string, p: Point, q: Point, n: number) {
  const { g, m } = k;
  const a = between(p, q, 3 / n), b = between(p, q, 4 / n);
  const frame = front(a, b), w = length(a, b);
  returns(k, frame, font, digit);

  // Fit the channel to the 10 mm gap between the entrance light and its
  // header. Bead and hinge covers are sized from the existing 109 mm jamb.
  // The 680 mm fins at Gate 3 already conceal both jamb faces.
  const concealed = digit === '3';
  panel(g, frame, [w - (concealed ? .70 : .35), .022, .042], [0, 3.218, .137], m.seam);
  if (concealed) return;
  for (const sign of [-1, 1]) {
    const u = sign * (w / 2 - .226);
    panel(g, frame, [.022, 3.2, .029], [u + sign * .041, 1.61, .151], m.silver);
    for (const h of [.24, 2.91]) {
      panel(g, frame, [.075, .315, .035], [u - sign * .012, h, .155], m.champagne);
      for (const y of [h - .108, h + .108]) {
        const cap = new CylinderGeometry(.009, .012, .008, 8);
        onFace(g, frame, cap.rotateX(Math.PI / 2).translate(u - sign * .012, y, .175), m.silver);
      }
    }
  }
}

export const expoFinishOpera: ShanghaiSite = {
  key: 'shanghaiGrandOperaGateFrames',
  ways: [],
  requires: [1316877742],
  build(lots, material, font) {
    const k = operaSite(lots, material);
    k.g.group.name = 'Shanghai Grand Opera numbered entrances';
    k.m.seam.name = 'Opera gate lettering edges and light channels';
    k.m.silver.name = 'Opera gate beads and fittings';
    k.m.champagne.name = 'Opera gate hinge covers';
    // Same west[6] and service[12] chords and bay counts as entrance().
    gate(k, font, '6', [-93, 61.1], [-83, 48.2], 6);
    gate(k, font, '3', [112.1, 24], [103, 51], 8);
    return k.group();
  },
};
