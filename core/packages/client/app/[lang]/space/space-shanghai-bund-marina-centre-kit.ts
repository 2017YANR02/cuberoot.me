import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, localFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// C14 (EE&K B14) is the steel-braced Jiayu Building between B15 and B13.
// The seven panes of the book hall face the west basin. Work along their
// sill, undoing the survey rotation only once, as the last modelling step.
const origin: Point = [552.46,108.53];
export const platform = 1.24, lobby = 1.30, shopRise = 2.88;
export const library = lobby + 3*shopRise;
export const pi = Math.PI, signs = [-1,1] as const;
export const facing = localFace(0,0,0);
export const at = ([x,z]: Point, y: number): Vec3 => [x,y,z];
export const range = (n: number) => Array.from({ length:n }, (_,i) => i);

// The reference elevation shows a short starter diagonal at the portico,
// six stacked garden bays above it, then an open plant screen. The first
// bay accommodates the documented 14 m barrel vault over the bookstore.
export const level = (i: number) => library + Math.min(i,3)*4.93 + Math.max(0,i-3)*4.29;
export const roof = level(18), peak = roof + 13.06;
export const officeRow = 15, office = level(officeRow);
export const north = -39.52, nave = 5.04, glassLine = -1.76;

export function box(m: Members, x: number, y: number, z: number, w: number, h: number, d: number, f: Face = facing) {
  const a = x-w/2, b = x+w/2, l = y-h/2, u = y+h/2, n = z-d/2, s = z+d/2;
  const p = f(a,l,n), q = f(b,l,n), r = f(b,l,s), t = f(a,l,s);
  const P = f(a,u,n), Q = f(b,u,n), R = f(b,u,s), T = f(a,u,s);
  m.quad(p,P,Q,q); m.quad(q,Q,R,r); m.quad(r,R,T,t); m.quad(t,T,P,p);
  m.quad(P,T,R,Q); m.quad(p,q,r,t);
}

// All clear panes are one sheet. The opaque curtain shader has one UV unit
// per pane and storey even on the staggered splayed ends of the building.
export function pane(m: Members, f: Face, a: number, b: number, low: number, high: number, z = 0,
  left = 0, right = 1, bottom = 0, top = 1) {
  m.quad(f(b,low,z),f(b,high,z),f(a,high,z),f(a,low,z),right,bottom,left,top);
}

export function jiayu(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, group, outline, finish } = block('Jiayu Building B14', origin, lots, material);
  const survey = outline(1318770895);
  if (survey.length !== 16 || Math.abs(length(survey[0],survey[1])-23.91) > .2)
    throw Error('Review the Jiayu Building river frontage and its seven-bay atrium');
  const bearing = Math.atan2(survey[1][1]-survey[0][1],survey[1][0]-survey[0][0]);
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const turn = ([x,z]: Point): Point => [c*x+s*z, c*z-s*x];
  const map = (x: number, z: number) => turn([x-origin[0],z-origin[1]]);
  const p = survey.map(turn);
  // Preserve the three notches on each side of the actual survey. Straighten
  // only the north door line and separate out the protruding steel frame.
  const shell: Plan = [
    [p[0][0],0],[-nave,0],[-nave,glassLine],[nave,glassLine],
    [14.59,glassLine],p[4],...p.slice(5,9),[p[9][0],north],[p[10][0],north],...p.slice(11),
  ];
  const batch = (mat: THREE.Material) => new Members(g,mat);
  const m = {
    panes: batch(curtain(finish('Office curtain wall',0x61809b,.241,.216,.006),'laminate')),
    enamel: batch(curtain(finish('Recessed blue glass',0x47647c,.237,.187,.005),'bluecap')),
    glass: batch(regentGlass(finish('Clear structural glazing',0xbdd9e1,.126,.115,.001))),
    frame: batch(finish('Graphite transoms',0x414e58,.351,.365,.069)),
    steel: batch(finish('Anodised aluminium',0x849099,.54,.334,.107)),
    silver: batch(exteriorFinish(finish('Pale steel casings',0xd2d4cf,.37,.37,.16),'aluminium')),
    granite: batch(heritageFinish(finish('Honed granite',0x5a5b59,.169,.314,.164),'granite')),
    pavers: batch(exteriorFinish(finish('Granite concourse',0xb8b6b0,.057,.649,.097),'court')),
    marble: batch(exteriorFinish(finish('Ivory marble',0xe4d8c5,.04,.316,.31),'marble')),
    plaster: batch(finish('Warm plaster',0xf3e6cb,.023,.674,.51)),
    white: batch(finish('Porcelain white',0xf4f3ed,.069,.461,.29)),
    dark: batch(finish('Dark leather',0x282425,.121,.416,.126)),
    brass: batch(heritageFinish(finish('Aged brass',0xdcad57,.481,.283,.44),'bronze')),
    walnut: batch(heritageFinish(finish('Polished walnut',0x78432a,.045,.417,.33),'wood')),
    mahogany: batch(heritageFinish(finish('Mahogany',0x46271f,.063,.31,.31),'wood')),
    hide: batch(finish('Saddle leather',0x9e5635,.037,.371,.295)),
    carpet: batch(finish('Wool carpet',0x9ba3a2,.021,.819,.216)),
    cloth: batch(finish('Oat silk',0xd7b995,.023,.738,.344)),
    crimson: batch(finish('Burgundy bindings',0x992f28,.083,.511,.285)),
    marine: batch(finish('Indigo cloth',0x294972,.06,.638,.313)),
    pine: batch(finish('Deep green velvet',0x145045,.037,.638,.257)),
    hedge: batch(finish('Laurel',0x547037,.018,.77,.11)),
    emerald: batch(finish('Emerald lamp glass',0x17b844,.105,.134,1.04)),
    lamp: batch(finish('Reading lights',0xffdfaa,.026,.33,1.91)),
    sign: batch(finish('Channel letters',0xfff9e6,.084,.24,2.53)),
    wash: batch(outlineLight(finish('Steel uplight',0xfff5df,.035,.541,2.05))),
    line: batch(outlineLight(finish('Louvre light',0xffc353,.032,.419,2.68))),
  };
  function slab(m: Members, points: Plan, bottom: number, top: number, holes?: Plan[]) {
    g.extrude({points, holes},bottom,top-bottom,m.material);
  }
  function cylinder(m: Members, x: number, y: number, z: number, radius: number, h: number,
    upper = radius, segments = 12) {
    g.add(new THREE.CylinderGeometry(upper,radius,h,segments),m.material,[x,y,z]);
  }
  function name(f: Face, text: string, pos: Vec3, width: number, height: number, d: number, mat = m.sign) {
    wordmark(g,f,font,text,pos,width,height,mat.material,{depth:d, weight:0, spacing:.028, curveSegments:2});
  }
  function complete() {
    for (const b of Object.values(m)) b.flush();
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  }
  return {g, m, shell, map, slab, cylinder, name, complete};
}
export type Jiayu = ReturnType<typeof jiayu>;
