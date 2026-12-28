import * as THREE from 'three';
import { block, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { MaterialFactory } from './space-shanghai-geometry';
import data from './space-shanghai-jinmao-tiers.json';
import { suiteOpening } from './space-shanghai-jinmao-suite-plan';
import lantern from './space-shanghai-jinmao-lantern.json';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Lift={base:number[][];top:number[][];y:number[]};
const lerp=(a:number,b:number,t:number)=>a+t*(b-a);
function edge(q:Lift,i:number) {
  const j=(i+1)%q.base.length,[lo,hi]=q.y;
  const a=q.base[i],b=q.base[j],c=q.top[i],d=q.top[j];
  return (t:number,h:number,out=0,along=0):Vec3=>{
    const f=(h-lo)/(hi-lo);
    const x=lerp(a[0],c[0],f),z=lerp(a[1],c[1],f);
    const dx=lerp(b[0],d[0],f)-x,dz=lerp(b[1],d[1],f)-z;
    const w=Math.hypot(dx,dz);
    return [x+dx*t+(dz*out+dx*along)/w,h,z+dz*t+(dz*along-dx*out)/w];
  };
}
type Edge=ReturnType<typeof edge>;
function face(m:Members,at:Edge,a:number,b:number,offset=0,cells=1,floor=0,origin=0) {
  m.quad(at(0,a,offset),at(0,b,offset),at(1,b,offset),at(1,a,offset),origin,floor,origin+cells,floor+1);
}
function flange(m:Members,at:Edge,t:number,a:number,b:number,start:number,finish:number,offset:number,w:number){
  const x=offset;
  const row=(y:number)=>[at(t,y,start,x-w/2),at(t,y,finish,x-w/2),at(t,y,finish,x+w/2),at(t,y,start,x+w/2)];
  const low=row(a),high=row(b);
  for(let j=0;j<4;j++){
    const next=(j+1)%4;
    m.quad(low[j],high[j],high[next],low[next]);
  }
  m.quad(high[3],high[2],high[1],high[0]);
}
function skin(m:Members,q:Lift) {
  for(let i=0;i<q.base.length;i++)face(m,edge(q,i),q.y[0],q.y[1]);
}
function loop(m:Members,points:number[][],y:number,w:number,d=w){
  m.chain(points.map(([x,z])=>[x,y,z]),w,4,true,d);
}

export function jinMao(material:MaterialFactory,includeLobby=true) {
  const {g,finish,group}=block('Jin Mao Tower',[218,1796],new Map(),material);
  const office=new Members(g,curtain(finish('Optical silver glass',0x5f7781,.496,.213,.001),'apartment'));
  const hotel=new Members(g,curtain(finish('Guest floors',0x657882,.483,.209,.001),'room'));
  const high=new Members(g,curtain(finish('Observation windows',0x455b65,.471,.205,.001),'guestbay'));
  const steel=new Members(g,finish('Cast aluminium fins',0xbdc2c3,.46,.337,.159));
  const seam=new Members(g,finish('Charcoal returns',0x293339,.375,.399,.013));
  const fascia=new Members(g,finish('Stainless aprons',0x8e969c,.474,.327,.097));
  const rod=new Members(g,finish('Stainless rods',0xaab0b5,.56,.294,.082));
  const tip=new Members(g,finish('Pearl silver jambs',0xe2e0d4,.39,.329,.461));
  const light=new Members(g,finish('Amber vertical grazers',0xffda96,.24,.396,1.78));
  const cap=new Members(g,finish('Lantern screens',0x75848a,.453,.313,.245));
  const bright=new Members(g,finish('Polished mast',0xd1cfbc,.43,.305,.983));
  bright.material.name='Jin Mao crown metalwork';
  // The hand-authored GLB includes a door surround, inlays, metal screens,
  // entrance canopies and lighting below +12.12. Bootstrap needs its own base.
  if(includeLobby){
    const wall:Lift={base:data.base.map(([x,z])=>[x*.9895,z*.9895]),top:data.base,y:[0,12.12]};
    wall.base.forEach((p,i)=>{
      const at=edge(wall,i),q=wall.base[(i+1)%wall.base.length];
      const n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/1.45);
      face(high,at,.16,11.71,0,n,1);
      for(let j=0;j<n;j++) flange(steel,at,j/n,0,11.76,.03,.31,0,.125);
      for(const y of [.18,4.21,8.26,11.76]) fascia.strut(at(0,y,.115),at(1,y,.115),.294,4,.455);
      face(fascia,at,11.7,12.12);face(seam,at,0,.16);
    });
  }
  skin(fascia,data.shoulder);
  const ledge=(q:Lift)=>{
    g.extrude({points:q.top as Plan},q.y[1]-.127,.127,fascia.material);
  };
  for(const [level,q] of data.tiers.entries()){
    const [base,top]=q.y;
    for(let i=0;i<q.base.length;i++) {
      const j=i%14, at=edge(q,i),cells=q.cells[j];
      if(j===6||j===12||j===2){
        face(tip,at,base,top);
        for(const f of q.bands)for(const y of [f.ledge[0],f.ledge[1]])seam.strut(at(0,y,.009),at(1,y,.009),.036);
        continue;
      }
      if(j!==0&&j!==4&&j!==9&&j!==5&&j!==13){
        face(seam,at,base,top);continue;
      }
      // True paired vertical blades with a charcoal slot. Individual fin
      // depth follows the rotated normal of each flaring wall, not a box axis.
      for(let k=0;k<=cells;k++) {
        const u=k/cells;
        for(const sign of [-1,1]){
          const h=level>3?top+.381:top+.139;
          flange(steel,at,u,base+.047,h,.075,.354,.071*sign,.042);
        }
        seam.strut(at(u,base,.064),at(u,top,.064),.104,4,.128);
        if(level>3&&k%2===0)rod.strut(at(u,top+.115,.182),at(u,top+.627,.182),.058,6);
      }
      for(const b of q.bands){
        const [a,h]=b.y, [s,t]=b.ledge;
        const pane=b.use==='hotel'?hotel:b.use==='workplace'?office:b.use==='lobby'?high:seam;
        // Seven original fin bays share one opaque guest-floor quad.
        // Floor 88 is glazed by jinmaoDeck, with an open bay at each end of the skywalk.
        // Cloud 9 has its own double-height glazing on 87.
        if (b.f !== 87 && b.f !== 88 && (level !== suiteOpening.tier || i !== suiteOpening.edge || b.f !== suiteOpening.floor)) {
          face(pane,at,a,h,0,cells,b.f,i*17);
        }
        face(fascia,at,s,t,.094);
        for(const y of b.seams)steel.strut(at(0,y,.119),at(1,y,.119),.047,4,.085);
        for(const y of b.rails)rod.strut(at(0,y,.381),at(1,y,.381),.05,6);
        for(const y of b.screens)fascia.strut(at(0,y,.109),at(1,y,.109),.153,4,.215);
        for(let k=0;k<cells;k+=2){
          const u=k/cells;
          rod.strut(at(u,b.rails[0],.276),at(u,b.rails[0],.407),.083,6);
        }
      }
      face(steel,at,top-.17,top,.183);
      seam.strut(at(0,top-.25,.167),at(1,top-.25,.167),.108,4,.275);
    }
    for(const p of q.piers) {
      const [a,b]=p.axis as Vec3[];
      tip.strut(a,b,p.w,4,p.w*.57);
      if(p.light.length){
        const outward=(h:number):Vec3=>{
          const f=(h-a[1])/(b[1]-a[1]),x=lerp(a[0],b[0],f),z=lerp(a[2],b[2],f);
          const scale=1+p.w*.504/Math.hypot(x,z);
          return [x*scale,h,z*scale];
        };
        light.strut(outward(p.light[0]),outward(p.light[1]),.173,4,.149);
      }
    }
    // The hotel atrium is open between 56F and 88F. Render the setback
    // aprons as rings, keeping their centres clear of the guest balconies.
    const cut=q.y[1]>=227 && q.y[1]<346.5;
    if(cut){
      const hole:Plan=Array.from({length:48},(_,i)=>[13.26*Math.cos(i*Math.PI/24),13.26*Math.sin(i*Math.PI/24)]);
      g.extrude({points:q.top as Plan,holes:[hole]},top-.117,.117,fascia.material);
    }else ledge(q);
  }
  for(const q of lantern.levels) {
    skin(cap,q.links[0]);skin(bright,q.links[1]);ledge(q.links[1]);
    for(const [a,b] of q.posts)seam.strut(a as Vec3,b as Vec3,.082,4,.23);
    for(const [a,b] of q.ribs)bright.strut(a as Vec3,b as Vec3,.21);
    for(const [i,r] of q.rails.entries())loop(i%3===0?bright:steel,r.xz,r.h,r.width,r.d);
    for(const [i,[x,z]] of q.links[0].base.entries()){
      if(i%5!==0)continue;
      const [u,v]=q.links[0].top[i];
      bright.strut([x,q.links[0].y[0],z],[u,q.links[0].y[1]+.261,v],.251,4,.266);
    }
  }
  skin(cap,lantern.shroud);
  for(const q of lantern.collars)g.extrude({points:q.xz as Plan,holes:[q.hole as Plan]},q.y[0],q.y[1]-q.y[0],bright.material);
  for(const [a,b] of lantern.uprights)rod.strut(a as Vec3,b as Vec3,.085,4,.13);
  for(const ring of lantern.chevrons){
    const [a,b,c,d]=ring as Vec3[];
    bright.quad(a,d,c,b); bright.quad(a,b,c,d);
  }
  // Eight open fins, with independent flanges and ball joints. The small
  // domes are separate from the central mast, which sets the exact summit.
  for(const w of lantern.wings) {
    for(const [i,part] of w.blades.entries()){
      const a=part.a as Vec3[],b=part.b as Vec3[];
      const m=i%2?fascia:steel;
      m.quad(a[0],a[1],a[2],a[3]);m.quad(b[3],b[2],b[1],b[0]);
      for(let j=0;j<4;j++){
        if(j===0&&i>0||j===2&&i+1<w.blades.length)continue;
        const k=(j+1)%4;
        m.quad(a[j],b[j],b[k],a[k]);
      }
      seam.strut(a[0],a[1],.045);seam.strut(b[0],b[1],.045);
    }
    for(const [a,b] of w.frames)bright.strut(a as Vec3,b as Vec3,.105,8);
    for(const [x,y,z,d] of w.spheres)g.add(new THREE.SphereGeometry(d*.5,10,7),bright.material,[x,y,z]);
  }
  for(const q of lantern.mast)skin(bright,q);
  for(const r of lantern.hoops)loop(fascia,r.xz,r.h,r.width);
  ledge(lantern.mast[lantern.mast.length-1]);
  for(const m of [office,hotel,high,steel,seam,fascia,rod,tip,light,cap,bright])m.flush();
  const root=group();
  root.userData.reconstruction={height:420.5,floors:88,lobbyFloors:2,sectionFloors:data.tiers.map(q=>q.bands.length),penthouseTiers:4,
    estimated:['plan setbacks','spire metalwork','lighting']};
  return root;
}
