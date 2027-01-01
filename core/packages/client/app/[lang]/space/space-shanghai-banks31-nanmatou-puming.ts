import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { atourWay, parkingAxis, parkingWay, yitelWay } from './space-shanghai-banks31-nanmatou-plan';
import {
  cornerCourt, courtIsland, courtTrees, driveRamps, driveY, hotelCourt, hotelTrees,
  pumingAsphalt, pumingCourt, pumingPoles, returnFloor,
} from './space-shanghai-banks31-nanmatou-runmao-apron-plan';
import { rampPanel } from './space-shanghai-banks31-nanmatou-runmao';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// No. 1888 Puming Road. The service lane (501398753) runs south of the
// Atour portico and turns before the chamfered entrance of No. 8. Leave its
// actual width unpaved and keep a continuous gap along the river cycleway.
export const pumingSite: ShanghaiSite = {
  key: 'nanmatouPuming', ways: [], requires: [atourWay,parkingWay,yitelWay],
  build(_lots, material, font) {
    const p = new Plot(material, font, 598,4848,'Puming Road forecourts');
    const plants = park(p), {point,box,slab} = stations(p,parkingAxis);
    p.surface('asphalt','concrete',0x797974,.032,.86,.038);
    const curb = (line: Plan) => p.line('curb',line.map(([u,v]) => point(u,v)),-.481,.146,.221);
    slab('flags',[[-37.3,15.38],[-30.21,4.21],[36.86,8.16],[41.68,20.07],
      [42.19,59.98],[-43.45,61.25],[-43.6,29.31]],-.59);
    slab('asphalt',pumingAsphalt,driveY);
    for (const {plan,level} of driveRamps) rampPanel(p,'asphalt',plan.map(q=>{
      const [x,z]=point(...q);
      return [x,level(x,z),z];
    }));
    slab('flags',hotelCourt,returnFloor);
    slab('flags',cornerCourt,returnFloor);
    slab('flags',pumingCourt,driveY);
    // The crossing and bays follow the drive in the aerial. The opposite
    // edge of each planted bed faces the luggage drop-off at the portico.
    for (let i=0; i<9; i++) {
      box('shell',12.91,7.61+i*.89,-.544,4.61,.378,.032);
      box('shell',28.76+i*.873,19.62,-.535,.383,4.93,.028);
    }
    slab('turf',[[-28.43,-6.28],[-26.55,-17.14],[-16.13,-23.92],[-3.72,-23.97],
      [2.21,-5.44],[-3.81,4.77],[-28.41,4.19]],-.541);
    slab('verge',[[9.49,23.29],[17.93,23.61],[29.07,28.51],[33.61,31.53],[11.41,32.04]],-.511);
    curb([[10.44,23.61],[17.84,23.89],[28.93,28.56],[33.15,31.5],[11.47,31.98]]);
    // Keep the east island. The western one was inside the surveyed
    // hall. Its replacement trees follow the arched front of No. 5.
    {
      const [a,b]=courtIsland;
      box('verge',(a+b)/2,70.97,-.513,b-a,3.77,.197);
      curb([[a,72.84],[a,69.1],[b,69.1],[b,72.84]]);
      for (const tree of courtTrees.slice(0,3))
        avenue(p,plants,point(...tree),-.483,6.08+p.random(),2.15);
      for (let u = a+.48; u < b; u += .89) {
        const [x,z] = point(u,69.84+p.random()*2.33);
        plants.tuft(u % 2 < 1 ? leaf.spiraea : leaf.privet,x,-.433,z,1.59,.63+.36*p.random(),4);
      }
    }
    for (const [u,v,h,r] of [[-26.18,-3.21,9.56,3.37],[-17.26,-13.47,10.07,3.93],
      [-21.51,-1.46,7.28,2.55],[-12.36,1.94,8.31,3.71],[-5.37,-4.48,7.38,2.61],
      [-9.88,-16.28,9.58,3.53],[16.01,27.58,6.91,2.46],[24.06,29.58,6.37,2.36],
      ...hotelTrees]) {
      avenue(p,plants,point(u,v),-.534,h,r);
    }
    for (const [u,v] of courtTrees.slice(3)) {
      box('curb',u,v,-.496,2.04,2.04,.152);
      box('verge',u,v,-.464,1.75,1.75,.141);
      avenue(p,plants,point(u,v),-.388,7.4+p.random()*2.14,2.44+p.random()*.41);
    }
    for (let i = 0; i <= 11; i++) {
      box('curb',6.74,74.14+i*5.65,-.566,58.26,.045,.019);
      box('curb',-22.27+i*5.27,104.01,-.568,.039,63.47,.016);
    }
    for (const [u,v] of pumingPoles) {
      const [x,z] = point(u,v);
      p.pole('zinc',x,z,-.62,5.037,.16,6);
      box('ink',u,v,5.16,.194,.192,.291);
      box('ink',u,v,5.293,1.127,.426,.186);
      box('honey',u,v,5.19,1.014,.341,.068);
    }
    plants.flush();
    return p.finish();
  },
};
