import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, counterclockwise, front, length, sides, type Lot, type Plan } from './space-shanghai-block';
import { both, charteredKit, type Bay, type Chartered } from './space-bund-chartered-kit';
import { charteredPortal } from './space-bund-chartered-portal';
import { charteredShops } from './space-bund-chartered-shops';
import { charteredAttic, charteredOrder } from './space-bund-chartered-order';
import { charteredRoof } from './space-bund-chartered-roof';

// Kokaistudios' east elevation scaled to the 30 m frontage. Retain the deep
// skewed plot and north-side dog-leg rather than mirroring the centre axis.
// The relative levels of the rear services are estimates.
function returns(c: Chartered, plan: Plan) {
  const { g, m } = c;
  const storeys = [[.671,3.423],[5.706,8.833],[10.176,13.328],[14.514,17.181],[19.582,21.964]];
  sides(plan,(a,b,index,w)=>{
    const f = c.view(front(a,b));
    // The attic courses return along both flanks.
    for (const [y,h,depth,mat] of [
      [18.452,.214,.388,m.course], [18.638,.148,.463,m.under],
      [18.943,.084,.476,m.course], [19.037,.115,.617,m.relief],
      [22.916,.131,.57,m.under], [23.092,.238,.689,m.course],
      [23.313,.121,.832,m.relief], [23.478,.196,.463,m.course],
    ] as const) f.box(0,y,.014,w+depth*.65,h,depth,mat);
    if (Math.abs(a[1])+Math.abs(b[1])<.01) return;
    const count = Math.floor((w-1.45)/3.58);
    const openings: Bay[]=[];
    const rear = a[1]>50 && b[1]>50;
    if (count) for (let j=0;j<count;j++) {
      const x = ((j+.5)/count-.5)*(w-1.133);
      const stair = rear && j===count-2;
      for (let k=0;k<storeys.length;k++) {
        const [lo,hi]=storeys[k];
        if (k===0 && !rear && (j%3!==1 || Math.min(a[1],b[1])<1 && j<4)) continue;
        const width = stair?1.105:rear?1.938:1.537;
        const door = k===0 && rear && (j===1||j===count-1);
        const low = door ? -.517 : lo;
        openings.push([x,width,low,hi]);
        f.sash(x,(hi+low)/2,-.291,width,hi-low,
          door?m.iron:stair?m.silk:(j*17+k*7+index*13)%5<2?m.amber:m.blue,door?2:stair?1:2,[.721]);
        f.box(x,hi+.094,.043,width+.332,.151,.215,m.course);
        if (!door) f.box(x,low-.076,.063,width+.187,.165,.275,m.granite);
        if (k===2 && !stair) f.box(x,hi+.196,.071,width+.49,.099,.257,m.relief);
      }
    }
    f.course(-w/2,w/2,-.76,23.384,0,.42,openings,m.stone);
    if (w<2.5) return;
    for (const u of both) {
      const x = u*(w/2-.41);
      f.box(x,11.367,.038,.57,22.087,.173,m.granite);
      if(u===-1 || w<10) continue;
      f.add(new THREE.CylinderGeometry(.064,.064,22.31,8),m.roof,x,10.901,.236);
      for(const h of [1.183,5.683,9.532,14.028,19.442,22.087]) f.box(x,h,.201,.186,.072,.235,m.iron);
    }
    for (const [y,h] of [[5.018,.334],[9.468,.14],[13.933,.176],[18.344,.191]]) {
      f.box(0,y,.044,w+.153,h,.237,m.course);
    }
    if (rear) {
      f.box(0,3.987,1.19,w*.77,.143,2.412,m.roof);
      f.box(0,3.942,2.37,w*.77,.236,.147,m.iron);
      for (const x of [-.35,-.12,.12,.35]) g.beam(f.f(x*w,4.072,2.317),f.f(w*x,5.313,.073),.041,m.iron);
    }
  });
  // Cap the real masonry with a continuous roof. The visitor galleries have
  // their own floors and ceilings; the centre must remain open at street level.
  g.extrude({ points: plan },23.291,.23,m.slate);
  const rear: Plan = [[-7.424,30.014],[21.133,30.014],[25.607,51.753],[-2.313,58.498]];
  g.extrude({points:rear},-.495,.51,m.under);
  g.extrude({points:rear},5.209,.249,m.under);
  g.box([29.32,1.104,.172],[.031,5.79,1.149],m.reveal);
  g.box([27.02,.132,12.86],[1.079,6.312,7.956],m.under);
}

export function charteredBuilding(lots: Lot, material: MaterialFactory, font: Font) {
  const b = block('Bund 18',[-1311.8,1445.75],lots,material);
  b.g.group.position.y=0;
  const polygon = b.outline(1196704498);
  const end=polygon[2],start=polygon[3];
  const heading=Math.atan2(end[1]-start[1],end[0]-start[0]);
  if (Math.abs(length(start,end)-30)>.02) throw new Error('Check Bund 18 entrance alignment');
  const cos=Math.cos(heading),sin=Math.sin(heading);
  const plan=counterclockwise(polygon.map(([x,z])=>[x*cos+z*sin,z*cos-x*sin]));
  const c = charteredKit(b,font);
  returns(c,plan);
  charteredShops(c);
  charteredPortal(c);
  charteredOrder(c);
  charteredAttic(c);
  charteredRoof(c,plan);
  const group=b.group();
  for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(-heading);
  return group;
}
