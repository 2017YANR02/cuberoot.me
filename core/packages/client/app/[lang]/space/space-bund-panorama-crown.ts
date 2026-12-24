import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace, ribbon, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';
import type { PanoramaPaint } from './space-bund-panorama';

const pair = [-1, 1];
const n = 32;
const count = (length:number) => Array.from({length},(_,i)=>i);

// Two curved shoulders meet in a pointed ridge. The top edge is a single
// profile shared by the stepped front screen, the laylights and each rib.
export function panoramaCrown(g:CityGeometry,m:PanoramaPaint,font:Font,cornice:number,roof:number) {
  const depth=22.73;
  const toe=roof-1.97, tip=roof+15.685;
  const threshold=cornice-5.51;
  const arch=(s:number,k:number):Point=>{
    const t=k/n,v=1-t;
    return [
      s*(9.76*v*v*v+3*9.118*v*v*t+3*6.783*v*t*t),
      toe*v*v*v+3*(roof+6.176)*v*v*t+3*(tip-2.071)*v*t*t+tip*t*t*t,
    ];
  };
  const section=[
    ...count(n+1).map(i=>arch(-1,i)),
    ...count(n).map(i=>arch(1,n-1-i)),
  ];
  const face = localFace(0,0,0);
  for (const s of pair) {
    const u=15.35*s;
    // Two independent corner name bands remain visible from either bank.
    g.box([10.947,2.391,.084],[u,roof-1.901,-.226],m.pale);
    lettering(g,face,font,labels.panoramaName,[u,roof-1.909,-.155],9.418,1.761,m.gold,.277);
    for (const k of count(4)) {
      for (const h of [-.418,.418])g.box([.59,.106,.182],[u+(k-1.5)*2.354,roof-1.907+h,-.211],m.bronze);
      const dx=(k-1.5)*2.348;
      g.box([.81,.092,.135],[u+dx,roof-.644,.061],m.bronze);
      g.beam([u+dx,roof-.644,.059],[u+dx,roof-.714,.522],.071,m.bronze);
      g.box([.58,.154,.238],[u+dx,roof-.736,.522],m.dark);
      g.box([.492,.032,.133],[u+dx,roof-.82,.506],m.lamp);
    }
  }
  const glass=(profile:Point[],z:number,d:number,material:THREE.Material)=>{
    const shape=new THREE.Shape(profile.map(([x,y])=>new THREE.Vector2(x,y)));
    const body=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,steps:1});
    g.add(body,material,[0,0,z]);
  };
  glass([[-3.092,threshold],[-3.092,cornice+.056],[-9.773,cornice+.056],
    ...section,[9.773,cornice+.056],[3.092,cornice+.056],[3.092,threshold]],-.379,.312,m.glazing);
  glass([[-9.76,roof+.312],...section.slice(4,-4),[9.76,roof+.312]],-depth-.067,.164,m.teal);

  // Vault cells are continuous between transverse ribs. Their rolled
  // green-copper perimeter follows the same curve as the upper glass.
  const strip=(z:number,amount:number):Vec3[]=>section.map(([x,y],i)=>{
    const a=section[Math.max(i-1,0)],b=section[Math.min(i+1,n*2)];
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    return [x-dy/length*amount,y+dx/length*amount,z];
  });
  const cover=(z0:number,z1:number,h:number,material:THREE.Material)=>
    ribbon(g,strip(z1,h),strip(z0,h),material);
  const rib=(z:number,wide:number,h:number,heavy:boolean)=>{
    cover(z+wide/2,z-wide/2,h,heavy?m.cap:m.copper);
    ribbon(g,strip(z+wide/2,h),strip(z+wide/2,-.026),m.copper);
    ribbon(g,strip(z-wide/2,-.026),strip(z-wide/2,h),m.copper);
    if(heavy) {
      // Close the inward soffit at the two ends of the vault. At an
      // oblique angle it lies between the foremost rib and the glass.
      if(z===0 || Math.abs(z+depth)<.001) {
        ribbon(g,strip(z+wide/2,-.026),strip(z-wide/2,-.026),m.copper);
      }
      for (const s of pair)cover(z+s*(wide*.372)+.042,z+s*(wide*.372)-.042,h+.017,m.copper);
    }
  };
  const span=depth/6;
  for(let i=0;i<6;i++) {
    const v=-i*span;
    cover(v,v-span,0,m.roof);
    rib(v-span/2,.086,.078,false);
  }
  for(let i=0;i<=6;i++)rib(-i*span,i===0?.94:.584,i===0?.599:.36,true);
  for(let k=1;k<n*2;k+=2) {
    const [x,y]=section[k];
    g.box([.054,.059,depth+.054],[x,y+.022,-depth/2],m.anodised);
  }
  g.box([.182,.187,depth+.228],[0,tip+.078,-depth/2],m.cap);

  // Obtain the exact chord of the curved glass for a given level.
  const radius=(y:number)=>{
    for (let i=0;i<n;i++) {
      const a=section[i],b=section[i+1];
      if (b[1]>=y)return -(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
    }
    return 0;
  };
  const height=(x:number)=>{
    for (let i=0;i<n;i++) {
      const a=section[i],b=section[i+1];
      if(b[0]>=-Math.abs(x))return a[1]+(b[1]-a[1])*(-Math.abs(x)-a[0])/(b[0]-a[0]);
    }
    return tip;
  };
  for (const k of count(5)) {
    g.box([.041,cornice-threshold,.078],[(k-2)*1.013,(cornice+threshold)/2,-.039],m.anodised);
  }
  for (const k of count(4)) {
    g.box([6.123,.057,.076],[0,threshold+.253+k*1.63,-.033],m.anodised);
  }
  for (const i of count(16)) {
    const y=cornice+.411+1.241*i;
    const half=y<=toe?9.682:radius(y);
    g.box([2*half,.041,.078],[0,y,-.04],m.anodised);
    if(y>roof+.734)g.box([2*half,.079,.117],[0,y,-depth-.123],m.anodised);
  }
  for (const j of count(15)) {
    const x=(j-7)*1.224, y=height(x);
    g.box([.053,y-cornice-.047,.103],[x,(y+cornice)/2,-.015],m.anodised);
    g.box([.076,y-roof-.398,.137],[x,(y+roof+.398)/2,-depth-.126],m.anodised);
  }
  // The upper public rooms sit behind a darker horizontal strip of glass.
  // Add the reveals and interior louvers while keeping the pointed tip clear.
  const level=tip-8.278;
  const roomRadius=radius(level+1.8)-.219;
  g.box([roomRadius*2,2.682,.093],[0,level+.393,.047],m.teal);
  for(const k of count(13)) {
    const step=roomRadius*2/13,x=(k-6)*step;
    g.box([step-.121,2.091,.083],[x,level+.418,.098],m.windows[[0,3,2,1,2,4,1][k%7]]);
    g.box([.087,2.716,.129],[x-step/2,level+.417,.117],m.anodised);
  }
  for(const s of pair)g.box([2*roomRadius+.218,.109,.149],[0,level+.427+s*1.347,.15],m.zinc);
  const truss=1.067;
  for(const s of pair) {
    g.box([.576,1.923,.892],[s*10.014,toe-.921,.004],m.copper);
    g.box([.648,.136,.961],[s*10.021,toe+.037,.006],m.cap);
    for(const z of [.661,truss]) {
      g.beam([s*.365,threshold-.14,z],[s*.365,tip+.415,z],.09,m.anodised,.094,true);
    }
    for(const k of [0,1,2]) {
      const source=threshold+6.467+k*8.264;
      const end=source+(k===2?1.624:5.197);
      const width=radius(Math.min(tip-.082,end));
      g.beam([s*.351,source,truss],[s*width,end,.49],.106,m.anodised,.108,true);
      g.box([.238,.239,.178],[s*width,end,.493],m.bronze);
    }
  }
  for (const k of count(23)) {
    const y=threshold+.154+k*1.221;
    g.box([.821,.071,.497],[0,y,.875],m.anodised);
    if(k<22)for(const s of pair) {
      const a=(k%2===0?1:-1)*.19;
      g.beam([s*.362,y,.865+a],[s*.362,y+1.228,.865-a],.044,m.zinc);
    }
  }
  g.box([1.458,.294,1.389],[0,threshold-.228,.621],m.anodised);
  g.beam([0,tip-.26,.847],[0,tip+5.881,.847],.127,m.zinc,.127,true);
  g.beam([0,tip+5.881,.847],[0,tip+7.298,.847],.069,m.zinc,.069,true);
  g.add(new THREE.SphereGeometry(.121,8,5),m.signal,[0,tip+5.88,.847]);
  for(const s of pair) {
    g.beam([0,tip+1.497,.851],[s*2.41,height(2.41)+.104,-.133],.036,m.zinc);
    for(const k of count(3)) {
      const z=-4.195-4.487*k;
      const x=s*(15.336-k*1.315);
      g.box([2.564,1.312,3.718],[x,roof+1.02,z],m.zinc);
      for(const j of count(8))g.box([2.693,.045,3.741],[x,roof+.414+j*.137,z],m.anodised);
      for(const end of pair) {
        const u=z+.878*end;
        g.add(new THREE.CylinderGeometry(.761,.785,.151,16),m.dark,[x,roof+1.69,u]);
        for (const j of count(6)) {
          const a=j*Math.PI/3;
          g.add(new THREE.BoxGeometry(1.481,.041,.032).rotateY(a/2),m.cap,[x,roof+1.763,u]);
        }
      }
    }
  }
  // Low walkways and folded pipe runs give scale to the roof equipment
  // when viewed along the bridge from above.
  for(const s of pair) {
    const h=roof+.489;
    for(const z of [-3.731,-8.143,-12.538]) {
      const x=s*(16.687+.292*z);
      g.beam([x,h,z],[s*10.428,h,z],.203,m.anodised,.203,true);
      g.beam([s*10.428,h,z],[s*10.428,h+.562,z],.204,m.anodised,.204,true);
      g.beam([s*10.428,h+.562,z],[s*9.291,h+.562,z],.167,m.zinc,.167,true);
    }
    for(const d of [.86,1.308])g.beam([s*(10.136+d),h+.009,-1.616],[s*(10.136+d),h+.009,-19.982],.141,m.zinc,.141,true);
    for(const k of count(26)) {
      const z=-23.317-.536*k,x=s*(8.648+k*-.12);
      g.box([1.087,.086,.494],[x,h-.028,z],m.zinc);
    }
    for(const x of [5.143,5.544]) {
      const u=s*x;
      g.beam([u,h+.263,-22.13],[u,h+.263,-37.015],.192,m.anodised,.192,true);
      for(const k of count(6))g.box([.313,.314,.178],[u,h+.136,-23.78-2.407*k],m.zinc);
    }
  }
  for(let k=0;k<4;k++) {
    const z=-25.61-k*3.541;
    g.box([9.155,1.378,2.934],[0,roof+1.04,z],m.zinc);
    for(const j of count(22))g.box([.071,.157,2.791],[-4.019+j*.384,roof+1.724,z],m.anodised);
  }
}
