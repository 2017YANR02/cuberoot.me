import { parkedCars } from './space-shanghai-banks31-nanmatou-cars';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  parked, parkingAxis, parkingKey, parkingRows, parkingWay, pavementBottom, pitch,
} from './space-shanghai-banks31-nanmatou-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

// The old apartment shell on the September map was removed from OSM in
// December 2026. The aerial shows a surface car park north of the hotel.
// Stall occupancy is representative. Keep both the aisle and the hotel
// forecourt free of solids, even in the terrain used for vehicle movement.
export const parkingSite: ShanghaiSite = {
  key: parkingKey, ways: [parkingWay],
  build(lots, material, font) {
    const p = new Plot(material, font, ...parkingAxis[0], 'Puming Road hotel parking').palette();
    p.surface('asphalt', 'concrete', 0x757776, .032, .88, .043);
    const { point, box } = stations(p, parkingAxis);
    const grade = -.558;
    const site = lots.get('way/' + parkingWay)!.points;
    p.slab('asphalt', site.slice(0, -1), pavementBottom, grade);
    for (const {u, v, count} of parkingRows) {
      box('shell', u + (count - 1) * pitch / 2, v + (v < 16 ? -2.43 : 2.43), grade + .012, count * pitch, .091, .022);
      for (let j = 0; j <= count; j++)
        box('shell', u + (j - .5) * pitch, v, grade + .016, .113, 4.94, .023);
    }
    for (let i = 0; i < 9; i++)
      box('zinc', -27.01 + i * 4.11, 16.06, grade + .021, 2.063, .112, .036);
    for (const [u,v] of [[-23.2,7.09],[5.81,4.38],[31.19,4.64]]) {
      const [x,z] = point(u,v);
      p.pole('zinc',x,z,grade,4.41,.155,6);
      box('ink',u,v,4.49,1.08,.331,.174);
      box('light',u,v,4.383,.94,.29,.061);
    }

    parkedCars(p,parkingAxis,grade,parked);
    return p.finish();
  },
};
