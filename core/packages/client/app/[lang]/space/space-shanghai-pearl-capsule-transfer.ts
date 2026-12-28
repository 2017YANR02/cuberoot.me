import * as THREE from 'three';
import { panel, ribbon, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import {
  arc, arrival, badge, cross, face, lookout, lowerCeiling, medallion, plan, point, ring,
  stair, strip, surface, trace, upperCeiling, type Capsule, type Mat,
} from './space-shanghai-pearl-capsule-kit';

function decks({g,m}: Capsule) {
  const { start, end, inside } = stair;
  // A single concave notch keeps the floor AND soffit clear over the
  // half-landing. The inner strip beside the elevator remains continuous.
  const cut = [
    ...plan(arc(7.035,0,end-24,start,80)),
    ...plan(arc(inside+.009,0,start,end,16)),
  ];
  g.add(new THREE.CylinderGeometry(7.038,7.038,.22,96),m.deck,[0,arrival-.11,0]);
  g.extrude({points:cut},lowerCeiling,lookout-lowerCeiling,m.deck);
  g.add(new THREE.CylinderGeometry(6.925,6.992,.21,96),m.blue,[0,upperCeiling+.105,0]);
  surface(g,m.blue,7.01,arrival-.02,lowerCeiling+.02,0,24,true,7.01,96);
  surface(g,m.blue,3.20,arrival,lowerCeiling,1.85,22.15,false,3.20,72);
  surface(g,m.ink,3.19,lookout,upperCeiling,0,24,false,3.19,96);
  for (const [base,top,isUpper] of [[arrival,lowerCeiling,false],[lookout,upperCeiling,true]] as const) {
    const a=isUpper ? 0 : 1.85, b=isUpper ? 24 : 22.15;
    ring(g,m.chrome,3.236,base+.095,.128,.18,a,b,64);
    surface(g,m.cyan,3.305,base+.145,base+.174,a,b,false,3.305,64);
    ring(g,m.iris,3.32,top-.106,.32,.205,a,b,64);
    surface(g,m.cyan,3.485,top-.08,top-.058,a,b,false,3.485,64);
    // Intermittent runway marks flank the gallery without crossing a door.
    for (let i=0; i<24; i++) {
      if (i>=20 || (!isUpper && i<2)) continue;
      const f=cross(i+.44,5.16);
      panel(g,f,[2.98,.003,.009],[0,base+.001,0],m.ink);
      for (const side of [-1,1]) panel(g,f,[.21,.004,.022],[side*1.23,base+.003,.05],m.iris);
    }
    // Recessed perimeter slot and segmented overhead conduit follow
    // the inset flanks of the door portals, as on the finished exhibit.
    const y=top-.034;
    const last=isUpper ? 23 : 20;
    for (let i=0; i<=last; i++) {
      const r=5.53;
      const points = [[-.48,0],[-.02,0],[.12,.19],[.45,.19]].map(([db,dr])=>point(i+db,r+dr,y));
      const line = points.map(([x,h,z]):Vec3=>[x,h-.037,z]);
      strip(g,m.iris,points,.073);
      strip(g,isUpper && i>11 ? m.violet : m.cyan,line,.020);
      if (i%2===0) {
        const p=point(i,4.84,top-.033);
        g.add(new THREE.CylinderGeometry(.162,.151,.061,16),m.chrome,p);
        g.add(new THREE.CylinderGeometry(.112,.109,.014,16),m.frost,[p[0],p[1]-.036,p[2]]);
      }
    }
    for (const [r,mat] of [[6.62,m.iris],[6.48,m.ink],[4.23,m.iris]] as const) {
      ring(g,mat,r,top-.031,.062,.058,end-24,start,72);
    }
    for (let j=0; j<12; j++) {
      if (j>=10 && !isUpper) continue;
      const l=face(j*2+1,4.02);
      for (const i of [-1,0,1]) panel(g,l,[.34,.014,.013],[0,top-.009,.049*i],m.black);
    }
  }
}

function elevator(k: Capsule) {
  const {g,m,box}=k;
  const f=face(0,3.05), y=arrival;
  // The 1.70 m clear door points west like the 263 m boarding door.
  // The open car is part of the upper landing. No second lift shaft is
  // threaded through the tower's existing supporting cylinders.
  box(f,m.ink,3.10,.40,.28,0,y+2.55,-.14);
  box(f,m.chrome,2.27,2.56,.066,0,y+1.28,-2.34);
  box(f,m.iris,2.16,.085,2.25,0,y+2.53,-1.19);
  const rear=face(0,.762);
  for (const s of [-1,1]) {
    box(f,m.satin,.06,2.50,2.11,s*1.069,y+1.25,-1.259);
    box(f,m.chrome,.19,2.36,.18,s*.945,y+1.18,-.145);
    box(f,m.iris,.68,2.50,.21,s*1.201,y+1.25,-.158);
    box(f,m.ink,.035,2.35,.036,s*.879,y+1.175,-.03);
    box(f,m.cyan,.02,2.24,.024,s*.90,y+1.147,-.017);
    box(f,m.chrome,.045,.043,1.82,s*.981,y+.937,-1.28);
    box(f,m.cyan,.026,.022,1.94,s*1.033,y+.105,-1.28);
    box(f,m.cyan,.022,2.38,.022,s*1.013,y+1.24,-2.282);
    const shape: Point[]=[[.91,.16],[1.04,.045],[1.48,.045],[1.57,.124],[1.57,2.48],
      [1.40,2.64],[1.04,2.64],[.91,2.52],[.91,1.77],[.986,1.67],[.986,1.06],[.91,.984]];
    const plate = shape.map(([x,h]):Point=>[s*x,h]);
    badge(g,f,m.satin,plate,[0,y,0],.12);
    const inset=(k:number)=>plate.map(([x,h]):Point=>[s*1.25+(x-s*1.25)*k,1.34+(h-1.34)*k]);
    badge(g,f,m.blue,inset(.76),[0,y,.068],.025);
    trace(g,f,m.cyan,inset(.89),[0,y,.069],.017,true);
    trace(g,f,m.iris,inset(.68),[0,y,.087],.018,true);
    box(f,m.chrome,.245,.154,.029,s*1.27,y+1.34,.095);
    box(f,m.cyan,.138,.041,.014,s*1.27,y+1.34,.119);
    for (let i=0; i<5; i++) {
      g.beam(f(s*1.001,y+.48+i*.082,.069),f(s*1.102,y+.55+i*.082,.069),.02,m.cyan);
    }
    // Hand rails have real standoffs at both ends.
    for (const v of [-2.038,-.514]) box(f,m.chrome,.086,.034,.036,s*1.002,y+.939,v);
  }
  box(f,m.satin,1.89,.146,.159,0,y+2.426,-.014);
  box(f,m.black,.68,.226,.04,0,y+2.546,.086);
  // The cabin display gives the visitor destination, not a slab elevation.
  // Separate LED bars also keep the strokes legible at lift-door scale.
  const segments: Point[]=[[0,1],[1,.5],[1,-.5],[0,-1],[-1,-.5],[-1,.5],[0,0]];
  for(const [j,digit] of [[0,1,2,3,6],[0,2,3,5,6],[1,2]].entries()) {
    for(const i of digit) {
      const [dx,dy]=segments[i];
      box(f,m.frost,dx ? .012 : .05,dx ? .048 : .012,.011,
        (j-1)*.098+dx*.032,y+2.548+dy*.063,.109);
    }
  }
  for (const z of [-.128,-.084,-.023]) box(f,m.chrome,1.73,.007,.023,0,y+.004,z);
  box(rear,m.satin,1.918,2.23,.046,0,y+1.259,-.035);
  box(rear,m.chrome,1.95,.04,.048,0,y+.928,.055);
  for (const s of [-1,1]) {
    box(rear,m.chrome,.037,.033,.072,s*.873,y+.928,.012);
    box(rear,m.iris,.012,2.23,.012,s*.811,y+1.259,-.007);
    box(rear,m.cyan,1.88,.019,.033,0,y+1.254+s*1.128,-.007);
  }
  box(rear,m.cyan,2.02,.024,.042,0,y+.105,.003);
  // Concentric reflections suggested by contracting, progressively dimmer
  // rings in a single ceiling recess. No scene texture or extra camera.
  const c=point(0,1.795,y+2.467);
  g.add(new THREE.CylinderGeometry(.905,.89,.033,40),m.black,c);
  for (let i=0; i<5; i++) {
    const geo=new THREE.TorusGeometry(.852-.13*i,i===0 ? .032 : .013,6,38).rotateX(Math.PI/2);
    g.add(geo,i===0 ? m.frost : i===1 ? m.cyan : m.iris,[c[0],c[1]-.016,c[2]]);
  }
  box(f,m.ink,.042,.56,.197,.998,y+1.11,-.70);
  for (const h of [1.28,1.15,1.02]) medallion(g, cross(0,2.35,false),m.frost,[0,y+h,-.972],.032,.018,10);
}

// The entry photograph shows long overhead diffusers fanning out from
// the car. Stop the outer cove at the vertical face of the stair cut.
function landing({g,m,box}: Capsule) {
  const a=-.436, b=1.834, y=lowerCeiling;
  ring(g,m.ink,4.096,y-.042,1.266,.096,a,b,18);
  for(const r of [3.529,4.631]) {
    ring(g,m.chrome,r,y-.089,.109,.063,a,b,18);
    ring(g,m.cyan,r,y-.121,.043,.012,a,b,18);
  }
  for (let i=0;i<9;i++) {
    const f=cross(a+.127+.251*i,4.073);
    box(f,m.blue,.844,.052,.19,0,y-.113,0);
    box(f,m.cyan,.733,.024,.129,0,y-.149,0);
  }
  // Curved steel panels in the arrival bay. A rebated luminous strip
  // runs along each folded edge without projecting into the lift lobby.
  for(const s of [0,1,2,3]) {
    const h=arrival+.193+s*.581;
    const line=arc(6.92,h,a,1.971,19);
    const edge=line.map(([x,_,z],j): Vec3=>[x,h+.078*Math.cos(.21*j),z]);
    const high=edge.map(([x,k,z]): Vec3=>[x*1.014,k+.13,z*1.014]);
    ribbon(g,edge,high,m.iris);
    strip(g,s===2 ? m.cyan : m.chrome,edge,.033);
  }
}

// The solid centre balustrade follows the return flight. Its lower face
// carries a separate first-run strip, at the passenger's hand height.
function skyStair({g,m}: Capsule) {
  const {start:b0,landing:b1,end:b2,inside:r0,centre:rc,outside:r1}=stair;
  const step=(lookout-arrival)/22, half=arrival+11*step;
  const db=(b1-b0)/10, middle=rc+.036;
  const tread = (b:number, stop:number, ri:number, ro:number, y:number, up:boolean) => {
    ribbon(g,arc(ri,y,b,stop,1),arc(ro,y,b,stop,1),m.iris);
    const center=(ri+ro)/2;
    const f=cross(up?b:stop,center,!up);
    panel(g,f,[ro-ri,step,.018],[0,y-step/2,-.009],m.satin);
    const w=.312, d=.049;
    badge(g,f,m.frost,[[-w/2+d,0],[w/2-d,0],[w/2,d],[w/2-d,2*d],[-w/2+d,2*d],[-w/2,d]],
      [0,y-step/2-d,.004],.009);
  };
  for (let i=0; i<10; i++) {
    const a=b0+i*db, b=a+db;
    tread(a,b,r0+.014,rc,arrival+step*(i+1),true);
    tread(a,b,rc+.12,r1-.012,lookout-step*(i+1),false);
  }
  ribbon(g,arc(r0+.014,half,b1,b2,6),arc(r1-.012,half,b1,b2,6),m.iris);
  panel(g,cross(b1,(r0+rc)/2,false),[rc-r0,step,.02],[0,half-step/2,-.01],m.satin);
  panel(g,cross(b0,(rc+.12+r1)/2,true),[r1-rc-.12,step,.02],[0,lookout-step/2,-.01],m.satin);

  // Half-height wall towards the lift, higher opaque return against
  // the outer skin. The stair cut opens only at the two correct ends.
  surface(g,m.blue,r0,arrival,lookout+1.065,b0,b2,true,r0,16);
  surface(g,m.iris,r0+.016,arrival,lookout+1.065,b0,b2,false,r0+.016,16);
  ring(g,m.satin,r0,lookout+1.067,.103,.066,b0,b2,16);
  surface(g,m.iris,r1-.014,arrival,upperCeiling,b0,b2,true,r1-.014,16);
  panel(g,cross(b2,middle,true),[r1-r0+.14,upperCeiling-arrival,.104],[0,(arrival+upperCeiling)/2,.048],m.blue);
  panel(g,cross(b0,(r0+rc)/2,false),[rc-r0+.04,1.06,.12],[0,lookout+.53,.05],m.iris);
  panel(g,cross(b0,(rc+.12+r1)/2,false),[r1-rc-.12,lookout-arrival-step,.096],[0,(lookout+arrival-step)/2,-.048],m.blue);

  const lead=(r:number,h0:number,h1:number,end=b1) =>
    arc(r,0,b0,end,10).map(([x,,z],i):Vec3=>[x,h0+(h1-h0)*i/10,z]);
  const up=lead(rc+.12,lookout+1,half+1), inside=lead(rc,lookout+1,half+1);
  ribbon(g,arc(rc,arrival,b0,b1,10),inside,m.blue);
  ribbon(g,up,arc(rc+.12,arrival,b0,b1,10),m.iris);
  ribbon(g,inside,up,m.chrome);
  for (const [b,height,s] of [[b0,lookout+1,false],[b1,half+1,true]] as const)
    panel(g,cross(b,rc+.06,s),[.12,height-arrival,.03],[0,(height+arrival)/2,-.015],m.iris);
  panel(g,cross(b0,(r0+rc)/2,true),[rc-r0,.08,.09],[0,lookout+1.063,-.04],m.satin);
  // Opaque riser beneath the half-landing, with no phantom work area.
  surface(g,m.iris,r0+.022,arrival,half,b1,b2,false,r0+.022,6);
  const rail=(r:number, a:number, z:number, c:Mat) => {
    strip(g,m.chrome,lead(r,a,z),.065);
    strip(g,c,lead(r+(r>r0+.1 ? -.034 : .034),a+.006,z+.006),.026);
  };
  rail(r0+.043,arrival+1.055,half+1,m.cyan);
  rail(r1-.046,lookout+.98,half+1,m.violet);
  rail(rc-.034,arrival+1.055,half+1,m.violet);
  strip(g,m.cyan,lead(rc+.133,lookout+.89,half+.89),.027);
  for (const [r,mat] of [[r0+.043,m.cyan],[r1-.046,m.violet]] as const)
    strip(g,mat,arc(r,half+1,b1,b2,6),.033);
  panel(g,cross(b2,rc,false),[2.1,.042,.035],[0,half+1,.079],m.cyan);
  // Closed apron under the small free edge of each return.
  surface(g,m.iris,rc+.118,arrival,half,b1,b2,true,rc+.118,6);
}

/** Circular bulkheads separate the three exhibit bays. Their thresholds
 * are part of the main slab, unlike a full torus laid across the floor. */
export function bulkhead({g,m}: Capsule, b: number) {
  const r=1.422, y=arrival+1.185, n=36;
  const f=cross(b,5.087);
  const hoop = (radius:number) => {
    const low=-Math.asin((y-arrival)/radius);
    return Array.from({length:n+1},(_,i):Point=>{
      const a=Math.PI-low+(2*low-Math.PI)*i/n;
      return [radius*Math.cos(a),y-arrival+radius*Math.sin(a)];
    });
  };
  const h=lowerCeiling-arrival;
  const outer: Point[]=[[-1.90,0],...hoop(r),[1.93,0],[1.93,h],[-1.90,h]];
  badge(g,f,m.iris,outer,[0,arrival,0],.149);
  for (const side of [-1,1]) {
    trace(g,f,m.cyan,hoop(r+.027),[0,arrival,side*.09],.029);
    trace(g,f,m.chrome,hoop(r+.108),[0,arrival,side*.088],.02);
    for (let j=1; j<10; j++) {
      const angle=-.94+.499*j, c=Math.cos(angle),s=Math.sin(angle);
      g.beam(f(1.435*c,y+1.435*s,side*.096),f(1.555*c,y+1.555*s,side*.096),.046,m.chrome);
    }
  }
}

export function transfer(k: Capsule) {
  decks(k);
  elevator(k);
  landing(k);
  skyStair(k);
  for (const b of [2.03,6.93,12.52,20.04]) bulkhead(k,b);
}
