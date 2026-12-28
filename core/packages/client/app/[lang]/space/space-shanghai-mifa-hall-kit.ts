import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

// SH1862 local metres from Large Eight's river glazing. X west, Y inland,
// Z up. All parts share the parent asset's heading, including the stage.
export const upper = 5.44;
export const gallery = 9.82;
export const balcony = 14.3;
export const east = -34.35;
export const eastReturn = -15.8;
export const westReturn = 64;
export const westWall = 84.8;
export const west = 109.18;
export const northEdge = 22.87;
export const southEdge = 31.96;
export const pierLine = 28.58;
export const courts: [number, number][] = [[east, eastReturn], [westReturn, westWall]];
export const shops: [number, number][] = [[eastReturn, westReturn], [westWall, west]];
export const westFoot: Point = [74.5, 20.2];
export const westHead: Point = [68.65, 12.65];
export const eastFoot: Point = [-17.85, 10.79];
export const eastHead: Point = [-17.85, 20.35];
export type Finish = THREE.Material;

export function shipyardKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('MIFA 1862 public concourse', [1031.18531, 753.48724], lots, material);
  const { g, finish } = site;
  const m = {
    frame: exteriorFinish(finish('old precast', 0xaa9b87, .025, .91, .067), 'dash'),
    repair: exteriorFinish(finish('exposed aggregate', 0x817568, .025, .89, .043), 'dash'),
    pale: finish('mineral soffit', 0xbeb9ab, .012, .86, .085),
    oxide: finish('weathered iron', 0x884f39, .41, .66, .062),
    web: finish('dark oxide', 0x58382e, .49, .67, .051),
    iron: finish('blackened steel', 0x302e2d, .51, .38, .045),
    black: finish('rubber', 0x1a1918, .025, .66, .022),
    zinc: finish('brushed steel', 0xb4b2a9, .62, .35, .052),
    bronze: finish('aged brass', 0xb08a53, .54, .37, .083),
    mesh: exteriorFinish(finish('woven steel', 0x746058, .46, .52, .044), 'bronze'),
    paving: exteriorFinish(finish('honed slabs', 0xc5beaf, .058, .4, .13), 'cladding'),
    panel: exteriorFinish(finish('slatted screens', 0x63574d, .34, .46, .087), 'louvre'),
    clear: regentGlass(finish('clear glass', 0xadc0c1, .09, .15, .001)),
    masonry: exteriorFinish(finish('brick returns', 0x9e5d47, .01, .85, .048), 'brick'),
    lining: finish('gallery lining', 0x9e896f, .03, .72, .155),
    cool: finish('light from windows', 0x768682, .27, .32, .085),
    white: finish('opal wayfinding', 0xf7ecd5, .2, .34, .72),
    strip: regentFinish(finish('warm linear light', 0xffd495, .03, .35, .54), 'shade'),
    spot: regentFinish(finish('reflector lamps', 0xffe6b8, .05, .29, 1.24), 'wick'),
    sky: finish('vault glazing', 0xccdbe0, .08, .42, .14),
    safety: finish('tread edge', 0xd6a538, .28, .44, .053),
  };

  const point = (x: number, y: number, z: number): Vec3 => [-x, z + 3.65, y];
  function box(mat: Finish, x: number, y: number, z: number, width: number, depth: number, height: number) {
    g.box([width, height, depth], point(x, y, z), mat);
  }
  function span(mat: Finish, a: number, b: number, c: number, d: number, bottom: number, top: number) {
    box(mat, (a+b)/2, (c+d)/2, (bottom+top)/2, b-a, d-c, top-bottom);
  }
  function beam(mat: Finish, a: Vec3, b: Vec3, width: number, depth = width) {
    if (width === depth) {
      g.beam(point(...a), point(...b), width, mat);
      return;
    }
    const p = new THREE.Vector3(...point(...a)), q = new THREE.Vector3(...point(...b));
    const d = q.clone().sub(p), length = d.length();
    d.normalize();
    const u = d.clone().cross(Math.abs(d.y) < .999 ? new THREE.Vector3(0,1,0) : new THREE.Vector3(0,0,1)).normalize();
    const v = u.clone().cross(d);
    const frame = new THREE.Matrix4().makeBasis(u, d, v);
    g.add(new THREE.BoxGeometry(width, length, depth).applyMatrix4(frame), mat, p.add(q).multiplyScalar(.5).toArray());
  }
  function pipe(mat: Finish, a: Vec3, b: Vec3, diameter: number) {
    g.beam(point(...a), point(...b), diameter, mat, diameter, true);
  }

  // A single pane per piece of glass. Do not stack two transparent sheets
  // on top of each other, especially at the balustrade and handrail.
  function quad(mat: Finish, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    const geo = new THREE.BufferGeometry();
    const coords = [a, b, c, a, c, d].flatMap(v => point(...v));
    geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1], 2));
    geo.computeVertexNormals();
    g.add(geo, mat);
  }
  function slab(plan: Point[], level: number, depth = .35) {
    g.extrude({ points: plan.map(([x, y]) => [-x, y]) }, level + 3.65 - depth, depth, m.paving);
  }

  // Horizontal cut sheet, bent to follow an inclined flight or a bridge.
  function rail(a: Point, b: Point, h: number, screen = false) {
    const dx = b[0]-a[0], dy = b[1]-a[1], length = Math.hypot(dx, dy);
    const count = Math.max(1, Math.round(length/1.71));
    const at = (u: number, z: number): Vec3 => [a[0]+u*dx, a[1]+u*dy, h+z];
    beam(m.iron, at(0, .055), at(1, .055), .105);
    beam(m.iron, at(0, 1.116), at(1, 1.116), .052);
    beam(m.bronze, at(0, 1.154), at(1, 1.154), .031);
    if (screen) {
      beam(m.mesh, at(0, .435), at(1, .435), .03, .68);
      // Keep the outer edge unobstructed above the dark woven half panel.
      quad(m.clear, at(0,.776), at(1,.776), at(1,1.104), at(0,1.104));
    } else {
      quad(m.clear, at(0,.084), at(1,.084), at(1,1.104), at(0,1.104));
    }
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count;
      beam(m.zinc, at(t,.091), at(t,1.095), .028);
    }
  }

  // Physical inscription attested in the public interior photographs.
  // The steel panel faces east, normal to the main axis of circulation.
  function wayfinding(x: number, y: number, z: number) {
    box(m.web, x, y, z, .093, 1.74, .626);
    box(m.oxide, x-.05, y, z, .026, 1.66, .555);
    for (const dy of [-.75,.75]) for (const dz of [-.213,.213]) {
      pipe(m.zinc, [x-.058,y+dy,z+dz], [x-.079,y+dy,z+dz], .035);
    }
    const caption = (text: string, height: number, width: number, offset: number) => {
      const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
      geo.computeBoundingBox();
      const bounds = geo.boundingBox!, size = bounds.getSize(new THREE.Vector3());
      const scale = Math.min(width / size.x, height / size.y);
      geo.translate(-(bounds.min.x+bounds.max.x)/2, -(bounds.min.y+bounds.max.y)/2, 0);
      geo.scale(scale,scale,1);
      // Collinear outline samples can form microscopic glyph triangles.
      // Filter at the final physical scale before translating into the hall.
      const pos = geo.attributes.position, idx = geo.index!.array, keep: number[] = [];
      for (let i=0;i<idx.length;i+=3) {
        const a=idx[i], b=idx[i+1], c=idx[i+2];
        const twiceArea = (pos.getX(b)-pos.getX(a))*(pos.getY(c)-pos.getY(a))
          - (pos.getX(c)-pos.getX(a))*(pos.getY(b)-pos.getY(a));
        if (Math.abs(twiceArea)>3e-8) keep.push(a,b,c);
      }
      geo.setIndex(keep);
      geo.rotateY(Math.PI/2);
      g.add(geo, m.white, point(x-.068, y, z+offset));
    };
    caption('滨江大道', .205, 1.12, .094);
    caption('BINJIANG AVENUE', .11, 1.34, -.122);
  }
  function group() {
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.rotateY(Math.PI - 3.14059812383);
      mesh.geometry.computeBoundingBox();
    }
    return result;
  }
  return { m, box, span, quad, beam, pipe, slab, rail, wayfinding, group };
}

export type Yard = ReturnType<typeof shipyardKit>;
