import { parkedCars } from './space-shanghai-banks31-nanmatou-cars';
import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  nanpuBankAxis, nanpuBayLine, nanpuBayPitch, nanpuBays, nanpuCars, nanpuParkingKey,
} from './space-shanghai-banks31-nanmatou-nanpu-plan';
import { shiboCourtWay, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const nanpuBaysSite: ShanghaiSite = {
  key:nanpuParkingKey, ways:[], requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,...siteAxis(nanpuBankAxis)(76,-26),'Nanpu park edge bays').palette();
    p.surface('asphalt','asphalt',0x747376,.014,.877,.019);
    const {box} = stations(p,nanpuBankAxis);
    const grade = -.569, pitch = nanpuBayPitch, v = nanpuBayLine;
    for (const {start,count} of nanpuBays) {
      const centre = start+pitch*(count-1)/2;
      box('asphalt',centre,v,grade-.165,count*pitch+.354,5.22,.331);
      for (let j=0; j<=count; j++)
        box('shell',start+pitch*(j-.5),v,grade+.021,.104,4.911,.022);
      for (const side of [-1,1])
        box('shell',centre,v+side*2.447,grade+.027,pitch*count,.095,.019);
      for (let j=0; j<count; j++)
        box('zinc',start+j*pitch,v+1.851,grade+.051,1.786,.239,.123);
    }
    parkedCars(p,nanpuBankAxis,grade,nanpuCars);
    return p.finish();
  },
};

// In the north photograph the elevated walk swings towards the masonry
// and the road runs under the trees. Leave the drive and the deck alone.
// Grow the narrow tree strip on the masonry side, and use only grasses
// in the wedge beside the deck where the clearance drops to the south.
export const nanpuStreetSite: ShanghaiSite = {
  key:'nanmatouNanpuStreet', ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,...siteAxis(nanpuBankAxis)(75,-11),'Nanpu waterfront approach');
    const plants = park(p);
    const {slab,box,point} = stations(p,nanpuBankAxis);
    const court: Plan = [[2.362,-2.235],[-.136,-29.041],[157.328,-30.384],
      [159.361,-25.35],[158.327,-16.343],[155.899,-8.322],[150.479,-2.235]];
    slab('flags',court,-.594);
    for (const [x,v,w] of [[35.296,-22.428,54.164],[112.791,-22.935,47.812]]) {
      for (const d of [-1,1]) box('curb',x,v+d*.873,-.541,w,.148,.119);
      for (let u=x-w/2; u<x+w/2; u+=4.477)
        box('ink',u,v,-.577,.038,1.657,.037);
    }
    // Cut the curb for the frontages at 21 m and 58 m. Keep all planting
    // outside the recesses and the dogleg between the two red buildings.
    for (const [a,b,trees] of [[5.52,14.91,1],[27.152,52.71,3],[62.918,68.834,1],
      [75.323,91.443,2],[94.06,108.517,2],[111.189,128.46,2],[131.124,143.984,2]]) {
      const v = -3.176;
      box('curb',(a+b)/2,v,-.535,b-a,1.653,.159);
      box('verge',(a+b)/2,v,-.426,b-a-.229,1.428,.099);
      for (let i=0; i<trees; i++) {
        const u = a+(b-a)*(i+.5)/trees;
        avenue(p,plants,point(u,v),-.419,9.57+p.random()*2.45,1.073+p.random()*.06,5);
      }
      for (let x=a+.511; x<b-.312; x+=.779) {
        const [u,z] = point(x,v-.235+p.random()*.491);
        plants.tuft(p.random()>.132?leaf.privet:leaf.spiraea,u,-.422,z,1.021,.369+p.random()*.284,3,.112);
      }
    }

    for (const [a,b] of [[4.96,15.814],[25.528,53.91],[62.656,69.368],[75.631,143.816]]) {
      const n = Math.round((b-a)/3.058), length = (b-a)/n;
      for (let j=0; j<n; j++) {
        const x = a+length*(j+.5);
        box('curb',x,-2.297,-.536,length-.022,.163,.139);
        if (j%5!==2) continue;
        box('ink',x,-4.394,-.571,.817,.321,.059);
        for (let i=-4; i<=4; i++) box('curb',x+.081*i,-4.394,-.524,.036,.313,.041);
      }
    }
    for (const [x,v] of [[35.296,-23.914],[112.935,-24.373]]) {
      for (const sign of [-1,1]) {
        box('curb',x+2.743*sign,v-1.01,-.56,.243,6.118,.091);
        for (const dv of [-4.254,1.024]) {
          box('ink',x+3.473*sign,v+dv,-.192,.153,.156,.893);
          box('honey',x+3.473*sign,v+dv,.202,.161,.165,.112);
        }
      }
    }

    const walk: Plan = [[2.148,2.272],[142.158,2.272],[145.223,4.857],[140.349,8.881],
      [107.915,8.094],[13.811,5.124],[2.148,7.374]];
    slab('flags',walk,-.581);
    for (const [a,b] of [[8.551,33.314],[41.87,73.59],[86.298,107.394],[116.242,141.324]]) {
      const center = (a+b)/2, span = b-a;
      box('curb',center,3.291,-.532,span,1.469,.177);
      box('verge',center,3.291,-.439,span-.206,1.168,.129);
      for (let x=a+.334; x<b-.28; x+=.606) {
        const [u,z] = point(x,3.062+p.random()*.395);
        plants.tuft(p.random()>.18?leaf.blade:leaf.silver,u,-.421,z,.988,.338+p.random()*.399,4,.094);
      }
      for (const x of [a-.541,b+.541]) {
        box('ink',x,3.03,-.128,.139,.15,.923);
        box('honey',x,3.03,.294,.149,.154,.112);
        box('ink',x,3.03,.382,.163,.191,.079);
      }
    }

    const garden: Plan = [[145.876,-5.418],[153.963,-10.063],[156.276,-18.762],
      [154.827,-27.972],[145.833,-28.185]];
    slab('turf',garden,-.507);
    for (const [x,v,r] of [[149.74,-11.617,2.176],[152.47,-17.876,2.852],[150.835,-24.934,2.717]]) {
      avenue(p,plants,point(x,v),-.542,9.115+p.random()*1.638,r,5);
      for (let j=0; j<=13; j++) {
        const t = j*2.391, d = 1.77+p.random()*.739;
        const [a,b] = point(x+d*Math.cos(t),v+d*Math.sin(t));
        plants.tuft(j%3?leaf.blade:leaf.silver,a,-.554,b,1.19,.457+p.random()*.328,4,.121);
      }
    }
    plants.flush();
    return p.finish();
  },
};
