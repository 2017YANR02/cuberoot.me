import { CylinderGeometry, Mesh, ShapeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// EE&K, Huishan North Bund, building 15. The two flanking structures and
// their enclosed atrium form ONE address. Neither roof is an OSM building.
// Keep the architect's frame here and bake it into the geometry only once.
const heading = -Math.atan(.235);
const c = Math.cos(heading), s = Math.sin(heading);
const datum: Point = [433.15, 122];
const centre: Point = [32, -12];
export function local([x,z]: Point): Point {
  return [(x-datum[0])*c+(z-datum[1])*s, (z-datum[1])*c-(x-datum[0])*s];
}
export const plaza = 1.24, street = .21;
export const rear = -34.6, portal = -6.3, stairHead = -16.7;
export const straight = localFace(0,0,0);

// 15A's section gives levels +7.50, +15.50, +20.50 ... +35.50,
// +41.00 m. Preserve these differences above the common quay datum.
// The taller wing has an extra balcony belt below its seven-level frame.
// Its pitch and both roof screens are estimates from built elevations.
export const west = {
  left: -1.3, right: 28.2, face: 0, sash: -1.6, rake: 0,
  levels: [8,13,18,23,28,33.5].map(h=>plaza+h),
};
export const east = {
  // Landward of the kink at 492.8,117.8 even at maximum projection.
  left: 36.1, right: 64.9, face: 6.59, sash: 4.84, rake: 2.72,
  levels: [5.8,10.6,15.3,20,24.7,29.4,34.1,38.8,44].map(h=>plaza+h),
};
export type Wing = typeof west;
export const atriumRoof = west.levels.at(-1)! + .24;
export const top = (w: Wing)=>w.levels.at(-1)!;
export const axis = (west.right+east.left)/2;
export const middle = (w: Wing)=>(w.left+w.right)/2;

// A skin is parameterised in opening units. Reusing a [0,1] box UV for
// each pane would tile the same night light over the entire building.
export function skin(m: Members, f: Face, x0: number, x1: number, bottom: number,
  ceiling: number, d: number, offset = 0, row = 0, bays = 1) {
  m.quad(f(x1,bottom,d), f(x1,ceiling,d), f(x0,ceiling,d), f(x0,bottom,d),
    offset+bays,row,offset,row+1);
}

// Closed or open-ended metal profiles. The face may rake with height,
// which lets the east picture frame lean out without shearing the glazing.
export function box(m: Members, x0: number, x1: number, y0: number, y1: number,
  z0: number, z1: number, f: Face = straight, ends: 'all'|'posts'|'rails' = 'all') {
  const a=f(x0,y0,z0), b=f(x1,y0,z0), d=f(x0,y0,z1), e=f(x1,y0,z1);
  const A=f(x0,y1,z0), B=f(x1,y1,z0), D=f(x0,y1,z1), E=f(x1,y1,z1);
  m.quad(a,A,B,b);
  m.quad(e,E,D,d);
  if (ends!=='rails') {
    m.quad(d,D,A,a);
    m.quad(b,B,E,e);
  }
  if (ends!=='posts') {
    m.quad(A,D,E,B);
    m.quad(a,b,e,d);
  }
}

export function northSite(lots: Lot, material: MaterialFactory, font: Font) {
  const [u,v]=centre;
  const anchor: Point = [datum[0]+u*c-v*s, datum[1]+u*s+v*c];
  const site=block('North Bund PIL Building',anchor,lots,material);
  const { g,finish }=site;
  const batch=(m: ReturnType<MaterialFactory>)=>new Members(g,m);
  const glow=outlineLight(finish('Amber wash',0xff960b,.065,.4,2.33));
  glow.opacity=.56;
  const wash=outlineLight(finish('Skylight wash',0x7eaaff,.022,.52,1.58));
  wash.opacity=.26;
  const m={
    clay: batch(finish('Terracotta baguettes',0xc66c41,.119,.568,.211)),
    red: batch(finish('Recessed terracotta',0x864430,.113,.596,.146)),
    pale: batch(finish('Pale sill panels',0xc5c7c6,.284,.418,.138)),
    silver: batch(finish('Anodised aluminium',0xa6b3bc,.493,.324,.165)),
    nickel: batch(finish('Satin column jackets',0xb9b6a8,.56,.329,.246)),
    charcoal: batch(finish('Dark seals',0x273036,.36,.429,.071)),
    steel: batch(finish('Bronzed stainless',0x887360,.481,.312,.186)),
    orange: batch(finish('Illuminated edge',0xffb02d,.127,.261,4.33)),
    blue: batch(finish('Cool atrium joints',0xa4c9ff,.19,.267,3.96)),
    lamp: batch(finish('Downlights',0xffe3af,.095,.257,2.86)),
    glow: batch(glow),
    wash: batch(wash),
    letters: batch(finish('PIL red',0xc52327,.185,.385,.888)),
    office: batch(curtain(finish('Blue laminated glass',0x435f6e,.338,.142,.006),'laminate')),
    fins: batch(curtain(finish('Recess glazing',0x455c6b,.293,.178,.006),'bluecap')),
    entry: batch(curtain(finish('Lobby glazing',0x557383,.313,.198,.006),'entrance')),
    clear: batch(regentGlass(finish('Clear glass',0xc2dcde,.17,.142,.001))),
    shade: batch(architecturalGlass(finish('Atrium veil',0x9cbac8,.26,.141,.018))),
    deck: batch(exteriorFinish(finish('Quay paving',0xcac6bb,.033,.76,.145),'promenade')),
    stone: batch(exteriorFinish(finish('Plinths',0x777879,.09,.58,.114),'cladding')),
    tile: batch(exteriorFinish(finish('Honed lobby tiles',0xd6d0c3,.078,.437,.373),'terrace')),
    marble: batch(exteriorFinish(finish('Light stone',0xe4dfd5,.083,.398,.328),'marble')),
    soffit: batch(exteriorFinish(finish('Panelled soffits',0xa8adb2,.2,.483,.235),'aluminium')),
    wood: batch(finish('Oiled bench slats',0x613f32,.082,.332,.121)),
    bark: batch(finish('Tree bark',0x54473b,.006,.83,.074)),
    leaves: batch(plantMaterial(finish('Garden crowns',0xc6e4a1,.008,.79,.076))),
    hedge: batch(bedding(finish('Planted roof',0x3b632c,.022,.825,.094))),
  };
  function column(mat: Members, x: number, z: number, y0: number, y1: number, r: number, n=16) {
    g.add(new CylinderGeometry(r,r,y1-y0,n),mat.material,[x,(y0+y1)/2,z]);
  }
  function floor(points: Plan, y: number, mat: Members) {
    g.add(new ShapeGeometry(shanghaiShape({ points })).rotateX(-Math.PI/2),mat.material,[0,y,0]);
  }
  function complete() {
    for (const part of Object.values(m)) part.flush();
    const group=site.group();
    for (const mesh of group.children) {
      if (mesh instanceof Mesh) mesh.geometry.translate(-u,0,-v).rotateY(-heading);
    }
    return group;
  }
  return {g,m,font,column,floor,complete};
}
export type Site = ReturnType<typeof northSite>;

export function point([x,z]: Point, y: number): Vec3 {
  return [x,y,z];
}
