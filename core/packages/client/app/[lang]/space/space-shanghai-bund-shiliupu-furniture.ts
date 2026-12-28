import { CylinderGeometry, IcosahedronGeometry, TorusGeometry } from 'three';
import { between, length, type Face, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { lamps, northPoint } from './space-shanghai-bund-shiliupu-gardens';
import { box, pointIn, type Shiliupu } from './space-shanghai-bund-shiliupu-kit';
import { frontage, gardenPlots, local, pavement, quay } from './space-shanghai-bund-shiliupu-plan';

function lantern({g,m}:Shiliupu,[x,z]:Point,i:number) {
  const angle=Math.atan2(lamps[Math.min(i+1,lamps.length-1)][1]-lamps[Math.max(0,i-1)][1],
    lamps[Math.min(i+1,lamps.length-1)][0]-lamps[Math.max(0,i-1)][0]);
  const f=frontage(x,z,angle);
  const y=pavement(z);
  // The four spreading wires meet the corners of the square reflector,
  // with the lamp recessed in the collar and aimed at its opal underside.
  const mast=(a:number,b:number,r:number,t:number,q:Members)=>
    g.add(new CylinderGeometry(t,r,b-a,8,1,true),q.material,f(0,y+(a+b)*.5));
  box(m.dark,f,0,y+.016,0,.375,.067,.375,false);
  mast(.035,.22,.159,.136,m.alloy); mast(.218,.68,.128,.119,m.rail);
  mast(.67,3.78,.096,.072,m.alloy);
  mast(3.72,3.84,.097,.129,m.dark); mast(3.84,3.94,.13,.17,m.lamp);
  box(m.dark,f,0,y+.434,-.12,.103,.219,.015);
  for(const u of [-1,1])for(const v of [-1,1]) {
    m.alloy.strut(f(.07*u,y+3.78,.07*v),f(.488*u,y+4.96,.488*v),.021);
  }
  box(m.lamp,f,0,y+4.947,0,.94,.026,.94);
  box(m.alloy,f,0,y+4.996,0,1.076,.078,1.076);
  box(m.rail,f,0,y+5.048,0,.93,.041,.93,false);
  if(i%5===2) {
    m.alloy.strut(f(0,y+3.29),f(.44,y+3.29),.083);
    box(m.dark,f,.398,y+3.155,0,.178,.21,.16);
    box(m.alloy,f,.416,y+3.221,0,.248,.092,.227);
  }
}

function seat({m}:Shiliupu,f:Face,y:number,long:boolean) {
  const length=long?3.45:2.37;
  const plank=(n:number,t:number,h:number)=>{
    const v=-.274+n*.104;
    box(m.teak,f,0,y+t,v,length,h,.094);
  };
  for(let i=0;i<6;i++) plank(i,.461,.058);
  for(const sign of [-1,1]) {
    const v=sign*.204;
    m.dark.strut(f(-length*.462,y+.384,v),f(length*.462,y+.384,v),.068,4,.096);
  }
  for(const u of long?[-1.39,0,1.39]:[-.91,.91]) {
    box(m.dark,f,u,y+.195,0,.118,.375,.46,false);
    box(m.alloy,f,u,y+.041,0,.242,.085,.558,false);
    box(m.dark,f,u,y+.407,0,.122,.046,.622);
    m.alloy.strut(f(u,y+.32,.288),f(u,y+.925,.402),.052,4,.076);
    m.alloy.chain([f(u,y+.47,-.194),f(u,y+.659,-.164),f(u,y+.679,-.12),
      f(u,y+.679,.278),f(u,y+.644,.348)],.038,6);
  }
  for(let j=0;j<4;j++) box(m.teak,f,0,y+.583+.099*j,.276+.0188*j,length,.09,.049);
  m.edge.strut(f(-length*.4,y+.368,-.245),f(length*.4,y+.368,-.245),.029,4,.016);
}

function flowerDrift({g,m}:Shiliupu,ring:Plan,h:number,index:number) {
  // Small far-side drifts leave the sight lines from the seats to the
  // ships open. Vary the split between evergreen, flowers and low grass.
  const seeds:Point[]=[];
  for(let k=0;k<ring.length;k++) {
    const a=ring[k],b=ring[(k+1)%ring.length];
    const n=Math.floor(length(a,b)/2.26);
    for(let i=0;i<n;i++) {
      const p=between(a,b,(i+.5)/n);
      const sign=index===751||index===772||index===760||index===746||index===769?-1:1;
      const d=length(a,b);
      const at:Point=[p[0]-(b[1]-a[1])*sign*1.12/d,p[1]+(b[0]-a[0])*sign*1.12/d];
      if(at[1]>2699.04 || !pointIn(at,ring)||seeds.some(q=>length(q,at)<1.54))continue;
      if(index===769||index===772)continue; // paths cut right across these beds
      if(Math.floor((k+i+index)*.315)%4===0)continue;
      seeds.push(at);
    }
  }
  seeds.forEach((p,i)=>{
    const flower=(index+Math.floor(i/4))%3===0;
    const ry=flower?.28:.38+.19*Math.sin(i*2.372+index);
    const geo=new IcosahedronGeometry(1,0);
    geo.scale(.74+.26*Math.sin(i*.52+index),ry,.87);
    geo.rotateY(i*2.4+index);
    g.add(geo,flower?m.blooms.material:m.crown.material,local(p,h+.056));
  });
}

// Rescue rings sit on the land side of the rack and leave its top bar
// unobstructed. The straps are four actual arcs on the flotation ring.
function lifeRing({g,m}:Shiliupu,f:Face,y:number) {
  const [a,,b]=f(1,0), [x,,z]=f(0,0);
  const angle=-Math.atan2(b-z,a-x);
  const at=f(0,y+.827,0);
  const hoop=new TorusGeometry(.305,.065,6,24);
  g.add(hoop.rotateY(angle),m.rescue.material,at);
  for(let i=0;i<4;i++) {
    const band=new TorusGeometry(.305,.07,6,3,.395);
    band.rotateZ(i*Math.PI*.5-.196);band.rotateY(angle);
    g.add(band,m.letters.material,at);
  }
  for(const u of [-.236,.236]) {
    m.alloy.strut(f(u,y+.005,-.092),f(u,y+.913,-.092),.046);
    m.alloy.chain([f(u,y+.576,-.094),f(u,y+.576,.081),f(u,y+.66,.081)],.038);
  }
}

export function gardenFurniture(k:Shiliupu) {
  lamps.forEach((p,i)=>lantern(k,p,i));
  const seats:Plan=[
    ...[33,52,79,96,123,140,174,190,228,244,274].map(s=>northPoint(s,5.02)),
    [-713,2412.5],[-685.1,2419.6],[-661.8,2452.4],[-624.45,2468.7],
    [-602.25,2499.05],[-534.9,2530.9],[-483.85,2586.05],[-450.3,2625.2],[-398.1,2680.6],
  ];
  seats.forEach(([x,z],i)=>{
    const angle=i===16?.33:i===17?1.06:.795;
    seat(k,frontage(x,z,angle),pavement(z),i%3===1);
  });
  for(const {id,ring:p} of gardenPlots)
    if(id!=='515758753'&&id!=='515758755') flowerDrift(k,p,quay+.14,Number(id.slice(-3)));
  for(const [x,z,angle] of [[-930.56,2171.1,.829],[-816.31,2286.3,.76],
    [-656.1,2434.9,.635],[-510.84,2536.3,.625],[-441.19,2622.1,.72]]) {
    lifeRing(k,frontage(x,z,angle),pavement(z));
  }
}
