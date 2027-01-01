import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkedCars } from './space-shanghai-banks31-nanmatou-cars';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  courtRuns, laneKey, laneLevel, runmaoAxis, villageCarKey, villageCars,
  villageParks, villageRows, villageWalks, weishanPitch,
} from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import { weishanBlocks } from './space-shanghai-banks31-nanmatou-weishan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

const host=weishanBlocks.map(b=>b.way);

export const weishanLanes:ShanghaiSite={
  key:laneKey,ways:[],requires:host,
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(runmaoAxis)(73.323,77.663),'Weishan narrow lanes').palette();
    const {point,box,slab}=stations(p,runmaoAxis),h=laneLevel;
    p.surface('court-road','concrete',0x757575,.021,.862,.012);
    p.surface('stone-run','pavers',0xb1aca6,.071,.701,.017);
    // Match the default -.73 terrain at the base of the kerbs. A purely
    // visual infill here keeps every flat and wall on its usual ground.
    slab('granite-pavers',[
      [28.468,5.921],[157.465,5.921],[163.16,19.655],[163.16,41.206],[158.636,64.892],
      [158.143,95.992],[112.527,93.771],[105.274,93.871],[105.831,106.217],[95.348,106.261],
      [95.348,177.796],[44.717,177.796],[38.191,166.923],[37.727,153.216],[33.517,143.761],
      [33.517,101.793],[23.736,93.283],[23.736,70.207],[28.334,55.742],
    ],-.73);
    for (const walk of villageWalks) slab('court-road',walk,h);
    for (const [i,[a,b,u,v,t,s]] of courtRuns.entries()) {
      // A narrow stone edge and drain under the row of entrance canopies.
      const l=point(a+.186,s-.463),r=point(b-.199,t-.463);
      p.stick('stone-run',l,r,h+.004,.078,.797);
      for (let j=0;j<weishanBlocks[i].stairs;j++) {
        const f=(j+.273)/weishanBlocks[i].stairs,x=a+(b-a)*f;
        const z=s+(t-s)*f;
        box('liner',x,z-.936,h+.001,.722,.351,.033);
        for (let m=0;m<6;m++) box('zinc',x-.274+m*.106,z-.936,h+.018,.048,.341,.016);
        if (j%2===1) {
          const cz=u+(v-u)*f+1.449;
          p.slab('seam',Array.from({length:14},(_,m)=>
            point(x+.348*Math.cos(m*Math.PI/7),cz+.348*Math.sin(m*Math.PI/7))),h-.042,h+.018);
          for (let m=-2;m<=2;m++) box('liner',x,cz+m*.094,h+.019,.439,.052,.011);
        }
      }
      for (const sign of [-1,1]) {
        const x=sign<0?a+.266:b-.263,z=sign<0?u:v;
        box('lip',x,z+.092,h+.045,.556,.154,.144);
        for (let m=0;m<3;m++) box('chalk',x+(sign<0?.44:-.44),z+1.582+m*.187,h+.017,.135,.094,.024);
      }
    }
    return p.finish();
  },
};

export const weishanParking:ShanghaiSite={
  key:villageCarKey,ways:[],requires:host,
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(runmaoAxis)(83.446,86.417),'Weishan parking bays').palette();
    const {box,slab}=stations(p,runmaoAxis),h=laneLevel+.024;
    p.surface('forecourt','concrete',0x828481,.027,.844,.019);
    for (const [i,{x,v,count}] of villageRows.entries()) {
      slab('forecourt',villageParks[i],h);
      const w=weishanPitch;
      box('shell',x+(count-1)*w/2,v-2.456,h+.011,w*count,.087,.021);
      for (let j=0;j<=count;j++) {
        box('shell',x+w*(j-.5),v,h+.013,.084,4.961,.025);
        if (j<count&&j%3!==0)
          for (const d of [-1,1]) box('ink',x+j*w+.711*d,v-1.741,h+.073,.566,.196,.157);
      }
    }
    parkedCars(p,runmaoAxis,h,villageCars);
    return p.finish();
  },
};
