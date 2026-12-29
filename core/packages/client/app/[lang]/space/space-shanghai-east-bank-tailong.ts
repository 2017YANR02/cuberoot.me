import * as THREE from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { axis, sides, tailongKit } from './space-shanghai-pudong-tailong-kit';

// Poly One56, Lane 868 Puming Road (https://www.polywuye.com/Product/serviceinfo/1/250).
// Use the five existing column and tie axes in pudong-tailong-arrival. Hardware
// dimensions are estimates from the 313 mm beam and 59 mm rod, not shop drawings.
export const tailongFacade: ShanghaiSite = {
  key: 'pudongTailongCanopyJoints',
  ways: [],
  requires: ['relation/19600212'],
  build(lots, material, font) {
    const { g, m, box, drum, group } = tailongKit(lots, material, font);
    const { silver, ink } = m;
    silver.material.name = 'Tailong canopy stainless fittings';
    ink.material.name = 'Tailong canopy webs and pins';

    for (let i = -2; i <= 2; i++) {
      const z = axis + i * 7.08;
      // Seat the root of each main beam against the column. The shoe stops
      // before the first row of recessed downlights at x = 30.332.
      box(silver, 29.176, 5.121, z, .122, .485, .323);
      box(silver, 29.637, 5.296, z, 1.062, .064, .236);
      const web = new THREE.Shape();
      web.moveTo(29.18, 4.955);
      web.lineTo(30.104, 5.237);
      web.lineTo(30.104, 5.29);
      web.lineTo(29.18, 5.29);
      g.add(new THREE.ExtrudeGeometry(web, { depth: .088, bevelEnabled: false }),
        ink.material, [0, 0, z - .044]);
      silver.strut([29.206, 4.963, z], [30.127, 5.244, z], .193, 4, .047);

      // Bridge the 18.5 mm gap between the rod end and the glazing bar.
      // The fork straddles the existing tongue, with a transverse hinge pin.
      box(silver, 35.33, 5.713, z, .393, .062, .278);
      for (const s of sides) {
        box(silver, 35.33, 5.828, z + s * .082, .179, .212, .039);
      }
      g.add(new THREE.CylinderGeometry(.061, .061, .257, 10).rotateX(Math.PI / 2),
        ink.material, [35.33, 5.844, z]);
      // Wrap the underside of the beam, clear of the amber edge strip.
      box(ink, 35.34, 5.299, z, .534, .054, .227);
      box(silver, 35.398, 5.251, z, .667, .061, .258);
      box(silver, 35.706, 5.329, z, .041, .147, .247);
      for (const x of [35.169, 35.514]) drum(ink, x, 5.208, z, .043, .04, .043, 6);
    }
    const result = group();
    result.name = 'Tailong Bank entrance canopy joints';
    return result;
  },
};
