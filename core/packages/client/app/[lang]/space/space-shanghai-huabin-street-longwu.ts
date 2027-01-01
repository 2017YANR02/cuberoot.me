import type { Plan, Point } from './space-shanghai-block';
import { shanghaiRoadElevations } from './space-shanghai-bridges';
import {
  byWalk, huabinRiverBed, longwuCentre, longwuLamps, longwuMedians, longwuMedianWidth, longwuPoint, longwuRails, longwuSections,
  longruiMargins, longwuCrossings, longwuKerbs, longwuSeparators, longwuSlopes, longwuStopBars, longwuSurfaces, longwuTrees,
} from './space-shanghai-huabin-street-longwu-plan';
import { longwuAxis } from './space-shanghai-huabin-street-axis';
import { huabinBusPoint, huabinBusStop } from './space-shanghai-huabin-street-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// See design/space/references/huabin-street.md. Preserve both mapped
// carriageways. Keep the separator blocks outside the traffic lanes.
export const huabinLongwuRoad: ShanghaiSite = {
  key: 'huabinLongwuRoad', ways: [], requires: [544164098],
  build(_lots, material, font, roads) {
    const p = new Plot(material, font, -4981, 12388, 'Huabin Longwu Road');
    const { plants, tree } = streetTrees(p);
    p.surface('grass','turf',0x748c4d,0,.94,.007);
    p.surface('cycle','asphalt',0x555759,.025,.93,.026);
    p.surface('flags','pavers',0xc3bdac,.042,.809,.026);
    p.surface('median','concrete',0xa2a19a,.03,.82,.023);
    p.surface('curb','concrete',0xc3c2b8,.033,.81,.032);
    p.paint('soil',0x42452c,.01,.96,.015);
    p.paint('white',0xd4d4c8,.032,.79,.073);
    p.paint('yellow',0xd9aa52,.03,.82,.062);
    p.paint('stripe',0xaf4f39,.036,.78,.039);
    p.paint('steel',0xa2a6a7,.47,.43,.04);
    p.paint('lamp',0xffebbf,.05,.47,2.3);
    for (const {points, y, finish} of longwuSurfaces) p.slab(finish, points, -.81, y);
    for (const {points,finish} of longwuSlopes) p.tri(finish,...points);
    for (const side of longwuKerbs) p.tri('flags',...side);
    for (const {side,path,divider} of longwuRails) {
      for (const y of [-.35,-.122,.368,.566]) p.line('curb',path,y,.155,.187);
      for (let j = 0; j <= 14; j++) {
        const [x,z] = longwuPoint(side,12151+j*28.8/14,7.34);
        p.box('curb',x,.063,z,.284,1.09,.256);
        p.box('curb',x,.634,z,.323,.112,.31);
      }
      for (const y of [-.183,.281]) p.line('steel',divider,y,.054,.069);
      p.line('yellow',divider,-.481,.169,.144);
      for (let i = 0; i <= 12; i++) {
        const [x,z] = longwuPoint(side,12151+i*2.4,3.6);
        p.box('steel',x,-.099,z,.089,.825,.084);
        if (!i) continue;
        // Two crossing silver ribbons between the uprights, visible
        // both from the bridge pavement and from the carriageway.
        for (const s of [-1,1]) {
          const corner = (j: number): Vec3 => {
            const [u,v] = longwuPoint(side,12151+j*2.4,3.6+s*.019);
            return [u,.045+(j%2 ? s : -s)*.202,v];
          };
          p.beam('steel',corner(i-1),corner(i),.026,4,.042);
        }
      }
    }
    for (const {point:[x,z], h, radius, braced} of longwuTrees) {
      // Five boughs retain the crown and the street-level canopy at the
      // scale of this half-kilometre row.
      tree([x,-.563,z],h,radius,5);
      plants.tuft(leaf.privet,x,-.557,z,2.05,.77);
      if (braced) for (let j = 0; j < 3; j++) {
        const t = .39 + j*Math.PI*2/3;
        p.beam('bark-ridge',[x+.99*Math.cos(t),-.578,z+.99*Math.sin(t)],[x,1.42,z],.058,5);
      }
    }
    for (const {point:[x,z], side} of longwuLamps) {
      p.beam('steel',[x,-.487,z],[x,8.08,z],.168,8);
      p.beam('steel',[x,6.69,z],[x - side*2.41,7.99,z],.103,6);
      p.beam('steel',[x,8.02,z],[x + side*1.55,7.47,z],.089,6);
      for (const [offset,y] of [[-2.64,8.01],[1.74,7.45]]) {
        p.box('steel',x + side*offset,y,z,.95,.144,.368);
        p.box('lamp',x + side*offset,y-.082,z,.742,.041,.289);
      }
    }
    for (const [a,b] of longwuMedians) {
      if (a === 12143) {
        const run = longwuSections(a,b).map(z => longwuCentre(z));
        p.line('median',run,-.116,.357,.568);
        p.line('stripe',run,.229,.133,.103);
        continue;
      }
      if (a === 12378) {
        const run = longwuSections(a,b).map(z => longwuCentre(z));
        for (const y of [-.193,.294]) p.line('white',run,y,.057,.072);
        for (let z = a; z <= b; z += .25) {
          const [x] = longwuCentre(z);
          p.box('white',x,.011,z,.045,.733,.046);
        }
        continue;
      }
      const cut = longwuSections(a+.19,b-.19);
      for (let i = 1; i < cut.length; i++) {
        const x = cut[i-1], z = cut[i];
        const [u] = longwuCentre(x), [v] = longwuCentre(z);
        const s = longwuMedianWidth(x)/2 - .163, t = longwuMedianWidth(z)/2 - .163;
        p.quad('soil',[u-s,-.377,x],[v-t,-.377,z],[v+t,-.377,z],[u+s,-.377,x]);
      }
      for (let z = a + .67; z < b - .22; z += 1.19) {
        const [x] = longwuCentre(z), w = longwuMedianWidth(z);
        plants.tuft(leaf.privet,x,-.396,z,1.56,.864,4,.163);
        if (w > 1.86) for (const d of [-.253,.253])
          plants.tuft(leaf.privet,x + w*d,-.396,z+.14,1.34,.716,3,.142);
      }
    }
    // The west deck has a crest. Sample the actual road grade so paint
    // stays above the asphalt at each lane's projected section, including
    // the dashed strokes which straddle a change of slope.
    const link = roads.filter(r => r.id === 1270942536 || r.id === 1077027677 || r.id === 47006792);
    const deck = link.findIndex(r => r.id === 1077027677);
    const levels = link.length === 3 && deck >= 0 ? shanghaiRoadElevations(link)[deck] : [];
    for (const side of [-1,1] as const) {
      const path = (a: number, b: number, d: number): Plan =>
        longwuSections(a,b).map(z => longwuPoint(side,z,d));
      const paint = (key: string, a: number, b: number, d: number, width: number) => {
        if (side > 0 || !levels.length || b < 12146 || a > 12180)
          return p.strip(key,path(a,b,d),-.6,width);
        const deckLine = link[deck].points;
        const joints = deckLine.map((_,i) => offsetPoint(deckLine,i,7+d)[1]);
        const cuts = [...longwuSections(a,b),...joints.filter(z => z > a && z < b)].sort((x,y) => x-y)
          .filter((z,i,zs) => !i || z - zs[i-1] > .001);
        const edge = (i: number, sign: number): Vec3 => {
          const z = cuts[i], [x] = longwuPoint(side,z,d + sign*width/2);
          const j = joints.findIndex(u => u >= z);
          const h = j < 1 ? -.64 : levels[j-1] + (levels[j]-levels[j-1])*(z-joints[j-1])/(joints[j]-joints[j-1]);
          return [x,h+.04,z];
        };
        for (let i = 1; i < cuts.length; i++)
          p.quad(key,edge(i-1,1),edge(i,1),edge(i,-1),edge(i-1,-1));
      };
      const end = side < 0 ? 12593 : 12588;
      paint('white',12105,end,-13.55,.132);
      for (let z = 12123; z < end - 4; z += 9) {
        if (side < 0 ? Math.abs(z-12527) < 11 : Math.abs(z-12491) < 11) continue;
        paint('yellow',z,z+3.5,-3.53,.137);
        paint('white',z,z+3.5,-8.98,.13);
      }
      for (const [a,b] of side < 0 ? [[12211,12522],[12537,12593]] : [[12189,12481]]) {
        p.strip('curb',path(a,b,3.68),-.476,.22);
        for (let z = a + .75; z < b - .5; z += 1.37) {
          if (side > 0 && z > 12461) break;
          const [x] = longwuPoint(side,z,8.14);
          if (side < 0 && byWalk([x,z])) continue;
          plants.tuft(leaf.privet,x,-.557,z,1.78,.59 + .15*p.random());
        }
      }
    }
    function crossing(a: Point, b: Point, count: number) {
      const dx = (b[0]-a[0])/count, dz = (b[1]-a[1])/count, k = 1.6/Math.hypot(dx,dz);
      for (let i = .5; i < count; i++) {
        const x = a[0]+i*dx, z = a[1]+i*dz;
        p.strip('white',[[x-dz*k,z+dx*k],[x+dz*k,z-dx*k]],-.5975,.442);
      }
    }
    for (const [a,b,n] of longwuCrossings) crossing(a,b,n);
    stationApproach(p);
    longwuAxis(p);
    p.line('curb',huabinRiverBed,-.51,.115,.127,true);
    for (const i of [0,1,2,5,6]) {
      const [x,z]=huabinRiverBed[i], [u,v]=huabinRiverBed[(i+1)%huabinRiverBed.length];
      const n=Math.ceil(Math.hypot(u-x,v-z)/1.68);
      for(let j=0;j<n;j++) {
        const t=(j+.5)/n;
        const a=x+(u-x)*t+(i===1 ? 0 : i===2 ? -.42 : .81);
        const b=z+(v-z)*t+(i<3 ? .93 : 0);
        plants.tuft(i===5 ? leaf.spiraea : leaf.privet,a,-.56,b,1.99,.63+.39*p.random(),3);
      }
    }
    plants.flush();
    return p.finish();
  },
};

// Longwu Road, looking north from the stop. The concrete blocks stop
// before the bus bay. The diagonal stripes follow the sloping end block.
export function cycleSeparators(p: Plot,{start,end,inner,outer,count}:typeof longwuSeparators) {
  const pitch = (end-start)/count;
  const section = (z: number, h: number) => {
    const corner = (d: number, rise: number): Vec3 => [longwuPoint(1,z,d)[0],-.606+rise,z];
    return [corner(inner,0),corner(inner+.126,h),corner(outer-.126,h),corner(outer,0)];
  };
  for (let i=0;i<count;i++) {
    const a = section(start+i*pitch,i ? .49 : .077);
    const b = section(start+(i+1)*pitch-.027,i === count-1 ? .23 : .49);
    p.quad('curb',a[0],a[1],a[2],a[3]);
    p.quad('curb',b[3],b[2],b[1],b[0]);
    for (let j=0;j<3;j++) p.quad(i ? 'curb' : 'white',a[j],b[j],b[j+1],a[j+1]);
    if (i) continue;
    const stripe = (t: number, d: number): Vec3 => {
      const z = start+(pitch-.027)*t;
      return [longwuPoint(1,z,d)[0],-.598+.077+(.49-.077)*t,z];
    };
    for (const t of [.08,.34,.6]) {
      const left = inner+.126, right = outer-.126;
      p.quad('stripe',stripe(t,left),stripe(t+.112,left),stripe(t+.23,right),stripe(t+.118,right));
    }
  }

}
function stationApproach(p: Plot) {
  const {start,end}=longwuSeparators;
  cycleSeparators(p,longwuSeparators);
  // Solid outside line with short white strokes beside the blocks and
  // a thinner interrupted line at the boarding kerb.
  const edge = (a: number,b: number,d: number) => longwuSections(a,b).map(z => longwuPoint(1,z,d));
  p.strip('white',edge(start-.7,12582.3,-.156),-.614,.189);
  for (let z=start;z<end-1;z+=2.25) p.strip('white',edge(z,z+1.15,-.614),-.614,.307);
  const apron = (u: number) => huabinBusPoint(u,huabinBusStop.front+1.16);
  p.strip('white',[apron(-13),apron(13)],-.578,.117);
  for (const s of [-1,1]) for (let u=13.72;u<32;u+=1.24)
    p.strip('white',[apron(s*u),apron(s*(u+.58))],-.578,.119);
  for (const points of longruiMargins) p.strip('white',points,-.614,.116);
  for (const points of longwuStopBars) p.strip('white',points,-.614,.276);

  // Shared straight / right-turn arrow before Longrui Road.
  const arrow = (w: number,z: number): Vec3 => {
    const [x,v] = longwuPoint(1,12524.85+z,-2.04+w);
    return [x,-.614,v];
  };
  p.quad('white',arrow(-.1,-1.13),arrow(-.1,2.14),arrow(.1,2.14),arrow(.1,-1.13));
  p.tri('white',arrow(-.42,-1.13),arrow(.42,-1.13),arrow(0,-2.54));
  p.quad('white',arrow(.1,.51),arrow(.1,.79),arrow(.696,.247),arrow(.696,-.033));
  p.tri('white',arrow(.696,-.29),arrow(.696,.476),arrow(1.273,.093));
}
