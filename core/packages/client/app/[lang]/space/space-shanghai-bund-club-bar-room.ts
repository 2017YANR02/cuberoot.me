import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { arch, rect } from './space-bund-shanghai-club-kit';
import { door, salonEnd, type Woodwork } from './space-shanghai-bund-club-bar-kit';
import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

const east = 1.085, south = -2.352, north = 8.102;
const alcove = 8.026, panelTop = 3.219, high = 4.365;

// Each pair of parquet fingers repeats on diagonals (L,L) and (w,-w).
// Clip the ends to the recess and threshold instead of covering the stone hall.
function parquet(k: Woodwork) {
  const { m, box, add } = k;
  const positions: number[] = [], exposure: number[] = [];
  function trim(poly: Plan, axis: 0|1, edge: number, sign: number) {
    const out: Plan = [];
    for (let i=0; i<poly.length; ++i) {
      const p = poly[i], q = poly[(i+1)%poly.length];
      const a = (p[axis]-edge)*sign, b = (q[axis]-edge)*sign;
      if (a>=0) out.push(p);
      if ((a<0 && b>0) || (a>0 && b<0)) {
        const t = a/(a-b);
        out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
      }
    }
    return out;
  }
  const width = .162, run = .81, step = Math.SQRT1_2;
  function room(lo: number, hi: number, outside: number) {
    const inside = north+.207;
    box(m.wenge,(lo+hi)/2,-.082,(outside+inside)/2,hi-lo,.151,inside-outside);
    for (let i=Math.floor(lo*step/run)-1; i<=Math.ceil(hi*step/run); ++i) {
      for (let j=Math.floor(outside*step/width)-1; j<=(inside+1)*step/width; ++j) {
        const u = Math.SQRT2*i*run, v = Math.SQRT2*j*width;
        for (const s of both) {
          const x0 = s<0 ? 0:run, x1 = s<0 ? run:run+width, y1 = s<0 ? width:run;
          const at = (x: number,y: number): Point => [u+step*(x+y),v+step*(y-x)];
          let outline: Plan = [at(x0+.001,.001),at(x0+.001,y1-.001),at(x1-.001,y1-.001),at(x1-.001,.001)];
          outline = trim(trim(trim(trim(outline,0,lo,1),0,hi,-1),1,outside,1),1,inside,-1);
          if (outline.length<3) continue;
          const shade = .79+.16*Math.sin(i*3.7+j*11.32+s)+s*.045;
          for (let n=2; n<outline.length; ++n) {
            const [a,b,c] = [outline[0],outline[n-1],outline[n]];
            if (Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<4e-7) continue;
            for (const [x,z] of [a,b,c]) {
              positions.push(x,0,z);
              exposure.push(shade,0);
            }
          }
        }
      }
    }
  }
  room(east-.034,alcove,south-.021);
  room(alcove,salonEnd+.02,-.095);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(exposure,2));
  geometry.computeVertexNormals();
  add(m.oak,geometry);
  // studio.add initializes the AO multiplier to unity on ordinary surfaces.
  geometry.getAttribute('uv').array.set(exposure);
}

// Interior faces of the existing pulled-back drapes. Leave the middle of each
// casement clear, including a continuous line of sight at seated eye height.
function drapes(k: Woodwork, x: number, w: number) {
  const { m, strip, box } = k;
  box(m.wenge,x,3.953,.113,w+.52,.106,.203);
  box(m.gold,x,3.942,.223,w+.56,.025,.027);
  for (const s of both) {
    const edge = x+s*(w*.5+.159);
    const fold = (t: number, y: number): Vec3 => {
      const b = Math.abs(y-.341), f = .294+w*(.041+.424*b);
      const a = t*8*pi+.49*y;
      return [edge-s*f*t,.051+y*3.854+.023*Math.cos(a),.169+.062*Math.cos(a)*(.86+.32*b)+.116*b];
    };
    for (const [a,b] of [[0,.341],[.341,.708],[.708,1]]) {
      strip(m.cabernet,22,(t,h)=>fold(s<0?t:1-t,h?b:a));
    }
    const tie = .32+w*.041;
    box(m.gold,edge-s*tie*.5,1.36,.24,tie+.054,.055,.048);
    k.line(m.gold,[edge,1.397,.233],[edge+s*.05,1.103,.248],.013);
    k.turn(m.gold,edge+s*.05,1.071,.248,[[.037,-.087],[.017,.011],[.031,.027],[.016,.064]],1,7);
    box(m.maple,x+s*(w*.5+.013),1.86,.019,.096,3.544,.121);
  }
  box(m.walnut,x,.121,.068,w+.3,.097,.319);
  box(m.maple,x,.054,.046,w+.21,.046,.207);
}

// Inner faces of the sash bars. The glass, structural dividers and curtains
// remain with the original facade. The muntins have the same pitches as the
// exterior casements but now show their dark timber faces from indoors.
function sash(k: Woodwork, x: number, curved: boolean, setback: number) {
  const n = curved ? 8:4, w = curved ? 3.646:1.609, h = curved ? 3.516:3.426;
  const r = curved ? 1.787:0;
  for (let i=1; i<n; ++i) {
    const dx = (i/n-.5)*w;
    const span = h-r+r*Math.sqrt(1-(2*dx/w)**2);
    if (curved && Math.abs(i-4)===2) continue;
    k.box(k.m.wenge,x+dx,.14+span/2,setback,i===n/2 ? .059:.032,span,.041);
  }
  for (let j=1; j<=4; ++j) {
    const v = h*j/5;
    const width = v>h-r ? w*Math.sqrt(1-((v-h+r)/r)**2):w;
    k.box(k.m.wenge,x,.14+v,setback+.013,width,.032,.037);
  }
}

function parlour(k: Woodwork) {
  const { m, box, place, plaque, archTrim } = k;
  // The inner arris is at .369 + .707 m on either large thermal window.
  const middle = .2589044529;
  place(east,0,middle,-pi/2,()=>{
    const window = arch(0,1.808,.14,1.869,1.772,18);
    const narrow = middle-6.734;
    plaque(m.wenge,rect(middle-(north+south)/2,north-south,-.011,high),0,
      [window,rect(narrow,1.594,.14,3.561)]);
    archTrim(m.maple,0,1.869,.014,1.819,1.791,.062);
    sash(k,0,true,-.678);
    sash(k,narrow,false,-.794);
    drapes(k,0,3.616);
    drapes(k,narrow,1.594);
    box(m.wenge,narrow,3.588,-.05,1.629,.095,.164);
    for (const s of both) box(m.wenge,narrow+s*.806,1.86,-.06,.053,3.461,.178);
    for (const x of [-4.994,-4.256,-3.518,-2.78]) {
      k.border(m.walnut,x,1.978,.014,.69,2.081,.052,.034);
      k.border(m.walnut,x,.477,.014,.69,.684,.052,.034);
    }
    box(m.walnut,-3.914,.922,.049,3.81,.092,.101);
    box(m.maple,-3.92,3.225,.055,3.789,.097,.134);
  });
  place(3.721,0,south,0,()=>{
    const hole = arch(0,1.795,.14,1.869,1.769,18);
    plaque(m.wenge,rect((alcove+east)/2-3.721,alcove-east,-.012,high),0,[hole]);
    sash(k,0,true,-.672);
    drapes(k,0,3.59);
    archTrim(m.maple,0,1.869,.014,1.81,1.783,.071);
    for (const x of [2.36,3.17,3.98]) k.border(m.walnut,x,1.796,.014,.7,2.523);
  });
  place(alcove,0,0,pi/2,()=>panelling(k,south,.012));
}

function panelling(k: Woodwork, lo: number, hi: number) {
  const { m, box, border, sheet } = k;
  const x = (lo+hi)/2, w = hi-lo;
  box(m.wenge,x,1.602,-.05,w,3.245,.108);
  box(m.washed,x,(panelTop+high)/2,-.044,w,high-panelTop,.105);
  for (const [y,h,d] of [[.091,.169,.108],[.924,.079,.076],[3.111,.215,.085],[3.236,.061,.146]]) {
    box(m.walnut,x,y,d/2,w,h,d);
  }
  box(m.maple,x,3.135,.092,w,.024,.027);
  const n = Math.round(w/.841), pitch = w/n;
  for (let i=0; i<n; ++i) {
    const u = lo+(i+.5)*pitch;
    for (const [y,h] of [[.537,.63],[1.982,1.927]]) {
      border(m.walnut,u,y,.008,pitch-.046,h,.041,.027);
      sheet(m.walnut,u,y,.011,pitch-.121,h-.08);
    }
  }
}

function entrance(k: Woodwork) {
  const { m, box, place, archTrim } = k;
  place(door,0,north,pi,()=>{
    panelling(k,door-salonEnd,-1.045);
    panelling(k,1.045,door-east);
    box(m.wenge,0,3.508,-.04,2.09,1.751,.111);
    for (const s of both) {
      box(m.walnut,s*1.037,1.332,-.277,.087,2.684,.652);
      box(m.wenge,s*1.143,1.336,.043,.248,2.68,.179);
      box(m.maple,s*1.143,1.421,.137,.113,2.069,.059);
      box(m.walnut,s*1.143,2.596,.057,.321,.125,.33);
      box(m.walnut,s*1.143,.156,.07,.331,.315,.302);
      box(m.gold,s*1.143,2.539,.091,.307,.031,.287);
    }
    box(m.walnut,0,2.633,-.263,2.101,.124,.677);
    box(m.gold,0,2.578,.079,2.097,.029,.04);
    k.plaque(m.frost,arch(0,.943,2.707,2.707,.683),.028);
    archTrim(m.walnut,0,2.687,.038,1.083,.82,.131);
    archTrim(m.maple,0,2.697,.045,.994,.732,.042);
    for (let i=1; i<8; ++i) {
      const a = pi*i/8;
      k.line(m.wenge,[0,2.697,.044],[.94*Math.cos(a),2.707+.68*Math.sin(a),.044],.021);
    }
    k.carving(m.gold,0,2.763,.068,.069);
  });
  // A pair of leaves folded against the reveals. Stile projection sets the
  // limiting width, while the existing hallway skirting stops outside it.
  for (const s of both) {
    place(door+s*.941,0,8.208,s*pi/2,()=>{
      box(m.wenge,0,1.292,0,1.032,2.534,.064);
      for (const [h,y] of [[.74,.492],[1.523,1.68]]) {
        k.border(m.maple,0,y,.038,.867,h,.047,.018);
        k.sheet(m.walnut,0,y,.041,.771,h-.091);
      }
      box(m.gold,-s*.391,1.117,.061,.048,.337,.05);
    });
  }
  box(m.wenge,door,2.947,8.707,1.363,.351,.029);
  k.border(m.gold,door,2.947,8.727,1.303,.306,.017,.009);
  k.sign('LONG BAR',door,2.946,8.738,1.068,.147);
  box(m.shell,door,.004,8.352,1.872,.018,.791);
}

function fan(k: Woodwork, x: number, z: number, start: number) {
  const { m, place, turn } = k;
  place(x,0,z,start,()=>{
    turn(m.bronze,0,0,0,[[.038,3.52],[.148,3.617],[.078,3.685],
      [.016,3.722],[.016,4.238],[.095,4.365]],1,7);
    k.turn(m.gold,0,3.616,0,[[.149,-.009],[.149,.017]],1,8);
    for (let j=0; j<4; ++j) {
      place(0,3.582,0,j*pi/2,()=>{
        const blade = new THREE.PlaneGeometry(.692,.139).rotateX(pi/2+.074);
        k.add(m.piano,blade,.425,0,0);
      });
    }
  });
}

export function bowl(k: Woodwork, x: number, z: number, ceiling = high, radius = .579) {
  const { m, turn, line } = k;
  const rim = ceiling-.739;
  turn(m.glow,x,rim,z,[[.028,-.498],[.357,-.43],[.68,-.298],[.911,-.107],[1,0]]
    .map(([r,h])=>[r*radius,h*radius]),1,15);
  turn(m.bronze,x,rim,z,[[radius-.011,-.01],[radius+.003,.009]],1,15);
  k.disc(m.bronze,x,ceiling-.039,z,.114,.106,.114,.67,10);
  k.disc(m.gold,x,rim-radius*.496,z,.045,.041,.045,.76,8);
  for (let i=0;i<3;++i) {
    const a = 2*pi*i/3;
    const u = Math.cos(a), v = Math.sin(a);
    line(m.bronze,[x+u*.06,ceiling-.06,z+v*.06],[x+u*radius,rim,z+v*radius],.013);
    k.add(m.bronze,new THREE.OctahedronGeometry(.034),x+u*radius,rim-.005,z+v*radius);
  }
}

function ceiling(k: Woodwork) {
  const { m, box } = k;
  const n = 11, pitch = (salonEnd-east)/n;
  for (let i=0;i<n;++i) {
    const lo = east+i*pitch, x = lo+pitch*.5;
    const edge = i<2 ? south-.015:-.034;
    const w = north-edge, z = (edge+north)/2;
    const lid = new THREE.PlaneGeometry(pitch,w,5,10).rotateX(pi/2);
    k.add(m.plaster,lid,x,high,z);
    for (const [pos,size] of [[lo,.145],[lo+.185,.076],[lo-.185,.076]]) {
      box(m.plaster,pos,4.231,z,size,.263,w-.022);
      box(m.washed,pos,4.096,z,size*.946,.021,w-.025);
    }
    const ribs = i<2 ? [edge,.572,3.279,5.81,north]:[edge,2.794,5.552,north];
    for (let j=1; j<ribs.length; ++j) {
      const mid = (ribs[j-1]+ribs[j])/2, d = ribs[j]-ribs[j-1];
      box(m.plaster,x,4.218,ribs[j],pitch-.445,.286,.258);
      k.band(m.washed,x,mid,4.314,pitch-.522,d-.283,.102,.118);
      k.band(m.plaster,x,mid,4.283,pitch-.634,d-.394,.069,.077);
      k.band(m.plaster,x,mid,4.336,pitch-.79,d-.55,.047,.06);
      for (const s of both) {
        box(m.plaster,lo,4.052,ribs[j]+s*.107,.404,.084,.112);
        for (const u of [-.112,0,.112]) box(m.washed,lo+u,3.994,ribs[j]+s*.107,.061,.067,.106);
      }
    }
    bowl(k,x,i<2 ? 1.961:4.146);
    for (const d of (i<2 ? [-.78,6.869]:[1.33,6.82])) fan(k,x,d,i*.69+d);
  }
}

export function room(k: Woodwork) {
  parquet(k);
  parlour(k);
  entrance(k);
  const { m, box } = k;
  const w = salonEnd-alcove;
  box(m.wenge,(alcove+salonEnd)/2,1.589,-.038,w,3.236,.188);
  box(m.washed,(alcove+salonEnd)/2,3.804,-.032,w,1.227,.182);
  box(m.walnut,(alcove+salonEnd)/2,3.168,.107,w,.138,.211);
  box(m.maple,(alcove+salonEnd)/2,3.239,.113,w,.041,.241);
  k.place(salonEnd,0,0,pi/2,()=>panelling(k,0,north));
  ceiling(k);
}
