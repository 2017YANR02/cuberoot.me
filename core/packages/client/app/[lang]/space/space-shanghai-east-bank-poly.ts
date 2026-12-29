import { CylinderGeometry, LatheGeometry, Mesh, Vector2, type Material } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { lobby, origin } from './space-shanghai-poly-pudong-towers-kit';

// Poly Plaza E, 18 Dongfang Road. The entrance photo shows two glazed
// revolving doors below a transparent canopy on dark beams.
// https://www.gmp.de/en/projects/528/poly-plaza
// https://www.chaobanwang.com/index/circle/detail/nav_id/1/id/1645.html
// Profiles, fixings, seal spacing and lamp lengths are estimates. The glazing,
// primary steelwork, door leaves and stair are all in polyPodium. Local metres.
export const polyFacade: ShanghaiSite = {
  key: 'polyFacade',
  ways: [],
  requires: ['relation/12899002'],
  build(lots, material) {
    const { g, finish, group } = block('Poly Plaza E entrance fittings', origin, lots, material);
    const alloy = finish('Satin steel', 0xb8c1c1, .66, .26, .12);
    const bronze = finish('Champagne caps', 0x9c8980, .56, .32, .10);
    const dark = finish('Gaskets and channels', 0x23262a, .34, .42, .065);
    const lamp = finish('Warm diffusers', 0xffebce, .07, .32, 1.18);

    const south = 60.61, roof = lobby + 4.09, bay = 14.8 / 7;
    const trim = (mat: Material, x: number, h: number, d: number, w: number, height: number, depth: number) =>
      g.box([w,height,depth], [x,roof+h,south+d], mat);
    for (let i = 0; i <= 7; i++) {
      const x = 10.6 + i * bay;
      // Caps engage the top flange. Each bottom channel stops inside the
      // existing bronze soffit, with a break between the two light bars.
      trim(bronze, x, .031, 2.26, .103, .039, 4.23);
      trim(dark, x, -.296, 2.28, .126, .042, 4.16);
      for (const d of [1.28,3.28]) trim(lamp, x, -.322, d, .074, .019, 1.86);
      for (const d of [.32,1.49,2.97,4.21]) {
        trim(alloy, x, .055, d, .158, .026, .116);
        g.add(new CylinderGeometry(.026,.026,.022,6), dark, [x,roof+.075,south+d]);
      }
      if (i === 7) continue;
      const centre = x + bay / 2;
      // Two glazing joints in each bay. Leave the middle of each pane open.
      for (const d of [1.49,2.97]) {
        trim(dark, centre, -.009, d, bay-.143, .039, .046);
        trim(alloy, centre, -.038, d, bay-.146, .025, .064);
      }
      // Folded flashing returns underneath the fascia between projecting ribs.
      trim(bronze, centre, -.052, 4.58, bay-.024, .083, .041);
      trim(alloy, centre, -.146, 4.516, bay-.189, .027, .169);
    }

    // The original 28-sided drums have a radius of 1.765 m. A rolled cap
    // and a dark lower gasket wrap the stationary heads above the door sweep.
    for (const x of [14.94,21.06]) {
      const lip = (mat: Material, section: [number,number][]) => {
        const profile = section.map(([r,h]) => new Vector2(r,h));
        g.add(new LatheGeometry(profile,28), mat, [x,lobby,south]);
      };
      lip(dark, [[1.712,2.893],[1.778,2.893],[1.778,2.926],[1.75,2.926]]);
      lip(alloy, [[1.752,3.012],[1.79,3.012],[1.79,3.054],[1.768,3.068],[1.72,3.068],[1.72,3.041]]);
      const face = south + 1.765;
      g.box([.348,.116,.085], [x,lobby+2.974,face+.029], dark);
      g.box([.258,.033,.019], [x,lobby+2.96,face+.074], alloy);
    }

    // Same bearing as Poly Plaza E. The detail worker transports vertex
    // buffers, so bake the rotation into each material batch as polyKit does.
    const result = group();
    const heading = Math.atan2(5.5,43.1);
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.geometry.rotateY(heading);
    return result;
  },
};
