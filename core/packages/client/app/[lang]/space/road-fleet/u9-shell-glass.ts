import * as THREE from 'three';
import { ball, rod } from '../vessels/kit';
import type { RoadKit, XYZ } from './kit';
import { arch, doorBelt, doorFace, doorHinge, doorRows, leading, ledge, mix, roof, screen, trailing } from './u9-shell-profile';
import { between, down, offset, out, steps, tooling, up, type Surface } from './u9-shell-surface';

const inward:XYZ=[-1,0,0];
const inside:XYZ=[0,-1,0];
const windowLine:Surface=(u,t)=>{
  const a=screen(true,1,t), b=screen(false,1,t);
  const lower=ledge(mix(-.72,.88,u),0), upper=roof(1,u);
  const span=between(a,b,u);
  return [span[0]+(lower[0]-mix(.778,.77,u))*(1-t)+.026*arch(u)*arch(t),
    span[1]+(lower[1]-mix(.772,.88,u))*(1-t)+(upper[1]-mix(1.207,1.21,u))*t,span[2]];
};
const outer:Surface=(u,t)=>doorFace(mix(leading(t),trailing(t),u),t);
const inner:Surface=(u,t)=>{
  const [,y,z]=outer(u,t);
  // Relieve the upper front corner around the A-pillar, leaving the
  // painted skin and its shut line in place.
  const depth=.729+.017*arch(t)-.012*arch(u)+.006*(1-t)+.038*(1-u)**8*t**4;
  return [depth,y+.064*(1-t)-.043*t,z+.043*(1-u)-.033*u];
};

// The four rows are carried by the canopy, independently of
// the removable glass and dorsal fin. Both ends of each blade use the
// exact rail stations, including on the coarser driving mesh.
function rearLouvres(k:RoadKit,canopy:ReturnType<typeof tooling>,section:Surface) {
  const starts=[.11,.31,.51,.71], chord=.153;
  const n=k.ride?6:16, m=k.ride?1:3;
  const stations=[0,.056,...starts.flatMap(a=>steps(m).map(v=>a+chord*v)),.94,1];
  const rim=(u:number)=>mix(.089,.956,u);
  const crest:Surface=(u,t)=>offset(section(u,t),0,.018,.009);
  const foot:Surface=(u,t)=>offset(section(u,t),0,.005*arch(t));
  for (const end of [0,1]) {
    const a=rim(end), b=end?1:.058;
    const wall=end?inward:out;
    canopy.strip(k.carbon,up,stations,t=>crest(a,t),t=>crest(b,t));
    canopy.strip(k.black,down,stations,t=>foot(a,t),t=>foot(b,t));
    canopy.strip(k.black,wall,stations,t=>crest(a,t),t=>foot(a,t));
    canopy.strip(k.black,end?out:inward,stations,t=>crest(b,t),t=>foot(b,t));
    for (const t of [0,1]) canopy.strip(k.black,[0,0,t?-1:1],1,
      u=>crest(mix(a,b,u),t),u=>foot(mix(a,b,u),t));
  }
  for (const a of starts) {
    // Lift the aft lip clear of the next row. Return the edge onto the
    // underside of the blade without sinking a vertical skirt into the glass.
    const blade=(u:number,v:number,depth:number)=>{
      const s=rim(u), t=a+chord*v;
      const seat=between(crest(s,t),foot(s,t),depth);
      return offset(seat,0,arch(u)*(.031*(1-v)+.007*arch(v)),.016*arch(u)*(1-v));
    };
    const top:Surface=(u,v)=>blade(u,v,0);
    const bottom:Surface=(u,v)=>blade(u,v,1/3);
    canopy.patch(k.carbon,up,n,m,top);
    canopy.patch(k.black,down,n,m,bottom);
    for (const v of [0,1]) canopy.strip(k.black,[0,0,v?-1:1],n,u=>top(u,v),u=>bottom(u,v));
  }
}

export function greenhouse(k:RoadKit,side:number) {
  const canopy=tooling(k.part('canopy'),side);
  const {patch,rail}=tooling(k.part('windscreen'),side);
  const n=k.ride?11:26, m=k.ride?7:17;
  canopy.patch(k.carbon,up,n,m,roof);
  canopy.patch(k.black,inside,k.ride?4:16,m,(u,t)=>offset(roof(u,t),0,-.024));
  canopy.strip(k.black,out,m,t=>roof(1,t),t=>offset(roof(1,t),0,-.027));
  for (const t of [0,1]) {
    canopy.strip(k.black,[0,0,t===0?-1:1],n,u=>roof(u,t),u=>offset(roof(u,t),0,-.024));
  }
  for (const front of [true,false]) {
    const dir:XYZ=[0,1,front?-1:1];
    const pane:Surface=(u,t)=>screen(front,u,t);
    const w=front?.935:.731;
    const inset=(t:number)=>w-.044*(1-t)**7-.055*t**8;
    const section:Surface=(u,t)=>pane(inset(t)*u,t);
    const limit=front?.05:.08, end=front?.963:.955;
    patch(k.glass,dir,n,m,(u,t)=>section(u,mix(limit,end,t)));
    for (const [a,b] of [[0,limit],[end,1]]) {
      patch(k.black,dir,n,2,(u,t)=>section(u,mix(a,b,t)));
      // Ceramic frit must also be visible when looking out from the eye.
      patch(k.black,inside,n,2,(u,t)=>section(u,mix(a,b,t)));
    }
    const post:Surface=(u,t)=>pane(mix(inset(t),1,u),t);
    canopy.patch(k.carbon,dir,front?2:k.ride?4:10,m,post);
    canopy.strip(k.black,inward,m,t=>post(0,t),t=>offset(post(0,t),-.009,-.022));
    canopy.patch(k.black,inside,2,m,(u,t)=>offset(post(u,t),-.009,-.022));
    canopy.strip(k.black,inward,m,t=>post(1,t),t=>offset(post(1,t),-.009,-.022));
    if (front) {
      // The dash stops just short of the lower glass. Tuck a curved cowl
      // underneath it and close the two corners against the pillar lining.
      const dash=(u:number):XYZ=>[.701*u,.729,-.835+.138*u*u];
      const seam=(u:number)=>pane(u,0);
      canopy.strip(k.rubber,up,n,seam,dash);
      canopy.strip(k.black,[0,0,1],n,seam,u=>offset(seam(u),0,-.099));
      canopy.strip(k.black,inward,m,t=>offset(post(1,t),-.009,-.022),
        t=>offset(post(1,t),-.019,-.024,.022));
      canopy.patch(k.rubber,inward,2,2,(u,t)=>between(between(seam(1),dash(1),u),
        [.7+.012*(1-u),.684,-.648+.04*u],t));
      if (!k.ride) canopy.rail(k.rubber,n,seam,.004);
    } else {
      // A painted bridge runs from the crown down to the rear haunch.
      // Leave the dark channel beneath it visible in the side elevation.
      canopy.patch(k.paint,dir,k.ride?3:10,m,(u,t)=>
        offset(post(.19+.62*u,t),.006*u,.005+.046*arch(u)*arch(t),.003));
      rearLouvres(k,canopy,section);
    }
    if (!k.ride) {
      rail(k.rubber,n,u=>section(u,limit),.004);
      rail(k.rubber,n,u=>section(u,end),.0035);
      rail(k.black,m,t=>post(0,t),.003);
      rail(k.black,m,t=>post(1,t),.004);
    }
  }
  if (!k.ride) {
    // Wipers park below the driver's sightline, following the curved cowl.
    const wipe=(u:number,t:number)=>offset(screen(true,u,t),0,.006,-.004);
    rail(k.black,21,t=>wipe(.038+.792*t,.063+.025*arch(t)),.005);
    rail(k.rubber,21,t=>wipe(.038+.792*t,.058+.025*arch(t)),.0036);
    rail(k.black,18,t=>wipe(.771-.363*t,.033+.053*t),.0061);
    canopy.rail(k.rubber,24,t=>roof(.929,t),.0023);
    canopy.rail(k.black,18,t=>roof(t,.89),.0022);
    for (const t of [.675,.747,.819]) {
      canopy.patch(k.black,up,8,2,(u,v)=>offset(roof(.14+.27*u,t+.03*v),0,.004+.005*v));
    }
  }
}

// The lower eye stays on the jamb. The upper eye is on the moving return,
// so the exposed length follows the actual hinge, including at half travel.
function doorStrut(k:RoadKit,side:number,hinge:THREE.Group,leaf:THREE.Group) {
  const strut=new THREE.Group(), n=k.ride?7:14;
  const [,y,z]=outer(0,.145);
  strut.position.set(side*.824,y,z-.003);
  k.part('doors').add(strut);
  const [tx,ty,tz]=between(outer(0,.82),inner(0,.82),.73);
  const tip=new THREE.Vector3(side*tx,ty,tz);
  ball(leaf,k.black,tip.toArray(),[.017,.017,.017],n);
  ball(strut,k.black,[0,0,0],[.019,.019,.019],n);
  rod(strut,k.black,[0,0,0],[0,.298,0],.012,n);
  const piston=rod(strut,k.alloy,[0,0,0],[0,.28,0],.007,n);
  const local=tip.sub(hinge.position), delta=new THREE.Vector3(), vertical=new THREE.Vector3(0,1,0);
  const direction=new THREE.Vector3();
  k.animate(strut,()=>{
    delta.copy(local).applyQuaternion(hinge.quaternion).add(hinge.position).sub(strut.position);
    strut.quaternion.setFromUnitVectors(vertical,direction.copy(delta).normalize());
  });
  k.animate(piston,()=>{piston.position.y=delta.length()-piston.scale.y*.5;});
}

export function butterfly(k:RoadKit,side:number) {
  const {pivot,travel,axis}=doorHinge(side);
  const hinge=new THREE.Group(), leaf=new THREE.Group();
  hinge.position.set(...pivot);
  leaf.position.copy(hinge.position).negate();
  hinge.add(leaf);
  k.part('doors').add(hinge);
  k.motion(hinge,'open',travel,axis);
  doorStrut(k,side,hinge,leaf);
  const {patch,rail,strip}=tooling(leaf,side);
  const n=k.ride?10:32, m=k.ride?7:21;
  const v=doorRows(k.ride);
  patch(k.paint,out,n,v,outer);
  patch(k.paint,up,k.ride?2:7,n,(u,t)=>ledge(mix(-.72,.88,t),u));
  strip(k.black,down,n,u=>outer(u,0),u=>inner(u,0));
  for (const u of [0,1]) {
    const dir:XYZ=[0,0,u===0?-1:1];
    // Hem the trailing skin forward so the fixed rubber seal can sit
    // underneath the shut line without touching the rising door.
    const fold=(t:number)=>offset(outer(u,t),-.022,0,-.014);
    if (u) strip(k.paint,dir,v,t=>outer(u,t),fold);
    strip(k.paint,dir,v,t=>u?fold(t):outer(u,t),t=>inner(u,t));
    if (!k.ride) rail(k.rubber,22,t=>offset(inner(u,t),.008),.0054);
  }
  strip(k.black,up,n,u=>inner(u,1),u=>windowLine(u,0));
  patch(k.black,inward,n,k.ride?3:10,inner);
  // Crescents of black ceramic are part of the side glass. All four edges
  // are sampled from the same curves as the posts and the door rail.
  const windowSpan=(u:number,t:number)=>mix(.027+.027*t**6,.891-.068*t**4,u);
  const pane:Surface=(u,t)=>windowLine(windowSpan(u,t),t);
  patch(k.glass,out,n,m,(u,t)=>pane(u,mix(.036,.954,t)));
  patch(k.black,out,n,1,(u,t)=>pane(u,t*.036));
  patch(k.black,out,n,1,(u,t)=>pane(u,.954+.046*t));
  patch(k.black,out,2,m,(u,t)=>windowLine(u*windowSpan(0,t),t));
  patch(k.carbon,out,k.ride?3:7,m,(u,t)=>windowLine(mix(windowSpan(1,t),1,u),t));
  const edge:Surface=(u,t)=>offset(outer(u,doorBelt+.026*(t-.5)),.0037);
  patch(k.carbon,out,n,1,edge);
  strip(k.alloy,out,n,u=>offset(edge(u,.55),.001),u=>offset(edge(u,.74),.001));
  strip(k.carbon,inward,n,u=>offset(inner(u,.713),-.001),u=>offset(inner(u,.925),-.001));
  // The inner pull is hollow. Its underside remains visible when the
  // passenger door rotates up past the angle of the windscreen.
  const pull:Surface=(u,t)=>offset(inner(.23+.451*u,.558+.096*u+.045*t),-.035*arch(u)-.004);
  patch(k.black,inward,n,2,pull);
  for (const t of [0,1]) {
    strip(t?k.alloy:k.carbon,t?up:down,n,u=>pull(u,t),u=>offset(pull(u,t),.018));
  }
  if (k.ride) return;
  rail(k.rubber,n,u=>windowLine(u,0),.0055);
  rail(k.rubber,n,u=>windowLine(u,1),.006);
  rail(k.black,m,t=>pane(0,t),.004);
  rail(k.black,m,t=>pane(1,t),.005);
  rail(k.black,m,t=>pane(.152,t),.0035);
  rail(k.accent,30,u=>offset(inner(u,.752),-.002),.0016);
  rail(k.rubber,n,u=>offset(inner(u,.625),-.004),.0022);
  const trim:Surface=(u,t)=>offset(inner(.09+.79*u,.15+.135*u+.305*t),-.004-.009*arch(u)*arch(t));
  patch(k.carbon,inward,24,10,trim);
  for (let i=0;i<8;i++) {
    rail(k.rubber,9,u=>offset(trim(.014+i*.021+.055*u,.168+.548*u),-.0018),.0019,4);
  }
  rail(k.alloy,14,u=>offset(inner(.139+.143*u,.807+.039*u),-.003-.005*arch(u)),.006);
  const handle:Surface=(u,t)=>offset(outer(.716+.144*u,.888+.021*t),.0026+.003*arch(u));
  patch(k.black,out,12,2,handle);
  rail(k.alloy,10,u=>handle(u,.49),.0017);
  for (const t of [.215,.356,.489]) {
    const [x,y,z]=between(outer(0,t),inner(0,t),.54);
    const pin=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.061,14),k.alloy);
    pin.position.set(x*side,y,z);
    leaf.add(pin);
  }
}
