import {
  dongsanLane, dongsanStreetKey, east, eastLanes, north, northLanes, streetFlags,
} from './space-shanghai-banks31-nanmatou-dongsan-street-plan';
import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { pavementBottom } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { length, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const dongsanStreetSite: ShanghaiSite = {
  key:dongsanStreetKey, ways:[], requires:xisanWays,
  build(_lots,material,font) {
    const p = new Plot(material,font,395,5615,'Dongsan Street pavements');
    const plants = park(p);
    p.surface('lane','road',0x85837f,.041,.71,.019);
    p.surface('strip','pavers',0xb2a183,.05,.772,.012);
    // stations.box takes plan coordinates (u,v) before elevation. All
    // boundaries here run counterclockwise on screen with negative v on land.
    function block(boundary: Plan, lanes: Plan) {
      p.slab('lane',boundary,pavementBottom,dongsanLane);
      // Ring of flags around a slightly lower service court. Leave the
      // lowered kerb sections clear where the alleys and side gates open.
      streetFlags(boundary,lanes).forEach(({ring,y},i)=>p.slab('flags',ring,i?-.637:-.629,y));
      for (let i=0; i<boundary.length; i++) {
        const a = boundary[i], b = boundary[(i+1)%boundary.length];
        const w = length(a,b), {box} = stations(p,[a,b]);
        if (w<12) {
          box('curb',w/2,-.021,-.599,w+.023,.179,.219);
          continue;
        }
        const n = Math.ceil((w-3.61)/3.752);
        for (let j=0; j<n; j++) {
          const len = (w-3.61)/n;
          const x = 1.805+len*(j+.5);
          box('curb',x,-.016,-.587,len-.016,.188,.212);
          if (j%5===2) {
            box('ink',x,-.321,-.553,.763,.345,.057);
            for (let v=-4; v<=4; v++)
              box('curb',x+v*.072,-.321,-.518,.036,.326,.033);
          }
        }
        box('strip',w/2,-1.993,-.557,w-4.19,.361,.044);
        for (const sign of [-1,1]) {
          const x = w/2+sign*(w/2-2.09);
          box('strip',x,-1.147,-.549,.642,1.87,.052);
        }
      }
    }
    block(east,eastLanes);
    block(north,northLanes);

    function street(points: Plan, edge: number, trees: number[], lights: number[]) {
      const a = points[edge], b = points[(edge+1)%points.length];
      const {box,point} = stations(p,[a,b]);
      for (const u of trees) {
        const v = -1.023, [x,z] = point(u,v);
        const narrow = points===east
          ? (edge===1 && u>30) || (edge===5 && u>100)
          : edge===4 && u>=11;
        const high = (narrow ? 8.763 : 9.416)+2.231*p.random();
        box('curb',u,v,-.522,1.866,1.394,.134);
        box('verge',u,v,-.451,1.67,1.185,.069);
        avenue(p,plants,[x,z],-.413,high,(narrow ? 1.162 : 2.78)+p.random()*.328,5);
        for (const du of [-.539,.536]) {
          const [u0,v0] = point(u+du,v);
          plants.tuft(leaf.privet,u0,-.435,v0,1.024,.677+Math.sin(u)*.181,3,.24);
        }
      }
      for (const u of lights) {
        const [x,z] = point(u,-.754);
        p.taper('zinc',[x,-.586,z],[x,7.536,z],.143,.056,6);
        p.taper('ink',[x,-.586,z],[x,.064,z],.191,.164,6);
        for (let j=0; j<4; j++) {
          const v = j*.49-.754, y = (i: number)=>7.375+.761*Math.sin(i*.393);
          const [x0,z0] = point(u,v), [x1,z1] = point(u,v+.49);
          p.beam('zinc',[x0,y(j),z0],[x1,y(j+1),z1],.082,5);
        }
        const lamp = 8.134;
        box('zinc',u,1.46,lamp,.328,.892,.158);
        box('beacon',u,1.484,lamp-.117,.237,.817,.086);
      }
    }
    // Leave the north-west corner clear, as in the views towards the
    // rounded windows of no. 101. The broadest crowns are on Jiaonan Road.
    street(east,1,[12,24,33,54,65,78],[5,41,94]);
    street(east,3,[8,19,29,47],[3,38]);
    street(east,4,[7,18,34,46,58],[26,64]);
    street(east,5,[9,35,44,59,71,84,108,126],[17,52,98,147]);
    street(east,6,[9,20,33,45,57,67,78,101,114],[4,39,85,121]);
    street(north,0,[5,16,28,38,50],[22]);
    street(north,4,[11,24,37,46],[5,53]);
    street(north,7,[6,17,29,38],[23]);
    street(north,9,[8,18],[25]);
    street(north,10,[5,16],[12]);
    street(north,12,[28,40,51,80,91,103,118],[18,74.14,112]);
    plants.flush();
    return p.finish();
  },
};
