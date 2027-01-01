import { courtAxis, dongsanAxis } from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { rect } from './space-shanghai-banks31-nanmatou-kit';
import { siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The triangular lawn follows the bend of the parked cars on the south
// side. The apron, service court and residential paths do not close the
// walk between the three rows of houses or cut across any of the streets.
export const dongsanGardenSite: ShanghaiSite = {
  key:'nanmatouDongsanGarden', ways:[], requires:xisanWays,
  build(_lots,material,font) {
    const p = new Plot(material,font,...siteAxis(dongsanAxis)(-99,-77),'Tangnan yards');
    const plants = park(p), {point,box,slab} = stations(p,dongsanAxis), hall = stations(p,courtAxis);
    const path = (steps: Plan,w: number,y = -.574) =>
      p.line('flags',steps.map(a=>point(...a)),y,w,.068);
    const grove = (outline: Plan, h = -.49) => {
      slab('turf',outline,h);
      p.line('curb',outline.map(a=>point(...a)),h+.014,.216,.163,true);
    };
    const crown = (u: number,v: number,h: number) => {
      const high = h+p.random()*.882;
      avenue(p,plants,point(u,v),-.513,high,high*(.286+p.random()*.044),4);
    };
    const tuft = (xy: Point, y = -.461, w = 1.456)=>{
      const [x,z] = xy;
      plants.tuft(p.random()<.161 ? leaf.spiraea : leaf.privet,x,y,z,w*(.97+.42*p.random()),
        .641+.552*p.random(),3,p.random()*.66);
    };
    function verge(a: number,b: number,c: number,d: number,w: number,n: number,h: number) {
      const u = c-a, v = d-b, len = Math.hypot(u,v);
      const x = v*w/(2*len), z = -u*w/(2*len);
      grove([[a-x,b-z],[a+x,b+z],[c+x,d+z],[c-x,d-z]],-.474);
      for (let j=0; j<n; j++) {
        const t = (j+.29+.33*p.random())/n;
        crown(a+t*u,b+t*v,h);
      }
      const count = Math.ceil(len/2.081);
      for (let j=0; j<count; j++) {
        const t = (j+.51)/count;
        tuft(point(a+t*u,b+t*v));
      }
    }

    // No. 30 and the narrow connection to Tangnan Lane.
    path([[-121.22,-149.98],[-121.22,-142.28],[-121.22,-111.49],[-96.81,-111.49],
      [-96.81,-118.71]],3.35);
    path([[-111.21,-111.27],[-111.21,-101.71]],3.113,-.565);
    path([[-95.24,-83.91],[-99.14,-92.14],[-98.72,-107.04],[-92.13,-111.65]],2.13);
    verge(-131.32,-110.46,-131.32,-94.34,3.284,4,8.14);
    verge(-114.09,-137.21,-112.87,-116.62,3.366,3,7.92);
    verge(-104.58,-113.66,-100.88,-113.66,2.21,1,6.864);
    verge(-90.5,-112.85,-82.45,-113.28,2.34,2,5.734);

    // Main lawn and the east courtyard. A narrow planted arc sits on
    // the raised landing of the long block, seen above the entrance walk.
    grove([[-97.51,-74.53],[-85.41,-72.19],[-76.09,-77.29],[-70.84,-87.38],[-70.82,-97.11],
      [-75.69,-105.19],[-81.19,-105.97],[-90.28,-99.53],[-95.64,-89.71]]);
    for (const [u,v] of [[-94.68,-78.41],[-89.89,-81.07],[-87.46,-88.49],[-83.49,-95.18],[-80.15,-102.93],
      [-74.76,-98.95],[-74.24,-92.48]]) crown(u,v,8.31);
    for (let j=0; j<27; j++) tuft(point(-94.67+17.54*p.random(),-76.6-17.891*j/27),-.492,1.358);
    hall.slab('flags',rect(22.284,.111,52.327,12.81),-.523);
    hall.slab('flags',rect(30.614,12.613,48.61,14.858),-.519);
    for (let j=0; j<14; j++) tuft(hall.point(30.754+j*.983,10.526),.019,1.229);
    for (let j=0; j<7; j++) {
      const u = 34.082+1.417*j;
      hall.box('curb',u,5.037,-.501,.053,7.815,.069);
    }
    verge(-69.84,-99.42,-65.17,-96.81,2.917,1,6.92);
    verge(-18.17,-134.49,-30.33,-144.91,3.432,3,7.886);
    verge(-42.26,-129.24,-33.61,-119.86,1.528,2,3.73);
    verge(-33.11,-83.92,-50.12,-64.47,2.931,3,7.42);
    verge(-48.8,-61.92,-60.6,-48.77,3.12,2,7.341);
    verge(-66.89,-46.58,-103.5,-47.13,2.71,5,6.621);

    // The entrance photos show short marked posts, flush drainage, a
    // narrow path around the end gable and green canopies at each stair.
    path([[-154.71,-89.47],[-154.81,-10.84]],2.14);
    path([[-153.73,-53.82],[-115.25,-53.96],[-110.2,-55.49]],2.736);
    path([[-116.89,-79.73],[-113.672,-79.73],[-113.672,-57.31]],2.31);
    path([[-121.2,-50.14],[-121.2,-7.714]],2.466,-.553);
    path([[-74.591,-43.037],[-74.591,-8.24]],1.87);
    for (const [a,b,c] of [[-149.23,-88.461,-129.59],[-148.84,-73.428,-118.013],
      [-149.93,-48.966,-125.48],[-149.21,-24.333,-125.18],[-116.47,-44.078,-78.83],
      [-115.93,-22.502,-78.76]]) {
      path([[a,b],[c,b]],1.689);
    }
    verge(-151.19,-29.671,-127.77,-29.671,2.749,3,7.74);
    verge(-114.49,-26.69,-77.98,-26.69,2.987,5,8.241);
    verge(-149.78,-55.941,-121.71,-55.941,2.237,4,5.871);
    verge(-111.13,-78.058,-103.88,-68.17,3.67,2,7.334);

    for (let j=0; j<4; j++) {
      const u = -151.51+j*1.266;
      const [x,z] = point(u,-52.42);
      p.taper('zinc',[x,-.592,z],[x,.387,z],.086,.076,6);
      p.taper('signal',[x,.146,z],[x,.291,z],.094,.094,6);
    }
    for (const [u,v] of [[-148.76,-50.91],[-117.721,-54.835],[-92.63,-22.68],
      [-82.59,-71.21],[-71.61,-75.28],[-118.68,-121.64],[-91.95,-107.25]]) {
      const [x,z] = point(u,v);
      p.taper('zinc',[x,-.651,z],[x,4.774,z],.099,.061,6);
      box('ink',u,v,4.817,.529,.281,.129);
      box('beacon',u,v,4.739,.433,.226,.071);
    }
    plants.flush();
    return p.finish();
  },
};
