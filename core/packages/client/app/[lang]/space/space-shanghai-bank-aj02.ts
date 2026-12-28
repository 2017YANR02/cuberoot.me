import { IcosahedronGeometry } from 'three';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { block, front, localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { inset } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Northwest forecourt. The CCTN site plan and ground-floor drawing locate
// the slot under the west overhang, the segmented beds and the gate.
// The evening aerial shows a planted walk along the north property line.
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://www.openstreetmap.org/relation/14895239
const centre: Point = [39,28];
const level = -.16;
const shop = front([-37,1.69],[12.33,-16.96]);
const avenue = (x: number) => -37.08-.28*x;
const boundary = (x: number) => -29-(x+85)*34/94;

export const bankAJ02: ShanghaiSite = {
  key: 'bankAJ02', ways: [], requires: ['relation/14895239'],
  build(lots,material) {
    const {g,finish,group} = block('Junkang northwest forecourt',[-3099,8901],lots,material);
    const m = {
      stone: new Members(g,exteriorFinish(finish('Flamed paving',0xb8b3a5,.04,.78,.043),'terrace')),
      strip: new Members(g,exteriorFinish(finish('Grey granite',0x797b78,.08,.66,.031),'ashlar')),
      dark: new Members(g,finish('Tree grilles and rails',0x414340,.41,.51,.012)),
      bronze: new Members(g,finish('Champagne metal',0xb6a487,.56,.36,.093)),
      bark: new Members(g,finish('Trunks and seats',0x765440,.045,.78,.017)),
      lawn: new Members(g,huangpuParkFinish(finish('Ground cover',0x526e38,.015,.89,.025),'shrub')),
      lime: new Members(g,huangpuParkFinish(finish('Clipped shrubs',0x849445,.02,.91,.026),'shrub')),
      lamp: new Members(g,finish('Warm path lighting',0xffdfae,.18,.33,2.24)),
    };
    const leaves=plantMaterial(finish('Tree foliage',0xdbe5b7,.018,.92,.024));
    function slab(points:Plan,top:number,mat:Members,low=level-.24) {
      g.extrude({points},low,top-low,mat.material);
    }
    // Clip paving to the shared 34 m court, the two radial seams and
    // the inner side of the Yaojiang Road verge. All levels are local.
    const at=(angle:number, r:number):Point => [
      centre[0]+Math.cos(angle*Math.PI/180)*r,centre[1]+Math.sin(angle*Math.PI/180)*r,
    ];
    const edge=(angle:number, north:boolean) => {
      const t=angle*Math.PI/180, c=Math.cos(t), s=Math.sin(t);
      const dist=north ? (boundary(39)-28)/(s+c*34/94) : (39+76-.584*28)/(.584*s-c);
      return at(angle,dist);
    };
    const corner=(-76+.584*boundary(0))/(1+.584*34/94);
    const apron:Plan=[edge(-174,false),[corner,boundary(corner)],edge(-123,true)];
    for(let i=0;i<=17;i++)apron.push(at(-123-3*i,34.012));
    slab(apron,level,m.stone,-.57);
    // Granite margins along the north walk and the sheltered approach.
    const line=(x:number,d:number):Point=>[x,avenue(x)+d];
    for(const [left,right,d,w] of [[-77,-7,1.2,.33],[-78,-8,-.42,.12],[-78,-12,-5.2,.24],
      [-78,-18,-11.65,.23],[-76,-14,-10.81,.072]]) {
      slab([line(left,d),line(right,d),line(right,d+w),line(left,d+w)],level+.013,m.strip);
    }
    function bed(f:Face,u:number,z:number,w:number,d:number,round:number):Plan {
      const points:Plan=[];
      for(let j=0;j<4;j++) {
        const x=u+(j===0||j===3?1:-1)*(w*.5-round);
        const y=z+(j<2?1:-1)*(d*.5-round);
        for(let i=0;i<3;i++) {
          const a=(j+i/2)*Math.PI*.5;
          points.push(planPoint(f,x+round*Math.cos(a),y+round*Math.sin(a)));
        }
      }
      return points;
    }
    function planting(f:Face,u:number,z:number,w:number,d:number,n:number) {
      const rim=bed(f,u,z,w,d,Math.min(w*.28,d*.32,1.46));
      slab(rim,level+.197,m.strip);
      slab(inset(rim,.128),level+.228,m.lawn);
      const count=Math.ceil(w/1.95);
      for(let i=0;i<count;i++) {
        const x=u+((i+.5)/count-.5)*(w-.49);
        const r=.71+.097*Math.sin(x+z*5);
        const shrub=new IcosahedronGeometry(1,0).rotateZ(x*.57).scale(r*1.71,r*.84,d*.379);
        const p=f(x,.182,z+.077*Math.sin(i*2.83));
        const b=f(u,0,z), a=f(u+1,0,z);
        shrub.rotateY(-Math.atan2(a[2]-b[2],a[0]-b[0]));
        g.add(shrub,i%4===1?m.lime.material:m.lawn.material,p);
      }
      for(let i=0;i<n;i++) {
        const x=u+(i-(n-1)/2)*w/(n+.21);
        const h=7.21+1.19*Math.sin(x*.89+2.7*z);
        tree(g,f(x,-.26,z),h,h*.375,m.bark.material,leaves);
        for(const sign of [-1,1]) {
          m.bronze.strut(f(x+sign*.91,.07,z+.26),f(x,1.86,z),.047);
          solid(m.dark,f,[x+sign*.72,.149,z-d*.37],[.34,.23,.34]);
          solid(m.lamp,f,[x+sign*.72,.281,z-d*.37],[.245,.046,.245]);
        }
      }
    }
    // The curb returns around a clear 8.45 m landing under the entrance
    // canopy. The existing steps stop 30 mm above the paving.
    const entry=5.6;
    const walk = (l:number,r:number,near:number,far:number) => [
      planPoint(shop,l,near),planPoint(shop,r,near),planPoint(shop,r,far),planPoint(shop,l,far),
    ] as Plan;
    slab(walk(entry-4.36,entry+4.36,3.802,14.62),level+.016,m.strip);
    slab(walk(entry-4.07,entry+4.07,3.84,14.39),level+.034,m.stone);
    for(let i=0;i<8;i++) {
      solid(m.strip,shop,[entry,level+.036,4.64+1.27*i],[8.15,.009,.039]);
    }
    for(const sign of [-1,1]) {
      for(let i=0;i<5;i++)solid(m.lamp,shop,[entry+sign*4.214,level+.027,4.38+i*2.44],[.101,.026,.52]);
    }
    // Narrow bands of contrasting stone pick up the entrance grid.
    for(const d of [2.68,3.13,11.47,11.92,15.01]) {
      for(const [u,v] of [[-10.6,1.15],[10.05,39.86]]) {
        const y=level+.008;
        m.strip.quad(shop(u,y,d),shop(u,y,d+.086),shop(v,y,d+.086),shop(v,y,d));
      }
    }
    for(const u of [-9.9,-2.1,12.3,20.06,27.82,35.58]) {
      const y=level+.01;
      m.strip.quad(shop(u,y,2.68),shop(u,y,15.09),shop(u+.073,y,15.09),shop(u+.073,y,2.68));
    }
    planting(shop,-8.17,7.74,6.47,4.06,1);
    planting(shop,-1.31,7.74,4.43,4.06,0);
    planting(shop,14.84,7.77,5.47,4.1,1);
    planting(shop,23.29,7.77,5.93,4.1,1);
    planting(shop,31.79,7.77,8.56,4.18,0);

    // The boundary walk continues across the neighbouring forecourt.
    const northFace=localFace(0,avenue(0),Math.atan(-.28));
    planting(northFace,-32.58,-7.71,17.21,4.31,1);
    planting(northFace,-54.82,-7.71,17.79,4.31,1);
    const westFace=localFace(-66.14,0,Math.atan2(1,.584));
    planting(westFace,-8.33,0,23.6,4.23,2);

    // Stone floor below the cantilever and its short planted return.
    const shade:Plan=[[-47.38,5.58],[-39.42,2.81],[-30.24,17.41],[-38.46,17.46]];
    slab(shade,level+.016,m.strip);
    slab(inset(shade,.53),level+.031,m.dark);
    const rim=front(shade[0],shade[1]);
    for(const y of [.53,.987])m.bronze.strut(rim(-4.14,y,.03),rim(4.14,y,.03),.059);
    for(let i=0;i<8;i++)m.dark.strut(rim(-4.14+i*8.28/7,level,.03),rim(-4.14+i*8.28/7,.99,.03),.052);
    for(let j=0;j<5;j++) {
      const a=j/5,b=(j+1)/5;
      const along=(t:number,u:number):Point=>[-46.43+7.94*t+u,5.66+11*t-.21*u];
      slab([along(a,0),along(b,0),along(b,.23),along(a,.23)],level+.05,m.bronze);
    }
    // Strips across the covered lower landing describe its change of direction.
    for(let i=0;i<14;i++) {
      const z=6.12+i*.737;
      const x=-45.91+(z-6.12)*.748;
      m.strip.quad([x,level+.044,z],[x+.068,level+.044,z+.087],
        [x+5.17,level+.044,z-.837],[x+5.102,level+.044,z-.924]);
    }
    function seat(f:Face,u:number,z:number) {
      for(const s of [-1,1])solid(m.strip,f,[u+s*1.24,.048,z],[.22,.406,.58]);
      for(let j=0;j<5;j++)solid(m.bark,f,[u,.291,z+.14*(j-2)],[3.56,.089,.116]);
      solid(m.lamp,f,[u,.197,z+.182],[2.19,.03,.055]);
    }
    seat(shop,14.84,5.19);
    seat(shop,23.29,5.19);
    seat(shop,-7.49,5.18);
    seat(westFace,-5.8,-2.62);

    function light(f:Face,u:number,z:number,h:number) {
      const p=f(u,level,z);
      m.dark.strut(p,f(u,h,z),.112,7);
      solid(m.dark,f,[u,.067,z],[.29,.47,.29]);
      if(h>2) {
        m.bronze.strut(f(u,h-.18,z),f(u,h-.18,z+.73),.077);
        solid(m.dark,f,[u,h-.205,z+.76],[.326,.13,.78]);
        solid(m.lamp,f,[u,h-.282,z+.76],[.302,.047,.67]);
      } else {
        solid(m.lamp,f,[u,h-.086,z],[.159,.174,.159]);
        solid(m.dark,f,[u,h+.022,z],[.196,.061,.196]);
      }
    }
    for(const x of [-10.81,1.104,10.29,19.21,28.1,36.64]) light(shop,x,5.28,.694);
    for(const x of [-75.52,-57.83,-42.52,-21.29]) light(northFace,x,-3.58,4.07);
    for(const x of [-15.6,-5.22,4.36,11.47]) light(westFace,x,3.45,.842);
    for(const batch of Object.values(m)) batch.flush();
    return group();
  },
};
