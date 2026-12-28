import { localFace, scaled, type Face } from './space-shanghai-block';
import { pi, signs, south, type Kit } from './space-shanghai-info-tower-kit';
import type { Vec3 } from './space-state';

// Blue enamel loops sit proud of the cladding. They can be read from
// the avenue on the low annex and in the two vertical crown inscriptions.
export function telecom(k: Kit, f: Face, u: number, y: number, d: number, w: number, vertical = false) {
  const { m, mark } = k;
  const point = (x:number,v:number,s=0) => f(u+x*w,y+v*w,d+w*s);
  function arc(a: number, b: number, r: number, height: number, tilt: number, shift: number) {
    const p = (i: number, t: number, s: number) => {
      const angle = a + (b-a) * i/22;
      const x = (r+t)*Math.cos(angle), v = (height+t)*Math.sin(angle);
      return point(x*Math.cos(tilt)-v*Math.sin(tilt)+shift, x*Math.sin(tilt)+v*Math.cos(tilt), s);
    };
    for (let j = 0; j < 22; j++) {
      m.violet.quad(p(j,-.056,.058),p(j,.056,.058),p(j+1,.056,.058),p(j+1,-.056,.058));
      m.violet.quad(p(j,.056,-.008),p(j+1,.056,-.008),p(j+1,.056,.058),p(j,.056,.058));
      m.violet.quad(p(j,-.056,.058),p(j+1,-.056,.058),p(j+1,-.056,-.008),p(j,-.056,-.008));
    }
  }
  arc(.182*pi,1.945*pi,.406,.165,.403,0);
  arc(.36*pi,1.948*pi,.16,.405,-.292,-.039);
  if (vertical) {
    [...'中国电信'].forEach((ch,i) => mark(m.violet,f,ch,u,y-w*(.944+i*.708),d,w*.651,w*.603));
  } else {
    mark(m.violet,f,'中国电信',u,y-w*.672,d,w*1.184,w*.254);
    mark(m.violet,f,'CHINA TELECOM',u,y-w*.921,d,w*1.212,w*.113);
  }
}

function antenna(k: Kit) {
  const { local, m, box, drum } = k;
  const footprint = local(525374006);
  const cx = footprint.reduce((s,p)=>s+p[0],0)/footprint.length;
  const cz = footprint.reduce((s,p)=>s+p[1],0)/footprint.length;
  const shaft = (y: number, h: number, r: number) => drum(m.seam,cx,y+h/2,cz,r,h,8);
  const post = (i: number, y: number, w: number): Vec3 => [
    cx + ((i+1)%4 < 2 ? -1 : 1)*w/2, y, cz + (i%4<2 ? -1 : 1)*w/2,
  ];
  function frame(lo: number, hi: number, bottom: number, top: number, bays: number, leg: number) {
    const corner = (i:number,j:number) => post(i,lo+(hi-lo)*j/bays,bottom+(top-bottom)*j/bays);
    for (let i = 0; i < 4; i++) {
      m.spine.strut(corner(i,0),corner(i,bays),leg,6);
      for (let j = 0; j < bays; j++) {
        m.steel.strut(corner(i,j),corner(i+1,j),leg*.671);
        m.frame.strut(corner(i,j),corner(i+1,j+1),leg*.581);
        m.frame.strut(corner(i+1,j),corner(i,j+1),leg*.566);
        if (j%2) {
          const p = corner(i,j);
          drum(m.frame,p[0],p[1],p[2],leg*.741,.339,8);
        }
      }
    }
  }
  shaft(181.5,39.59,1.117);
  shaft(221.09,46.12,.571);
  frame(181.78,220.34,5.88,5.88,7,.372);
  frame(220.34,242.71,4.836,2.966,5,.279);
  frame(242.71,267.27,2.966,2.374,7,.204);
  for (const [y,w] of [[193.07,6.19],[207.4,6.67],[220.34,7.51],[242.71,3.38],[267.27,2.907]]) {
    box(m.seam,cx,y,cz,w,.214,w);
    for (let i = 0; i < 4; i++) {
      const a = post(i,y,w), b = post(i+1,y,w);
      m.frame.strut(a,b,.267);
      for (const h of [.58,1.056]) m.steel.strut(post(i,y+h,w),post(i+1,y+h,w),.067);
      m.frame.strut(post(i,y,w),post(i,y+1.11,w),.116);
      if (y>=220) drum(m.beacon,a[0],y+1.19,a[2],.125,.194,8);
    }
    if (y===220.34) {
      for (let i = 0; i < 4; i++) {
        m.spine.strut(post(i,y-4.49,5.88),post(i,y,w),.294);
        m.spine.strut(post(i,y,w),post(i+1,y+4.35,4.477),.203);
      }
    }
  }
  for (const s of signs) {
    box(m.frame,cx+s*.244,244.1,cz+.632,.074,45.87,.073);
    for (const y of [228.52,239.2,250.14,261.86]) {
      drum(m.frame,cx+s*.959,y,cz,.177,5.23,8);
    }
  }
  for (let i=0; i<62; i++) box(m.frame,cx,222.04+i*.719,cz+.675,.575,.087,.081);
  drum(m.steel,cx,270.51,cz,.324,6.51,8,.571);
  drum(m.spine,cx,280.872,cz,.106,14.244,8,.198);
  drum(m.beacon,cx,288.102,cz,.159,.216,8);
}

// Partial screens leave the air handling plant, walkways and tower
// bracing visible from the higher observation decks across Century Avenue.
export function infoCrown(k: Kit) {
  const { m, box, rect, drum } = k;
  const y = 181.81;
  box(m.seam,-3.41,y+.244,-13.64,54.42,.774,.345);
  for (const side of signs) {
    const end = side>0 ? 31.65 : 36.97;
    const height = side>0 ? 211.21 : 190.51;
    const z = side>0 ? 13.73 : 6.83;
    box(m.spine,side*(end-1.445),height-.221,(z-.03)/2,2.881,.434,z+.36);
    box(m.vents,side*(end-1.487),height-1.204,-7.16,2.935,.569,14.53);
    box(m.panel,side*(end-1.341),height-1.518,-7.16,2.617,.206,14.59);
    box(m.frame,side*(end-2.75),height-5.08,-7.34,.197,8.39,14.47);
    drum(m.beacon,side*(end-1.32),height-.086,z,.134,.172,8);
  }
  for (const x of [-25.9,-15.3,-4.7,5.9,16.5]) {
    box(m.panel,x,y+1.352,-5.65,8.88,2.79,8.69);
    box(m.vents,x,y+1.246,-10.06,8.37,2.03,.25);
    box(m.vents,x,y+1.28,-1.209,8.23,2.16,.21);
    for (const s of signs) {
      const u = x+s*2.076;
      drum(m.steel,u,y+2.98,-5.65,1.829,.514,16);
      drum(m.seam,u,y+3.265,-5.65,1.572,.121,16);
      drum(m.frame,u,y+3.363,-5.65,.342,.174,8);
      for (let j=0; j<7; j++) {
        const a = localFace(u,-5.65,j*pi*2/7);
        rect(m.frame,a,.887,y+3.392,.08,1.387,.113,.299);
      }
    }
  }
  box(m.vents,6.87,y+1.82,4.23,26.83,3.747,6.38);
  box(m.frame,6.87,y+3.793,4.23,27.01,.226,6.57);
  for (const d of [-11.67,-12.28,.195]) {
    m.frame.strut([-30.39,y+.36,d],[23.1,y+.36,d],.32,8);
    for (let i=0; i<=10; i++) box(m.seam,-30.2+i*5.259,y+.138,d,.37,.31,.611);
  }
  antenna(k);
}

// Curved louvred annex at the eastern end of the original footprint.
export function infoAnnex(k: Kit) {
  const { m, local, slab, box, drum } = k;
  const annex = local(525374007);
  slab(m.panel,annex,0,27.35);
  slab(m.frame,scaled(annex,1.022,[35.415,0]),27.304,.28);
  for (let j=0; j<4; j++) {
    const [x,z] = annex[j], [u,v] = annex[j+1];
    const w = Math.hypot(x-u,z-v), f = localFace((x+u)/2,(z+v)/2,Math.atan2(z-v,x-u));
    for (const y of [3.07,10.26,20.84]) {
      k.rect(m.vents,f,0,y,.029,w+.018,3.45,.084);
      for (const s of signs) k.rect(m.frame,f,0,y+1.74*s,.083,w,.142,.161);
      for (let q = 1; q < w/1.81; q++) k.rect(m.steel,f,-w/2+q*1.81,y,.083,.054,3.44,.096);
    }
  }
  box(m.panel,34.88,17.924,10.76,7.19,35.848,10.298);
  box(m.frame,34.88,35.944,10.76,7.341,.214,10.371);
  for (const side of signs) {
    box(m.vents,34.88+side*2.721,17.91,15.976,.462,35.82,.144);
  }
  box(m.vents,34.88,31.2,15.978,7.171,8.82,.153);
  telecom(k,south,34.88,33.06,16.154,4.34);
  for (const z of [-7.4,-1.4,3.3]) {
    box(m.vents,35.08,28.15,z,4.82,1.24,3.64);
    drum(m.frame,35.08,28.888,z,1.351,.23,12);
    drum(m.seam,35.08,29.028,z,1.123,.076,12);
  }
}
