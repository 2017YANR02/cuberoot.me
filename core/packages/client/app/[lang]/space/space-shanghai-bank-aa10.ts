import { block, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Park, west of Junkang Financial Plaza. Looking south from Horizon
// Plaza one sees two rows of mature trees separated by the red running
// track, with a narrow lawn against the cycle path and a clearing to the south.
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_r.jpg
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214323/439040
// OSM 298135192 and 71118319 share these bank vertices. 441860473 is
// the inland bikeway. Follow the separate mapped running track, rounding
// its two bends and easing to the south lawn. Crowns and heights are estimates.
// https://www.openstreetmap.org/way/730658599
const bank: Plan = [[-3349.8,8755.9],[-3295.4,8893.2],[-3275.6,8947.5],[-3252.3,9006.3]];
const cycle: Plan = [[-3250.9,8803.7],[-3218.2,8861.8],[-3181.5,8922],[-3165.4,8950.1],[-3146.1,8980.6],[-3132,9008.6]];
const lane: Plan = [[-3282.55,8860],[-3282.47,8868],[-3282.1,8873.5],[-3279.98,8878],
  [-3262.8,8910],[-3259.46,8915.4],[-3254.42,8921],[-3212.3,8964],[-3207.65,8969.1],
  [-3203.3,8975],[-3186.6,8996],[-3177,9006.3]];
const centre: Point = [-3234,8933];
const point = (x: number,y: number,z: number): Vec3 => [x-centre[0],y,z-centre[1]];
function east(line: Plan, z: number) {
  const i = line.findIndex((p,j) => j>0 && p[1]>=z);
  const [x0,z0] = line[i-1], [x1,z1] = line[i];
  return x0 + (x1-x0)*(z-z0)/(z1-z0);
}
const shore = (z: number) => east(bank,z);
const track = (z: number) => east(lane,z);

// Eastings from the river, traced as groups rather than individual surveyed
// trees. Leave the breaks on either side of the track near the south lawn.
const groves = [
  [8865,14,34,43,53,62,75], [8872,15,31,40,48,58,67,78],
  [8879,14,33,49,64,73], [8886,17,39,57,69,81],
  [8893,14,34,43,52,63,74,85], [8900,20,41,58,70,79,89],
  [8907,14,35,46,53,64,75,86], [8915,20,44,56,70,89],
  [8923,16,39,49,59,67,87,96], [8931,14,22,35,56,72,82,93],
  [8939,16,28,40,62,73,86,96], [8947,13,32,45,65,79,90,98],
  [8955,17,26,42,50,67,84,94], [8963,15,24,34,44,71,78,90,100],
  [8970,14,30,39,50,57,75,85,98], [8978,20,32,43,54,78,87,97],
  [8986,14,21,35,46,56,80,91], [8994,17,29,39,48,82,88,98],
  [9001,14,23,34,44,82,94,106],
];

export const bankAA10: ShanghaiSite = {
  key: 'bankAA10', ways: [],
  // The green polygon continues into the northern grove past z=8860.
  // Retire its 37 centroid instances once, retaining lawn and mapped roads.
  replanted: ['way/298135192'],
  build(lots, material) {
    const {g,finish,group} = block('Yaohua north woodland',centre,lots,material);
    const coping = new Members(g, exteriorFinish(finish('Light granite coping',0xcecbc0,.012,.83,.044),'ashlar'));
    const ash = new Members(g, exteriorFinish(finish('Cast concrete',0x91887d,.015,.9,.032),'cladding'));
    const trackBed = new Members(g, exteriorFinish(finish('Red running strip',0xb26062,.018,.91,.038),'tarmac'));
    const wood = new Members(g, finish('Cycle asphalt and posts',0x373b34,.034,.86,.029));
    const lamp = new Members(g, finish('Warm lenses',0xffdfac,.09,.44,2.31));
    const meadow = new Members(g, bedding(finish('Grassy verge',0x80a552,.006,.95,.062)));
    const lower = new Members(g, bedding(finish('Evergreen understory',0x2e5838,.004,.92,.042)));
    const upper = new Members(g, bedding(finish('Broadleaf growth',0x4b793f,.005,.87,.054)));
    const leaf = new Members(g, plantMaterial(finish('Twig sprays',0xb4cd8b,.006,.9)));
    let seed = 4917614;
    function random() {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }

    // Constant-z sections give a shared edge with the next reach. Only
    // the wall toe enters the river. The mapped low walk lies under the crest.
    function section(z: number,u: number,y: number) {
      return point(shore(z)+u*1.07,y,z);
    }
    const bends = [8860,8893.2,8947.5,9006.3];
    for (let i=1; i<bends.length; i++) {
      const z0=bends[i-1],z1=bends[i];
      function course(m: Members,u: number,h: number,v: number,k: number) {
        m.quad(section(z0,u,h),section(z1,u,h),section(z1,v,k),section(z0,v,k),
          u,z0-8860,u+Math.hypot(v-u,k-h),z1-8860);
      }
      course(ash,-.295,-1.23,-.295,2.695);
      course(wood,-.311,.07,-.311,.43);
      course(wood,-.307,2.51,-.307,2.61);
      course(ash,-.295,2.695,-.34,2.695);
      course(coping,-.34,2.695,-.34,2.985);
      course(coping,-.34,2.985,.34,2.985);
      course(coping,.34,2.985,.34,2.72);
      course(coping,.34,2.72,4.14,2.72);
      course(meadow,4.14,2.72,11.5/1.07,-.18);
      // The dark rails are set on the wall cap, clear of the walk.
      for (const h of [3.31,3.62,3.96]) wood.strut(section(z0,-.00355,h),section(z1,-.00355,h),h>3.9 ? .074 : .035);
      const bays=Math.round((z1-z0)/2.72);
      for (let j=0;j<bays;j++) {
        const z=z0+(z1-z0)*(j+.5)/bays;
        wood.strut(section(z,-.00355,2.976),section(z,-.00355,3.96),.062);
        if (j%4===1) {
          wood.strut(section(z,-.299,.43),section(z,-.299,2.69),.03);
          ash.strut(section(z,.34,2.727),section(z,4.14,2.727),.023);
        }
      }
    }

    // Offset the runner lane from the measured riverside line, maintaining
    // the open margin between the red lane and the existing bicycle path.
    const cuts = [...new Set([...bends,...lane.map(p=>p[1]),...cycle.slice(1,-1).map(p=>p[1])])].sort((a,b)=>a-b);
    function strip(m: Members,z0: number,z1: number,left: (z: number)=>number,right: (z: number)=>number,h: number) {
      m.quad(point(left(z0),h,z0),point(left(z1),h,z1),point(right(z1),h,z1),point(right(z0),h,z0),
        0,z0-8860,right(z0)-left(z0),z1-8860);
    }
    for (let j=1;j<cuts.length;j++) {
      const a=cuts[j-1],b=cuts[j];
      strip(meadow,a,b,z=>shore(z)+11.23,z=>track(z)-1.49,-.053);
      strip(meadow,a,b,z=>track(z)+1.49,z=>east(cycle,z)-2.53,-.053);
      strip(wood,a,b,z=>east(cycle,z)-2.55,z=>east(cycle,z)+2.55,.047);
      strip(trackBed,a,b,z=>track(z)-1.425,z=>track(z)+1.425,.036);
      for (const sign of [-1,1]) {
        const side = (m: Members,x0: number,x1: number,h: number) => {
          const p=point(x0,-.14,a), q=point(x1,-.14,b), u=point(x0,h,a), v=point(x1,h,b);
          if (sign<0) m.quad(p,q,v,u);
          else m.quad(q,p,u,v);
        };
        side(wood,east(cycle,a)+2.55*sign,east(cycle,b)+2.55*sign,.047);
        side(coping,track(a)+1.5*sign,track(b)+1.5*sign,.036);
        strip(coping,a,b,z=>east(cycle,z)+2.4*sign-.04,z=>east(cycle,z)+2.4*sign+.04,.057);
        strip(coping,a,b,z=>track(z)+1.4625*sign-.0375,z=>track(z)+1.4625*sign+.0375,.036);
      }
    }
    for (let z=8861;z<9004;z+=3.6) {
      strip(coping,z,z+1.35,v=>east(cycle,v)-.054,v=>east(cycle,v)+.054,.066);
    }
    function light(x: number,z: number,base: number,h: number) {
      const post = (dx:number,y:number)=>point(x+dx,y+base,z);
      wood.strut(post(0,-.15),post(0,h),.094,5);
      wood.strut(post(0,-.14),post(0,.3),.174,6);
      wood.strut(post(0,h),post(-.54,h+.11),.088);
      wood.strut(post(-.39,h+.08),post(-.94,h+.08),.204,4,.104);
      lamp.strut(post(-.43,h+.009),post(-.91,h+.009),.17,4,.054);
    }
    for (const z of [8875.8,8902.7,8929.6,8956.6,8983.6]) light(shore(z)+4.27,z,2.72,4.06);
    for (const z of [8867.5,8892.1,8916.7,8940.1,8963.8,8988.3]) light(track(z)+2.2,z,-.05,3.26);

    // A closed, off-centre two-tier silhouette keeps the woodland opaque
    // across the river. Individual branch sprays break its edge at eye level.
    const sprayNormals: Vec3[] = [];
    const canopyNormals = new Map<string,Vec3>();
    const vertexId = (x:number,y:number,z:number) => [Math.fround(x),Math.fround(y),Math.fround(z)].join(',');

    function crown(x: number,z: number,h: number,r: number,shrub=false) {
      const spin=random()*Math.PI*2, spread=.76+random()*.34;
      const root=point(x,-.23,z), hub=point(x+.23-random()*.46,shrub ? -.19 : h*.39,z+.28-random()*.56);
      const peak=point(x+(.5-random())*r*.65,h*.92,z+(.5-random())*r*.53);
      if (!shrub) {
        wood.strut(root,hub,.029*h,4);
        // Small ground-cover islands are sunk at the edge of the upper lawn.
        const drape = (i:number): Vec3 => {
          const a=spin+(i%7)*Math.PI*2/7;
          const d=(.45+.075*Math.cos(3*a))*r;
          return point(x+Math.cos(a)*d,-.064,z+Math.sin(a)*d*1.08);
        };
        const base = point(x,-.014,z);
        for (let i=0;i<7;i++) {
          upper.triangle(base,drape(i+1),drape(i));
        }
        for (let j=0;j<2;j++) {
          const a=spin+j*2.81;
          const fork: Vec3 = [root[0]*.3+hub[0]*.7,root[1]*.3+hub[1]*.7,root[2]*.3+hub[2]*.7];
          wood.strut(fork,point(x+Math.cos(a)*r*.47,h*.549,z+Math.sin(a)*r*.47),.014*h,3);
        }
      }
      const n=shrub?5:8, low:Vec3[]=[], high:Vec3[]=[];
      for (let j=0;j<n;j++) {
        const a=spin+2*Math.PI*j/n, d=(.63+random()*.28)*r, e=(.51+random()*.39)*r;
        low.push(point(x+d*Math.cos(a),h*((shrub ? .025 : .35)+random()*.16),z+d*Math.sin(a)*spread));
        high.push(point(x+e*Math.cos(a+.27),h*(.6+random()*.26),z+e*Math.sin(a+.27)*spread));
      }
      // Share normals at every seam of a crown, including the boundary
      // between shaded and young foliage which use separate material slots.
      for (const p of [...low,...high,hub,peak]) {
        const dx=(p[0]-root[0])/r, dy=(p[1]/h-.55)*2.27, dz=(p[2]-root[2])/(r*spread);
        const inv=1/Math.hypot(dx,dy,dz);
        canopyNormals.set(vertexId(...p),[dx*inv,dy*inv,dz*inv]);
      }
      const top=random()<.22 ? meadow : upper;
      for(let j=0;j<n;j++) {
        const k=(j+1)%n;
        lower.triangle(hub,low[j],low[k]);
        (random()<.63?lower:upper).quad(low[j],high[j],high[k],low[k]);
        (random()<.18?upper:top).triangle(high[j],peak,high[k]);
      }
      const sprays=shrub?7:21;
      for (let j=0;j<sprays;j++) {
        const a=spin+2.4*j, c=Math.cos(a),s=Math.sin(a);
        const v=(j+random())/sprays, d=r*(.74-.43*v*v+random()*.22);
        const cy=h*(.46+.395*v), half=(.32+.17*random())*r;
        const spray=(u:number,w:number) => point(
          x+c*(d+w*half*.54)-s*u*half*.56,
          cy+half*(w*(.71+v*.22)+u*.21),
          z+s*(d*spread+w*half*.54)+c*u*half*.56);
        const rise=.21+v*.74, scale=1/Math.hypot(1,rise);
        sprayNormals.push([c*scale,rise*scale,s*scale]);
        leaf.quad(spray(-1,-1),spray(-1,1),spray(1,1),spray(1,-1),.002,.995,.445,.005);
      }
    }
    for (const [row,...offsets] of groves) {
      for (const offset of offsets) {
        const z=row+(random()-.5)*4.5;
        const x=shore(z)+offset+random()*2.5-1.25;
        if (x>=east(cycle,z)-5 || Math.abs(x-track(z))<4.7) continue;
        const h=7.55+random()*4.45+Math.sin((z-8875)*.083)*1.19;
        crown(x,z,h,Math.min(5.7,h*(.398+random()*.145),(z-8860)*.74,(9006.3-z)*.74));
      }
    }
    for (const [z,u] of [[8872,17],[8890,34],[8918,65],[8933,24],[8957,40],[8970,91],[8981,34],[8996,80]]) {
      for (let k=0;k<5;k++) {
        const v=z+(k-2)*1.84;
        crown(shore(v)+u+random()*2.4-1.2,v,1.05+random()*1.09,1.36+random()*.82,true);
      }
    }
    for (const m of [coping,ash,trackBed,wood,lamp]) m.flush();
    for (const m of [meadow,lower,upper]) m.flush(geometry => {
      const {position,normal} = geometry.attributes;
      for (let i=0;i<position.count;i++) {
        const v = canopyNormals.get(vertexId(position.getX(i),position.getY(i),position.getZ(i)));
        if (v) normal.setXYZ(i,...v);
      }
    });
    leaf.flush(geometry => {
      // Light the branch by its position in the crown, not the cutout plane.
      const normals = geometry.getAttribute('normal');
      for (let i=0;i<normals.count;i++) normals.setXYZ(i,...sprayNormals[Math.floor(i/6)]);
    });
    return group();
  },
};
