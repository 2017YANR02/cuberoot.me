import { CylinderGeometry, IcosahedronGeometry, TorusGeometry, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canopy } from './space-bund-peninsula-finish';
import { either } from './space-bund-peninsula-kit';
import { block, localFace, panel, roundedPlan } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The arrival photograph shows metal grilles, a brass trolley and a silver
// case. The grille pitch follows the existing centre transom and the cart
// dimensions and parking position are estimates against the door piers.
// https://suitesandvillas.com/l/the-peninsula-suite-the-peninsula-shanghai/662666cd-eb87-4e30-a30c-f192fb7944f8
// https://www.hshgroup.com/en/our-businesses/hotels/the-peninsula-shanghai
function sideTransoms(g: CityGeometry, gold: Material) {
  for (const side of either) {
    const f = localFace(canopy.x + side * 4.515, canopy.z, 0);
    // The green fascia sits 0.867 m behind the facade. The two rows
    // finish below the stone reveal and above the existing bronze header.
    // Split the brasswork around the meeting stiles and inset both ends
    // to keep the outer chevrons visible past the deep bronze jambs.
    for (const leaf of either) {
      for (const y of [3.203, 3.514]) panel(g, f, [1.246, .023, .036], [leaf * .84, y, -.855], gold);
      for (let j = -1; j <= 1; j++) {
        const u = leaf * .84 + j * .415;
        panel(g, f, [.026, .312, .033], [u, 3.359, -.853], gold);
        for (const s of either) for (const y of [3.221, 3.356]) {
          g.beam(f(u + s * .009, y, -.857), f(u + s * .181, y + .132, -.857), .022, gold, .032);
        }
      }
    }
  }
}

function bellCart(g: CityGeometry, gold: Material, silver: Material, rubber: Material) {
  // Park beside the east post, outside the jamb of the right-hand doors.
  // All four castors sit on the raised landing of porteCochere.
  const floor = .176, angle = .153;
  const axis = localFace(canopy.x + 7.15, canopy.z + 3.062, angle);
  const f = (x: number, y: number, d = 0) => axis(x, floor + y, d);
  g.extrude({ points: roundedPlan(f, .536, .307, 8, 24) }, floor + .191, .072, gold);
  g.extrude({ points: roundedPlan(f, .514, .289, 8, 24) }, floor + .26, .025, rubber);

  for (const s of either) {
    const x = s * .461;
    const hoop = new TorusGeometry(.461, .019, 8, 16, Math.PI);
    g.add(hoop.rotateY(-angle), gold, f(0, 1.302, .228 * s));
    g.beam(f(x, 1.019, -.228), f(x, 1.019, .228), .032, gold, .032, true);
    g.beam(f(x, 1.019, -.138), f(x, 1.019, .138), .04, rubber, .04, true);
    for (const k of either) {
      const z = k * .228;
      g.beam(f(x, .256, z), f(x, 1.304, z), .038, gold, .038, true);
      g.add(new CylinderGeometry(.033, .041, .072, 8), gold, f(x, .312, z));
      const u = .401 * s;
      for (const [radius, length, mat] of [[.081, .048, rubber], [.043, .089, silver]] as const) {
        const wheel = new CylinderGeometry(radius, radius, length, 12).rotateX(Math.PI / 2);
        g.add(wheel.rotateY(-angle), mat, f(u, .081, z));
      }
      for (const fork of either) panel(g, f, [.059, .129, .013], [u, .136, z + fork * .033], gold);
    }
  }
  g.beam(f(0, 1.763, -.228), f(0, 1.763, .228), .042, gold, .042, true);
  g.add(new IcosahedronGeometry(.057, 1), gold, f(0, 1.821));
  g.beam(f(-.46, 1.3), f(.46, 1.3), .025, gold, .025, true);
  for (const s of either) g.beam(f(.46 * s, 1.3, -.228), f(.46 * s, 1.3, .228), .027, gold, .027, true);

  // Two rounded aluminium shells meet along a dark gasket. Leave the
  // carrying handle below the hanging rail, with room for the hangers.
  panel(g, f, [.453, .643, .047], [0, .657, 0], rubber);
  for (const s of either) {
    const shell = new RoundedBoxGeometry(.469, .666, .144, 2, .039);
    g.add(shell.rotateY(-angle), silver, f(0, .657, s * .081));
    for (let i = -4; i <= 4; i++) {
      g.beam(f(i * .043, .367, s * .153), f(i * .043, .947, s * .153), .012, silver, .012, true);
    }
    panel(g, f, [.024, .068, .043], [s * .092, 1.009, 0], silver);
    for (const k of either) {
      const caster = new CylinderGeometry(.027, .027, .037, 8).rotateX(Math.PI / 2);
      g.add(caster.rotateY(-angle), rubber, f(s * .179, .312, k * .092));
    }
  }
  panel(g, f, [.214, .027, .046], [0, 1.043, 0], rubber);
}

export const peninsulaStreet: ShanghaiSite = {
  key: 'peninsulaStreet', ways: [], requires: [177929846],
  build(lots, material) {
    const { g, finish, group } = block('The Peninsula Shanghai arrival fittings', [-1360, 1120], lots, material);
    g.group.position.y = -.44;
    const gold = finish('polished brass', 0xd1a462, .57, .22, .187);
    const silver = finish('ribbed aluminium', 0xc7cacb, .56, .32, .103);
    const rubber = finish('black rubber', 0x272527, .028, .76, .03);
    sideTransoms(g, gold);
    bellCart(g, gold, silver, rubber);
    return group();
  },
};
