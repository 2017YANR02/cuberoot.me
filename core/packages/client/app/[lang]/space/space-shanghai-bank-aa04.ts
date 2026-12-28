import { riverFinish } from './space-bund-river-finish';
import { between, block, length, localFace, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Park at the mouth of the Chuanyang. The 2019 drawing shows a
// jogging trail, a separate cycle track and a lawn south of the white hall.
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// Later tree cover and the open hardstanding are visible in the 2025 aerial.
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// Earlier north view, including the two paths and tall, narrow roadside trees.
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// Shared bank of OSM 298135192 with 71118319 and 39089120, ODbL.
// Heights, lamp spacing, individual trees and the running line are estimates.
const origin: Point = [-2950,9880];
const local = ([x,z]:Point): Point => [x-origin[0],z-origin[1]];
const edge: Plan = [
  [-3010.4,9815],[-3003,9845.6],[-2995.7,9864.2],[-2984.3,9884.1],
  [-2970.3,9903.5],[-2947.6,9926.2],[-2921.8,9946.9],[-2892.7,9962.8],
  [-2890,9963.637931],
];
const bank = edge.map(local);
const stations = [0];
for (let i=1;i<bank.length;i++) stations.push(stations[i-1]+length(bank[i-1],bank[i]));
const deck = 2.72;

// Mitred sections meet the adjoining wharf and park on straight survey
// cuts. d is the distance inland. y is relative to the -0.65 m datum.
function section(i:number,d:number): Point {
  if (i===0) return [bank[0][0]+d*Math.hypot(1,7.4/30.6),bank[0][1]];
  if (i===bank.length-1) return [bank[i][0],bank[i][1]-1.04705*d];
  // A full offset at the last, short segment would fold the toe across
  // the x=-2890 cut. Keep it on the same side as the paving and coping.
  if (i===bank.length-2 && d>4.39) {
    return between(offsetPoint(bank,i,-4.39),local([-2891.08,9951.92]),(d-4.39)/6.11);
  }
  return offsetPoint(bank,i,-d);
}
function at(s:number,d:number,y:number): Vec3 {
  let i=0;
  while (i+2<bank.length && s>stations[i+1]) i++;
  const t=(s-stations[i])/(stations[i+1]-stations[i]);
  const [x,z]=between(section(i,d),section(i+1,d),t);
  return [x,y,z];
}

const runner: Plan = [
  [-2968,9815],[-2965.2,9817.4],[-2958.3,9817.8],[-2954.5,9819],
  [-2950.9,9821.6],[-2943.6,9832.1],[-2938.4,9841.3],[-2933.1,9852.6],
  [-2926.8,9862.1],[-2921.3,9867],[-2915.8,9870.5],[-2912.1,9873.6],
  [-2909.3,9877.5],[-2906.2,9886.1],[-2903.8,9890.2],[-2900.7,9893.2],
  [-2896.4,9895.4],[-2890,9896],
];
// OSM 441860473 under the cycleway, up to the approach to the bridge.
const cycle: Plan = [[-2930.08,9815],[-2904.9,9842.2],[-2890,9858.361]];
const lamps = [9.6,44.1,80.4,120.3,151.1,184.75];

// Crown centres selected in the open spaces between the two paths, the
// service yard and OSM 1382595830. The south meadow stays open to the river.
// Last column distinguishes broad crowns, columnar trees and small trees.
const grove: [number,number,number,number,number][] = [
  [-2978.2,9818.7,3.9,10.2,0],[-2984.8,9819.3,3.7,11.7,0],[-2933.5,9819.3,2.8,13.5,1],
  [-2989.2,9819.5,4.3,11.5,0],[-2905.7,9820.1,3.38,10.5,0],[-2941.6,9821.3,4.3,11.7,0],
  [-2930.2,9822.9,2.8,13.6,1],[-2913.1,9822.9,4.6,11.3,0],[-2974.5,9823.4,3.94,11.9,0],
  [-2935.9,9823.6,3.9,10.1,0],[-2898.6,9823.8,2.43,9.7,0],[-2991.5,9825.2,4.6,10.2,0],
  [-2984.8,9826.6,3.68,11,0],[-2926.8,9826.6,3,14.3,1],[-2930.7,9827.3,5.4,9.2,0],
  [-2908.4,9828.8,4.4,9.3,0],[-2893.8,9829.7,4.2,9.3,0],[-2923.4,9830.2,2.4,14.3,1],
  [-2937.6,9830.6,4.3,10.4,0],[-2900.1,9830.9,5,8.6,0],[-2920.1,9833.8,3.3,14.9,1],
  [-2934.5,9834.3,3.9,9.6,0],[-2894.5,9836.9,5,11.4,0],[-2922.9,9837,4.1,9.7,0],
  [-2916.8,9837.4,2.5,11.6,1],[-2932.9,9839.2,4.5,8.6,0],[-2926.8,9839.9,4,11.7,0],
  [-2913.4,9841.1,2.5,12.3,1],[-2917,9841.2,4.4,9.4,0],[-2923.3,9844.2,4.6,10.1,0],
  [-2910.1,9844.7,2.8,14.4,1],[-2929.9,9845.2,4,11.2,0],[-2916.3,9847,3.7,11.8,0],
  [-2906.7,9848.3,2.8,13.8,1],[-2922.6,9851.4,3.7,9.4,0],[-2903.3,9852,3.3,15,1],
  [-2913.2,9852.4,5.2,9.2,0],[-2921,9855.5,5.3,10.5,0],[-2900,9855.6,2.7,12.3,1],
  [-2896.7,9859.2,3.1,12.9,1],[-2912.5,9860.4,4.8,12,0],[-2901.7,9861.3,4.7,11.6,0],
  [-2895.4,9862.7,4.4,11.1,0],[-2907.7,9865.3,4.4,10.5,0],[-2901.4,9868.9,5.1,9.6,0],
  [-2905.6,9873.1,3.7,10,0],[-2896.4,9874.5,4.7,11.5,0],[-2924.7,9879,2.96,11.1,0],
  [-2915.2,9879.1,3.8,10.3,0],[-2919.7,9882.2,4.9,9.1,0],[-2929.8,9882.4,3.1,10.5,0],
  [-2934.2,9887.5,4.2,10.2,0],[-2928.7,9889.9,3.7,9.7,0],[-2894,9890.1,3.7,9.9,0],
  [-2938.1,9891.9,4.3,10.5,0],[-2944.3,9893.3,4.2,9.4,0],[-2941.7,9898.8,2.9,7.6,2],
  [-2950.8,9899.3,2.64,7.4,2],[-2945.7,9899.3,3.1,6.8,2],[-2895.8,9901,3.4,8.4,2],
  [-2949.5,9903,3.4,8.2,2],[-2898.8,9903.9,3.6,8.9,2],[-2896.5,9919.2,3.1,8.8,2],
  [-2903,9931.8,3.9,7.7,2],
];

export const bankAA04: ShanghaiSite = {
  key:'bankAA04', ways:[],
  build(lots,material) {
    const {g,finish,group}=block('Yaohua Park river bend',origin,lots,material);
    const green=riverFinish(finish('Graded lawns and early growth',0x708c45,.011,.95,.064),'grass');
    const evergreen=bedding(finish('Shaded foliage',0x294f36,.011,.92,.046));
    const m = {
      granite:new Members(g,riverFinish(finish('Tide wall and kerbs',0xb1ada5,.041,.87,.084),'granite')),
      ink:new Members(g,exteriorFinish(finish('Asphalt and dark posts',0x383334,.045,.81,.048),'tarmac')),
      path:new Members(g,riverFinish(finish('Promenade flags',0x8b8784,.038,.81,.058),'esplanade')),
      red:new Members(g,exteriorFinish(finish('Running track',0x974e43,.024,.85,.079),'tarmac')),
      warm:new Members(g,finish('Shielded lights',0xffcf8f,.034,.38,1.87)),
      turf:new Members(g,green),
      shade:new Members(g,evergreen),
      understory:new Members(g,evergreen),
      leaf:new Members(g,bedding(finish('Camphor canopy',0x456931,.013,.89,.068))),
      tips:new Members(g,green),
      twig:new Members(g,plantMaterial(finish('Outer branches',0xb2d288,.003,.9,.028))),
    };
    // Cut the crest back by 22 cm at the lowest orange stair. The inner
    // face is retained vertically against the forecourt, and opens out to
    // two grass slopes beyond it. This keeps the white hall apron clear.
    const crest=(s:number)=>4.39-.22*Math.max(0,1-Math.abs(s-102.2)/6);
    const toe=(s:number)=>crest(s)+6.11*Math.min(1,Math.max(0,(25-s)/6,(s-106)/5));
    // Two links to the lower level, including the mapped junction of
    // 1038601338 and 1382595830. Door fronts stay at their original grade.
    const steps=[[13.1,16.9],[113.14,116.48]];
    const marks=[...stations,19,25,96.2,102.2,106,108.2,111,...steps.flat()].sort((a,b)=>a-b);
    for (let i=1;i<marks.length;i++) {
      const a=marks[i-1], b=marks[i], w=b-a;
      const panel=(mat:Members,d:number,h:number,e:number,k:number)=>{
        mat.quad(at(a,d,h),at(b,d,h),at(b,e,k),at(a,e,k));
      };
      panel(m.granite,0,-1.23,0,.084);
      panel(m.ink,0,.084,0,.49);
      panel(m.granite,0,.49,0,2.69);
      panel(m.ink,0,2.69,-.045,2.695);
      panel(m.granite,-.045,2.695,-.045,2.985);
      panel(m.granite,-.045,2.985,.635,2.985);
      panel(m.granite,.635,2.985,.635,2.69);
      panel(m.granite,.635,2.69,0,2.69);
      const joints=Math.ceil(w/4.6);
      for (let j=1;j<joints;j++) {
        const t=a+w*j/joints;
        m.ink.quad(at(t-.016,-.014,.49),at(t+.016,-.014,.49),
          at(t+.016,-.014,2.69),at(t-.016,-.014,2.69));
      }
      // UVs encode visibility and the contribution of each real luminaire,
      // shared with the other Bund esplanades in the Shanghai scene.
      const n=Math.ceil(w/1.9);
      for (let j=0;j<n;j++) {
        const u=a+w*j/n, v=a+w*(j+1)/n;
        const point=(s:number,r:number)=>at(s,.635+r*(crest(s)-.635),deck);
        const level=(s:number,r:number)=>{
          const l=Math.min(...lamps.map(t=>Math.abs(s-t)));
          return .76*Math.max(0,1-(l*l+((r-.71)*3.6)**2)/38)**3;
        };
        const uv=(s:number,r:number):Point=>[r===0?.73:r===1?.86:1,level(s,r)];
        for(let k=0;k<3;k++) {
          const l=k/3,r=(k+1)/3;
          m.path.triangle(point(u,l),point(v,l),point(v,r),...uv(u,l),...uv(v,l),...uv(v,r));
          m.path.triangle(point(u,l),point(v,r),point(u,r),...uv(u,l),...uv(v,r),...uv(u,r));
        }
      }
      if (steps.some(([s])=>s===a)) continue;
      const u=at(a,crest(a),deck),v=at(b,crest(b),deck);
      const z=at(a,toe(a),0),q=at(b,toe(b),0);
      const face=toe(a)>crest(a) || toe(b)>crest(b) ? m.turf : m.granite;
      face.quad(u,v,q,z);
      m.granite.quad(z,q,at(b,toe(b),-.19),at(a,toe(a),-.19));
    }
    // The wharf's southern stairs arrive at the ground-level route.
    m.granite.quad(at(0,0,-.16),at(0,0,deck),at(0,4.39,deck),at(0,4.39,-.16));
    m.turf.triangle(at(0,4.39,-.16),at(0,4.39,deck),at(0,10.5,-.16));
    for (const [a,b] of steps) {
      const pitch=6.11/16;
      for(let i=0;i<16;i++){
        const d=4.39+i*pitch,h=deck-i*.17;
        m.granite.quad(at(a,d,h),at(b,d,h),at(b,d+pitch,h),at(a,d+pitch,h));
        m.granite.quad(at(a,d+pitch,h),at(b,d+pitch,h),at(b,d+pitch,h-.17),at(a,d+pitch,h-.17));
        m.granite.triangle(at(a,d,h),at(a,d+pitch,h),at(a,d+pitch,h-.17));
        m.granite.triangle(at(b,d,h),at(b,d+pitch,h-.17),at(b,d+pitch,h));
      }
      for (const s of [a+.11,b-.11]) {
        m.ink.strut(at(s,4.39,deck+.94),at(s,10.5,.94),.074);
        for (const k of [0,4,8,12,16]) {
          const bottom=deck-k*.17;
          m.ink.strut(at(s,4.39+k*pitch,bottom-.032),at(s,4.39+k*pitch,bottom+.94),.069);
        }
      }
    }
    for(const s of lamps) {
      const [x,,z]=at(s,3.94,deck), [u,,v]=at(s,2.94,deck);
      const f=localFace(x,z,Math.atan2(v-z,u-x));
      drum(m.ink,f,0,0,deck-.04,deck+.32,.136,.121,6,false,false);
      drum(m.ink,f,0,0,deck+.32,deck+3.91,.084,.053,6,false,false);
      m.ink.strut(f(0,deck+3.89),f(.16,deck+4.09),.104);
      m.ink.strut(f(.16,deck+4.09),f(.96,deck+4.09),.142,4,.102);
      m.warm.strut(f(.46,deck+4.008),f(.927,deck+4.008),.14,4,.079);
      m.ink.quad(at(s-.73,-.019,2.176),at(s+.73,-.019,2.176),
        at(s+.73,-.019,2.36),at(s-.73,-.019,2.36));
      m.warm.quad(at(s-.59,-.031,2.205),at(s+.59,-.031,2.205),
        at(s+.59,-.031,2.31),at(s-.59,-.031,2.31));
    }

    function route(points:Plan,mat:Members,half:number,lines:number,weight:number,y:number,scale:number) {
      const p=points.map(local);
      function point(i:number,d:number,h:number):Vec3 {
        if (i===0) return [p[0][0]-d,h,p[0][1]];
        if (i===p.length-1) return [p[i][0],h>y ? y+.011 : h,p[i][1]+d*scale];
        const [x,z]=offsetPoint(p,i,d);
        return [x,h,z];
      }
      for(let i=1;i<p.length;i++) {
        const run=(memb:Members,d:number,e:number,h:number,k=h)=>{
          memb.quad(point(i-1,d,h),point(i-1,e,k),point(i,e,k),point(i,d,h));
        };
        run(mat,-half,half,y);
        run(mat,-half,-half,-.124,y);
        run(mat,half,half,y,-.124);
        for(const d of [-lines,lines])run(m.granite,d-weight/2,d+weight/2,y+(points===runner?.012:.011));
      }
    }
    route(cycle,m.ink,2.36,2.18,.093,.053,1.475);
    route(runner,m.red,1.825,1.66,.081,.07,1);

    // Continue the lower flat-headed lights from the station along
    // both paths. The luminaires project back over the paved surface.
    for (const [east,south,yaw] of [
      [-2958,9820.3,-1.46],[-2935.3,9853.9,-.57],[-2908.3,9888.7,-.58],
      [-2915,9826.6,2.39],[-2896,9847.6,2.39],
    ]) {
      const [x,z]=local([east,south]);
      const f=localFace(x,z,yaw);
      drum(m.ink,f,0,0,-.25,.32,.107,.103,5,false,false);
      drum(m.ink,f,0,0,.32,4.04,.067,.049,5,false,false);
      m.ink.strut(f(-.069,4.045),f(.646,4.045),.155,4,.102);
      m.warm.strut(f(.128,3.972),f(.593,3.972),.127,4,.059);
    }

    // Shallow grass knoll in the opening towards the bridge, between
    // the mapped transverse walk and the toe of the river embankment.
    const lawn:Plan=[
      [-2946.2,9914.4],[-2933.5,9905.8],[-2924.5,9899.7],[-2913.4,9893.6],
      [-2909,9894.2],[-2904.3,9899.4],[-2902.7,9905.3],[-2899.9,9915.4],
      [-2899.4,9922.7],[-2906.6,9931.6],[-2918.7,9929.2],[-2931.2,9924.7],
    ];
    const meadow=local([-2920.4,9914.7]);
    const grass=(i:number,r:number):Vec3=>{
      const [x,z]=between(meadow,local(lawn[i]),r);
      return [x,-.138+(.59+.23*Math.cos(x*.28+z*.142))*(1-r*r),z];
    };
    for(let i=0;i<lawn.length;i++) {
      const j=(i+1)%lawn.length;
      m.turf.triangle(grass(0,0),grass(j,.25),grass(i,.25));
      for(const f of [.25,.5,.75]){
        m.turf.quad(grass(i,f),grass(j,f),grass(j,f+.25),grass(i,f+.25));
      }
    }

    // The angular upper branches carry separate, overlapping sprays.
    // Each has two uneven rims, a low skirt and a displaced crown. The
    // longitudinal and radial variation retains the silhouette from the
    // opposite bank, even when the twig atlas falls below a pixel.
    let seed=160404;
    const rand=()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    };
    const tau=2*Math.PI;
    const normals=new Map<Members,Vec3[]>();
    function spray(mat:Members,c:Vec3,r:number,h:number,angle:number,n:number) {
      const [x,y,z]=c;
      const up:Vec3=[x+(.29-rand()*.58)*r,y+h,z+(.29-rand()*.58)*r];
      const low:Vec3=[x,y-h*.78,z];
      const ring=(k:number)=>Array.from({length:n},(_,i):Vec3=>{
        const a=angle+tau*(i+.35*k+(rand()-.5)*.31)/n;
        const w=r*(.83+rand()*.23)*(.99-.18*k);
        return [x+w*Math.cos(a),y+h*(k*.8-.42+rand()*.35),z+w*Math.sin(a)];
      });
      const lower=ring(0),upper=ring(1);
      function face(batch:Members,a:Vec3,b:Vec3,d:Vec3) {
        batch.triangle(a,b,d);
        const ns=normals.get(batch)??[];
        for (const p of [a,b,d]) {
          ns.push([(p[0]-x)/r,(p[1]-y)/h+.19,(p[2]-z)/r]);
        }
        normals.set(batch,ns);
      }
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        face(m.shade,low,lower[i],lower[j]);
        face(mat,lower[i],upper[i],lower[j]);
        face(mat,upper[i],upper[j],lower[j]);
        face(mat,up,upper[j],upper[i]);
      }
    }
    const soil=-.098;
    for (const [east,south,radius,h,kind] of grove) {
      const [x,z]=local([east,south]);
      // Retain the two perpendicular survey cuts even at full leaf.
      const r=Math.min(radius,(-2890-east)/1.47,(south-9815)/1.47);
      const tall=kind===1, young=kind===2;
      const rot=tau*rand();
      const fork=soil+h*(tall?.44:.35);
      const trunk=localFace(x,z,rot);
      drum(m.ink,trunk,0,0,soil-.18,fork+.28*h,h*.0188,h*.0066,5,false,false);
      // Woodland shadows taper into the original municipal turf.
      const shadeRing:Vec3[]=[];
      for (let j=0;j<8;j++) {
        const a=rot+j*tau/8, t=r*(.49+rand()*.195);
        shadeRing.push([x+t*Math.cos(a),soil+.007+rand()*.013,z+t*Math.sin(a)]);
      }
      const centre:Vec3=[x,soil+.095,z];
      for(let j=0;j<8;j++) {
        m.understory.triangle(centre,shadeRing[(j+1)%8],shadeRing[j]);
      }
      const light=rand()>.74 || young;
      for(let j=0;j<5;j++) {
        const a=rot+2.39996*j+rand()*.42;
        const peak=j===4;
        const w=peak?r*.115:r*(.48+rand()*.126);
        const top=soil+h*(peak?.825:.48+.058*j+.057*rand());
        const tip:Vec3=[x+w*Math.cos(a),top,z+w*Math.sin(a)];
        const b=peak?.72:tall?.65:.6;
        m.ink.strut([x,fork+j*h*.031,z],tip,h*(.012-.00136*j),3);
        const sun=light ? m.tips : m.leaf;
        const mat=peak || j===3 ? sun : j===0 || rand()<.37 ? m.shade : m.leaf;
        spray(mat,tip,r*(b+.118*rand()),h*(tall?.228:.185)+r*.069,a,j<3?5:6);
        // Tilt sprays away from the heart of the tree, using the same
        // foliage UV window as the adjacent grove at River View Post 16.
        for(let k=0;k<3;k++) {
          const t=a+(k-1)*1.28+rand()*.47, dx=Math.cos(t), dz=Math.sin(t);
          const extent=r*(.68+.11*rand()), width=r*(.18+rand()*.125);
          const lift=h*(peak?.17:.118)+r*.09, tilt=rand()-.5;
          const point=(w:number,f:number):Vec3=>[
            tip[0]+f*extent*dx-w*dz, top+(f-.22)*lift+w*tilt, tip[2]+f*extent*dz+w*dx,
          ];
          m.twig.quad(point(-width,.13),point(-width,1),point(width,1),point(width,.13),
            .002,.995,.445,.005);
        }
      }
      if (rand()<.61) {
        const a=rot+2.3,t=r*.47;
        const base:Vec3=[x+t*Math.cos(a),soil+.34,z+t*Math.sin(a)];
        spray(rand()>.69?m.leaf:m.shade,base,r*.383,.63+rand()*.76,a,5);
      }
    }
    // Two drifts of low shrubs stop short of the steps. The gap between
    // them keeps the grass slope legible from the bridge.
    for (const start of [118.83,169.25]) {
      for(let j=0;j<9;j++){
        const d=8.76+rand()*.74;
        const c=at(start+j*1.34,d,deck*(10.5-d)/6.11+.19);
        spray(j%4===2 ? m.tips : m.leaf,c,.82+rand()*.41,.47+rand()*.34,j*2.4,5);
      }
    }
    for (const batch of Object.values(m)) {
      const shade=normals.get(batch);
      batch.flush(geometry=>{
        if (!shade) return;
        const n=geometry.attributes.normal;
        for(let i=0;i<n.count;i++) {
          const v=shade[i];
          const x=v[0]+n.getX(i)*.56, y=v[1]+n.getY(i)*.56, z=v[2]+n.getZ(i)*.56;
          const inv=1/Math.hypot(x,y,z);
          n.setXYZ(i,x*inv,y*inv,z*inv);
        }
      });
    }
    return group();
  },
};
