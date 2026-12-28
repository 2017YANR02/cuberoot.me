import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, lettering, localFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import type { Vec3 } from './space-state';
import { angle, at, origin, pavement } from './space-shanghai-west-museum-plan';

export type Skin = THREE.Material;
export type Studio = ReturnType<typeof workshop>;
export function edge(a: Point, b: Point) {
  const w = Math.hypot(b[0]-a[0],b[1]-a[1]);
  const f = localFace(...a,Math.atan2(b[1]-a[1],b[0]-a[0]));
  return { w, f };
}

export function workshop(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('West Bund Museum',origin,lots,material);
  const { g, finish } = site;
  const m = {
    white: finish('lime plaster',0xecece7,.036,.76,.097),
    concrete: finish('gallery reveals',0xb9b8b1,.021,.845,.063),
    shadow: finish('joint shadow',0x758088,.24,.48,.047),
    opal: finish('pearl cullet',0xd8e4e6,.209,.337,.211),
    sea: finish('blue cullet',0xc5d7dc,.215,.344,.145),
    ice: finish('alabaster cullet',0xe5ebea,.189,.358,.264),
    edge: finish('anodised caps',0xc4cecc,.55,.342,.077),
    silver: finish('polished steel',0x8d9698,.73,.222,.033),
    glazing: regentGlass(finish('low iron',0xb1d4df,.207,.159,.001)),
    honed: finish('grey terrazzo',0xb8b7b0,.073,.487,.048),
    stone: finish('bluestone',0xabaeaf,.055,.73,.036),
    print: finish('ivory paper',0xf0e9d7,.04,.69,.161),
    oak: finish('oak counters',0xc29c72,.041,.612,.063),
    walnut: finish('smoked timber',0x715344,.05,.617,.075),
    ink: finish('blackened fittings',0x23292d,.26,.432,.033),
    field: finish('charcoal textile',0x373738,.018,.948,.043),
    light: finish('concealed strip',0xffe8bb,.061,.38,1.76),
    sky: finish('ceiling scrim',0xe5f0ef,.076,.45,.397),
    blue: finish('ultramarine',0x2c608a,.041,.631,.123),
    rust: finish('vermilion',0xb74230,.05,.557,.129),
    ochre: finish('ochre',0xe3ac51,.053,.649,.131),
    fern: finish('garden canopy',0x758049,.012,.867,.038),
    green: finish('garden understory',0x405d46,.018,.849,.04),
    bark: finish('plane bark',0x5d5142,.02,.903,.033),
  };
  exteriorFinish(m.stone,'promenade');
  exteriorFinish(m.oak,'timber');

  // Batch thin surfaces by material before CityGeometry. Glass is always a
  // single pane so nested layers do not double the strength of reflections.
  const sheets = new Map<Skin, { p: number[]; uv: number[] }>();
  const quad = (mat: Skin, a: Vec3, b: Vec3, c: Vec3, d: Vec3, u = 1, v = 1) => {
    let batch = sheets.get(mat);
    if (!batch) { batch = { p: [], uv: [] }; sheets.set(mat,batch); }
    batch.p.push(...a,...b,...c,...a,...c,...d);
    batch.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);
  };
  function sheet(mat: Skin, f: Face, a: number, b: number, v: number, bottom: number, top: number) {
    quad(mat,f(a,bottom,v),f(b,bottom,v),f(b,top,v),f(a,top,v),Math.abs(b-a),top-bottom);
  }
  function box(mat: Skin, f: Face, a: number, b: number, v: number, w: number, bottom: number, top: number) {
    const p = f(0,0), q = f(1,0);
    const theta = Math.atan2(q[2]-p[2],q[0]-p[0]);
    g.add(new THREE.BoxGeometry(Math.abs(b-a),top-bottom,Math.abs(w-v)).rotateY(-theta),
      mat,f((a+b)/2,(bottom+top)/2,(v+w)/2));
  }
  function slab(mat: Skin, points: Plan, bottom: number, top: number, holes?: Plan[]) {
    g.extrude({points,holes},bottom,top-bottom,mat);
  }
  function column(mat: Skin, p: Point, bottom: number, top: number, r: number, rTop = r, n = 12) {
    g.add(new THREE.CylinderGeometry(rTop,r,top-bottom,n),mat,[p[0],(top+bottom)/2,p[1]]);
  }
  function wall(mat: Skin, a: Point, b: Point, t: number, lo: number, hi: number, off = 0) {
    const {w,f} = edge(a,b);
    box(mat,f,0,w,off-t/2,off+t/2,lo,hi);
  }
  function portal(mat: Skin, a: Point, b: Point, t: number, lo: number, hi: number,
    left: number, right: number, height = 3.4) {
    const {w,f} = edge(a,b);
    if (left > .001) box(mat,f,0,left,-t/2,t/2,lo,hi);
    if (right < w-.001) box(mat,f,right,w,-t/2,t/2,lo,hi);
    box(mat,f,left,right,-t/2,t/2,lo+height,hi);
    for (const x of [left,right]) box(m.edge,f,x-.04,x+.04,-t/2-.019,t/2+.019,lo,lo+height);
    box(m.edge,f,left-.04,right+.04,-t/2-.018,t/2+.018,lo+height,lo+height+.086);
  }
  // Units are measured along a -> b. There is no pane, sill or collision
  // face across an open door. The sliding leaves park behind the sidelights.
  function screen(a: Point, b: Point, lo: number, hi: number, bays: number,
    door?: [number,number], frame: Skin = m.edge, sharedEnd=false) {
    const {w,f} = edge(a,b);
    const posts = new Set<number>();
    const jamb = .061;
    function lights(x0: number, x1: number, base: number, count: number) {
      if (x1-x0 < .013) return;
      sheet(m.glazing,f,x0,x1,0,base,hi);
      box(frame,f,x0,x1,-.091,.091,base,base+.072);
      for(let j=0;j<=count;j++) posts.add(x0+(x1-x0)*j/count);
    }
    if (!door) lights(0,w,lo,bays);
    else {
      const [left,right] = door, head = lo+3.14;
      lights(0,left,lo,Math.max(1,Math.round(left*bays/w)));
      lights(right,w,lo,Math.max(1,Math.round((w-right)*bays/w)));
      sheet(m.glazing,f,left,right,0,head,hi);
      box(frame,f,left-.08,right+.08,-.16,.16,head,head+.204);
      for (const [x,k] of [[left,-1],[right,1]]) {
        const end = x + k*Math.min(1.42,(right-left)*.46);
        sheet(m.glazing,f,x,end,.086,lo+.074,head);
        box(frame,f,end-.033,end+.033,.067,.128,lo+.081,head);
        box(frame,f,x,end,.069,.127,lo+.036,lo+.113);
        box(m.silver,f,x+.096*k,x+.128*k,.159,.199,lo+.69,lo+1.65);
        for (const y of [.76,1.59]) box(m.silver,f,x+.087*k,x+.137*k,.089,.18,lo+y,lo+y+.042);
      }
    }
    box(frame,f,-.026,w+.026,-.104,.104,hi-.124,hi);
    for(const x of posts) if (!sharedEnd || x<w-.001) box(frame,f,x-jamb/2,x+jamb/2,-.093,.093,lo,hi-.111);
  }
  function guard(a: Point,b: Point,y: number,height=1.12) {
    const {w,f} = edge(a,b);
    sheet(m.glazing,f,0,w,0,y+.1,y+height);
    box(m.edge,f,0,w,-.063,.063,y,y+.126);
    box(m.silver,f,-.012,w+.012,-.034,.034,y+height-.031,y+height+.023);
    const count = Math.ceil(w/1.94);
    for(let j=1;j<count;j++) {
      const x = w*j/count;
      box(m.edge,f,x-.009,x+.009,-.014,.014,y+.125,y+height);
    }
  }
  function label(mat: Skin, f: Face, s: string, u: number, v: number, y: number, w: number, h: number) {
    if (/^[A-Z0-9 ]+$/.test(s)) wordmark(g,f,font,s,[u,y,v],w,h,mat,
      {weight:0,curveSegments:2,depth:.021,spacing:.04});
    else lettering(g,f,font,s,[u,y,v],w,h,mat,.027);
  }
  function group() {
    for (const [mat,{p,uv}] of sheets) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const out = site.group();
    for (const child of out.children as THREE.Mesh[]) {
      child.geometry.rotateY(-angle).translate(0,pavement,0);
    }
    return out;
  }
  return { g,m,box,slab,quad,sheet,column,wall,portal,screen,guard,label,group };
}

// One flight, uphill from a to b. The solid slab and thin tread nosings
// share tread coordinates with the route, including the landing elevations.
export function flight(k: Studio, a: Point, b: Point, width: number, lo: number, hi: number,
  count: number, exterior=false) {
  const { w,f } = edge(a,b);
  const run = w/count, rise = (hi-lo)/count, half = width/2;
  const { g,box,m } = k;
  for(let i=0;i<count;i++) {
    const y = lo+rise*(i+1);
    box(exterior?m.stone:m.honed,f,run*i,run*(i+1),-half,half,y-rise-.091,y);
    box(m.shadow,f,run*i+.024,run*i+.051,-half+.045,half-.045,y-.007,y+.003);
  }
  const end = at(f,1,0), heading = Math.atan2(end[1]-a[1],end[0]-a[0]);
  const slope = Math.atan2(hi-lo,w);
  g.add(new THREE.BoxGeometry(Math.hypot(w,hi-lo),.35,width-.012)
    .rotateZ(slope).rotateY(-heading),m.white,f(w/2,(lo+hi)/2-.217));
}
