import type * as THREE from 'three';
import { Plating } from './cargo-geometry';
import { ball, box, mesh, ring, rod, type XYZ } from './kit';
import { bar, deck, sides, tier, type Fittings } from './antonis-fittings';

// Port and starboard enclosed boats on gravity davits. The trial view
// establishes the location. The chine, hatches and lifting falls are estimates.
function boat(p:THREE.Group,f:Fittings,x:number,y:number,z:number) {
  const { white,black,orange,rim,kit } = f;
  const sections = [[-4,.035,.39],[-3.29,.72,.16],[-2.2,1.17,.03],[.45,1.31,0],[2.91,1.17,.06],[3.62,.92,.12]];
  const hull = new Plating(), shelter = new Plating();
  const lower:XYZ[][]=[], upper:XYZ[][]=[];
  for (const [aft,w,rise] of sections) {
    const point = (a:number,b:number):XYZ => [x+w*a,y+b+rise,z+aft];
    lower.push([point(-.4,-.89),point(.4,-.89),point(.88,-.49),point(1,.12),point(-1,.12),point(-.88,-.49)]);
    const h = Math.min(w,1.05);
    upper.push([point(-.97,.12),point(.97,.12),point(.87,h*.73),point(.55,h),point(-.55,h),point(-.87,h*.73)]);
  }
  hull.loft(lower);
  shelter.loft(upper);
  mesh(p,rim,hull.geometry());
  mesh(p,orange,shelter.geometry());
  box(p,orange,[x,y+1.29,z+1.35],[1.17,.56,1.25]);
  if (!kit.detail || kit.ride) return;
  for (const s of sides) {
    for (let j=1;j<sections.length;j++) {
      const at = ([aft,w,r]:number[]):XYZ=>[x+s*w,y+.12+r,z+aft];
      bar(p,black,at(sections[j-1]),at(sections[j]),.094);
    }
    for (const dz of [-1.84,-.95,-.06]) {
      box(p,black,[x+s*1.126,y+.58,z+dz],[.062,.28,.54],[0,0,s*.206]);
      box(p,white,[x+s*.86,y+.98,z+dz],[.29,.05,.2],[0,0,-s*.65]);
    }
    box(p,black,[x+s*.59,y+1.35,z+1.35],[.041,.29,.81]);
    box(p,black,[x,y+1.35,z+1.35+s*.628],[.87,.29,.041]);
    for (let i=0;i<3;i++) {
      const base = z-1.91+i*1.28;
      const middle:XYZ = [x+s*1.28,y-.24,base+.64];
      for (const v of [base,base+1.28]) bar(p,white,[x+s*1.28,y+.1,v],middle,.027);
    }
    box(p,orange,[x+s*.72,y+.04,z-2.91],[.18,.18,.24]);
  }
  box(p,white,[x,y+1.598,z+1.35],[1.21,.08,1.29]);
  rod(p,black,[x,y+1.09,z-1.44],[x,y+1.13,z-1.44],.426,10);
  rod(p,orange,[x,y+1.13,z-1.44],[x,y+1.19,z-1.44],.38,10);
  box(p,black,[x,y+.45,z+3.75],[.71,.21,.24]);
}

function davits(f:Fittings,s:number) {
  const { kit,white,grey,iron,black,deckPaint } = f;
  const p = s>0 ? kit.part('antonis-stbd-boat','equipment','右舷救生艇及吊架','Starboard lifeboat and davits',[24,1,10])
    : kit.part('antonis-port-boat','equipment','左舷救生艇及吊架','Port lifeboat and davits',[-24,1,11]);
  const foot = deck+tier, z = 90.56, x = 13.27*s;
  boat(p,f,x,foot+1.73,z);
  box(p,white,[s*10.34,foot-.18,z],[7.65,.31,10.55]);
  box(p,deckPaint,[s*10.34,foot,z],[7.48,.08,10.36]);
  for (const a of sides) {
    const end = z+4.57*a;
    box(p,white,[s*10.48,foot+2.46,end],[.41,5.04,.43]);
    bar(p,white,[s*10.48,foot+4.9,end],[x,foot+4.62,z+2.97*a],.32);
    if (!kit.detail) continue;
    bar(p,white,[s*10.48,foot+.15,end],[x,foot+4.62,z+2.97*a],.215);
    bar(p,white,[s*8.65,foot,end],[s*10.48,foot+4.45,end],.174);
    bar(p,grey,[s*10.48,foot+3.86,end],[x,foot+4.62,z+2.97*a],.126);
    rod(p,iron,[s*10.29,foot+.54,end],[s*10.89,foot+.54,end],.32);
    for (const b of sides) {
      bar(p,black,[x+b*.095,foot+4.59,z+2.97*a],[x+b*.095,foot+2.54,z+2.97*a],.032);
    }
    box(p,iron,[x,foot+2.63,z+2.97*a],[.29,.42,.25]);
    bar(p,white,[s*12.97,deck,end],[s*12.97,foot-.23,end],.244);
    bar(p,white,[9.69*s,deck,end],[13.49*s,foot-.23,end],.209);
    box(p,grey,[x,foot+.28,z+a*2.02],[2.64,.43,.31]);
    for (const b of sides) bar(p,grey,[x+b*1.25,foot+.42,z+a*2.02],[x+b*.73,foot+1.27,z+a*2.02],.17);
  }
  if (!kit.detail || kit.ride) return;
  rod(p,grey,[s*10.41,foot+.78,z-.72],[s*10.41,foot+.78,z+.72],.45);
  for (const a of sides) {
    rod(p,iron,[s*10.41,foot+.78,z+a*.61],[s*10.41,foot+.78,z+a*.73],.59);
    box(p,grey,[s*10.41,foot+.35,z+a*.75],[1.17,.7,.13]);
  }
  box(p,grey,[s*12.71,foot+.24,z+6.36],[2.91,.47,1.5]);
  const raft = z+6.36;
  box(p,white,[s*12.71,foot-.16,raft],[3.16,.29,2.39]);
  bar(p,white,[s*12.71,deck,raft],[s*12.71,foot,raft],.24);
  rod(p,white,[s*11.87,foot+1.04,raft],[s*13.55,foot+1.04,raft],.53);
  for (const a of sides) {
    ball(p,white,[s*12.71+a*.84,foot+1.04,raft],[.19,.53,.53],8);
    ring(p,iron,[s*12.71+a*.56,foot+1.04,raft],.528,.045,[0,Math.PI/2,0],12);
  }
}

export function buildBoats(f:Fittings) {
  for (const s of sides) davits(f,s);
  const { kit,edge,grey,iron } = f;
  const p = kit.part('antonis-derrick','equipment','艉部物料吊杆','Stores derrick',[15,8,16]);
  const heel:XYZ = [7.66,deck+4.2,98.01], tip:XYZ = [7.66,deck+15.38,87];
  rod(p,edge,[7.66,deck,98.01],[7.66,deck+11.93,98.01],.36,8,.27);
  rod(p,edge,heel,tip,.194,7,.122);
  if (!kit.detail) return;
  for (const s of sides) {
    const a:XYZ = [7.66+s*.22,deck+11.85,98.01];
    bar(p,iron,tip,a,.036);
    bar(p,iron,a,[7.66+3.3*s,deck,101.48],.029);
    bar(p,iron,[7.66+s*.094,deck+15.38,87],[7.66+s*.094,deck+6.08,87],.038);
  }
  box(p,grey,[7.66,deck+6.02,87],[.4,.69,.28]);
  ring(p,iron,[7.66,deck+5.51,87],.22,.05,[0,0,0],10);
}
