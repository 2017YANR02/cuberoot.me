import { between, front, localFace, planPoint, ribbon, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, capsule, deck, loop, mediaSite, shift, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { contour, gateIndex, office, profile, type Office } from './space-shanghai-qiantan-media-tower';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// TJAD, Origin New Bund 08-02, NE corner, 50 m, 3 m modules.
// https://www.sohu.com/a/1087700548_121123902
// The lower T1 has fourteen straight bays per side. Only T2/T3 are
// built by qiantanMedia. Use its T1 survey curves for the terrace too.
const origin: Point = [-2738.075, 10134.825];
const way = 1375762974;
const landing = deck + .22;

// At long range the two-storey white frames need to cast a real shadow.
// Model two opposite quadrant returns per jamb, with open backs where
// the frame meets the glass. The crown has no glazing, so close its back.
function facade(k: Port, t: Office) {
  const { g, m, plate, band } = k;
  const fins = new Members(g,m.fin);
  const windows = [new Members(g,m.glass),new Members(g,m.retail)];
  const line = contour(t);
  const cornice = contour(t,.56);
  const crown = (i: number) => t.ridge - 1.39 * Math.sin(4 * Math.PI * (i - 1) / t.n) ** 2;
  const sideDoor = t.n - 9;
  const joint = (i: number, bottom: number, top: number, roof = false) => {
    const [x,z] = line[i];
    const axis = front(profile(t,i-1),profile(t,i+1));
    const [ox,,oz] = axis(0,0);
    const p = (u: number, y: number, d: number): Vec3 => {
      const [a,,b] = axis(-u,y,d);
      return [x+a-ox,y,z+b-oz];
    };
    const edges = (s: number, d: number) => {
      const end = s < 0 ? top : bottom;
      const curve = [p(.94*s,end,d),p(.392*s,end+s*.215,d),p(.186*s,end+s*.74,d),
        p(.186*s,s < 0 ? bottom : top,d)];
      return s < 0 ? curve.reverse() : curve;
    };
    const depth = roof ? .89 : .55;
    const left = edges(-1,depth), right = edges(1,depth);
    const backL = edges(-1,-.067), backR = edges(1,-.067);
    // Fan from the square corner of each shoulder to keep this concave
    // profile single-sided without spanning the empty part of the fillet.
    for (let j=0; j<2; j++) {
      fins.triangle(left[0],right[j+1],right[j]);
      fins.triangle(left[j+1],left[j+2],right[3]);
    }
    fins.quad(left[0],left[1],right[3],right[2]);
    for (let j=0; j<3; j++) {
      fins.quad(backL[j],backL[j+1],left[j+1],left[j]);
      fins.quad(right[j],right[j+1],backR[j+1],backR[j]);
    }
    if (roof) fins.quad(backR[0],backR[3],backL[3],backL[0]);
  };
  // UVs include the true floor and bay index. Retain clusters of warmly
  // lit suites at a kilometre, when the fine laminate shader is filtered.
  for (let row=0; row<8; row++) {
    const y = deck + row*t.rise;
    const cut = row===6 ? 8.357 : row===7 ? 12.33 : 0;
    const glass = cut ? contour(t,0,cut) : line;
    for (let i=0; i<t.n; i++) {
      const pane = [glass[i],glass[(i+1)%t.n]];
      const door = row===0 && (i===sideDoor-1 || i===sideDoor);
      const warm = (Math.floor((i+row%3)/3)*7 + row*13 + Math.floor(i/17)) % 19 < 3;
      const low = door ? 3.32 : 0;
      const [a,b] = at(pane,y+low), [c,d] = at(pane,y+t.rise);
      windows[Number(warm)].quad(a,c,d,b,i*2,2+row+low/t.rise,i*2+2,3+row);
      if (row%2===0 && (!cut || i<=43 || i>=62)) {
        joint(i,door && i===sideDoor ? y+3.32 : y+.212, y+2*t.rise-.206);
      }
    }
    if (row%2===0) {
      plate(cornice,y+.22,.43,m.fin);
    } else {
      const edge = contour(t,.048,cut);
      band(loop(edge),y-.226,.457,m.shadow);
      band(loop(contour(t,.081,cut)),y-.157,.074,m.rail);
    }
    if (cut) {
      const setback = row===6 ? 0 : 6.66;
      const shelf = contour(t,.26,setback).slice(44,62);
      const rail = contour(t,.123,setback).slice(44,62);
      if (row===7) {
        const back = contour(t,-.12,cut).slice(44,62).reverse();
        plate([...shelf,...back],y+.025,.286,m.fin);
        band(shelf,y-.317,.081,m.strip);
      }
      const sill = row===6 ? y+.22 : y+.025;
      band(rail,sill,1.076,m.clear);
      band(rail,sill, .126,m.rail);
      band(rail,sill+1.048,.076,m.rail);
      for (const [x,z] of glass.slice(44,62)) g.box([.108,t.rise,.117],[x,y+t.rise/2,z],m.rail);
    }
  }
  plate(contour(t,.69),t.vent+.212,.53,m.fin);
  band(loop(contour(t,.661)),t.vent-.449,.141,m.strip);
  band(loop(contour(t,-.108)),t.vent+.21,1.28,m.shadow);
  for (let i=0;i<t.n;i++) joint(i,t.vent+.195,crown(i)-.196,true);
  fins.flush();
  for (const system of windows) system.flush();
  const rim = (d: number, h: number) => loop(contour(t,d)).map(([x,z],i):Vec3=>[x,crown(i)+h,z]);
  ribbon(g,rim(.93,-.24),rim(.93,0),m.fin);
  ribbon(g,rim(.93,0),rim(-.137,0),m.fin);
  ribbon(g,rim(-.137,0),rim(-.137,-.24),m.fin);
  ribbon(g,rim(-.137,-.24),rim(.93,-.24),m.fin);
}

function plant(k: Port, t: Office) {
  const { m, plate, box, spin } = k, f=t.axes;
  const y=t.vent+.21;
  // A white louvred enclosure around the plant, open over the condenser banks.
  const hood = capsule(f,0,0,35.6,31.4,3.8);
  plate(hood,y+2.15,2.156,m.zinc);
  const rim = capsule(f,0,0,35.91,31.71,3.93);
  plate(rim,y+3.91,1.77,m.fin,[capsule(f,0,0,35.21,31.01,3.6)]);
  for (const s of signs) for (let j=-4;j<=4;j++) {
    box(f,m.zinc,[.17,3.79,.233],[3.73*j,y+1.913,s*15.755]);
    box(f,m.zinc,[.233,3.79,.17],[s*17.855,y+1.913,3.16*j]);
  }
  plate(capsule(f,0,0,11.7,23.6,.83),y+3.64,1.501,m.zinc);
  for (const s of signs) for (let j=0;j<4;j++) {
    const x=s*10.95,z=(j-1.5)*6.29;
    box(f,m.rail,[5.01,1.167,5.51],[x,y+2.726,z]);
    spin(f,m.shadow,[x,y+3.361,z],1.926,1.926,.127,12);
    for (let i=-2;i<=2;i++) box(f,m.zinc,[3.85-Math.abs(i)*.478,.07,.103],[x,y+3.441,z+.574*i]);
  }
}

// The green walk is at 11.16 m world elevation on the adjacent retail
// terrace. Match the 8 m break in its guard without adding a pier below.
function link(k: Port, t: Office) {
  const { g, m } = k;
  const a: Point = [-2771.48-origin[0],10148.82-origin[1]];
  const start = signs.map(s => [a[0]-s*.85152,a[1]-s*3.90836] as Point);
  const end = signs.map(s => planPoint(t.axes,-24.85,6-s*4));
  const west = (h:number) => at(start,deck+.6+h);
  const east = (h:number) => at(end,landing+.008+h);
  ribbon(g,west(0),east(0),m.stone);
  ribbon(g,east(-.532),west(-.532),m.fin);
  for (let i=0;i<2;i++) {
    const side = (h:number) => [west(h)[i],east(h)[i]];
    const strip = (a:number,b:number,mat:typeof m.fin) =>
      ribbon(g,side(i ? a : b),side(i ? b : a),mat);
    strip(-.532,.099,m.fin);
    g.beam(west(-.354)[i],east(-.354)[i],.066,m.strip);
    strip(.099,1.128,m.clear);
    for (const h of [.085,1.108]) g.beam(west(h)[i],east(h)[i],.09,m.rail);
    for (let j=0;j<5;j++) {
      const r=(j+.5)/5;
      const [x,z]=between(start[i],end[i],r);
      g.box([.059,1.06,.059],[x,deck+1.187-.372*r,z],m.rail);
    }
    const s=signs[i];
    const mid=between(start[i],end[i],.5);
    const f=localFace(...mid,Math.atan2(end[i][1]-start[i][1],end[i][0]-start[i][0]));
    // Slope the planted borders with the walkway, keeping the centre clear.
    for (let j=-2;j<=2;j++) {
      const y=deck+.414-j*.054;
      k.box(f,m.stone,[1.544,.39,.972],[j*1.54,y+.162,s*.571]);
      k.box(f,m.moss,[1.535,.227,.903],[j*1.54,y+.455,s*.571]);
    }
  }
  const f=shift(t.axes,-25.231,6,Math.PI/2);
  k.box(f,m.rail,[6.17,.248,.42],[0,deck+3.296,0]);
  k.box(f,m.strip,[5.94,.08,.05],[0,deck+3.256,.216]);
  for (const s of signs) {
    k.box(f,m.rail,[.11,3.035,.219],[s*1.697,landing+1.516,.045]);
    k.band([planPoint(f,1.699*s,0),planPoint(f,3.05*s,0)],landing,3.051,m.clear);
  }
  k.plate(capsule(t.axes,-20.05,6,10.32,8,.364),landing+.008,.405,m.stone);
  k.box(f,m.shadow,[8,4.16,.143],[0,deck+2.261,-10.218]);
  k.box(f,m.stone,[8,.285,10.46],[0,deck+4.04,-5.144]);
  for (const s of signs) {
    k.box(f,m.stone,[.161,3.78,10.23],[s*3.87,deck+2.076,-5.099]);
    k.box(f,m.strip,[.101,.048,8.92],[s*2.697,deck+3.892,-5.104]);
    k.box(f,m.rail,[1.488,3.047,.165],[s*1.52,deck+1.729,-10.107]);
    k.box(f,m.strip,[1.31,.072,.102],[s*1.52,deck+3.419,-10.124]);
  }
}

function entrance(k: Port, t: Office) {
  const { m, box, plate, panes, g, band } = k, f=t.axes;
  plate(capsule(f,0,1.8,56.9,59.8,5.3),street,street+.38,m.stone);
  // Four equal risers down to the street, split at an accessible approach.
  for (const s of signs) for (let i=0;i<3;i++) {
    const h=.59-.14*(i+1);
    box(f,m.stone,[14.13,h,.457],[s*8.55,street-.59+h/2,31.927+.452*i]);
  }
  const ramp = (z:number,h:number) => signs.map(s=>f(s*1.492,h,z));
  ribbon(g,ramp(31.695,street),ramp(38.544,street-.577),m.stone);
  for (const s of signs) {
    const side = (h:number) => [f(s*1.49,h,31.696),f(s*1.49,h,38.544)];
    const top=[f(s*1.49,street,31.696),f(s*1.49,street-.577,38.544)];
    ribbon(g,s>0?side(street-.59):top,s>0?top:side(street-.59),m.stone);
  }
  const door = gateIndex(t);
  const shop = Array.from({length:t.n-9},(_,i)=>profile(t,door+5+i,-.14));
  const h=deck-.21-street;
  const front=23.86;
  const turn=(x:number)=>planPoint(f,x,front);
  panes([turn(-15),...shop,turn(15)],street,h,m.retail,1.5,0,2);
  for (const [x,z] of shop) g.box([.312,h,.354],[x,street+h/2,z],m.fin);
  for (const y of [.13,5.56]) {
    const edge=shop.map((_,i)=>profile(t,door+5+i,.048));
    band(edge,street+y,.219,m.rail);
  }
  panes([turn(15),turn(-15)],street+3.45,h-3.45,m.retail,1.5,1);
  box(f,m.rail,[30,.252,.247],[0,street+3.393,front]);
  for (let i=-5;i<=5;i++) {
    const low=Math.abs(i)===1||Math.abs(i)===2 ? 3.42 : 0;
    box(f,m.rail,[.156,h-low,.184],[i*3,street+(h+low)/2,front]);
  }
  for (const [a,b] of [[15,6.24],[2.76,-2.76],[-6.24,-15]]) band([turn(a),turn(b)],street,3.46,m.clear);
  for (const s of signs) {
    for (const j of signs) box(f,m.rail,[.153,3.43,.234],[4.5*s+1.74*j,street+1.714,front]);
    box(f,m.strip,[3.361,.078,.071],[4.5*s,street+3.362,front+.135]);
    box(f,m.rail,[.11,3.43,2.62],[6.24*s,street+1.714,front-1.31]);
  }
  plate(capsule(f,0,-6,27.33,28.25,1.56),deck-.212,h,m.stone);
  for (const s of signs) {
    box(f,m.stone,[.41,h,15.93],[s*14.76,street+h/2,15.94]);
    box(f,m.strip,[.151,.086,12.8],[s*10.69,deck-.237,15.52]);
    for (let j=0;j<3;j++) {
      const x=s*(2.813+2.647*j);
      box(f,m.shadow,[2.18,3.46,.228],[x,street+1.723,8.186]);
      for (const a of signs) box(f,m.rail,[.907,3.274,.226],[x+a*.478,street+1.64,8.222]);
      box(f,m.strip,[.758,.079,.084],[x,street+3.379,8.321]);
    }
  }
  const soffit=street+9.25;
  const cap=capsule(f,0,26.25,27.34,7.52,1.84,6);
  plate(cap,soffit+.64,.641,m.fin);
  band(loop(capsule(f,0,26.25,27.421,7.601,1.88,6)),soffit+.145,.092,m.strip);
  for (const s of signs) {
    box(f,m.fin,[.495,9.54,3.85],[13.48*s,street+4.756,26.57]);
    box(f,m.strip,[.117,8.45,.127],[13.48*s,street+4.223,28.491]);
  }
  for (const x of [-9,0,9]) {
    const stem=f(x,street+2.54,27.67);
    g.beam(f(x,street,27.67),stem,1.525,m.fin,1.525,true);
    for (const s of signs) g.beam(f(x,street+2.029,27.67),f(x+3.569*s,soffit+.287,27.67),1.37,m.fin,1.37,true);
  }
}

export const bankO01: ShanghaiSite = {
  key: 'bankO01', ways: [way],
  build(lots,material,font) {
    const k=mediaSite(lots,material,font,'Origin New Bund T1',origin);
    const [a,b,c,d]=k.outline(way);
    const yaw=Math.atan2(b[1]-a[1]+c[1]-d[1]-d[0]+a[0]-c[0]+b[0],
      b[0]-a[0]+c[0]-d[0]+d[1]-a[1]+c[1]-b[1]);
    const t=office(localFace(0,0,yaw),1,0,0,0);
    entrance(k,t);
    facade(k,t);
    plant(k,t);
    link(k,t);
    return k.group();
  },
};
