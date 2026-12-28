import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { type Plan, type Point, type Lot, block, localFace, planPoint, wordmark } from './space-shanghai-block';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { exteriorFinish } from './space-shanghai-finishes';
import { plantMaterial } from './space-shanghai-planting';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// All dimensions are metres. Match the two distinct survey axes of the
// Century Avenue frontage and the tower core, not the 100F bridge axis.
export const floor = .054;
export const soffit = 14.865;
export const frontage = Math.atan2(1, 3);
export const podium = localFace(10.75, -67.55, frontage);
export const tower = Math.atan2(-4.536, 37.991);
export const core = localFace(0, -27.336 + 15.45 * Math.tan(tower), tower);
export const west: Point = [-4.4, -72.6];
export const opening = planPoint(podium, 2);
export const cafeNorth: Point = [-8.7, -65.3];
export const cafeSouth: Point = [-3.9, -47.1];
export const garden: Point = [-11, -43.5];
export const galleryLeft = -8.4, galleryRight = 10.05;
export const galleryDepth = -4.2;
export const endEast = planPoint(core, galleryRight, galleryDepth);
export const endWest = planPoint(core, galleryLeft, galleryDepth);
export const screenEnd = planPoint(core, galleryLeft, -15.47);
export const atrium: Plan = [
  west, opening, endEast, endWest, screenEnd, garden, cafeSouth, cafeNorth,
];
export const lobby: Plan = [
  west, opening, endEast, planPoint(core, galleryRight, -.14),
  planPoint(core, galleryLeft, -.14), endWest, screenEnd, garden, cafeSouth, cafeNorth,
];

export function arrivalKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('SWFC Century Avenue office atrium', [371,1871], lots, material);
  const k = studio(site);
  const { finish } = site;
  const m = {
    stone: exteriorFinish(finish('Travertine lining', 0xd6cdbc, .052, .48, .119), 'ashlar'),
    paving: regentFinish(finish('Grey granite pavers', 0xb0ada4, .047, .42, .36), 'solid'),
    graphite: finish('Shadow lines', 0x282b2d, .17, .53, .098),
    bronze: finish('Dark anodized reveals', 0x3b3635, .49, .288, .109),
    steel: finish('Brushed aluminium', 0xbabdbb, .52, .297, .13),
    nickel: finish('Blackened stainless steel', 0x6f7678, .59, .32, .107),
    chalk: regentFinish(finish('Cast white solid surface', 0xf3ece0, .052, .309, .43), 'solid'),
    mineral: finish('Hand split green granite', 0x616461, .076, .87, .131),
    ash: finish('Recessed stone courses', 0x505651, .055, .792, .128),
    fog: finish('Fritted laylights', 0xcad9d8, .12, .29, .476),
    opal: regentFinish(finish('Warm opal apertures', 0xffeed0, .081, .41, 1.38), 'wick'),
    ivory: finish('Backlit pearl lettering', 0xfff3dd, .14, .27, .76),
    glass: k.m.glass,
    mesh: regentFinish(finish('Ribbed mat', 0x494949, .05, .83, .166), 'linen'),
    brass: regentFinish(finish('Satin bronze panels', 0x9e8265, .36, .33, .29), 'metal'),
    wood: regentFinish(finish('Chestnut joinery', 0x80593e, .018, .45, .29), 'walnut'),
    seats: regentFinish(finish('Pewter upholstery', 0x6c6964, .015, .93, .31), 'cloth'),
    linen: regentFinish(finish('Mist upholstery', 0xbebbb6, .013, .93, .31), 'cloth'),
    leaf: finish('Jade foliage', 0x477043, .012, .723, .202),
    laurel: finish('Climbing philodendron', 0x28462e, .026, .671, .236),
    canopy: plantMaterial(finish('Garden bamboo',0xffffff,0,.841,.054)),
    bud: finish('Spring shoots', 0x97af54, .008, .733, .206),
    enamel: finish('Enamel and entry indicators', 0x008061, .049, .351, .806),
    blue: finish('Information displays', 0x518da3, .083, .31, .61),
    orchid: finish('Orchids', 0xbc5480, .022, .57, .277),
  };
  m.leaf.side = m.bud.side = m.orchid.side = m.laurel.side = THREE.DoubleSide;
  const sign = (text: string, at: Vec3, heading: number, w: number, h: number, ink=m.ivory) =>
    wordmark(site.g, localFace(at[0],at[2],heading), font, text, [0,at[1],0], w, h, ink,
      { weight: 0, depth: h*.102, spacing: .065, curveSegments: 2 });
  return { ...k, ...site, m, sign };
}

export type Hall = ReturnType<typeof arrivalKit>;

// Closed sections for short exposed parts. Keep the topology independent
// of their length; the slight bevel is reserved for hand-height pieces.
export function panel(k: Hall, m: THREE.Material, x: number, y: number, z: number,
  w: number, h: number, d: number, radius = 0, tilt = 0, roll = 0) {
  const shape = radius ? new RoundedBoxGeometry(w,h,d,1,radius) : new THREE.BoxGeometry(w,h,d);
  if (tilt) shape.rotateX(tilt);
  if (roll) shape.rotateZ(roll);
  k.add(m,shape,x,y,z);
}

// A glazed lite sits behind its own metal lip. The glass has a single
// optical face so adjacent panes do not double the Fresnel reflection.
export function lite(k: Hall, x: number, z: number, w: number, low: number, high: number,
  jamb = .061, depth = .108, metal = k.m.steel) {
  const h = high-low, y = (low+high)/2;
  k.pane(x,y,z,w-jamb*1.56,h-jamb*1.56);
  for(const s of [-1,1]) {
    panel(k,metal,x+s*(w-jamb)*.5,y,z,jamb,h,depth);
    panel(k,metal,x,y+s*(h-jamb)*.5,z,w-2*jamb,jamb,depth);
  }
}

export function spot(k: Hall, x: number, y: number, z: number, r=.078) {
  k.disc(k.m.graphite,x,y-.014,z,r*1.39,.048, r*1.39, 1, 10);
  k.disc(k.m.steel,x,y-.042,z,r*1.11,.011, r*1.11, 1, 10);
  k.disc(k.m.opal,x,y-.051,z,r,.01,r,1,10);
}

// Sample the seeded canopy in a short, bent, double-sided pointed leaf.
// A folded midrib catches daylight even when viewed edge-on.
export function foliage(k: Hall, from: Vec3, radius: number, height: number, count: number, start = 0) {
  const [x,y,z] = from;
  for (let i=0;i<count;i++) {
    const j=i+start, angle=j*2.39996, c=Math.cos(angle), s=Math.sin(angle);
    const extend=radius*(.58+.42*Math.sin(j*1.53)**2);
    const rise=height*(.54+.41*Math.cos(j*3.14+.7)**2+.2*Math.sin(j*.749));
    const w=radius*(.089+.067*Math.cos(j*.89)**2);
    const tip:Vec3 = [x+c*extend,y+rise*.59,z+s*extend];
    const first:Vec3 = [x+c*extend*.11,y,z+s*extend*.11];
    const vertex=(side:number):Vec3=>[x+c*extend*.67-s*w*side,y+rise*.88-w*.22*Math.abs(side),z+s*extend*.67+c*w*side];
    const a=vertex(-1), b=vertex(0), d=vertex(1);
    const f=new THREE.BufferGeometry();
    f.setAttribute('position',new THREE.Float32BufferAttribute([...first,...a,...b,...d,...tip],3));
    f.setAttribute('uv',new THREE.Float32BufferAttribute([0,0, 0,.55, .5,.55, 1,.55, .5,1],2));
    f.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);
    f.computeVertexNormals();
    k.add(i%3 ? k.m.leaf:k.m.bud,f);
  }
}
