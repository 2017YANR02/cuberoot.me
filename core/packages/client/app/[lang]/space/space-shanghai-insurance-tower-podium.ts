import type { Point } from './space-shanghai-block';
import { bridgeBase, ends, foyer, grade, pi, type Kit } from './space-shanghai-insurance-tower-kit';

const lobbyDepth = 15.63;
const canopy = 8.21;
const drum = 3.478;
const treadRadius = 10.21;

// Recessed bank windows behind two curved colonnades. The outer edge
// follows the paired fans of OSM 135840678/526195121, not the tower plan.
function bankingWing(k: Kit, side: number) {
  const { box, slab, glass, bar, m, ring } = k;
  const axis = 17.61;
  const start = side<0 ? pi/2 : -pi/2;
  const edge = (r: number, t: number): Point => {
    const a=start+pi*t;
    return [side*axis+(r+1.92)*Math.cos(a),r*Math.sin(a)];
  };
  const fan = (r: number) => Array.from({length:33},(_,i)=>edge(r,i/32));
  slab(m.ground,fan(22.62),.025,grade);
  slab(m.stone,fan(22.26),grade,.814);
  slab(m.stone,fan(22.08),5.96,6.72);
  slab(m.stone,fan(22.19),10.506,11.513);
  slab(m.steel,fan(22.37),11.48,11.677);
  slab(m.stone,fan(19.41),15.404,16.616);
  slab(m.ground,fan(19.09),16.61,16.831);
  slab(m.vent,fan(15.36),17.7,18.062);
  for (let i=0; i<16; i++) {
    const t=i/16, next=(i+1)/16;
    const turn=start+(i+.5)*pi/16-pi/2;
    const [u,v]=edge(21.76,t);
    box(m.stone,[i%4===0 ? 1.075 : .671,10.58,.977],[u,5.601,v],start+pi*t-pi/2);
    const [x,z]=edge(18.901,t);
    box(m.stone,[.791,5.438,1.066],[x,14.147,z],start+pi*t-pi/2);
    box(m.steel,[.179,5.275,.217],[(u+5*x)/6,14.326,(v+5*z)/6],start+pi*t-pi/2);
    const [a,b]=edge(21.294,t+.03125);
    bar(m.steel,[a,.81,b],[a,10.61,b],.088);
    for (const [r,lo,hi] of [[21.271,.77,6.13],[21.258,6.62,10.754],[18.324,11.63,15.754]])
      glass(m.retail,edge(r,next),edge(r,t),lo,hi,3,Math.floor(lo/4),3*i);
    for (const h of [3.869,5.61,9.863,13.799]) {
      const radius=h>11 ? 18.385 : 21.336;
      const l=edge(radius,t), r=edge(radius,next);
      bar(m.steel,[l[0],h,l[1]],[r[0],h,r[1]],.179,.108);
    }
    const [bx,bz]=edge(21.833,t+.03125);
    box(m.light,[2.153,.077,.161],[bx,10.467,bz],turn);
    // Upper return recedes, leaving a terrace between the two railings.
    const [p,q]=edge(21.958,t);
    bar(m.steel,[p,11.662,q],[p,12.675,q],.063);
    const [r,s]=edge(21.958,next);
    bar(m.steel,[p,12.653,q],[r,12.653,s],.085);
    glass(m.clear,[r,s],[p,q],11.761,12.58);
    if (i%2===0) {
      const [tx,tz]=edge(15.15,t);
      box(m.stone,[.581,6.356,.733],[tx,17.087,tz],start+pi*t-pi/2);
      const [mx,mz]=edge(15.539,t);
      box(m.rim,[.107,6.828,.249],[mx,17.225,mz],start+pi*t-pi/2);
    }
    glass(m.retail,edge(14.815,next),edge(14.815,t),16.726,19.203,2,12,2*i);
  }
  slab(m.stone,fan(15.41),19.119,20.127);
  for (const v of ends) {
    box(m.stone,[.718,11.741,5.438],[side*17.71,6.013,v*19.748]);
    box(m.stone,[.724,5.123,2.635],[side*17.634,14.166,v*18.12]);
    box(m.steel,[.183,4.915,1.478],[side*17.225,8.788,v*19.867]);
  }
  // Shield the mechanical floor behind the granite at the foot of the
  // cylindrical shaft. This is separate from both podium parapets.
  const c = side*14.17, a0 = start+.236, a1 = start+pi-.236;
  ring(m.vent,c,0,[[12.451,20.032],[12.451,bridgeBase+.031]],24,a0,a1);
  for (const h of [20.343,26.973,27.563])
    ring(m.stone,c,0,[[12.37,h-.124],[12.79,h-.124],[12.79,h+.21],[12.37,h+.21]],24,a0,a1);
  for (let i=0; i<=12; i++) {
    const a=a0+(a1-a0)*i/12;
    const x=c+12.456*Math.cos(a), z=12.456*Math.sin(a);
    bar(m.steel,[x,20.12,z],[x,27.85,z],.123);
  }
}

function atriumWall(k: Kit, side: number) {
  const { box, glass, bar, m } = k;
  const west=side>0, d=side*lobbyDepth;
  const opening = west ? drum : 2.21;
  for (const e of ends) {
    const a=e*opening, b=e*10.61;
    glass(m.guard,[a,d],[b,d],foyer,west?11.68:5.527);
    for (let i=0; i<=4; i++) {
      const x=a+(b-a)*i/4;
      bar(m.rim,[x,foyer,d],[x,west?11.667:5.51,d],.185);
    }
    for (const h of [foyer+2.44,foyer+4.781]) {
      if (h>5.48&&!west) continue;
      bar(m.rim,[a,h,d],[b,h,d],.169);
    }
  }
  const lo=west?11.658:5.498;
  glass(m.guard,[-10.57,d],[10.57,d],lo,18.173);
  for (const y of [7.71,9.325,11.619,13.564,15.514,17.991]) {
    if (west && y<11) {
      for (const s of ends) box(m.rim,[7.28,.148,.218],[s*7.095,y,d]);
    } else box(m.rim,[21.377,y===11.619 ? .448 : .139,.244],[0,y,d]);
  }
  for (let i=-3; i<=3; i++) {
    const x=i*3.433;
    for (const s of ends) {
      const top = 20.45;
      const low = west && Math.abs(x)<4 ? lo : 5.61;
      bar(m.rim,[x+.332*s,low,d+side*.09],[x+.332*s,top,d+side*.09],.201,.251);
    }
  }
  if (west) {
    const rise=11.619, radius=3.491;
    const arc=(i: number,r: number,v: number) =>
      k.point(r*Math.cos(pi*i/24),rise+r*Math.sin(pi*i/24),d+v);
    for (let i=0; i<24; i++) {
      const a=radius-.142, b=radius+.143;
      k.parts(m.rim).quad(arc(i,b,.453),arc(i+1,b,.453),arc(i+1,a,.453),arc(i,a,.453));
      k.parts(m.rim).quad(arc(i,a,.453),arc(i+1,a,.453),arc(i+1,a,.026),arc(i,a,.026));
      k.parts(m.steel).quad(arc(i,b,.026),arc(i+1,b,.026),arc(i+1,b,.453),arc(i,b,.453));
    }
    for (let i=-3; i<=3; i++) {
      const x=.872*i, top=rise+Math.sqrt(radius*radius-x*x);
      bar(m.rim,[x,rise,d+.257],[x,top,d+.257],.137);
    }
  }
  box(m.stone,[21.223,1.975,1.32],[0,18.945,side*15.186]);
  box(m.rim,[21.231,.458,.531],[0,17.732,side*15.866]);
  box(m.rim,[21.316,.436,.476],[0,20.026,side*15.842]);
  glass(m.retail,[-10.65*side,side*14.473],[10.65*side,side*14.473],19.91,22.456,12,2);
  for (let i=-3; i<=3; i++) {
    const x = i*3.377;
    box(m.stone,[.675,3.483,1.291],[x,21.516,side*14.976]);
    box(m.rim,[.165,3.877,.342],[x,22.06,side*15.716]);
  }
  box(m.stone,[21.36,1.231,2.098],[0,22.951,side*14.559]);
  box(m.vent,[21.119,4.64,.634],[0,25.827,side*10.374]);
  for (const x of [-9.4,-4.7,0,4.7,9.4])
    bar(m.steel,[x,23.493,side*10.85],[x,28.349,side*10.85],.174);
}

function steps(k: Kit) {
  const { m, slab, ring, box, bar }=k;
  for (let i=0; i<7; i++) {
    const r = treadRadius + (6-i)*.345;
    const y = grade+i*.153;
    const path: Point[] = Array.from({length:33},(_,j)=>{
      const a=pi*j/32;
      return [r*Math.cos(a),lobbyDepth+r*Math.sin(a)];
    });
    slab(m.marble,path,y,y+.153);
    ring(m.steel,0,lobbyDepth,[[r+.011,y+.1],[r+.011,y+.123]],32,0,pi);
    box(m.marble,[21.04,.153,3.925-i*.35],[0,y+.0765,-lobbyDepth-(3.925-i*.35)/2]);
    bar(m.black,[-10.46,y+.133,-lobbyDepth-3.942+i*.35],[10.46,y+.133,-lobbyDepth-3.942+i*.35],.038);
  }
  for (const [r,w] of [[9.734,.129],[9.124,.452],[8.539,.098],[4.104,.235]]) {
    ring(m.black,0,lobbyDepth,[[r,foyer+.009],[r-w,foyer+.009]],32,0,pi);
  }
  for (const s of ends)
    box(m.black,[.154,.018,5.005],[s*1.334,foyer+.007,lobbyDepth+6.014]);
}

// Formed aluminium webs widen into the central canopy. Their flanges
// bear on the polygonal drum, leaving the two hinged leaves fully open.
function rotunda(k: Kit) {
  const { box, m, glass, bar, ring, parts, point, column } = k;
  const d = lobbyDepth;
  const r = 10.586;
  const p = (t: number, radius=drum): Point => [radius*Math.cos(t),d+radius*Math.sin(t)];
  const first = 3*pi/7;
  const door = drum*Math.cos(first), z0 = d+drum*Math.sin(first);
  for (let i=0; i<7; i++) {
    const a=i*pi/7, b=(i+1)*pi/7;
    const [x,z]=p(a);
    glass(m.guard,p(b),p(a),i===3?foyer+2.61:foyer,11.543);
    bar(m.rim,[x,foyer,z],[x,11.749,z],.15);
    for (const h of [foyer+2.623,5.866,7.043,8.483,10.742]) {
      const [u,v]=p(b);
      bar(m.rim,[x,h,z],[u,h,v],h>6 ? .249 : .142);
    }
  }
  for (const s of ends) {
    const u=s*(door-.074);
    glass(m.clear,[u,z0],[s*(door-.025),z0-.738],foyer+.022,foyer+2.578);
    for (const h of [foyer+.055,foyer+2.521]) bar(m.steel,[u,h,z0],[u,h,z0-.761],.093);
    bar(m.rim,[u,foyer,z0-.725],[u,foyer+2.549,z0-.725],.089);
    bar(m.brass,[u-s*.081,foyer+.62,z0-.528],[u-s*.081,foyer+1.513,z0-.528],.043,.043,6);
    for (const h of [.656,1.481]) bar(m.brass,[u,foyer+h,z0-.528],[u-s*.093,foyer+h,z0-.528],.043);
  }
  ring(m.rim,0,d,[[3.214,11.149],[3.701,11.149],[3.701,11.718],[3.226,11.718]],28,0,pi);
  ring(m.guard,0,d,[[r-.323,canopy],[drum-.089,canopy]],32,0,pi);
  // Only a narrow lip on the underside, with transparent wedges above.
  ring(m.rim,0,d,[[r-1.064,canopy-.41],[r,canopy-.41],[r,canopy+.243],
    [r+.182,canopy+.243],[r+.182,canopy+.414],[r-.957,canopy+.414],
    [r-1.064,canopy-.41]],40,0,pi);
  for (let i=0; i<=16; i++) {
    const a=i*pi/16;
    const [x,z]=p(a,drum-.229), [u,v]=p(a,r-.593);
    bar(m.steel,[x,canopy-.267,z],[u,canopy-.118,v],.168,.394);
    if (i===16) continue;
    const [l,w]=p(a+pi/32,r-.54);
    column(m.cool,l,w,canopy-.456,canopy-.373,.118,.116,8);
  }
  for (const i of [1,3,4,6]) {
    const a=i*pi/7, c=Math.cos(a), s=Math.sin(a);
    const section = (distance: number, y: number, width: number) =>
      point(distance*c-width*s,y,d+distance*s+width*c);
    const path = [
      [drum-.166,foyer,.117],[drum+.09,foyer,.119],[drum+.982,5.79,.189],
      [r-.622,canopy-.353,.135],[r-.568,canopy+.069,.131],[drum-.17,canopy-.026,.174],
    ] as const;
    for (let j=0; j<path.length; j++) {
      const [x,y,w]=path[j], [xx,yy,ww]=path[(j+1)%path.length];
      parts(m.rim).quad(section(x,y,-w),section(xx,yy,-ww),section(xx,yy,ww),section(x,y,w));
    }
    for (const side of ends) {
      const q=path.map(([x,y,w])=>section(x,y,side*w));
      // Flip only winding at the back. The concave knee must keep
      // exactly the same diagonal on both sides.
      for (const [a,b,c] of [[0,1,2],[0,2,5],[2,3,4],[2,4,5]])
        parts(m.rim).triangle(q[a],q[side<0?c:b],q[side<0?b:c]);
    }
  }
  box(m.black,[1.551,.019,1.592],[0,foyer+.008,z0+.871]);
}

function eastDrive(k: Kit) {
  const { box, m, label, bar, glass, column } = k;
  const d=-lobbyDepth;
  box(m.rim,[22.526,.452,6.294],[0,5.536,d-3.039]);
  box(m.steel,[22.793,.154,6.58],[0,5.774,d-3.124]);
  for (let i=-5; i<=5; i++) {
    const x=i*1.924;
    box(m.cool,[.082,.069,5.174],[x,5.302,d-3.224]);
    if (i%2) bar(m.steel,[x,5.885,d-5.994],[x,8.796,d],.069);
  }
  for (const s of ends) {
    glass(m.clear,[s*1.249,d],[s*2.228,d],foyer,foyer+2.716);
    bar(m.rim,[s*1.246,foyer,d],[s*1.246,foyer+2.711,d],.128);
    bar(m.steel,[s*1.462,foyer+.634,d-.102],[s*1.462,foyer+1.54,d-.102],.062);
    for (const h of [foyer+.731,foyer+1.463])
      bar(m.steel,[s*1.462,h,d],[s*1.462,h,d-.117],.052);
    for (const z of [22.7,24.818,26.936])
      column(m.steel,s*10.23,-z,grade,1.172,.119,.116);
  }
  glass(m.clear,[-2.264,d],[2.264,d],foyer+2.699,5.53);
  box(m.steel,[4.967,.151,.25],[0,foyer+2.681,d]);
  const signU=-6.625;
  box(m.stone,[8.953,2.073,.759],[signU,1.223,-30.254]);
  box(m.black,[8.418,1.647,.154],[signU,1.246,-30.648]);
  box(m.brass,[8.102,.028,.045],[signU,.552,-30.737]);
  label(m.brass,'中国保险大厦',[signU,1.549,-30.732],6.964,.651,pi,.057);
  label(m.brass,'China Insurance Building',[signU,.857,-30.733],5.662,.307,pi);
}

export function insurancePodium(k: Kit) {
  const { box, slab, m } = k;
  slab(m.ground,[[-21.9,-24],[-13.92,-32.351],[10.869,-32.6],[20.091,-25.442],
    [20.281,24.51],[14.966,28.925],[-8.882,35.789],[-21.007,34.452]],0,grade);
  box(m.marble,[44.097,foyer-grade,2*lobbyDepth],[0,(foyer+grade)/2,0]);
  box(m.stone,[35.871,1.346,29.668],[0,22.782,0]);
  box(m.shadow,[34.563,.487,29.211],[0,bridgeBase-.195,0]);
  for (const side of ends) {
    bankingWing(k,side);
    atriumWall(k,side);
  }
  steps(k);
  rotunda(k);
  eastDrive(k);
}

