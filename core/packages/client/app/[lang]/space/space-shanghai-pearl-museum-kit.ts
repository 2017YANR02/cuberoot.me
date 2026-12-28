import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, wordmark, type Face, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Bearings are clockwise on plan, measured from the east shaft. Keep the
// mast, cylindrical walls and the top of the old entrance steps untouched.
export const degree = Math.PI / 180, start = -.145, zero = .24, upper = 3.17;
export const sides = [-1, 1] as const;
export const bearing = (t: number) => start + t * degree;
export const point = (t: number, r: number, y: number): Vec3 =>
  [Math.cos(bearing(t)) * r, y, Math.sin(bearing(t)) * r];

export function face(t: number, r: number, towardCentre = false): Face {
  const [x, , z] = point(t, r, 0);
  return localFace(x, z, bearing(t) + (towardCentre ? Math.PI / 2 : -Math.PI / 2));
}

// A gate across an increasing-angle route. Its right jamb is nearer the tower.
export function cross(t: number, r: number): Face {
  const [x,,z] = point(t,r,0);
  return localFace(x,z,bearing(t) + Math.PI);
}

export function museumKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group } = block('Pearl Museum', [-365,1280], lots, material);
  const batch = (m: Material) => new Members(g,m);
  const surface = (label: string, tint: number, role: Parameters<typeof exteriorFinish>[1],
    metal: number, rough: number, glow: number) =>
    batch(exteriorFinish(finish(label,tint,metal,rough,glow),role));
  const lamp = (label: string, tint: number, power: number, rough = .45, metal = .035) =>
    batch(galleryLight(finish(label,tint,metal,rough,power)));
  const m = {
    floor: surface('Honed limestone',0xd1c3ab,'marble',.062,.36,.16),
    blue: surface('Blue brick',0x697078,'brick',.024,.82,.17),
    red: surface('Pressed brick',0x9f5941,'brick',.052,.78,.19),
    flags: surface('Setts',0x91857c,'court',.024,.79,.16),
    tile: surface('Grey clay tiles',0x4a5157,'tile',.016,.74,.13),
    pine: surface('Pine boards',0x9b673e,'timber',.017,.58,.16),
    lime: lamp('Lime plaster',0xe1d8bc,.212,.75),
    stone: lamp('Stone trim',0xc9bdab,.224,.56),
    iron: lamp('Ironwork',0x333537,.105,.42,.42),
    brass: lamp('Brass',0xe6b15c,.358,.33,.5),
    enamel: lamp('Alabaster enamel',0xe8e4dc,.268,.42,.23),
    shell: lamp('Projection drum',0xc4d6e6,.315,.72),
    steel: lamp('Satin steel',0x9aa2a8,.245,.31,.51),
    ink: lamp('Black lintels',0x211f20,.066,.72),
    wood: lamp('Teak',0x603521,.217,.48),
    lake: lamp('Lacquer',0x993027,.263,.51),
    jade: lamp('Bottle green',0x206461,.185,.34,.11),
    silk: lamp('Indigo cloth',0x385872,.169,.86),
    paper: lamp('Paper lanterns',0xf89340,.96),
    milk: lamp('Frosted windows',0xffdfa6,.57),
    light: lamp('Warm white lamps',0xffe5be,1.78),
    cool: lamp('Opal white lamps',0xe3f2ff,1.45),
    glass: batch(regentGlass(finish('Clear glazing',0x9cc9d4,.154,.16,.001))),
  };
  const box = (f: Face, mat: Members, x: number, y: number, d: number, w: number, h: number, depth: number) =>
    panel(g,f,[w,h,depth],[x,y,d],mat.material);
  function sign(f: Face, mat: Members, label: string, x: number, y: number, d: number, w: number, h: number) {
    wordmark(g,f,font,label,[x,y,d],w,h,mat.material,{depth:.014,weight:0,curveSegments:2});
  }
  function build() {
    for (const batch of Object.values(m)) batch.flush();
    return group();
  }
  return { g, m, box, sign, build };
}
export type Hall = ReturnType<typeof museumKit>;

// A radial profile reads from low to high on an outward wall and outside
// to inside on a walkable surface. The reverse order faces into the drum.
export function sweep(mat: Members, a: number, b: number, profile: Point[],
  divisions = Math.ceil(Math.abs(b-a) / 4)) {
  let last = profile.map(([r,y])=>point(a,r,y));
  for (let j=1;j<=divisions;j++) {
    const next = profile.map(([r,y])=>point(a+(b-a)*j/divisions,r,y));
    for (let n=1;n<profile.length;n++) mat.quad(last[n-1],last[n],next[n],next[n-1]);
    last=next;
  }
}

export function band(mat: Members, a: number, b: number, r: number, radius: number,
  low: number, high: number, divisions?: number) {
  sweep(mat,a,b,[[r,low],[radius,low],[radius,high],[r,high],[r,low]],divisions);
}

export function pane(mat: Members, f: Face, x: number, y: number, d: number, w: number, h: number) {
  const a=x-w/2, b=x+w/2, l=y-h/2, t=y+h/2;
  mat.quad(f(a,l,d),f(b,l,d),f(b,t,d),f(a,t,d));
}

// Axial profiles are used for hand turned lamp housings and finials. A
// profile ending on its axis closes with a fan instead of collapsed quads.
export function turned(mat: Members, f: Face, x: number, z: number, profile: Point[], count=10) {
  const ring = (a:number)=>profile.map(([r,y])=>f(x+r*Math.cos(a),y,z+r*Math.sin(a)));
  let previous=ring(0);
  for (let i=1;i<=count;i++) {
    const next=ring(i*Math.PI*2/count);
    for (let j=1;j<profile.length;j++) {
      if (!profile[j-1][0]) mat.triangle(previous[j-1],previous[j],next[j]);
      else if (!profile[j][0]) mat.triangle(previous[j-1],previous[j],next[j-1]);
      else mat.quad(previous[j-1],previous[j],next[j],next[j-1]);
    }
    previous=next;
  }
}
