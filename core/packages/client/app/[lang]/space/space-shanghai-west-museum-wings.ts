import { BoxGeometry } from 'three';
import type { Face, Point } from './space-shanghai-block';
import signs from './space-shanghai-inscriptions.json';
import { at, lower, north, park, piano, river, roof, wing } from './space-shanghai-west-museum-plan';
import { edge, type Skin, type Studio } from './space-shanghai-west-museum-kit';

// 1053_06_D_D_facade. The cullet panels form metre-high courses behind
// continuous metal caps. Above the gallery floor the centre bays of the
// end elevations are real openings, with one low-iron pane per elevation.
function skin(k: Studio, a: Point, b: Point, count: number, window = false, base = 0, sharedJamb = false) {
  const { box,sheet,m } = k;
  const { f,w } = edge(a,b), pitch = w/count;
  function spandrel(x: number, x1: number, bottom: number, top: number) {
    box(m.white,f,x,x1,-.41,-.048,bottom,top);
    sheet(m.shadow,f,x,x1,-.019,bottom,top);
  }
  if (window) {
    spandrel(0,w,base,piano);
    spandrel(0,pitch,piano,15);
    spandrel(w-pitch,w,piano,15);
    spandrel(0,w,15,roof);
    sheet(m.glazing,f,pitch,w-pitch,-.017,piano,15);
    for (const y of [piano,15]) box(m.edge,f,pitch,w-pitch,-.122,.035,y-.055,y+.055);
    for (const x of [pitch,w-pitch]) box(m.silver,f,x-.074,x+.074,-.404,-.026,piano,15);
  } else spandrel(0,w,base,roof);
  for(let j=0;j<=count;j++) {
    const x = pitch*j;
    if (!sharedJamb || j>0) box(m.edge,f,x-.033,x+.033,-.073,.048,base,roof);
    if (j === count) break;
    for(let i=base;i<roof;i++) {
      if (window && i>=piano && i<15 && j>0 && j<count-1) continue;
      const s = (j*7 + i*17 + i*j*19)%23;
      const mat = i<3 && s<11 || s===3 ? m.sea : i>=12 && s<6 || s===8 ? m.ice : m.opal;
      sheet(mat,f,x+.023,x+pitch-.023,.002,i+.009,i+.991);
    }
  }
  box(m.edge,f,-.035,w+.035,-.428,.077,roof-.044,roof+.068);
  if (!base) box(m.shadow,f,.04,w-.04,-.055,.055,-.065,.073);
}

function slope(k: Studio, f: Face, mat: Skin, x: number, y: number, x1: number, y1: number, half: number) {
  const {g} = k, a = at(f,0), b = at(f,1);
  const dir = Math.atan2(b[1]-a[1],b[0]-a[0]);
  g.add(new BoxGeometry(Math.hypot(x1-x,y1-y),.092,2*half)
    .rotateZ(Math.atan2(y1-y,x1-x)).rotateY(-dir),mat,f((x+x1)/2,(y+y1)/2));
}

// 1053_06_D_SAA_750. Recess the north lights inside the parapet. A
// separately suspended diffusing grid and tracks are visible from below.
function daylight(k: Studio,f: Face,half: number,start: number,end: number,count: number) {
  const { box,m,column } = k, pitch=(end-start)/count;
  for(let i=0;i<count;i++) {
    const x = start+i*pitch, peak = x+pitch*.646;
    slope(k,f,m.edge,x,14.92,peak,16.47,half);
    slope(k,f,m.sea,peak,16.47,x+pitch,14.92,half);
    box(m.silver,f,peak-.038,peak+.038,-half,half,16.473,16.545);
    box(m.white,f,x-.061,x+.061,-half,half,13.951,14.25);
  }
  for(const s of [-1,1]) {
    box(m.edge,f,start,end,s*(half-.14),s*(half+.08),14.85,16.5);
    box(m.white,f,start,end,s*(half-.47),s*(half-.22),13.92,14.19);
  }
  const lineCount = Math.max(3,Math.round(half*.36));
  for(let i=0;i<lineCount;i++) {
    const z = (half-1.91)*(2*i/(lineCount-1)-1);
    box(m.edge,f,start,end,z-.05,z+.05,13.927,14.226);
    if (i===0 || i===lineCount-1 || i===2) {
      box(m.shadow,f,start+.42,end-.42,z-.051,z+.051,13.798,13.933);
      for(let x=start+1.35;x<end-.8;x+=4.34) {
        column(m.white,at(f,x,z),13.563,13.802,.135,.102,8);
        column(m.light,at(f,x,z),13.549,13.573,.112,.11,8);
      }
    }
  }
}

function plant(k: Studio,f: Face,u: number,v: number) {
  const {box,m} = k;
  box(m.shadow,f,u-2.48,u+2.48,v-1.73,v+1.73,14.64,15.19);
  box(m.edge,f,u-2.36,u+2.36,v-1.58,v+1.58,15.187,16.44);
  box(m.sea,f,u-2.43,u+2.43,v-1.68,v+1.68,16.43,16.56);
  for(let i=0;i<6;i++) {
    const y=15.34+i*.158;
    box(m.silver,f,u-2.11,u+2.11,v+1.564,v+1.643,y,y+.049);
  }
  for(const x of [u-1.17,u+1.17]) {
    k.column(m.ink,at(f,x,v),16.54,16.6,.822,.822,12);
    k.column(m.shadow,at(f,x,v),16.592,16.629,.68,.68,10);
  }
}

function roofs(k: Studio) {
  const {box,m}=k;
  for(const {f,w,d} of wing) {
    box(m.sky,f,.08,d-.33,-w+.33,w-.33,14.11,14.57);
    box(m.shadow,f,.12,d-.37,-w+.37,w-.37,14.56,14.83);
    for(const sign of [-1,1]) {
      box(m.edge,f,.31,d-.38,sign*(w-.38),sign*(w-1.26),14.815,14.96);
      box(m.silver,f,.32,d-.43,sign*(w-.64),sign*(w-.72),14.956,15.011);
    }
  }
  daylight(k,north,12.32,5.85,34.16,11);
  daylight(k,north,12.31,42.15,49.1,3);
  daylight(k,park,11.08,.56,32.16,12);
  daylight(k,park,11.04,37.64,41.62,2);
  daylight(k,river,12.4,.52,26.1,10);
  daylight(k,river,12.38,32.14,39.03,3);
  for(const [x,z] of [[3.08,-3],[38.3,5.3],[38.3,1.4],[38.3,-2.5]]) plant(k,north,x,z);
  plant(k,park,34.9,2.2);
  plant(k,river,29.13,.2);
  plant(k,river,29.13,4.1);
}

// Exhibition banners change frequently. Retain the measured display rails
// and typographic block, using a neutral print study instead of an artwork.
function streetBanner(k: Studio) {
  const {box,sheet,m,label,quad} = k;
  const {f} = edge(at(north,49.6,-13.5),at(north,0,-13.5));
  for (const h of [5.06,15.93]) box(m.silver,f,2.46,24.83,.045,.16,h-.047,h+.047);
  box(m.ink,f,2.5,11.93,.076,.137,5.095,15.91);
  box(m.print,f,11.93,24.78,.075,.138,5.096,15.912);
  label(m.print,f,'WEST BUND',8.1,.147,14.66,4.72,.573);
  label(m.print,f,'MUSEUM',7.44,.147,13.927,3.396,.578);
  label(m.print,f,signs.westBundMuseum,7.47,.166,13.113,3.47,.577);
  // A compact folded ribbon beside the bilingual name.
  for (const [x,z,x1,z1] of [[3.34,14.76,3.34,13.7],[3.34,13.7,4.14,14.38],
    [4.14,14.38,4.14,13.25],[4.14,14.38,4.93,13.7],[4.93,13.7,4.93,14.76]]) {
    k.g.beam(f(x,z,.166),f(x1,z1,.166),.221,m.print,.041);
  }
  for(let i=0;i<3;i++) {
    label(m.print,f,'0'+(i+1),4.2+i*2.64,.148,6.783,1.58,1.18);
    box(m.edge,f,3.34+i*2.64,5.69+i*2.64,.134,.156,7.83,7.887);
  }
  sheet(m.rust,f,11.931,17.16,.147,5.102,15.906);
  sheet(m.ochre,f,17.171,24.773,.148,11.44,15.903);
  quad(m.blue,f(11.937,5.109,.155),f(24.772,5.109,.155),f(24.772,12.68,.155),f(11.937,8.23,.155));
  for(let j=0;j<7;j++) {
    const x=13.2+j*1.19;
    quad(m.ink,f(x+1.9,7.898,.163),f(x+1.93,7.95,.163),f(x+.032,14.23,.163),f(x,14.195,.163));
  }
}

export function gallerySkins(k: Studio) {
  const {m,box}=k;
  for(const {f,w,d,cols} of wing) {
    skin(k,at(f,d,w),at(f,d,-w),f===park ? 10 : 11,true);
    skin(k,at(f,0,w),at(f,d,w),cols);
    if (f===north) skin(k,at(f,d,-w),at(f,0,-w),cols);
    if (f===park) {
      const end = 20.11;
      skin(k,at(f,d,-w),at(f,end,-w),9);
      skin(k,at(f,end,-w),at(f,0,-w),8,false,13,true);
      box(m.white,f,0,end,-w,-w+.379,0,13);
    }
    if (f===river) skin(k,at(f,d,-w),at(f,0,-w),cols,false,13);
    if (f!==river) skin(k,at(f,0,-w),at(f,0,w),f===park?10:11,false,13);
    else skin(k,at(f,0,-w),at(f,0,w),11);
    if (f!==park) {
      box(m.concrete,f,d-.386,d,-w,w,lower,-.002);
      for(const t of [-1,1]) if (f!==river || t>0)
        box(m.concrete,f,.003,d-.314,t*(w-.383),t*w,lower,-.001);
    }
  }
  roofs(k);
  streetBanner(k);
}
