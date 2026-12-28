import * as THREE from 'three';
import {
  offsetPoint, planPoint, ribbon, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { arc, bevel, centre, coping, each, inset, rect, sides, type Mat, type Yard } from './space-bund-asia-masonry';
import { intervals, projectorHeight, sash } from './space-bund-asia-street';
import type { Vec3 } from './space-state';

function flood(k: Yard, f: Face, x: number, y: number, z: number) {
  const {m,box,g} = k;
  box(f,x,y+.036,z,.272,.078,.199,m.zinc);
  const a=f(x,y+.105,z+.083),b=f(x,y+.307,z-.063);
  g.beam(a,b,.259,m.zinc,.237);
  g.beam(b,f(x,y+.337,z-.085),.195,m.light,.183);
}

export function cornices(k: Yard) {
  const {m,g,quad,plan:ring,east,south,corner} = k;
  // Mitred profiles wrap the bevel intact. The two central bays are set
  // back from the end pavilions and have a slightly lower main cornice.
  const loop = [ring.at(-1)!,...ring,ring[0],ring[1]];
  function profile(start: Point, steps: [number,number,Mat][], drop=0) {
    const row = (d:number,y:number): Vec3[] => each(ring.length+1).map(i=>{
      const [x,z] = offsetPoint(loop,i+1,-d);
      return [x,y-([2,3,8,9].includes(i)?drop:0),z];
    });
    let a = row(...start);
    for (const [d,y,mat] of steps) {
      const b=row(d,y);
      ribbon(g,a,b,mat);
      a=b;
    }
  }
  profile([-.083,8.484],[
    [.099,8.484,m.joint],[.117,8.569,m.granite],[.262,8.641,m.cut],[.262,8.921,m.lip],
    [.342,8.943,m.lip],[.342,9.007,m.cut],[-.053,9.017,m.cut],
  ],.216);
  profile([-.092,19.798],[
    [.107,19.798,m.joint],[.136,19.884,m.cut],[.213,19.924,m.lip],[.213,20.263,m.limestone],
    [.32,20.277,m.cut],[.32,20.383,m.lip],[-.071,20.405,m.cut],
  ]);
  profile([-.117,28.346],[
    [.158,28.346,m.cut],[.158,28.438,m.lip],[.224,28.501,m.cut],[.224,28.953,m.stucco],
    [.284,29.048,m.lip],[.284,29.197,m.cut],[.339,29.25,m.granite],[.339,29.655,m.cut],
    [.809,29.689,m.granite],[.809,29.856,m.lip],[.927,29.894,m.cut],[.927,30.087,m.stucco],
    [1.023,30.199,m.lip],[1.023,30.312,m.lip],[1.111,30.434,m.cut],[1.111,coping,m.lip],
    [-.327,coping,m.stucco],[-.327,29.832,m.stucco],
  ],.293);
  const teeth = (f:Face,a:number,b:number,z:number,dy:number) => {
    const n = Math.round((b-a)/.528);
    // Leave out the embedded top and back faces of each modillion.
    function bracket(u:number,y:number,w:number,h:number,back:number,depth:number,mat:Mat) {
      const l=u-w/2,r=u+w/2,low=y+dy, high=low+h, near=z+back, far=near+depth;
      const row=(v:number)=>[f(l,v,near),f(l,v,far),f(r,v,far),f(r,v,near)];
      ribbon(g,row(high),row(low),mat);
      quad(f,[l,low,near],[r,low,near],[r,low,far],[l,low,far],mat);
    }
    for (const i of each(n)) {
      const x=a+(b-a)*(i+.5)/n;
      bracket(x,29.277,.281,.421,.304,.495,m.limestone);
      bracket(x,29.238,.223,.103,.299,.456,m.lip);
      for (const side of sides) bracket(x+side*.128,28.942,.126,.302,.216,.118,m.cut);
    }
  };
  for (const {f,half} of [east,south]) {
    teeth(f,-centre,centre,inset,-.293);
    teeth(f,-half,-centre,0,0);
    teeth(f,centre,half,0,0);
    for (const side of sides) {
      for (const [a,b] of intervals(half)) {
        const x=(a+b)/2;
        flood(k,f,side*x,projectorHeight,.234);
        flood(k,f,side*x,20.401,.239);
      }
      for (const x of [2.63,5.81]) flood(k,f,side*x,20.387,inset+.267);
    }
  }
  teeth(corner.f,-corner.half,corner.half,0,0);
}

function attic(k: Yard, f: Face, x: number, half: number, flag: boolean) {
  const {m,box,skin,slab,bar,pane,g,finish} = k;
  const adjacent = flag ? x<0 : x>0;
  const z=-.437, back=adjacent?-2.732:-3.862, top=33.613;
  const r=2.953, cy=28.94, a=1.002;
  const fan = arc(x,cy,r,-a,a,18);
  const shoulder = (s: number):Plan => [
    [x+s*half,30.114],[x+s*half,32.333],[x+s*(half-.271),32.333],
    ...each(7).map((_,i):Point=>{
      const t=Math.PI*i/12;
      return [x+s*(half-.272-.976*Math.sin(t)),33.293-.96*Math.cos(t)];
    }),
    [x+s*(half-1.248),top],
  ];
  const perimeter=[...shoulder(-1),...shoulder(1).reverse()];
  skin(f,perimeter,[fan.slice().reverse()],z,.306,m.stucco,m.cut);
  const section=(d:number)=>perimeter.map(([u,y])=>f(u,y,d));
  ribbon(g,section(back),section(z),m.stucco);
  slab(f,perimeter,back-.121,.121,m.stucco);
  box(f,x,top-.027,(back+z)*.5,(half-1.156)*2,.126,z-back+.206,m.lip);
  box(f,x,32.677,z+.036,2*half-2.394,.163,.169,m.cut);
  box(f,x,32.838,z+.052,2*half-2.343,.093,.191,m.lip);
  const lo=cy+Math.cos(a)*r, hi=cy+r;
  const span=r*Math.sin(a);
  pane(f,x,(lo+hi)/2,z-.298,span*2+.028,hi-lo+.035,m.cool);
  for (let i=-6;i<=6;i++) {
    const u=i*span/7;
    const h=cy+Math.sqrt(r*r-u*u)-lo;
    const stone=Math.abs(i)===3;
    bar(f,x+u,lo+h/2,z-.305,stone?.278:.038,h+.04,stone?.293:.065,stone?m.lip:m.iron);
  }
  for (const y of [30.753,31.179,31.59]) bar(f,x,y,z-.306,2*Math.sqrt(r*r-(y-cy)**2),.041,.052);
  for (const j of each(15)) {
    const t0=-a+2*a*j/15+.006, t1=t0+2*a/15-.012;
    const radius = j===7?r+1.258:r+.768;
    const edge=[...arc(x,cy,r,t0,t1,2),...arc(x,cy,radius,t1,t0,2)];
    slab(f,edge,z-.012,j===7?.191:.072,j===7?m.lip:m.limestone);
    if (j>0) {
      const joint=[...arc(x,cy,r+.033,t0-.013,t0,1),...arc(x,cy,r+.763,t0,t0-.013,1)];
      skin(f,joint,[],z+.008,0,m.joint);
    }
  }
  for (const side of sides) {
    box(f,x+side*(half-.793),31.199,z+.025,1.582,1.053,.112,m.stucco);
    box(f,x+side*(half-.793),31.772,z+.054,1.722,.143,.187,m.lip);
    box(f,x+side*(half-1.542),31.182,z+.069,.151,1.079,.148,m.cut);
    // Reverse scroll at the root of the swept shoulder.
    const scroll=(d:number)=>each(19).map(j=>{
      const t=j*.436, radius=.337-j*.016+d;
      return f(x+side*(half-1.167+radius*Math.cos(t)),32.128-radius*Math.sin(t),z+.143);
    });
    ribbon(g,scroll(side*.04),scroll(-side*.04),m.cut);
  }
  if (flag) bundFlag(g,finish,f(x,top,-1.503),6.02,2.781);
  if (flag && x>0) for (const u of [-.823,2.873,3.431]) flood(k,f,x+u,top+.021,-1.319);
}

function terrace(k: Yard, f: Face) {
  const {m,box,beam,quad} = k;
  // The screen leans out above a pair of narrower, horizontal rails.
  quad(f,[-6.881,30.239,-1.312],[6.881,30.239,-1.312],
    [6.881,31.406,-.997],[-6.881,31.406,-.997],m.clear);
  for (let i=-11;i<=11;i++) {
    beam(f,[i*.624,30.231,-1.317],[i*.624,31.431,-.991],.036,m.zinc,.092);
  }
  for (const y of [30.689,30.847]) box(f,0,y,-1.087,13.852,.039,.073,m.zinc);
  box(f,0,31.442,-.988,13.93,.086,.132,m.lip);
  box(f,0,30.361,-.985,13.876,.174,.371,m.cut);
}

// The atrium has a long rectangular glazed lantern with irregular
// triangular lights. A shallow crown carries the intersecting steel ribs.
function skylight(k: Yard, f: Face, x: number, z: number) {
  const {m,box,beam,quad} = k;
  const y=33.724;
  box(f,x,y-.176,z,7.843,.617,15.574,m.cut);
  box(f,x,y+.124,z,7.56,.218,15.33,m.zinc);
  const nodes = each(12).map(j=>each(7).map((i):Vec3=>{
    const interior=i>0&&i<6&&j>0&&j<11;
    const a=i/3-1+(interior?.084*Math.sin(i*104+j*57):0);
    const b=2*j/11-1+(interior?.06*Math.cos(i*23+j*89):0);
    return [x+a*3.593,y+.238+.883*(1-a*a)*(1-b*b),z+b*7.454];
  }));
  const strut=(a:Vec3,b:Vec3)=>beam(f,a,b,.062,m.zinc,.111);
  for (let j=0;j<12;j++) for (let i=0;i<7;i++) {
    const v=nodes[j][i];
    if (i<6) strut(v,nodes[j][i+1]);
    if (j<11) strut(v,nodes[j+1][i]);
    if (i===6||j===11) continue;
    const b=nodes[j+1][i],c=nodes[j+1][i+1],d=nodes[j][i+1];
    if ((i+3*j)%5<2) {
      quad(f,b,c,d,v,m.blue);
      strut(v,c);
    } else {
      quad(f,v,b,c,d,m.cool);
      strut(b,d);
    }
  }
}

function mechanical(k: Yard, f: Face, x: number, z: number) {
  const {m,g,box,turn,beam} = k;
  box(f,x,34.431,z,6.004,1.91,5.78,m.stucco);
  box(f,x,35.423,z,6.237,.173,6.035,m.cut);
  box(f,x,35.536,z,6.069,.104,5.923,m.roof);
  for (const s of sides) {
    box(f,x+s*1.301,34.477,z+2.902,1.782,1.148,.063,m.iron);
    for (const i of each(8)) box(f,x+s*1.301,34.019+i*.131,z+2.942,1.787,.077,.081,m.zinc);
  }
  for (const i of each(3)) {
    const u=x-2.147+2.167*i;
    box(f,u,34.081,z+4.673,1.886,1.154,1.49,m.zinc);
    box(f,u,34.651,z+4.673,1.952,.154,1.551,m.stucco);
    turn(f,u,34.709,z+4.673,[[.644,0],[.645,.064],[.589,.083],[.561,.013]],m.iron,16);
    g.add(new THREE.CircleGeometry(.569,16).rotateX(-Math.PI/2),m.iron,f(u,34.737,z+4.673));
    for (const j of each(6)) {
      const t=j*Math.PI/3;
      beam(f,[u,34.748,z+4.673],[u+.543*Math.cos(t),34.752,z+4.673+.543*Math.sin(t)],.043,m.zinc,.168);
    }
    for (const j of each(5)) box(f,u,33.711+j*.159,z+5.456,1.691,.09,.16,m.stucco);
  }
}

export function roof(k: Yard) {
  const {m,g,east,south,plan,box,skin} = k;
  g.extrude({points:plan},29.8,.438,m.roof);
  // A short return ties the two raised shoulders across the chamfer.
  const join = [
    planPoint(east.f,-east.half+.281,-.437),planPoint(south.f,south.half-.281,-.437),
    planPoint(south.f,south.half-.281,-2.853),planPoint(east.f,-east.half+.281,-2.853),
  ];
  g.extrude({points:join},30.118,2.013,m.stucco);
  const edge=k.corner.f, face=-.718/Math.SQRT2, half=k.corner.half-.156/Math.SQRT2;
  const scallop=(rise:number):Plan=>each(13).map(i=>[(half+(rise===0?0:.021))*(i/6-1),
    32.188+.145*(i/6-1)**2+rise]);
  k.slab(edge,[[-half,32.107],...scallop(0),[half,32.107]],face-.783,.787,m.stucco);
  k.slab(edge,[...scallop(-.078),...scallop(.067).reverse()],face-.856,.941,m.lip);
  box(edge,0,31.772,face+.025,2*half+.186,.144,.192,m.cut);
  for (const sign of sides) {
    box(edge,sign*(half-.357),31.193,face+.017,.361,1.074,.105,m.limestone);
    box(edge,sign*(half-.357),31.657,face+.077,.471,.142,.151,m.cut);
  }
  for (const {f,half} of [east,south]) {
    for (const sign of sides) {
      attic(k,f,sign*(centre+half)*.5,(half-centre)*.5-.281,f===east.f);
    }
    terrace(k,f);
  }
  // The eighth storey was added behind the 1916 facades. Retain a
  // service walkway and an open apron at the glazed centre of each street.
  const apron=6.872, service=3.447, shift=(apron-service)/2;
  const f=east.f, x=shift-bevel/2, z=-k.north.half-shift;
  const w=k.west.half*2-apron-service, d=k.north.half*2-apron-service;
  box(f,x,31.898,z,w-.643,3.347,d-.643,m.stucco);
  for (const {f,half} of [east,south,k.west,k.north]) {
    const river=f===east.f, road=f===south.f;
    const dx=river?x:road?-x:f===k.west.f?-shift:shift;
    const span=2*half+(river||road?bevel:0)-apron-service;
    const recess=river||road?apron:service;
    const windows: Plan[] = [];
    for (const i of each(10)) {
      const u=dx+(i-4.5)*span/10;
      const paneWidth=(i===0||i===9)?1.256:1.773;
      const door=(river&&i===4)||(road&&i===5);
      const lo=door?30.266:30.828;
      windows.push(rect(u,lo,32.929,paneWidth));
      sash(k,f,u,lo,32.929,paneWidth,-recess-.207,i%5===1?m.lit:m.cool,door?4:3,door?3:2);
      if (door) {
        box(f,u,30.263,-recess+.057,paneWidth+.079,.078,.543,m.cut);
        for (const s of sides) box(f,u+s*.094,31.386,-recess-.113,.039,.457,.075,m.zinc);
      }
    }
    skin(f,rect(dx,30.18,33.507,span),windows,-recess,.214,m.stucco,m.shade);
    box(f,dx,30.242,-recess+.389,span,.026,.115,m.zinc);
    box(f,dx,33.123,-recess+.039,span-.123,.091,.128,m.limestone);
  }
  box(f,x,33.513,z,w+.268,.137,d+.284,m.cut);
  box(f,x,33.606,z,w+.086,.07,d+.087,m.roof);
  skylight(k,f,x,z);
  mechanical(k,f,x+9.181,z-9.638);
  for (const s of sides) {
    box(f,x+s*(w/2-.074),33.787,z,.183,.324,d+.14,m.limestone);
    box(f,x,33.783,z+s*(d/2-.074),w-.279,.318,.173,m.limestone);
  }
}
