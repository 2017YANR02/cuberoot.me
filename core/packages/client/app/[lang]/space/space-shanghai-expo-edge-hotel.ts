import * as THREE from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { fittings } from './space-shanghai-qiantan-waldorf-fitout';
import { both, door, frame, grade, pi, waldorfSite } from './space-shanghai-qiantan-waldorf-kit';

// Hilton SHAQTWA entrance night photograph (25367866). Complete the four
// clipped shrubs under the two awnings, keeping portal()'s bronze pots and
// crown volumes. Leaf spread is estimated from the existing planter rims.
export const expoEdgeHotel: ShanghaiSite = {
  key: 'expoEdgeHotel',
  ways: [],
  requires: [1064509399],
  build(lots, material, font) {
    const site = waldorfSite(lots, material, font);
    const { g, m } = site;
    g.group.name += ' Entrance topiary';
    m.leaves.name = g.group.name + ' Mature leaves';
    m.lime.name = g.group.name + ' Young tips';
    const front = frame(site.north, door, grade, 16.2, pi);
    const { solid } = fittings(site, front);
    const axis = new THREE.Vector3(0, 1, 0);

    function trim(x: number, z: number, scale: number, count: number) {
      // Stay inside the ten-sided, six-ring crown at the root of every
      // shoot. Only the outer tips break the silhouette above the pot.
      const centre = new THREE.Vector3(x, .972 * scale, z);
      const size = new THREE.Vector3(.36, .654, .36).multiplyScalar(scale);
      for (let i = 0; i < count; i++) {
        const h = -.59 + 1.59 * (i + .5) / count;
        const r = Math.sqrt(1 - h * h);
        const a = i * pi * (3 - Math.sqrt(5)) + x;
        const radial = new THREE.Vector3(r * Math.cos(a), h, r * Math.sin(a));
        const offset = radial.clone().multiply(size);
        const root = centre.clone().addScaledVector(offset, .886);
        // The upper shoots are clipped more closely than the side sprays.
        const reach = 1.065 - .048 * Math.max(h, 0) + .031 * Math.sin(1.13 * i + x);
        const tip = centre.clone().addScaledVector(offset, reach);
        const twist = .043 * scale * Math.cos(i * 2.23);
        tip.x -= twist * Math.sin(a);
        tip.z += twist * Math.cos(a);
        tip.y += .022 * scale * r;
        const span = tip.clone().sub(root);
        const leaf = new THREE.OctahedronGeometry(1)
          .scale(.042 * scale, span.length() / 2, .016 * scale)
          .rotateY(a + .67 * Math.sin(i))
          .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(axis, span.normalize()));
        const colour = Math.sin(2.89 * i + x) + .29 * h > .89 ? m.lime : m.leaves;
        solid(colour, root.lerp(tip, .5).toArray(), leaf);
      }
    }

    for (const side of both) {
      trim(side * 3.826, 1.064, 1.43, 364);
      trim(side * 4.884, .872, .92, 218);
    }
    return site.group();
  },
};
