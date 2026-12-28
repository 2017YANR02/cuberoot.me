import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, type Face, type Lot, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The terminal and the ferry landing share the bearing of the surveyed quay.
// All levels are measured from the group's -0.65 m datum. The river is at .15.
export const bearing=.028;
export const street=.27, terrace=4.32, third=7.83, roof=11.22;
export const pontoon=1.014, boatZ=54.66, upper=pontoon+2.875;
export const pair=[-1,1] as const;
export const front=localFace(0,0,Math.PI), back=localFace(0,0,0);
export const rect=(a:number,b:number,c:number,d:number):Plan=>[[a,c],[b,c],[b,d],[a,d]];
export const atHeight=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];

export function ferryKit(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('Qinhuangdao Road Ferry',[1227.6,198.66],lots,material);
  const {g,finish}=site;
  const m={
    white:finish('white render',0xe7e6dd,.026,.682,.134),
    trim:finish('porcelain enamel',0xf0f1eb,.173,.331,.23),
    stone:exteriorFinish(finish('granite pavement',0xbfb7a6,.069,.69,.088),'court'),
    tile:exteriorFinish(finish('terrazzo',0x999692,.08,.415,.218),'terrace'),
    asphalt:exteriorFinish(finish('felt roof',0x50535a,.083,.69,.024),'tarmac'),
    wall:finish('warm grey plaster',0xd3cfbf,.046,.694,.197),
    dark:finish('window rebates',0x1f2d35,.34,.344,.056),
    iron:finish('steel posts',0x44515c,.495,.353,.082),
    black:finish('fenders',0x181e24,.083,.607,.044),
    steel:finish('stainless rails',0xbbc6cc,.644,.225,.152),
    zinc:finish('galvanised frames',0x8c9ca7,.411,.392,.134),
    marineGlass:architecturalGlass(finish('tinted cabin glass',0x517380,.125,.201,.023)),
    glass:regentGlass(finish('clear safety glass',0x94b5bd,.087,.172,.022)),
    wood:exteriorFinish(finish('teak planks',0xa36036,.075,.413,.216),'timber'),
    oak:finish('maple lattice',0xdfad70,.044,.529,.283),
    teak:finish('carved hardwood',0x74371e,.093,.322,.171),
    navy:finish('ferry signs',0x103a74,.139,.384,.265),
    sky:finish('awning blue',0x498bb4,.146,.402,.216),
    amber:finish('ferry yellow',0xffbe0e,.098,.364,.248),
    lime:finish('chartreuse glass',0xe1d980,.096,.258,.224),
    teal:finish('teal upholstery',0x24706c,.068,.592,.218),
    red:finish('red enamel',0xc02e35,.176,.365,.229),
    brick:finish('pontoon red',0x984737,.19,.619,.171),
    leaf:bedding(finish('planting',0x548138,.018,.727,.149)),
    warm:galleryLight(finish('book lights',0xffdfac,.038,.318,1.35)),
    lamp:galleryLight(finish('opal lamps',0xe3f5ff,.062,.312,1.25)),
    led:galleryLight(finish('red displays',0xff422c,.021,.437,1.073)),
    green:galleryLight(finish('ticket readers',0x64f8c3,.045,.331,1.144)),
  };
  const stocks=new Map<THREE.Material,Members>();
  function batch(mat:THREE.Material) {
    let b=stocks.get(mat);
    if(!b){b=new Members(g,mat);stocks.set(mat,b);}
    return b;
  }
  function bar(mat:THREE.Material,a:Vec3,b:Vec3,w:number,d=w,n=4) {
    batch(mat).strut(a,b,w,n,d);
  }
  function box(mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number) {
    g.box([w,h,d],[x,y,z],mat);
  }
  function plate(mat:THREE.Material,f:Face,u:number,y:number,v:number,w:number,h:number,d:number) {
    panel(g,f,[w,h,d],[u,y,v],mat);
  }
  function slab(mat:THREE.Material,p:Plan,y:number,h:number,holes?:Plan[]) {
    g.extrude({points:p,holes},y-h,h,mat);
  }
  function disk(mat:THREE.Material,x:number,y:number,z:number,r:number,h:number,top=r,n=12) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,[x,y,z]);
  }
  function pane(f:Face,x0:number,x1:number,lo:number,hi:number,v=0,mat=m.glass) {
    batch(mat).quad(f(x0,lo,v),f(x1,lo,v),f(x1,hi,v),f(x0,hi,v),0,0,hi-lo,x1-x0);
  }
  const posts=new Set<string>();
  function guard(path:Vec3[],metal=m.iron,h=1.085,spacing=1.62,grip=metal,courses=3) {
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/spacing));
      bar(grip,atHeight(a,h),atHeight(b,h),.064,.052);
      for(let j=0;j<courses;j++){
        const y=.152+(h-.345)*j/Math.max(1,courses-1);
        bar(metal,atHeight(a,y),atHeight(b,y),.022);
      }
      for(let j=0;j<=n;j++){
        const p:Vec3=[a[0]+j*(b[0]-a[0])/n,a[1]+j*(b[1]-a[1])/n,a[2]+j*(b[2]-a[2])/n];
        const key=p.map(v=>Math.round(v*1e3)).join(',');
        if(posts.has(key))continue;
        posts.add(key);
        bar(metal,p,atHeight(p,h),.052);
      }
    }
  }
  function plant(x:number,y:number,z:number,r:number) {
    disk(m.trim,x,y+.69*r,z,.64*r,1.38*r,.89*r,10);
    disk(m.teak,x,y+1.4*r,z,.815*r,.045*r);
    const colors=[batch(m.leaf),batch(m.teal)];
    for(let i=0;i<13;i++){
      const leaves=colors[i%7===4?1:0];
      const a=i*2.397+x*.79-z*.31,c=Math.cos(a),s=Math.sin(a),w=1.694-i*.086;
      const p=(u:number,v:number,h:number):Vec3=>[x+(c*u-s*v)*r,y+h*r,z+(s*u+c*v)*r];
      const l=p(.54*w,.197,2.23+i*.103),k=p(.54*w,-.197,2.23+i*.103);
      const t=p(w,0,1.844+i*.168),base=p(0,0,1.36),mid=p(.54*w,0,2.358+i*.103);
      if(i%4===1&&r>.192){
        const bud=p(.683,0,3.341+.376*Math.sin(i));
        bar(m.leaf,p(.211,0,1.387),bud,r*.051);
        g.add(new THREE.IcosahedronGeometry(r*.112,0),m.red,bud);
      }
      leaves.triangle(base,l,mid);leaves.triangle(l,t,mid);leaves.triangle(base,mid,k);leaves.triangle(k,mid,t);
      leaves.triangle(base,t,l);leaves.triangle(t,base,k);
    }
  }
  function group() {
    for(const b of stocks.values()) b.flush();
    const result=site.group();
    for(const child of result.children as THREE.Mesh[])child.geometry.rotateY(-bearing);
    return result;
  }
  return {g,m,font,batch,bar,box,plate,slab,disk,pane,guard,plant,group};
}
export type FerryKit=ReturnType<typeof ferryKit>;
