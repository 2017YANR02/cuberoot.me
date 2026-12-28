import * as THREE from 'three';
import { onFace, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, arch, pair, pi, rect, seq, type Club, type Mat } from './space-bund-shanghai-club-kit';

export type Bay = { x: number; w: number; lo: number; hi: number; rise?: number };
export function cut({ x, w, lo, hi, rise = 0 }: Bay) {
  return rise ? arch(x, w/2, lo, hi-rise, rise, w < 1 ? 8 : 18) : rect(x, w, lo, hi);
}

// Divide the actual light. The radial arch, rebates, thin transoms and stout
// uprights all terminate against the same opening, including the half-rounds.
export function casement(k: Club, f: Face, bay: Bay, z: number, setback: number, glass: Mat,
  cols: number, rows: number, stoneDividers: number[] = [], bar = .037, simple = false) {
  const { m, opening, strip, skin } = k;
  const { x, w, lo, hi, rise = 0 } = bay;
  const head = (u: number) => hi-rise + rise*Math.sqrt(Math.max(0,1-(2*u/w)**2));
  const base = z-setback;
  opening(f, cut(bay), z, base, m.reveal, glass);
  if (glass===m.glass) opening(f,cut(bay),base,base-.707,m.reveal);
  const muntin = (cx: number, cy: number, width: number, h: number, upright: boolean, thick = false) => {
    const depth = thick ? setback+.037 : upright ? .069 : .056;
    const mat = thick ? m.ivory : m.iron;
    if ((simple || !upright || width < .048) && !thick) skin(f,rect(cx,width,cy-h/2,cy+h/2),base + depth,mat);
    else strip(f,cx,cy,base+depth*.99,width,h,depth,mat,upright);
  };
  for (let i = 1; i < cols; i++) {
    const dx = w*(i/cols-.5), height = head(dx)-lo, thick = stoneDividers.includes(i);
    muntin(x+dx,lo+height/2,thick ? .194 : i*2 === cols ? bar*1.63 : bar,height,true,thick);
  }
  for (let i = 1; i < rows; i++) {
    const y = lo+(hi-lo)*i/rows;
    const width = y > hi-rise ? w*Math.sqrt(1-((y-hi+rise)/rise)**2) : w;
    muntin(x,y,width,bar,false);
  }
  if (!simple) {
    for (const sign of pair) {
      const h = hi-rise-lo;
      if (h > 0) strip(f,x+sign*(w/2-.029),lo+h/2,base+.071,.058,h,.073,m.bronze,true);
    }
    strip(f,x,lo+.035,base+.079,w,.07,.082,m.bronze,false);
    if (rise) k.fillet(f,arc(x,hi-rise,w/2-.026,rise-.025,w<1 ? 8:18),base+.067,.063,.067,m.bronze);
    else strip(f,x,hi-.032,base+.079,w,.064,.082,m.bronze,false);
  }
}

// The ballroom's paired curtains close towards the head and gather at the
// tiebacks. Model the folds behind clear panes so each casts a different shadow.
export function drapery(k: Club, f: Face, bay: Bay, z: number, seed: number, bright = true, furnished = false) {
  const { m, g, skin } = k;
  const { x, w, lo, hi } = bay;
  if (!furnished) skin(f, rect(x,w+.12,lo-.10,hi+.09),z-.46,bright ? m.lit:m.pane);
  for (const s of pair) {
    const edge = x + s*w*.51;
    const at = (t: number, u: number) => {
      const fullness = (t < .37 ? .37-t : (t-.37)*1.58);
      const width = .123 + (.25+.085*Math.cos(seed*1.7+s))*fullness;
      return f(edge-s*w*width*u,lo+(hi-lo)*t,z+.046*Math.sin(7*pi*u+.8*t+s));
    };
    const n = w<1.1 ? 10:13;
    const row = (t: number) => seq(n+1).map(i => at(t,s>0 ? 1-i/n:i/n));
    for (const [a,b] of [[0,.37],[.37,1]]) ribbon(g,row(b),row(a),m.sheer);
    k.box(f,edge-s*w*.056,lo+(hi-lo)*.37,z+.049,w*.127,.041,.044,m.gilt);
  }
}

export function scroll(k: Club, f: Face, x: number, y: number, z: number, r: number, s: number, mat: Mat, steps = 12) {
  const path: Plan = seq(steps+1).map(i => {
    const t = i/steps, a = t*2.84*pi;
    return [x+s*r*(1-.89*t)*Math.sin(a),y+r*(1-.89*t)*Math.cos(a)];
  });
  k.fillet(f,path,z,r*.25,r*.49,mat);
  k.gem(f,x,y,z-.015,r*.47,r*.47,r*.35,mat);
}

// Four bevels meet along the central rib. The pointed tips, small overlapping
// leaves and broad centre of the swag read as carved stone in grazing light.
function leaf(k: Club, f: Face, a: Point, b: Point, z: number, width: number, mat: Mat) {
  const dx = b[0]-a[0], dy = b[1]-a[1], t = width*.5/Math.hypot(dx,dy);
  const x = a[0]+dx*.44, y = a[1]+dy*.44;
  const p = [a[0],a[1],z], q = [b[0],b[1],z+.017], mid = [x,y,z+width*.51];
  const left = [x-dy*t,y+dx*t,z+.006], right = [x+dy*t,y-dx*t,z+.006];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([...p,...right,...mid, ...mid,...right,...q,
    ...p,...mid,...left, ...mid,...q,...left],3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,.44,0,.44,.5, .44,.5,.44,0,1,.5,
    0,.5,.44,.5,.44,1, .44,.5,1,.5,.44,1],2));
  onFace(k.g,f,geo,mat);
}

export function rosette(k: Club, f: Face, x: number, y: number, z: number, r: number, tint?: Mat) {
  k.gem(f,x,y,z,r*.89,r*.89,r*.62,tint ?? k.m.rim);
  for (const i of seq(7)) {
    const a = i*2*pi/7;
    leaf(k,f,[x,y],[x+r*Math.cos(a),y+r*Math.sin(a)],z+.013,r*.55,tint ?? k.m.ivory);
  }
}

export function garland(k: Club, f: Face, a: Point, b: Point, z: number, sag: number, width: number, tint?: Mat) {
  const { m } = k;
  const curve = (t: number): Point => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t)];
  const n = width>.292 ? 10:width<.128 ? 4:6;
  const path = seq(n+1).map(i => curve(i/n));
  k.fillet(f,path,z,width*.69,.115,tint ?? m.reveal);
  for (const i of seq(n)) {
    const t = i/n, [x,y] = curve(t);
    const [u,v] = curve(t+.97/n), h = width*(.29+.25*Math.sin(t*pi))/Math.hypot(u-x,v-y);
    for (const s of pair) leaf(k,f,[x,y],[u+(v-y)*s*h,v-(u-x)*s*h],z-.008,width*.47,tint ?? m.ivory);
    if (i%2 === 0) k.gem(f,x,y,z+.025,width*.33,width*.34,width*.31,tint ?? m.rim);
  }
}

export function keyStone(k: Club, f: Face, x: number, y: number, z: number, w: number, h: number) {
  const trapeze = (s: number): Plan => [[x-w*s*.32,y],[x+w*s*.32,y],[x+w*s*.5,y+h],[x-w*s*.5,y+h]];
  k.slab(f,trapeze(1),z+.14,z-.05,k.m.ivory);
  k.slab(f,trapeze(.48),z+.203,z+.14,k.m.rim);
}

// Low turned balusters with a swollen foot and thin neck beneath the handrail.
export function stoneRail(k: Club, f: Face, w: number, y: number, z: number, count: number, sides = 7) {
  const { m, box, turn } = k;
  box(f,0,y+.064,z,w,.128,.29,m.ivory);
  box(f,0,y+.938,z,w+.039,.132,.303,m.rim);
  box(f,0,y+.858,z,w,.065,.24,m.ivory);
  for (const i of seq(count)) {
    const u = w*((i+.5)/count-.5);
    turn(f,u,z,[[.085,y+.115],[.073,y+.232],[.12,y+.358],[.108,y+.466],
      [.053,y+.629],[.091,y+.832]],m.ivory,sides);
  }
}

export function uplight(k: Club, f: Face, x: number, y: number, z: number, w = .34) {
  k.box(f,x,y+.059,z,w,.128,.202,k.m.iron);
  k.box(f,x,y+.131,z,w*.85,.022,.158,k.m.light);
}
