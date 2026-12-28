import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, counterclockwise, localFace, onFace, panel, planPoint, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const both = [-1, 1] as const;
export const west = localFace(0, 0, pi / 2);
export const floorPitch = 3.42, low = 17.82, rows = 19, roomRow = 15;
export const roomY = low + roomRow * floorPitch, roof = low + rows * floorPitch;
export const northEnd = -44.6, southEnd = 43.85, insideEdge = 18.85;
export const back = 25.1, outerFront = -22.9, sideBay = (back - outerFront) / 13;
export const bridgeX = 32.75, bridgeNorth = -29.25, bridgeSouth = 22.75;
export const podium = 21.24;

// 88 Henan Central Road, way/325216963. The I on the map is the roof
// outline. Only the two ends rise above the glass-ceilinged atrium.
// Both buildings use the bearing of the office footprint. In this frame
// the office origin is (63.25,-7.25), the finished floor is y=0.
export function westinKit(lots: Lot, material: MaterialFactory, font: Font) {
  const heading = Math.atan2(-11.3, 44.1);
  const origin = planPoint(localFace(-1524, 2098.8, heading), -63.25, 7.25);
  const site = block('The Westin Bund Center Shanghai', origin, lots, material);
  const { g, finish } = site;
  const batch = (surface: THREE.Material) => new Members(g, surface);
  const m = {
    stone: batch(exteriorFinish(finish('Pearl granite', 0xd1cec5, .075, .58, .047), 'cladding')),
    trim: batch(heritageFinish(finish('Portico piers', 0xe3d7c6, .072, .54, .177), 'column')),
    inset: batch(exteriorFinish(finish('Recessed slate', 0x797671, .12, .63, .064), 'louvre')),
    guest: batch(curtain(finish('Crown and Grand rooms', 0x354654, .28, .241, .001), 'room')),
    shop: batch(curtain(finish('Gallery glazing', 0x33434a, .28, .23, .001), 'entrance')),
    glass: batch(regentGlass(finish('Crystal glass', 0x99bcc2, .17, .12, .001))),
    water: batch(reflectivePool(finish('Still pools', 0x3e635f, .41, .109, .001))),
    court: batch(exteriorFinish(finish('Basalt paving', 0x878786, .04, .68, .054), 'court')),
    marble: batch(exteriorFinish(finish('Ivory marble', 0xe8d9c3, .105, .268, .293), 'marble')),
    black: batch(heritageFinish(finish('Black granite', 0x282321, .34, .17, .118), 'granite')),
    bronze: batch(heritageFinish(finish('Black bronze', 0x403834, .47, .32, .074), 'bronze')),
    steel: batch(finish('Satin stainless', 0xa6acae, .64, .285, .139)),
    gold: batch(finish('Gilded capitals', 0xe2ae5c, .62, .279, .34)),
    walnut: batch(heritageFinish(finish('Walnut panelling', 0x664032, .052, .46, .229), 'wood')),
    ash: batch(heritageFinish(finish('Honey ash screen', 0xcf9558, .038, .52, .377), 'wood')),
    ivory: batch(finish('Silk plaster', 0xf4ebdc, .014, .54, .371)),
    linen: batch(finish('White cotton', 0xfffaf3, .008, .867, .41)),
    cloth: batch(finish('Cashmere upholstery', 0xbf9b7d, .01, .841, .252)),
    velvet: batch(finish('Port velvet', 0x892938, .027, .714, .265)),
    blue: batch(finish('Blue leather', 0x26515e, .046, .613, .275)),
    leaf: batch(bedding(finish('Fan palms', 0x35613d, .023, .796, .245))),
    shoot: batch(bedding(finish('Palm tips', 0x64833a, .017, .731, .279))),
    lamp: batch(finish('Warm coves', 0xffc475, .058, .394, 3.05)),
    white: batch(finish('Opal lamps', 0xfff4d9, .026, .362, 1.54)),
    aqua: batch(finish('Heavenly stair edges', 0x34ffda, .09, .184, 2.37)),
    lilac: batch(finish('Silk lanterns', 0xe8cdf8, .054, .393, 1.01)),
    flame: batch(finish('Vermilion glass', 0xf33732, .09, .226, 2.1)),
    orange: batch(finish('Amber glass', 0xff902d, .137, .257, 1.67)),
  };
  for (const a of [m.leaf, m.shoot, m.lilac, m.cloth, m.steel]) a.material.side = THREE.DoubleSide;

  function box(a: Members, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    if (angle) g.add(new THREE.BoxGeometry(w,h,d).rotateY(-angle), a.material, [x,y,z]);
    else g.box([w,h,d], [x,y,z], a.material);
  }
  function span(a: Members, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    box(a, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, x1-x0, y1-y0, z1-z0);
  }
  function slab(a: Members, points: Plan, y: number, h: number, holes?: Plan[]) {
    // The inner edges of the skylights, galleries and tub are visible.
    // They must always face into the hole after the XZ to XY conversion.
    g.extrude({ points: counterclockwise(points),
      holes: holes?.map(loop => counterclockwise(loop).slice().reverse()) }, y, h, a.material);
  }
  function rect(a: Members, face: Face, u: number, y: number, out: number, w: number, h: number, depth: number) {
    panel(g, face, [w,h,depth], [u,y,out], a.material);
  }
  function sheet(a: Members, f: Face, l: number, r: number, b: number, t: number, d: number,
    col = 0, row = 0, nx = 1, ny = 1) {
    a.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),col+.011,row+.01,col+nx-.011,row+ny-.01);
  }
  function drum(a: Members, x: number, y: number, z: number, radius: number, h: number, bottom = radius, n = 12,
    open = false) {
    g.add(new THREE.CylinderGeometry(radius, bottom, h, n, 1, open), a.material, [x,y,z]);
  }
  function disc(a: Members, x: number, y: number, z: number, radius: number, n = 8, rise = 0) {
    const edge = (i: number): Vec3 => [x+radius*Math.cos(i*2*pi/n),y,z+radius*Math.sin(i*2*pi/n)];
    for (let i=0;i<n;i++) a.triangle([x,y+rise,z],edge(i+1),edge(i));
  }
  function oval(a: Members, x: number, y: number, z: number, rx: number, ry: number, rz: number, n = 8) {
    g.add(new THREE.SphereGeometry(1,n,5).scale(rx,ry,rz), a.material, [x,y,z]);
  }
  function cushion(a: Members, x: number, y: number, z: number, w: number, h: number, d: number,
    r: number, turn = 0, lean = 0) {
    const shape = new RoundedBoxGeometry(w,h,d,1,Math.min(r,.46*Math.min(w,h,d)));
    g.add(shape.rotateX(lean).rotateY(-turn),a.material,[x,y,z]);
  }
  function sign(a: Members, f: Face, text: string, at: Vec3, w: number, h: number) {
    if (h>1.4) {
      wordmark(g,f,font,text,at,w,h,a.material,{ weight: 0, spacing: .058, curveSegments: 2, depth: .13 });
      return;
    }
    // Flat printing on backlit glass and stone. Map each vertex onto
    // its true tangent, including the cylindrical beacons at the curb.
    const ink=new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    ink.computeBoundingBox();
    const b=ink.boundingBox!, size=b.getSize(new THREE.Vector3());
    ink.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,0);
    ink.scale(w/size.x,h/size.y,1).translate(...at);
    onFace(g,f,ink,a.material);
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    const group = site.group();
    // Bake just once, keeping all site transforms in metres and Y up.
    for (const o of group.children as THREE.Mesh[]) o.geometry.rotateY(-heading).translate(0,.21,0);
    return group;
  }
  return { g, m, box, span, slab, rect, sheet, drum, disc, oval, cushion, sign, group };
}
export type Westin = ReturnType<typeof westinKit>;
