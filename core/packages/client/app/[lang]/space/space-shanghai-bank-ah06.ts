import * as THREE from 'three';
import { block } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// North of Wangjiang Station 15. The Huangpu bank is way/71118319, the
// inland cycleway way/441860473. Between them the air photo shows a dense
// water-side belt, a narrow pale trace and a much more open meadow.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214317/439037
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// https://academy.turenscape.com/project/detail/443.html
// Species mix, tidal profile, individual forks and dimensions are estimates.
const shore=[[-3447.5,8491.6],[-3437.2,8529.4],[-3429.6,8554.5],[-3400.5,8629.4]];
const cycle=[[-3400.4,8495.9],[-3398.7,8505.3],[-3392.7,8541.8],[-3385.1,8577.1]];
const ox=-3410,oz=8500,ground=-1.062;
function abscissa(line:number[][],s:number) {
  const z=oz+s;
  const n=line.findIndex(([,b])=>b>=z);
  const [a,b]=line[n-1], [c,d]=line[n];
  return a+(c-a)*(z-b)/(d-b)-ox;
}
const point=(x:number,y:number,z:number):Vec3=>[x,y,z];

// Shared section for the ground mesh and the root elevations. The outer
// toe rises out of the -0.5 m river. The last strip descends beside the
// existing pavement without covering its triangles.
function section(z:number):Vec3[] {
  const x=abscissa(shore,z), toe=abscissa(cycle,z)-1.34;
  const ripple=Math.sin(.24*z)*.39+Math.sin(.42*z)*.13;
  return [
    [x+.022,-.501,z],[x+1.44+ripple,-.372,z],[x+4.58+ripple,-.164,z],
    [x+9.3+ripple*2,.21+ripple*.24,z],[x+16.25+ripple,.15,z],
    [x+19.41+ripple*2,-.086,z],[x+20.41+ripple*2,-.102,z],
    [x+24.17+ripple,-.257,z],[toe-3.14,-.646,z],[toe,-.681,z],
  ];
}
const stations=[0,1.85,2.8,5.3,8,11,14,17,20,23,26,29.4,32,35,38,41.8,45,48,51,54.5,57,60,63,66,68,68.8,70];
const sections=stations.map(z=>{
  const row=section(z);
  // Both neighbouring banks grade to the same level below the pavement.
  if(z===0||z===70) for(const p of row) p[1]=-1.006;
  return row;
});
function floor(x:number,z:number) {
  const end=stations.findIndex(t=>t>=z);
  const i=Math.max(1,end), t=(z-stations[i-1])/(stations[i]-stations[i-1]);
  const a=sections[i-1], b=sections[i];
  const j=Math.max(1,a.findIndex((p,k)=>p[0]+(b[k][0]-p[0])*t>=x));
  // Sample the same two triangles as the bank, even at a change of pitch.
  const left=a[j-1],right=b[j];
  const d=left[0]+t*(right[0]-left[0]);
  return left[1]+t*(right[1]-left[1])+(x-d)*(x<d
    ? (right[1]-b[j-1][1])/(right[0]-b[j-1][0])
    : (a[j][1]-left[1])/(a[j][0]-left[0]));
}

export const bankAH06:ShanghaiSite={
  key:'bankAH06',ways:[],replanted:['way/700036316'],
  build(lots,material) {
    const {g,finish,group}=block('Houtan north tidal grove',[ox,oz],lots,material);
    // Author vertical coordinates directly in world metres.
    g.group.position.y=0;
    const batch=(role:string,hex:number,plant=true)=>{
      const m=finish(role,hex,0,.925);
      return new Members(g,plant?bedding(m):m);
    };
    const loam=batch('Tidal silt',0x887456,false),turf=batch('Meadow',0x8ea55a),
      bark=batch('Split bark',0x645043,false),deep=batch('Lower canopy',0x22473a),
      laurel=batch('Evergreen',0x356548),green=batch('Sun foliage',0x56843e),
      willow=batch('Silver willow',0x86a653),straw=batch('Reed flowers',0xd3bd78),
      rush=batch('Reed blades',0x87903d);
    for (const m of [rush,straw,willow]) m.material.side=THREE.DoubleSide;
    let state=850613;
    const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const jitter=()=>rand()-.5;

    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      for(let j=1;j<a.length;j++){
        const mat=j===1||j===6?loam:j===2?rush:j===3||j===4?laurel:turf;
        mat.quad(a[j-1],b[j-1],b[j],a[j]);
      }
      for(const j of [0,a.length-1]){
        const p=a[j],q=b[j];
        const low=point(p[0],ground,p[2]),high=point(q[0],ground,q[2]);
        if(j===0)loam.quad(low,high,q,p);
        else loam.quad(p,q,high,low);
      }
    }

    // Asymmetric lobes on actual branch tips. The windward margins have
    // independent radii and the underside is darker than the upper leaves.
    function lobe(pos:Vec3,r:number,h:number,leaf:Members,sides=6) {
      const [x,y,z]=pos,angle=rand()*Math.PI*2;
      const top=point(x+r*.32*jitter(),y+h*.89,z+r*.47*jitter());
      const base=point(x,y-h*.64,z);
      const a:Vec3[]=[],b:Vec3[]=[];
      for(let i=0;i<sides;i++){
        const t=angle+Math.PI*2*(i+rand()*.21)/sides;
        const d=r*(.79+rand()*.29);
        a.push([x+Math.cos(t)*d,y-h*(.16+rand()*.25),z+Math.sin(t)*d]);
        b.push([x+Math.cos(t+.26)*d*.71,y+h*(.23+rand()*.36),z+Math.sin(t+.26)*d*.76]);
      }
      for(let i=0;i<sides;i++){
        const j=(i+1)%sides;
        deep.triangle(base,a[i],a[j]);
        leaf.quad(a[i],b[i],b[j],a[j]);
        (leaf===laurel&&rand()>.58?green:leaf).triangle(b[i],top,b[j]);
      }
    }

    function grove(x:number,z:number,h:number,r:number,type:number,root=floor(x,z)) {
      const dx=jitter()*r*.33,dz=jitter()*r*.25;
      const start=point(x,root-.148,z);
      const fork=point(x+dx,root+h*((type===2 ? .208 : .333)+dx*.116),z+dz);
      const bole=point(x+dx*.53,root+h*.851,z+dz*.69);
      bark.strut(start,fork,h*.035,6);
      bark.strut(fork,bole,h*.021,5);
      const n=type===2?9:8,angle=rand()*6.283;
      const leaf=type===0?laurel:type===1?willow:type===2?deep:green;
      for(let j=0;j<n;j++) {
        const t=angle+2.4*j+jitter()*.34, v=j/(n-1);
        const len=r*(type===2 ? .64-.53*v*v : .57+.14*Math.sin(v*3.8)-.32*v*v);
        const u=.13+v*.84;
        const joint=point(fork[0]+(bole[0]-fork[0])*u,fork[1]+(bole[1]-fork[1])*u,fork[2]+(bole[2]-fork[2])*u);
        const tip=point(joint[0]+Math.cos(t)*len,joint[1]+h*(.048+rand()*.138),joint[2]+Math.sin(t)*len);
        bark.strut(joint,tip,h*(.016-.009*v),4);
        const tint=j%4===0&&type!==1?green:leaf;
        const dr=r*(type===2 ? .69-.29*v : .588)*(.79+.36*rand());
        lobe(tip,dr,h*(type===2 ? .154 : .193),tint);
        if(type===1&&v<.78){
          for(let k=-2;k<=2;k++){
            const a=t+k*.45;
            const [px,py,pz]=tip;
            const end=point(px+dr*Math.cos(a)*1.18,py-h*(.19+rand()*.184),pz+dr*Math.sin(a)*1.18);
            const mid=point(px+dr*Math.cos(a)*1.04,py-h*.094,pz+dr*Math.sin(a)*1.04);
            const other=point(mid[0]-.286*Math.sin(a),mid[1]+.13,mid[2]+.286*Math.cos(a));
            willow.triangle(tip,mid,other);
            willow.triangle(mid,end,other);
          }
        }
      }
    }

    // Water-side broadleaf stands, taller narrow trees behind and small
    // openings to the river. Distances are horizontal offsets from the edge.
    for(const [z,d,h,r,kind] of [
      [4.1,6.5,7.9,2.7,0],[7.7,11.2,9.2,3.72,3],[12.8,6.74,8.15,3.37,1],
      [16.35,11.8,8.82,3.32,0],[20.63,6.18,7.83,3.09,0],[24.6,12,10.31,3.72,3],
      [28.2,7.6,9.63,3.87,0],[33.87,10.8,8.74,3.44,1],[38.4,6.11,7.53,3.08,0],
      [41.44,12.97,8.94,3.26,3],[46.7,7.43,9.83,3.84,0],[50.39,11.87,8.27,3.18,0],
      [55.84,6.7,9.62,3.56,1],[60.52,10.7,9.16,3.69,3],[65.7,7.2,8.82,2.83,0],
      [5.6,15.9,10.72,2.06,2],[10.44,15.1,11.74,2.31,2],[14.75,16.42,10.47,2.11,2],
      [37.72,15.3,11.42,2.2,2],[44.89,16.62,12.15,2.03,2],[58.28,16.1,10.68,2.21,2],
      [63.1,15.3,11.7,2.08,2],[66.85,16.7,9.7,1.91,2],
      [8.38,31.33,6.45,2.11,3],[24.76,30.1,6.34,2.47,0],
      [47.88,28.3,6.03,2.45,1],[59.64,29.47,6.74,2.31,3],
    ]) grove(abscissa(shore,z)+d,z,h,r,kind);

    // Retain the small planted court itself and replace its two old
    // canopy seeds. Its grass is a separate existing surface at -0.75 m.
    grove(-3378.3-ox,27.3,8.43,3.25,0,-.75);
    grove(-3365.2-ox,35.5,7.36,3.14,3,-.75);

    for(let i=0;i<49;i++){
      const z=1.7+rand()*66.6,d=i%3===0?15.7+rand()*1.16:4.87+rand()*8.3;
      const x=abscissa(shore,z)+d;
      lobe([x,floor(x,z)+.24,z],.65+rand()*.81,.91+rand()*.81,i%4===0?willow:i%3===0?green:laurel,5);
    }
    // Individually bent reed fans follow the toe. Occasional pale seed
    // heads catch the low light against the dark undersides of the trees.
    for(let i=0;i<189;i++){
      const z=1.2+rand()*67.6, d=1.24+rand()*2.98;
      const x=abscissa(shore,z)+d,y=floor(x,z)-.102;
      const h=.81+rand()*.968+.27*Math.cos(z*.64);
      for(let n=0;n<4;n++){
        const t=i*2.4+n*1.57,dx=Math.cos(t),dz=Math.sin(t);
        const a=point(x,y,z),b=point(x+.191*dx,y+h*.72,z+.191*dz);
        const c=point(b[0]-.12*dz,b[1]+.031,b[2]+.12*dx);
        const tip=point(x+.411*dx-.086,y+h*(.81+.31*rand()),z+.422*dz);
        const mat=n===0?willow:rush;
        mat.triangle(a,b,c);
        mat.triangle(b,tip,c);
        if(n===1&&i%2===0)straw.triangle(tip,[tip[0]+.086,tip[1]-.08,tip[2]+.116],
          [tip[0]-.103,tip[1]+.276,tip[2]+.09]);
      }
    }
    for(const m of [loam,turf,bark,deep,laurel,green,willow,straw,rush]) m.flush();
    return group();
  },
};
