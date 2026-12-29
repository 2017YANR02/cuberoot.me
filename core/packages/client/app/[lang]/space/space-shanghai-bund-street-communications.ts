import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, onFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 14, Shanghai Federation of Trade Unions. Shanghai Observer 454052
// documents the revolving door and terrazzo. The jambs and address plate
// follow the May 2025 opening photographs (The Paper 30797360). Hardware
// sizes and the warm response of the four existing floor lights are estimates.
export const communicationsStreet: ShanghaiSite = {
  key: 'communicationsStreet', ways: [], requires: [178405872],
  build(lots, material) {
    const id = 178405872;
    const { points } = lots.get('way/' + id)!;
    const a = points[5], b = points[6];
    const { g, outline, finish, group } = block('Bund 14 entrance fittings',
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], lots, material);
    g.group.position.y = -.44;
    const plan = outline(id);
    const f = front(plan[6], plan[5]);
    const dark = heritageFinish(finish('dark bronze', 0x342d26, .38, .44, .051), 'bronze');
    const brass = heritageFinish(finish('door rails', 0x976f40, .53, .35, .165), 'bronze');
    const edge = heritageFinish(finish('polished rims', 0xdab580, .61, .29, .253), 'bronze');
    const lamp = finish('recessed lenses', 0xf9d7a1, .078, .27, 1.15);
    const box = (face: Face, x: number, y: number, out: number,
      w: number, h: number, d: number, m: THREE.Material) => panel(g, face, [w, h, d], [x, y, out], m);

    // Match vestibule()'s quarter turn. The separate marble hall already
    // supplies the exposed stile and two south hinge barrels in stair.doors().
    const south: Face = (u, y, d = 0) => f(-.985 - (d + 1.137), y, -1.137 + (u + .985));
    for (const s of [-1, 1]) {
      const leaf = s < 0 ? south : f;
      for (const y of [.383, 2.258]) {
        box(leaf, s * 1.374, y, -1.117, .819, .029, .051, brass);
      }
      // Return the existing pull to the glass with two short cast feet.
      for (const y of [.959, 1.291]) {
        const foot = new THREE.CylinderGeometry(.017, .028, .105, 10).rotateX(Math.PI / 2);
        onFace(g, leaf, foot.translate(s * 1.693, y, -1.089), brass);
        box(leaf, s * 1.693, y, -.951, .039, .032, .009, edge);
      }
      // The hall's hinge heights are measured to the bottom of a 118 mm barrel.
      for (const y of [.177, 1.123, 2.069]) {
        const axis = s < 0 ? f(-1.014, y + .059, -1.165) : f(.981, y + .059, -1.106);
        if (s > 0 || y === 1.123) {
          g.add(new THREE.CylinderGeometry(.031, .031, .118, 10), brass, axis);
        }
        g.add(new THREE.CylinderGeometry(.034, .034, .019, 10), edge, axis);
      }
      // Four folded reveals around each red box, with a separate lid hinge.
      // The enamel and the two small front plates belong to the host building.
      const x = s * 2.034;
      for (const t of [-1, 1]) {
        box(f, x + t * .092, .291, .562, .005, .434, .005, dark);
        box(f, x, .291 + t * .217, .563, .188, .005, .006, dark);
      }
      box(f, x, .537, .572, .087, .017, .028, brass);
    }

    // A narrow rolled edge around the existing No. 14 plate. Keep the
    // raised numerals and the smaller street name clear of the fastenings.
    for (const s of [-1, 1]) {
      box(f, s * .153, 3.195, .323, .008, .221, .008, brass);
      box(f, 0, 3.195 + s * .107, .324, .302, .007, .008, brass);
      for (const y of [3.105, 3.285]) {
        const stud = new THREE.CylinderGeometry(.004, .007, .008, 8).rotateX(Math.PI / 2);
        onFace(g, f, stud.translate(s * .138, y, .325), edge);
      }
    }

    // The fixed glazing is a pair of arcs on the original 0.889 m radius.
    // Use the drum's fourteen facets for the rebates so their inner edges
    // follow the glass, including the exposed returns beside the landing.
    for (const side of [-1, 1]) {
      const start = side * Math.PI / 2 - .725;
      for (const y of [.109, 2.338]) {
        const band = new THREE.LatheGeometry([
          new THREE.Vector2(.884, -.035), new THREE.Vector2(.905, -.026),
          new THREE.Vector2(.905, .026), new THREE.Vector2(.884, .035),
        ], 14, start, 1.45);
        onFace(g, f, band.translate(0, y, -1.548), brass);
      }
      for (const angle of [start, start + 1.45]) {
        const jamb = new THREE.BoxGeometry(.036, 2.278, .048).translate(0, 1.222, .889).rotateY(angle);
        onFace(g, f, jamb.translate(0, 0, -1.548), brass);
      }
    }
    // The four wing tips stop at r = .859. Complete the bottom glazing
    // channels and hub sleeves inside that radius, leaving the drum untouched.
    for (let j = 0; j < 4; j++) {
      const angle = .466 + j * Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
      const wing: Face = (r, y, d = 0) => f(r * c - d * s, y, -1.548 + r * s + d * c);
      box(wing, .455, .375, 0, .785, .029, .058, brass);
      box(wing, .455, 2.245, 0, .782, .024, .057, brass);
      box(wing, .062, 1.312, 0, .029, 1.92, .045, dark);
    }
    for (const y of [.119, .354, 1.068, 2.279]) {
      g.add(new THREE.CylinderGeometry(.078, .078, .073, 16), edge, f(0, y, -1.548));
    }

    // Only the inset lens and its retaining ring are missing from each
    // steel mounting. Preserve the existing threshold and dark outer lip.
    for (const s of [-1, 1]) {
      for (const [u, d] of [[1.617, .563], [1.894, .744]]) {
        const x = u * s;
        const ring = new THREE.TorusGeometry(.063, .005, 5, 16).rotateX(Math.PI / 2);
        g.add(ring, edge, f(x, .052, d));
        for (let j = 0; j < 6; j++) {
          const angle = j * Math.PI / 3;
          const px = x + .034 * Math.cos(angle), pd = d + .034 * Math.sin(angle);
          g.add(new THREE.CylinderGeometry(.012, .016, .005, 8), lamp, f(px, .052, pd));
        }
      }
    }
    return group();
  },
};
