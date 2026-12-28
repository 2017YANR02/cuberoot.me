import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import { offset, signs, trace, type Telegraph } from './space-bund-telegraph-kit';

// Circular heads have a fixed spring line. The same construction gives the
// rise at each frame bar, the glazing boundary and the masonry above it.
export function segment(width: number, top: number, rise: number) {
  const radius = width*width/(8*rise)+rise/2;
  return (x: number) => top-radius+Math.sqrt(Math.max(0,radius*radius-x*x));
}

export function pediment(k: Telegraph, face: Face, x: number, y: number, w: number, rise: number, arc: boolean) {
  const {box,m,relief} = k, f = offset(face,x);
  const shape = (span: number, h: number, bottom: number): Point[] => {
    if (!arc) return [[-span/2,bottom],[0,bottom+h],[span/2,bottom]];
    const ordinate = segment(span,bottom+h,h);
    return trace(12,t => [(t-.5)*span,ordinate((t-.5)*span)]);
  };
  box(f,0,y-.13,.133,w-.1,.25,.37,m.wall);
  box(f,0,y-.045,.215,w,.055,.364,m.aged);
  box(f,0,y+.02,.239,w+.075,.09,.429,m.trim);
  relief(f,shape(w,rise,y),.02,.201,m.wall);
  const cornice = (outer:number, inner:number, z:number, d:number, mat:THREE.Material) =>
    relief(f,[...shape(w-outer*2,rise-outer*1.15,y),...shape(w-inner*2,rise-inner*1.15,y).reverse()],z,d,mat);
  cornice(0,.091,.208,.221,m.trim);
  cornice(.089,.153,.207,.147,m.aged);
  cornice(.152,.206,.208,.094,m.trim);
  // The opening below each hood is corbelled at the two ends.
  if (w < 2.2) return;
  for (const s of signs) {
    const u = s*(w/2-.222);
    box(f,u,y-.384,.141,.139,.416,.211,m.aged);
    box(f,u,y-.311,.212,.17,.189,.164,m.trim);
    const scroll = trace(8,t=>[u+.051*Math.sin(t*1.67*Math.PI),y-.209-.43*t]);
    k.strip(f,scroll,.297,.045,m.trim);
  }
}

// The two main floors have different classical orders. The tall third-floor
// shafts and shorter attic order share the paired scrolls and pendant leaves.
export function ionic(k: Telegraph, face: Face, x: number, lo: number, hi: number, r: number, detailed = true) {
  const {m,box,g,turning,strip,relief} = k;
  const h = hi-lo, z = r*.891+.051;
  const f = offset(face,x,z);
  box(f,0,lo+.118,.005,r*2.16,.236,r*2.13,m.wall);
  const profile: Point[] = [
    [r*1.057,.201],[r*1.085,.264],[r,.314],[r*.977,.37],
    [r*.927,h-.373],[r*.944,h-.314],[r*1.124,h-.278],[r*1.086,h-.171],
  ];
  turning(face,x,lo,z,profile,m.shaft,detailed ? 12 : 8);
  box(f,0,hi-.131,0,r*2.284,.178,r*2.22,m.aged);
  box(f,0,hi-.034,0,r*2.33,.08,r*2.34,m.trim);
  if (!detailed) return;
  const cap = hi-.183, scroll = r*.392;
  const y = cap-.339;
  for (const s of signs) {
    const dx = r*s*.776;
    const cylinder = new THREE.CylinderGeometry(scroll,scroll,r*.577,10,1,false)
      .rotateX(Math.PI/2).translate(dx,cap,r*1.036);
    const yaw = -Math.atan2(f(1,0)[2]-f(0,0)[2],f(1,0)[0]-f(0,0)[0]);
    g.add(cylinder.rotateY(yaw),m.trim,f(0,0));
    strip(f,trace(14,t => {
      const angle = t*8.181;
      const radius = scroll*(.854-.723*t);
      return [dx+s*radius*Math.cos(angle),cap+radius*Math.sin(angle)];
    }),r*1.342,.016,m.shade);
    // The ribbon falls to a small, three-lobed stone pendant between
    // the scrolls. It catches the light separately from the curved shaft.
    const drop: Point[] = [[.031,y+.238],[.054,y+.092],[.095,y+.047],[.058,y+.017],[.026,y+.03],[0,y-.043]];
    strip(f,drop.map(([u,v])=>[u*s,v]),r*.999,.019,m.trim);
    strip(f,[[0,y-.047],[.063*s,y+.004],[.085*s,y+.046]],r*.987,.019,m.aged);
  }
  relief(f,[[-.067,y+.08],[-.025,y+.041],[0,y+.127],[.025,y+.041],[.067,y+.08],[0,y-.083]],r*.887,.046,m.trim);
}

export function balusters(k: Telegraph,face: Face,x: number,base: number,w: number,stone = false,side = false) {
  const {box,turning,m} = k, mat = stone ? m.trim : m.guard;
  const h = stone ? .716 : .865;
  const n = Math.round(w/(stone ? .223 : .283));
  box(face,x,base+.068,.229,w+.089,.197,.27,mat);
  box(face,x,base+h-.068,.227,w+.151,.124,.328,mat);
  for (let i=0;i<n;i++) {
    const u = x+w*((i+.5)/n-.5);
    const profile: Point[] = [[.068,.147],[.061,.237],[.039,h*.484],[.064,h*.673],[.045,h*.766],[.072,h-.116]];
    if(side) profile.splice(1,1);
    turning(face,u,base,.229,profile,mat,side?5:6);
  }
}

// Open heart-shaped castings in the third-floor guards. Each pair of scrolls
// is separate from the vertical safety bars and the stone apron behind them.
export function grille(k: Telegraph, face: Face, x: number, y: number, w: number, elaborate: boolean) {
  const {box,m,strip} = k;
  box(face,x,y+.085,.203,w+.09,.048,.093,m.guard);
  box(face,x,y+.803,.21,w+.124,.076,.164,m.guard);
  for(const s of signs) {
    box(face,x+s*w/2,y+.799,.096,.051,.056,.252,m.guard);
  }
  const n = Math.max(1,Math.round(w/.746));
  for (let i=0;i<=n*2;i++) {
    const u = x+w*(i/(2*n)-.5);
    box(face,u,y+.371,.201,.039,.851,.052,m.guard);
    if (!elaborate || i%2===0) continue;
    for (const s of signs) {
      const a = (w/n)*s;
      const path: Point[] = [[.021,.096],[.124,.137],[.228,.236],[.292,.368],[.317,.506],
        [.306,.604],[.257,.687],[.194,.723],[.121,.713],[.072,.666],[.059,.608],[.084,.559],[.137,.549],[.167,.581],[.151,.606]];
      strip(face,path.map(([dx,dy]) => [u+a*dx,y+dy]),.223,.024,m.guard);
      strip(face,[[u+a*.216,y+.759],[u+a*.368,y+.697],[u+a*.417,y+.616],[u+a*.433,y+.483],
        [u+a*.411,y+.351],[u+a*.324,y+.215],[u+a*.218,y+.122],[u+a*.029,y+.093]],.217,.019,m.guard);
    }
  }
}

// Eared architrave and keystone. The threshold is shared with the adjoining
// masonry, so the lower bar and window sill never occupy the same plane.
export function surround(k: Telegraph, face: Face, x: number, bottom: number, top: number, w: number, ears: boolean, quoins = false) {
  const {m,box,relief} = k;
  for (const s of signs) {
    box(face,x+s*(w/2+.078),(bottom+top)/2,.055,.158,top-bottom+.096,.143,m.trim);
    box(face,x+s*(w/2+.05),(bottom+top)/2,.123,.031,top-bottom+.05,.051,m.aged);
    if (ears) box(face,x+s*(w/2+.153),top-.216,.062,.119,.549,.165,m.wall);
    if (quoins) for(let j=0;j<3;j++) {
      box(face,x+s*(w/2+.122),top-.718-j*.646,.092,.205,.315,.158,m.wall);
    }
  }
  box(face,x,top+.079,.068,w+.411,.181,.175,m.trim);
  box(face,x,top+.011,.132,w+.217,.046,.078,m.aged);
  if(quoins) {
    box(face,x,top+.22,.093,w+.503,.102,.223,m.aged);
    box(face,x,top+.295,.121,w+.578,.082,.284,m.trim);
  }
  if (ears) relief(face,[[x-.111,top-.031],[x+.111,top-.031],[x+.175,top+.379],[x-.175,top+.379]],.038,.149,m.trim);
  box(face,x,bottom-.077,.063,w+.386,.172,.287,m.trim);
}
