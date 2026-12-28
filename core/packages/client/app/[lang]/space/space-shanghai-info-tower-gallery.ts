import { entryZ, exhibit, gallery, ground, landingZ, lowerFlightX, north, pi, signs, south, sphereX, type Kit } from './space-shanghai-info-tower-kit';
import type { Vec3 } from './space-state';

// Shared sections keep each of the six handrails continuous where the
// inclined belt meets the rounded return drum.
function handrail(k: Kit, path: Vec3[]) {
  const sections = path.map(([x,y,z],i) => {
    const prev = path[Math.max(i-1,0)], next = path[Math.min(i+1,path.length-1)];
    const dy = next[1]-prev[1], dz = next[2]-prev[2], length = Math.hypot(dy,dz);
    return Array.from({length:6},(_,j):Vec3 => {
      const a = j*pi/3, d = .052*Math.sin(a)/length;
      return [x+.068*Math.cos(a),y+d*dz,z-d*dy];
    });
  });
  for (let i=1; i<sections.length; i++) {
    const a = sections[i-1], b = sections[i];
    for (let j=0; j<6; j++) {
      const q = (j+1)%6;
      k.m.ink.quad(a[j],a[q],b[q],b[j]);
    }
  }
}

// Both rising belts are built as physical treads. The lower pair rises
// away from Century Avenue and the upper pair doubles back into the globe.
function escalator(k: Kit, x: number, start: number, end: number, bottom: number, top: number) {
  const { m, box } = k;
  const rise = top-bottom, run = end-start;
  const n = 32, step = Math.abs(run)/n, direction = Math.sign(run);
  const at = (dx: number, t: number, h=0): Vec3 => [x+dx,bottom+rise*t+h,start+run*t];
  const side = 1.658, foot = Math.max(0,(.881-bottom)/rise);
  for (let j=0; j<n; j++) {
    const y = bottom + rise*(j+1)/n, z = start+run*(j+.5)/n;
    // One broad steel tread under the centre rail also prevents tiny
    // unsupported seams between the belt and its centre stringer.
    box(m.seam,x,y-.113,z,3.128,.226,step);
    const leading = z-direction*(step/2-.041);
    // Painted nosing and a narrower stainless anti-slip strip.
    m.ink.quad([x-1.554,y+.007,leading-.031],[x-1.554,y+.007,leading+.031],
      [x+1.554,y+.007,leading+.031],[x+1.554,y+.007,leading-.031]);
    for (const s of signs) {
      const u = x+s*.807, v = y+.013;
      m.steel.quad([u-.672,v,leading-.012],[u-.672,v,leading+.012],
        [u+.672,v,leading+.012],[u+.672,v,leading-.012]);
    }
  }
  m.spine.quad(at(-side,foot,-.868),at(-side,1,-.868),at(side,1,-.868),at(side,foot,-.868));
  for (const off of [-side,0,side]) {
    m.spine.quad(at(off,foot,-.877),at(off,0,.27),at(off,1,.27),at(off,1,-.877));
    if (foot) m.spine.triangle(at(off,0,-.202),at(off,0,.27),at(off,foot,-.877));
    m.seam.strut(at(off,0,.236),at(off,1,.236),.192,4,.193);
    m.frame.strut(at(off,foot,-.693),at(off,1,-.693),.114,4,.113);
    for (const side of signs) {
      const p = off+side*.119;
      m.lamp.strut(at(p,0,.251),at(p,1,.251),.026,4,.037);
    }
    const path: Vec3[] = [];
    for (const i of [0,1]) {
      const dz = (i===0 ? -1 : 1) * direction;
      const p = (h:number,z:number):Vec3 => [x+off,bottom+rise*i+h,start+run*i+dz*z];
      m.clear.quad(p(.234,0),p(1.096,0),p(1.096,.47),p(.234,.47));
      const cap: Vec3[] = [];
      for (let j=0; j<=10; j++) {
        const a=pi*j/10, v=p(.665+.431*Math.cos(a),.47+.431*Math.sin(a));
        if (j) m.clear.triangle(p(.665,.47),cap[j-1],v);
        cap.push(v);
      }
      path.push(...(i===0 ? cap.reverse() : cap),...(i===0 ? [p(1.096,0)] : []));
      if (i===0) path.push(at(off,1,1.096));
      m.seam.strut(p(.193,0),p(.193,.535),.217);
    }
    m.clear.quad(at(off,0,.213),at(off,0,1.093),at(off,1,1.093),at(off,1,.213));
    handrail(k,path);
    for (const s of signs) {
      m.steel.strut(at(off+s*.097,0,.199),at(off+s*.097,1,.199),.077);
    }
  }
}

// Coffee counter and window seats beside the landing on the north wall.
function coffeeBar(k: Kit) {
  const { m, box, mark, drum, chair } = k;
  const floor = gallery;
  const cup = (x:number,y:number,z:number) => {
    drum(m.white,x,y+.078,z,.065,.156,8,.049);
    drum(m.ink,x,y+.167,z,.069,.023,8);
    drum(m.teal,x,y+.084,z,.062,.053,8,.057);
  };
  box(m.ink,15.878,9.726,-12.761,10.173,.418,7.825);
  for (const x of [12.71,15.404,18.106]) {
    for (const z of [-9.933,-13.827]) {
      drum(m.steel,x,9.495,z,.137,.051,10);
      drum(m.warm,x,9.47,z,.113,.038,10);
    }
  }
  box(m.wood,16.34,7.478,-15.912,9.17,3.71,.22);
  box(m.ink,16.34,8.994,-15.164,9.37,.824,.437);
  mark(m.warm,south,'STARBUCKS COFFEE',16.34,9.017,-14.925,7.701,.406);
  mark(m.white,north,'STARBUCKS COFFEE',-15.417,8.581,16.106,8.797,.48);
  for (let i=0; i<4; i++) {
    const x = 13.62+i*1.863;
    box(m.ink,x,7.914,-15.55,1.675,1.021,.117);
    for (let j=0; j<5; j++) {
      box(j===0 ? m.yellow : m.white,x-.099,8.199-j*.132,-15.475,1.087-(i+j)%3*.087,.028,.021);
    }
  }
  box(m.wood,17.017,floor+.508,-12.61,6.306,1.014,1.159);
  box(m.ink,17.017,floor+1.063,-12.61,6.487,.111,1.327);
  box(m.warm,17.017,floor+.178,-12.022,6.323,.049,.041);
  for (let i=0; i<28; i++) box(m.seam,14.076+i*.216,6.218,-12.024,.019,.763,.026);
  // Twin-hopper espresso machine. The upper bridge cantilevers over a
  // recessed drip tray so the group heads can be read from the landing.
  box(m.seam,17.883,6.939,-12.788,1.14,.421,.281);
  box(m.steel,17.883,7.17,-12.598,1.16,.189,.69);
  box(m.frame,17.883,6.781,-12.586,1.14,.095,.682);
  box(m.ink,17.883,6.837,-12.422,1.049,.027,.322);
  for (let j=0; j<8; j++) box(m.steel,17.883,6.851,-12.556+j*.039,1.038,.015,.009);
  for (const s of signs) {
    const x = 17.883+s*.297;
    drum(m.seam,x,7.397,-12.677,.167,.291,10,.102);
    drum(m.ink,x,7.552,-12.677,.174,.024,10);
    box(m.frame,17.883+s*.545,6.989,-12.591,.073,.414,.617);
    box(m.ink,x,7.176,-12.245,.241,.115,.031);
    box(m.cyan,x,7.181,-12.227,.167,.044,.011);
    drum(m.steel,x,7.046,-12.421,.083,.082,8);
    drum(m.ink,x,6.988,-12.421,.024,.049,8);
    m.ink.strut([x,7.037,-12.392],[x+.083*s,7.041,-12.127],.034,6);
    drum(m.white,x,6.901,-12.421,.056,.091,8,.043);
    drum(m.wood,x,6.943,-12.421,.047,.011,8);
  }
  box(m.seam,15.972,6.75,-12.524,.421,.048,.371);
  box(m.frame,15.972,6.837,-12.534,.093,.183,.081);
  box(m.ink,15.972,6.998,-12.511,.556,.309,.078);
  box(m.teal,15.972,7.003,-12.466,.525,.269,.017);
  for (let j=0; j<3; j++) box(m.white,15.926,7.064-j*.062,-12.453,.296-j*.05,.014,.007);
  for (let j=0; j<5; j++) cup(14.224+j*.227,6.734,-12.326+j%2*.258);
  for (let j=0; j<4; j++) {
    const x = 14.394+j*1.733;
    drum(m.seam,x,8.938,-12.071,.028,1.296,6);
    drum(m.wood,x,8.237,-12.071,.093,.271,10,.242);
    drum(m.warm,x,8.091,-12.071,.216,.043,10);
  }
  for (let i = 0; i<3; i++) {
    const x = 7.89-i*3.085;
    drum(m.ink,x,floor+.042,-14.343,.33,.067,12);
    drum(m.seam,x,floor+.403,-14.343,.05,.731,8);
    drum(m.wood,x,floor+.771,-14.343,.484,.067,16);
    cup(x-.129,floor+.806,-14.351);
    for (const s of signs) chair(m.wood,x+s*.772,floor,-14.121,s,.249);
  }
}

export function infoGallery(k: Kit) {
  const { m, box, rail } = k;
  const start = -16.981;
  box(m.frame,4.652,gallery-.317,(start+landingZ)/2,32.61,.629,landingZ-start);
  box(m.floor,4.654,gallery-.021,(start+landingZ)/2,32.601,.042,landingZ-start);
  const edge = (x:number,z=landingZ):Vec3=>[x,gallery,z];
  rail([edge(-11.508,start),edge(-11.508),edge(sphereX-1.734)]);
  rail([edge(sphereX+1.734),edge(lowerFlightX-1.731)]);
  rail([edge(lowerFlightX+1.731),edge(20.912)]);
  for (const [a,b] of [[-11.601,sphereX-1.691],[sphereX+1.691,lowerFlightX-1.691],[lowerFlightX+1.691,20.954]]) {
    m.steel.strut([a,gallery-.334,landingZ],[b,gallery-.334,landingZ],.576,10);
    box(m.lamp,(a+b)/2,gallery-.56,landingZ+.196,b-a,.024,.057);
  }
  escalator(k,lowerFlightX,entryZ,landingZ,ground,gallery);
  escalator(k,sphereX,landingZ,entryZ,gallery,exhibit);
  coffeeBar(k);
}
