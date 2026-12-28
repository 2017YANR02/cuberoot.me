import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { axis, backZ, frontZ, gallery, ground, lintel, north, pi, signs, south, type Kit } from './space-shanghai-info-tower-kit';
import type { Vec3 } from './space-state';

const width = 41.4;
const doorHead = 3.85;
const doorRadius = 1.59;

// Each revolving door has a fixed pair of curved side lights and three
// glass leaves. The sliding centre pair is parked behind the two drums.
function revolving(k: Kit, x: number, z: number, phase: number) {
  const { m, drum } = k;
  const top = 3.304;
  const path = (a: number, y: number, r = doorRadius): Vec3 => [x+Math.cos(a)*r,y,z+Math.sin(a)*r];
  drum(m.frame,x,.221,z,1.745,.023,32);
  drum(m.ink,x,.244,z,doorRadius,.031,32);
  drum(m.steel,x,(top+doorHead)/2,z,1.659,doorHead-top,32);
  drum(m.seam,x,top-.041,z,1.642,.077,32);
  drum(m.steel,x,1.72,z,.081,3.103);
  for (let j=0; j<3; j++) {
    const a = phase + j * pi * 2 / 3;
    const p = (y:number,r=1.558) => path(a,y,r);
    m.clear.quad(p(.304,.069),p(3.25,.069),p(3.25),p(.304));
    m.seam.strut(p(.263),p(3.27),.073);
    for (const y of [.331,3.214]) m.steel.strut(p(y,0),p(y),.07,4,.121);
    m.steel.strut(p(1.172,.235),p(1.172,1.424),.042,6);
  }
  for (const s of signs) {
    const angle = (t:number) => (s > 0 ? 0 : pi) + t*.847;
    for (let j=0; j<9; j++) {
      const a = angle(j/4.5-1), b = angle((j+1)/4.5-1);
      m.clear.quad(path(a,.24),path(a,top),path(b,top),path(b,.24));
      for (const y of [.282,3.196]) m.steel.strut(path(a,y),path(b,y),.087);
    }
    for (const v of signs) m.steel.strut(path(angle(v),.221),path(angle(v),top),.097);
    k.oval(m.seam,x,3.51,z+s*1.647,.09,.074,.052,8);
  }
}

function doors(k: Kit, z: number) {
  const { m, window, box } = k;
  const sign = Math.sign(z);
  for (const s of signs) {
    const x = axis + s*2.81;
    revolving(k,x,z,s*.226);
    window(m.clear,south,Math.min(axis+s*4.4,axis+s*6.21),Math.max(axis+s*4.4,axis+s*6.21),ground,doorHead,z);
    for (const a of [1.165,4.419,6.21]) {
      box(m.steel,axis+s*a,2.014,z,.087,3.65,.094);
    }
    const u = axis+s*1.167;
    m.clear.quad([u,.268,z],[u,3.536,z],[u,3.536,z-sign*1.185],[u,.268,z-sign*1.185]);
    box(m.steel,u,1.87,z-sign*1.185,.062,3.238,.06);
    box(m.steel,u-s*.071,1.507,z-sign*.987,.035,1.31,.04);
  }
  box(m.steel,axis,3.703,z,2.424,.302,.231);
  box(m.seam,axis,3.678,z+sign*.119,.272,.11,.059);
  box(m.teal,axis,3.676,z+sign*.153,.117,.031,.021);
}

// The lower south wall uses point fixings and tension trusses. The door
// opening is cut out of the glazing AND all horizontal and vertical rods.
function curtainWall(k: Kit, z: number) {
  const { m, box, window, drum } = k;
  const sign = Math.sign(z), pitch = width/20;
  const a = axis-width/2, b = axis+width/2;
  window(m.cable,south,a,axis-6.21,ground,doorHead,z);
  window(m.cable,south,axis+6.21,b,ground,doorHead,z);
  window(m.cable,south,a,b,doorHead,lintel,z);
  const t = z-sign*.132, inside = z-sign*.808;
  for (let i = 1; i < 20; i++) {
    const x = a+i*pitch;
    const low = Math.abs(i-10)<=3 ? doorHead : ground;
    box(m.frame,x,(low+lintel)/2,t,.041,lintel-low,.073);
    if (i%4 === 2) {
      m.seam.strut([x,low,t],[x,lintel,t],.119,6);
      m.frame.strut([x,low+2.5,inside],[x,lintel,inside],.101,6);
      m.seam.strut([x,low,t],[x,low+2.5,inside],.128);
    }
  }
  for (let i = 0; i < 15; i++) {
    const y = doorHead + (lintel-doorHead)*i/15;
    box(m.frame,axis,y,t,width,i ? .037 : .167,i ? .066 : .224);
    for (let j = 1; j < 20; j++) {
      const x = a + j*pitch;
      if (j%4===2 && i>0) {
        m.seam.strut([x,y,t],[x,y,inside],.071);
        m.frame.strut([x,y,inside],[x,y+2.092,t],.049);
      }
      // Pair of stainless spider arms and a dark boss, with fewer
      // fittings up above the crossing trusses.
      if (i>4 && j%2) continue;
      const r = i>4 ? .119 : .172;
      m.steel.quad([x-r,y+.12,t],[x-r,y+.159,t],[x+r,y-.119,t],[x+r,y-.159,t]);
      m.steel.quad([x-r,y-.12,t],[x-r,y-.159,t],[x+r,y+.119,t],[x+r,y+.159,t]);
      m.seam.quad([x-.057,y-.06,t+.014],[x-.057,y+.06,t+.014],[x+.057,y+.06,t+.014],[x+.057,y-.06,t+.014]);
    }
    if (i && i%3===0) {
      m.frame.strut([a,y,inside],[b,y,inside],.093,6);
      box(m.warm,axis,y-.037,inside,width,.022,.042);
      for (let j=0; j<10; j++) {
        const x = a+2*j*pitch;
        m.seam.strut([x,y,t],[x+pitch,y,inside],.047);
        m.seam.strut([x+pitch,y,inside],[x+2*pitch,y,t],.047);
      }
    }
  }
  for (const s of signs) {
    const x = axis+s*10.48;
    drum(m.steel,x,4.116,t,.157,7.806,12);
    m.frame.strut([x,.23,inside-sign*1.61],[x,6.825,t],.381,8);
    box(m.frame,axis+s*13.455,ground+.073,z,14.49,.146,.128);
  }
  doors(k,z);
}

// Perforated beams support the laminated drop-off canopy. The holes
// pass right through the webs, including in ground-level oblique views.
function canopy(k: Kit) {
  const { m, box, g } = k;
  const lo = frontZ-.42, hi = frontZ+5.48;
  const web = new THREE.Shape();
  web.moveTo(0,0); web.lineTo(5.88,.161); web.lineTo(5.88,.607); web.lineTo(0,.607); web.closePath();
  for (let i=0; i<7; i++) {
    const hole = new THREE.Path();
    hole.absarc(.514+i*.819,.33+i*.011,.119,0,2*pi,true);
    web.holes.push(hole);
  }
  const beam = new THREE.ExtrudeGeometry(web,{depth:.067,bevelEnabled:false,curveSegments:4}).rotateY(-pi/2);
  for (let j=0; j<=6; j++) {
    const x = axis+(j-3)*3.034;
    g.add(beam.clone(),m.seam.material,[x+.033,3.829,lo]);
    box(m.frame,x,4.443,(hi+lo)/2,.184,.057,hi-lo);
    if (j%2) {
      m.frame.strut([x,4.45,hi-.372],[x,8.912,frontZ],.073,6);
      box(m.steel,x,4.51,hi-.342,.241,.173,.328);
    }
  }
  beam.dispose();
  for (let j=0; j<6; j++) {
    const x = axis+(j-3)*3.034;
    m.clear.quad([x,4.5,lo],[x,4.5,hi],[x+3.034,4.5,hi],[x+3.034,4.5,lo]);
    for (let h=0; h<3; h++) {
      const l = x + .139 + h*1.011;
      m.spine.quad([l,4.484,lo],[l,4.484,hi],[l+.511,4.484,hi],[l+.511,4.484,lo]);
    }
  }
  for (let i=0; i<=4; i++) box(m.steel,axis,4.427,lo+(hi-lo)*i/4,18.4,.108,.105);
  for (const s of signs) {
    box(m.steel,axis+s*9.153,4.273,(hi+lo)/2,.13,.489,hi-lo+.08);
    for (let j=0; j<3; j++) box(m.seam,axis+s*2.75+(j-1)*.08,.196,24,.034,.014,10.66);
  }
  for (let j=0; j<4; j++) box(m.frame,axis+(j-1.5)*.08,.195,24.048,.036,.017,11.262);
}

function northEntry(k: Kit) {
  const { m, drum, box, mark, oval } = k;
  const cy = gallery-.539, cz = backZ+.361, r = 5.19;
  drum(m.steel,axis,cy,cz,r,.87,48);
  drum(m.frame,axis,cy-.417,cz,r+.042,.127,48);
  const face: Face = (u,y,d=0) => [axis-(r+d)*Math.sin(u/r),y,cz-(r+d)*Math.cos(u/r)];
  mark(m.spine,face,'中国电信上海分公司',0,cy+.126,.028,5.59,.344);
  mark(m.white,face,'China Telecom Shanghai Branch',0,cy-.174,.041,5.547,.161);
  for (const s of signs) {
    drum(m.steel,axis+s*3.685,2.371,backZ-1.41,.213,4.58,14);
    box(m.frame,axis+s*11.905,cy,backZ-.716,14.957,.618,1.649);
    m.spine.strut([axis+s*4.969,cy,backZ-1.583],[axis+s*19.341,cy,backZ-1.583],.612,10);
  }
  for (let j=0; j<12; j++) {
    const a = pi*j/6;
    drum(m.warm,axis+3.691*Math.cos(a),cy-.495,cz+3.691*Math.sin(a),.091,.047,8);
  }
  const plaqueX = 4.68;
  box(m.stone,plaqueX,.267,-23.71,10.76,.188,4.109);
  box(m.ink,plaqueX,1.17,-24.16,8.117,1.793,.435);
  mark(m.steel,north,'上海信息大楼',-plaqueX,1.53,24.408,6.58,.566);
  mark(m.frame,north,'SHANGHAI INFORMATION TOWER',-plaqueX,.946,24.413,6.682,.261);
  for (let j=-1; j<=1; j++) {
    const h = j===0 ? 15.84 : 14.31;
    drum(m.steel,plaqueX+j*1.622,h/2,-23.134,.074,h,10,.132);
    oval(m.steel,plaqueX+j*1.622,h,-23.134,.141,.141,.141,8);
  }
  box(m.green,plaqueX,.378,-25.472,10.357,.146,.503);
  box(m.green,plaqueX,.646,-25.161,9.882,.463,.918);
  // On the plaque's left the higher clipped hedge is carried above the
  // paving on several trunks. On the right the planting is kept low.
  for (let j=0; j<3; j++) {
    const x = plaqueX+3.644+j*.526;
    drum(m.wood,x,1.293,-23.858,.069,1.914,8,.103);
    oval(m.green,x,2.47+j*.093,-23.846,.963,.786,1.054,10);
  }
  oval(m.green,plaqueX-4.477,1.192,-24.143,.991,1.006,1.212,14);
  for (const s of signs) {
    const post = plaqueX+3.286*s;
    drum(m.frame,post,.697,-25.697,.057,.734,8);
    drum(m.lamp,post,.962,-25.697,.059,.163,8);
    for (let j=0; j<4; j++) {
      const x = axis+s*(5.875+j*2.734);
      drum(m.steel,x,.717,24.176,.134,1.053);
      drum(m.lamp,x,1.17,24.176,.138,.097);
    }
  }
  for (let j=0; j<5; j++) {
    box(m.yellow,axis+.083*(j-2),.196,-22.524,.043,.026,8.327);
  }
}

function forecourt(k: Kit) {
  const { m, box, drum, oval } = k;
  // Set the planted ends back from the entrance queue and the central
  // drop-off lane. The mapped street trees run beyond the stone apron.
  for (const s of signs) {
    const x = s*29.31, z = 21.545;
    box(m.frame,x,.37,z,12.313,.388,3.548);
    box(m.stone,x,.564,z,12.429,.196,3.682);
    box(m.green,x,.716,z,11.938,.267,3.237);
    for (let i=0; i<5; i++) {
      const u = x+(i-2)*2.081;
      oval(m.green,u,1.093,z-.086,1.262,.677+i%2*.171,1.224,9);
    }
    for (const end of signs) {
      const u = x+end*5.76;
      drum(m.steel,u,1.082,z+1.528,.082,1.141,8);
      drum(m.warm,u,1.464,z+1.528,.091,.254,8);
      box(m.seam,x+end*3.054,.376,z+1.982,.344,.374,.716);
    }
    for (let i=0; i<5; i++) box(m.wood,x,.609,z+1.885+i*.122,8.615,.084,.101);
  }
}

export function infoArrival(k: Kit) {
  const { m, slab } = k;
  slab(m.stone,[[-43,-24.1],[-33,-26.8],[34,-26.8],[43,-22.5],[43,27.2],[40,29.81],[-40,29.81],[-43,27]],0,.187);
  // Meet the near edge of the footway on Century Avenue (166602827).
  // The flanking mapped green belt starts east of this opening.
  slab(m.stone,[[-22.35,29.8],[-14.25,29.8],[-14.25,45.86],[-22.35,46.204]],0,.186);
  for (const z of [frontZ,backZ]) curtainWall(k,z);
  canopy(k);
  northEntry(k);
  forecourt(k);
}
