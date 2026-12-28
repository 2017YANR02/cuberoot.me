import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { axisCentres, ring, seq, shift, threeKit, type Kit } from './space-bund-three-kit';
import { cornerDoor, mainDoor, riverDoor, stores } from './space-bund-three-doors';
import { service, upper, type Bay } from './space-bund-three-facades';
import { galleryBacking } from './space-shanghai-bund03-cut';
import { terrace } from './space-bund-three-roof';

// Three on the Bund, former Union Building. Bay ratios from Shanghai Gallery
// of Art, Venue Rental 2018, p.24, Third Floor Plan (axes 3 through 22).
// The CAD wall lengths differ slightly from the existing Huangpu polygon.
// Fit the axes to each individual edge to retain the adjacent alleys.
const guangdong = [
  4.155, 3.24, 3.24, 3.24, 3.24, 3.24, 3.66, 3.81, 2.4, 3.66,
  2.4, 3.81, 3.66, 3.24, 3.24, 3.24, 3.24, 3.245, 4.075,
];
// On the riverside the cut starts 3.685 m south of A, before grid B1.
// The first and last windows sit inboard of the two broad corner piers.
const zhongshan = [4.825, 3.22, 3.215, 5.485, 3.215, 3.22, 4.17];
const northKinds: Bay['kind'][] = ['oriel','wing','return','portico','return','wing','oriel'];

// A profile swept through the mitred corners leaves a continuous soffit,
// including both returns of the clipped corner. Only the projecting cornice
// is broken above the two central bays on the Bund.
function cornices(k: Kit, eastCentre: number) {
  const { plan,sides,m,quad,relief } = k;
  type Profile = [y:number, offset:number, mat:Material][];
  function course(profile: Profile, split = false) {
    const rings=profile.map(([,v])=>ring(plan,v));
    for (const [i,{f,w}] of sides.entries()) {
      const j=(i+1)%sides.length;
      const cuts = split && (i===2||i===3);
      const middle=i===2?eastCentre:0;
      const ranges=cuts?[[0,(w/2+middle-.876)/w],[(w/2+middle+.876)/w,1]]:[[0,1]];
      const point=(t: number,index: number): [number,number,number]=>{
        const border=rings[index], [y,z]=profile[index];
        if(t!==0&&t!==1) return f((t-.5)*w,y,z);
        const p=border[t===0?i:j];
        return [p[0],y,p[1]];
      };
      for (const [l,r] of ranges) {
        for (let p=1;p<profile.length;p++) {
          const [lo]=profile[p-1], [hi,,mat]=profile[p];
          quad(point(l,p-1),point(r,p-1),point(r,p),point(l,p),mat);
          if (lo===hi) continue;
          if (l>0) quad(point(l,p),f((l-.5)*w,hi,-.01),f((l-.5)*w,lo,-.01),point(l,p-1),mat);
          if (r<1) quad(point(r,p-1),f((r-.5)*w,lo,-.01),f((r-.5)*w,hi,-.01),point(r,p),mat);
        }
      }
      if (split) {
        const count = Math.round(w/(i<2?.81:.48));
        for(const n of seq(count)) {
          const x=(n+.5)*w/count-w/2;
          if(cuts && Math.abs(x-middle)<1.02) continue;
          relief(f,x,22.895,.918,.171,.26,.597,m.trim);
        }
      }
    }
  }
  course([[6.431,-.085,m.reveal],[6.461,.183,m.reveal],[6.512,.216,m.trim],[6.583,.261,m.reveal],
    [6.807,.266,m.granite],[6.873,.397,m.trim],[6.943,.397,m.bead],[6.944,-.072,m.trim]]);
  course([[21.134,-.049,m.granite],[21.134,.142,m.reveal],[21.254,.204,m.trim],
    [21.466,.209,m.granite],[21.592,.28,m.trim],[21.599,-.113,m.trim]]);
  course([[21.592,-.069,m.granite],[21.609,.297,m.reveal],[21.717,.271,m.trim],
    [21.944,.342,m.granite],[22.162,.384,m.trim],[22.257,.503,m.reveal],[22.407,.537,m.trim],
    [22.513,.719,m.granite],[22.69,.724,m.reveal],[22.721,.839,m.trim],[22.804,.837,m.reveal],
    [22.996,.879,m.granite],[23.012,1.116,m.reveal],[23.216,1.133,m.trim],[23.37,1.189,m.granite],
    [23.497,1.23,m.bead],[23.547,1.232,m.trim],[23.612,-.083,m.roof]],true);
  course([[29.585,-.091,m.granite],[29.609,.092,m.reveal],[29.671,.152,m.trim],
    [29.869,.216,m.granite],[29.936,.352,m.trim],[30.063,.368,m.reveal],[30.164,.493,m.trim],
    [30.216,.507,m.bead],[30.219,-.075,m.roof]]);
}

export function threeBays(eastWidth: number, northWidth: number) {
  const northBays: Bay[]=axisCentres(northWidth,guangdong).map((x,i)=>({x,kind:northKinds[i-6]??'field'}));
  const riverBays: Bay[]=axisCentres(eastWidth,zhongshan).map((x,i)=>({
    x: i===0 ? -eastWidth/2+3.0 : i===6 ? eastWidth/2-2.59 : x,
    kind:i===3?'centre':'field',
  }));
  return { northBays, riverBays };
}

export function threeBund(lots: Lot, material: MaterialFactory, font: Font) {
  const k=threeKit(lots,material,font);
  const { g,plan,sides,m }=k;
  const east=sides[2], corner=sides[3], north=sides[4];
  const { northBays, riverBays } = threeBays(east.w, north.w);
  const e=riverBays[3].x, n=northBays[9].x;
  // The narrow stone skirts descend below street datum. The smaller core
  // keeps the backing out of the fanlight shells and recessed entry doors.
  galleryBacking(k, ring(plan, -1.624));
  g.extrude({points:ring(plan,.044)},-.537,.512,m.plinth);
  g.extrude({points:ring(plan,-.038)},30.173,.233,m.roof);
  const left=riverBays.slice(0,3).map(b=>b.x),right=riverBays.slice(4).map(b=>b.x);
  stores(k,east.f,left,-east.w/2,e-1.83,true,true);
  stores(k,east.f,right,e+1.83,east.w/2,true,true);
  riverDoor(k,shift(east.f,e));
  cornerDoor(k,corner.f,corner.w);
  stores(k,north.f,northBays.slice(0,8).map(b=>b.x),-north.w/2,n-4.411,false,true);
  stores(k,north.f,northBays.slice(11).map(b=>b.x),n+4.411,north.w/2,false,false);
  mainDoor(k,shift(north.f,n),font);
  upper(k,2,riverBays);
  upper(k,3,[{x:0,kind:'centre'}]);
  upper(k,4,northBays);
  service(k);
  cornices(k,e);
  terrace(k,e);
  return k.complete();
}
