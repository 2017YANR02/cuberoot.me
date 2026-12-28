import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const paving = .21;
export const level = [1.29, 5.79, 10.29];
export const topFloor = 14.79;
export const parapet = 17.49;
// Recess the writing desk behind the east edge of the escalator landing.
export const postcardWall = 48.58;

// The recessed storefronts and the overhanging upper floors have different
// corners. The shopfront follows a quarter circle under the fabric canopy.
export const south = localFace(0, 40.6, 0);
export const east = localFace(61, 30.8, -pi/2);
export const arcLength = 9.8 * pi/2;
export const corner: Face = (u,y,d=0) => [
  51.2+(9.8+d)*Math.sin(u/9.8), y, 30.8+(9.8+d)*Math.cos(u/9.8),
];
export const doors = { south: 39.4, east: 8.25 };
export const shift = (face: Face, u: number, d = 0): Face =>
  (v, y, out = 0) => face(u+v, y, d+out);
export const route = (n: number, point: (i: number) => Vec3): Vec3[] =>
  Array.from({length:n+1}, (_,i) => point(i));

export function fabricKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('South Bund Custom Tailoring Center', [-372,4412], lots, material);
  const { g, finish } = site;
  const outline = site.outline(197403279);
  const [ne,,,,,,,nw] = outline;
  const bearing = Math.atan2(ne[1]-nw[1], ne[0]-nw[0]);
  // The plan origin is the northwest corner. Keep all rotations out of the
  // group transform so Blender gets the same metre coordinates as the web.
  const plan: Plan = outline.map(([x,z]) => {
    const c = Math.cos(bearing), s = Math.sin(bearing);
    return [(x-nw[0])*c+(z-nw[1])*s, (z-nw[1])*c-(x-nw[0])*s];
  });
  const batch = (m: THREE.Material) => new Members(g,m);
  function interior(name: string, color: number, light: number, role: 'cloth'|'oak'|'tile'|'velvet'|'linen'|'solid' = 'cloth') {
    return batch(regentFinish(finish(name, color, .028, role==='tile' ? .49 : .82, light),role));
  }
  function lit(name: string, color: number, power: number) {
    const mat = finish(name,color,.075,.49,power);
    galleryLight(mat);
    return batch(mat);
  }
  const m = {
    copper: batch(exteriorFinish(finish('Rose copper rainscreen',0xad7562,.252,.51,.126),'cladding')),
    band: batch(exteriorFinish(finish('Oxide courses',0x7b4c42,.215,.56,.109),'cladding')),
    steel: batch(heritageFinish(finish('Dark bronze lattice',0x413834,.462,.354,.109),'bronze')),
    gold: batch(heritageFinish(finish('Champagne channel faces',0xecca8f,.477,.31,.763),'bronze')),
    silver: batch(finish('Mullions and step plates',0x849093,.472,.33,.153)),
    pane: batch(curtain(finish('Frosted upper bays',0x6e8990,.244,.273,.014),'laminate')),
    glass: batch(regentGlass(finish('Shop glazing',0xadd1d2,.116,.134,.002))),
    granite: batch(heritageFinish(finish('Honed stair stone',0xccbeb0,.045,.672,.113),'granite')),
    paving: batch(heritageFinish(finish('Woven pavement',0xb4afa9,.066,.701,.096),'paving')),
    canvas: batch(finish('Taut canopy cloth',0xf3ead7,.04,.651,.466)),
    saffron: batch(finish('Saffron corner',0xf8b12c,.059,.512,.522)),
    box: lit('Silk signboxes',0xffeccb,.667),
    lamp: lit('Warm store lighting',0xffdfab,1.89),
    floor: interior('Warm porcelain tiles',0xd3bfa7,.177,'tile'),
    plaster: interior('Mineral ceiling',0xece4d4,.246,'solid'),
    wood: interior('Oak benches and joinery',0xa4613b,.22,'oak'),
    ivory: interior('Ivory linen',0xf4ddba,.19,'linen'),
    navy: interior('Navy worsted',0x24375b,.27),
    wine: interior('Claret silk',0x962f43,.31,'velvet'),
    teal: interior('Lagoon silk',0x328080,.275),
    rose: interior('Dusty rose',0xd98f89,.241),
    taupe: interior('Tobacco tweed',0xa0876c,.226),
    ink: interior('Graphite flannel',0x292632,.19),
    green: batch(finish('Camellia leaves',0x426031,.026,.778,.151)),
    grass: batch(finish('Fine grasses',0x839742,.045,.818,.156)),
  };
  // Single sheets include the two visible sides of panels, cloth and leaves.
  for (const a of Object.values(m)) a.material.side = THREE.DoubleSide;
  const cloth = [m.ivory,m.navy,m.wine,m.teal,m.rose,m.taupe,m.ink];

  function facePanel(b: Members, f: Face, u: number, y: number, d: number, w: number, h: number) {
    const a=u-w/2, c=u+w/2, lo=y-h/2, hi=y+h/2;
    b.quad(f(a,lo,d), f(c,lo,d), f(c,hi,d), f(a,hi,d));
  }
  function box(b: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    const a=u-w/2, c=u+w/2, lo=y-h/2, hi=y+h/2, rear=d-depth/2, tip=d+depth/2;
    const p=f(a,lo,rear), q=f(c,lo,rear), r=f(c,lo,tip), s=f(a,lo,tip);
    const P=f(a,hi,rear), Q=f(c,hi,rear), R=f(c,hi,tip), S=f(a,hi,tip);
    b.quad(p,q,r,s); b.quad(P,S,R,Q);
    b.quad(p,P,Q,q); b.quad(q,Q,R,r); b.quad(r,R,S,s); b.quad(s,S,P,p);
  }
  const root = localFace(0,0,0);
  function rect(b: Members, x: number, y: number, z: number, w: number, h: number, depth: number) {
    box(b,root,x,y,z,w,h,depth);
  }
  function slab(b: Members, points: Plan, bottom: number, top: number, holes?: Plan[]) {
    g.extrude({points,holes},bottom,top-bottom,b.material);
  }
  function up(b: Members, f: Face, u: number, lo: number, hi: number, d: number, w: number, depth=w) {
    b.strut(f(u,lo,d),f(u,hi,d),w,4,depth);
  }
  function across(b: Members, f: Face, a: number, c: number, y: number, d: number, w: number, h=w) {
    b.strut(f(a,y,d),f(c,y,d),w,4,h);
  }
  function group() {
    for (const a of Object.values(m)) a.flush();
    const result = site.group();
    const interiors = new Set([...cloth,m.wood,m.floor,m.plaster].map(b=>b.material));
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo = mesh.geometry;
      if (interiors.has(mesh.material)) {
        // The existing interior shader reads local ambient and spill in UV.
        // Daylight enters along the two rows of glazed shops, with a weaker
        // contribution from the strip lights in the middle of each floor.
        const {position:p, normal:n, uv} = geo.attributes;
        for (let j=0;j<p.count;j++) {
          const x=p.getX(j), y=p.getY(j), z=p.getZ(j), ny=n.getY(j);
          const daylight = Math.max(0,Math.min(1,Math.max((x-49)/12,(z-31)/10)));
          const aisle = 1/(1+Math.min((z-22.55)**2,(x-39.4)**2,(z-33.05)**2)*.3);
          const down = Math.max(0,ny), edge = Math.min(1,Math.abs((y-level[0])%4.5)*2);
          const normalShade = .74 + .147*down + .085*edge + .057*daylight;
          uv.setXY(j,normalShade,.092 + .15*daylight + .07*aisle + .035*down);
        }
      }
      geo.rotateY(-bearing).translate(nw[0],0,nw[1]);
    }
    return result;
  }
  return { m, g, font, plan, cloth, facePanel, box, rect, slab, up, across, group };
}
export type Market = ReturnType<typeof fabricKit>;
