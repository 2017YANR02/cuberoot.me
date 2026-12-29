import * as THREE from 'three';
import { samples } from '../cybercab/shell-surface';
import { specs, type XYZ } from './kit';
import { joint, mount, panel, sides, type CabForms, type Side } from './t-cab-forms';

const {lerp,smoothstep}=THREE.MathUtils;
const [front,rear]=specs.tractor.axles;

// A rolled edge on each side, with the front corners trimmed back. The
// steering pivot belongs to the knuckle, independent of wheel rotation.
function frontWing(f:CabForms,s:Side) {
  const {k,ride,graphite,rod,box}=f;
  const {x,z,radius:r,width}=front;
  const {pivot,leaf}=joint(k.part('fenders'),[s*x,r,z]);
  k.motion(pivot,'steer');
  // A mechanical stop limits the guard before the tyre reaches full lock.
  // The long trailing lip approaches the wider part of the engine cover.
  const stop=Math.atan2(x-width/2-.486,r+.10);
  k.animate(pivot,()=>{
    pivot.rotation.y=s*THREE.MathUtils.clamp(s*pivot.rotation.y,-stop,stop+.074);
  });
  const lanes=ride?[-1,-.89,0,.89,1]:[-1,-.978,-.94,-.88,-.73,-.5,-.18,.18,.5,.73,.88,.94,.978,1];
  const wing=(u:number,v:number,w:number):XYZ=>{
    const e=Math.abs(v), ends=(2*u-1)**6;
    const a=lerp(-.72+.075*e**6,1.506-.122*e**6,u);
    const depth=r+.084+.02*(1-v*v)-.021*e**10+.018*w;
    return [s*(x+v*(width*.5+.029-.025*ends)),r+Math.cos(a)*depth,z+Math.sin(a)*depth];
  };
  panel(leaf,graphite,samples(0,1,ride?13:37),lanes,wing);
  // Run up the inner sidewall first. A direct diagonal to the fastener
  // would pass through the shoulder lugs, particularly at steering lock.
  const inside=s*Math.min(.596,x-width*.5-.087);
  const arm:XYZ=[inside,r+.421,z+.105];
  rod(leaf,k.black,[inside,r+.044,z+.069],arm,.032,.023);
  for (const u of ride?[.48]:[.174,.48]) {
    const a=lerp(-.72,1.506,u);
    const bracket:XYZ=[inside,r+Math.cos(a)*(r+.091),z+Math.sin(a)*(r+.091)];
    rod(leaf,k.black,arm,bracket,.022,.019);
    rod(leaf,k.black,bracket,wing(u,.26,0),.017);
    if (ride) continue;
    const top=wing(u,0,1);
    const pad=mount(leaf,top);
    pad.rotation.x=a;
    box(pad,k.black,[0,0,0],[.20,.015,.045],.006);
    for (const x of [-.071,.071]) rod(pad,k.alloy,[x,.006,0],[x,.012,0],.009,.009,6);
  }
}

// The wide polymer extension continues aft past the painted arch. The
// outer shoulder curls down and the front skirts narrow beside the steps.
function rearWing(f:CabForms,s:Side) {
  const {k,ride,graphite,rod,box,lamp}=f;
  const group=k.part('fenders');
  const {radius:r,z,x,width}=rear;
  const arc=(a:number,v:number,w:number):XYZ=>{
    const angle=a-(.154*v**6+.089*(1-v)**8)*smoothstep(a,.47,.82);
    const curl=.051*v**6+.038*(1-v)**6;
    const outer=x+width/2-.114*(1-smoothstep(a,-1.46,-.58))-.051*smoothstep(a,.67,.82);
    const depth=r+.065+.019*w+.008*Math.sin(Math.PI*v)-curl;
    return [s*lerp(.555,outer,v),r+depth*Math.cos(angle),z+depth*Math.sin(angle)];
  };
  const edges=ride?[0,.17,.6,.86,1]:[0,.032,.084,.18,.34,.5,.62,.7,.8,.88,.93,.972,1];
  panel(group,graphite,samples(-1.60,.82,ride?16:46),edges,arc);
  panel(group,k.paint,samples(-1.27,.452,ride?12:34),ride?[0,.42,.89,1]:[0,.08,.3,.52,.72,.85,.93,.987,1],
    (a,v,w)=>{
      const y=smoothstep(a,-1.23,-.18);
      const angle=a-.054*v**6*smoothstep(a,.27,.452);
      const depth=r+.087+.026*w-.026*v**9+.005*Math.sin(v*Math.PI);
      return [s*lerp(.55,.948+.058*y,v),r+depth*Math.cos(angle),z+depth*Math.sin(angle)];
    });
  // Raised shoulders blend each tail-light housing into the crown.
  const profile=ride?[-1,-.85,-.5,0,.62,.92,1]:samples(-1,1,16);
  panel(group,k.paint,samples(0,1,ride?5:13),profile,(u,v,w)=>{
    const depth=1.461+.45*u-.03*v**8;
    const base=r+Math.sqrt((r+.092)**2-(depth-z)**2);
    const top=lerp(base+.018,1.949-.035*v**4,smoothstep(u,.14,.93));
    return [s*(.798+.227*v),lerp(base-.017,top,w),depth];
  });
  // Rear fender control pad and a separate work lamp on its swivel stem.
  const pad=mount(group,arc(.631,.515,1));
  pad.rotation.x=.63;
  box(pad,graphite,[0,.008,0],[.209,.033,.096],.016);
  box(pad,k.black,[s*.031,.025,0],[.103,.009,.062],.004);
  box(pad,k.accent,[-s*.052,.026,0],[.022,.004,.048],.002);
  if (!ride) {
    for (const z of [-.015,.015]) box(pad,k.rubber,[s*.03,.031,z],[.064,.01,.019],.003);
    for (const x of [-.088,.088]) rod(pad,k.alloy,[x,.023,0],[x,.027,0],.004,.004,6);
  }
  // Keep the whole lamp aft of the opening panoramic door, including its
  // lower seal, which sweeps across the crown at intermediate angles.
  const lampX=s*.925, lampZ=1.755;
  rod(group,k.black,[lampX,1.896,lampZ],[lampX,1.995,lampZ],.024,.018);
  lamp(group,[lampX,2.017,lampZ+.031],s*.14,.25,.83,f.rearWork);
}

// Split amber and red optics share an oval recess. Keep both halves
// separate so only the lower lens reacts to the brake pedal.
function tail(f:CabForms,s:Side) {
  const {k,ride,box,rod}=f;
  const pod=mount(k.part('tailLights'),[s*.872,1.865,1.93]);
  pod.rotation.x=-.053;
  f.marker(pod,false);
  if (ride) return;
  for(const x of [-.12,.12]) rod(pod,k.alloy,[x,0,-.003],[x,0,.004],.004,.004,8);
  box(pod,k.black,[-s*.188,-.035,-.018],[.104,.046,.02],.007);
  box(pod,k.rubber,[-s*.188,-.035,-.006],[.087,.032,.006],.002);
}

export function fenders(f:CabForms) {
  for (const s of sides) {
    frontWing(f,s);
    rearWing(f,s);
    tail(f,s);
  }
}
