import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, onFace, panel, removeCollinearCaps, ribbon, type Face, type Lot, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';

export type Surface = THREE.Material;
export type Sassoon = ReturnType<typeof sassoonKit>;
export const sides = [-1, 1];
export const pi = Math.PI;
export const offset = (face: Face, x: number, d = 0): Face => (u, y, v = 0) => face(x + u, y, v + d);

// Coordinates in each elevation increase from left to right as seen from the
// street. The atrium, arcade, and cropped opening all use absolute Y in metres.
export function sassoonKit(lots: Lot, material: MaterialFactory, font: Font) {
  const origin: Point = [-1386, 1367];
  const { g, finish, group } = block('Sassoon House', origin, lots, material);
  g.group.position.y = 0;
  const lot = lots.get('relation/2376366')!;
  const edge = (a: number, b: number, t: number) => {
    const [x, z] = lot.points[a], dx = lot.points[b][0] - x, dz = lot.points[b][1] - z;
    return localFace(x + t * dx - origin[0], z + t * dz - origin[1], Math.atan2(dz, dx));
  };
  // Keep the three old courtyards in register with the reconstructed ground
  // plan. The entrance sits under the eighteenth of the old 39 upper bays.
  const south = edge(4, 5, 17.5 / 39);
  const east = localFace(-1311.5 - origin[0], 0, -pi / 2);
  const north = edge(8, 9, .5);
  const corner = edge(5, 6, .5);
  const northCorner = edge(7, 8, .5);
  const stone = heritageFinish(finish('warm granite courses', 0xbfaf99, .022, .86, .095), 'ashlar');
  const cut = heritageFinish(finish('dressed jambs', 0xcdbda4, .03, .79, .098), 'granite');
  const shade = heritageFinish(finish('stone rebates', 0x93826b, .04, .85, .072), 'granite');
  const edgeStone = heritageFinish(finish('projecting mouldings', 0xd6c6ae, .043, .76, .088), 'trim');
  const base = heritageFinish(finish('grey plinths', 0x66635c, .075, .5, .076), 'granite');
  const iron = heritageFinish(finish('blackened iron', 0x302d2a, .45, .5, .045), 'bronze');
  const patina = heritageFinish(finish('relief bronze', 0x5f5040, .55, .4, .097), 'bronze');
  const copper = heritageFinish(finish('bronze edges', 0x9b7950, .57, .35, .14), 'bronze');
  const gold = finish('gilt letters', 0xf2c068, .48, .32, .86);
  const ivory = finish('enamel and painted signs', 0xfff5da, .1, .45, .79);
  const warm = finish('amber fanlight', 0x634725, .081, .39, 3.18);
  const opal = peaceInteriorFinish(finish('milk glass', 0xffcd76, .05, .32, .001), 'opal');
  const blue = peaceInteriorFinish(finish('leaded glass', 0xb6d6e2, .1, .28, .001), 'frosted');
  const frosted = peaceInteriorFinish(finish('frosted glass', 0x6897ab, .07, .39, .001), 'frosted');
  const clear = regentGlass(finish('plate glass', 0x8da0a2, .18, .18, .001));
  const drape = heritageFinish(finish('lobby sheers', 0x929488, .07, .56, .32), 'window');
  const unlit = heritageFinish(finish('shaded glazing', 0x323c44, .125, .29, .031), 'window');
  const bedroom = heritageFinish(finish('salon windows', 0x525256, .12, .32, .32), 'window');
  const display = heritageFinish(finish('shop displays', 0x54463e, .11, .36, .46), 'display');
  const dark = finish('door recesses', 0x1e1e20, .12, .7, .044);
  const teak = finish('polished joinery', 0x613a28, .27, .36, .098);
  const canvas = finish('scalloped valances', 0x095751, .026, .79, .16);
  const flagCloth = finish('house flags', 0xeeeae3, .01, .83, .23);
  const leaf = finish('evergreens', 0x355738, .025, .87, .132);
  leaf.side = THREE.DoubleSide;
  const rose = finish('flowers', 0xbf3134, .04, .68, .21);

  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, m: Surface) =>
    panel(g, f, [w, h, d], [x, y, z], m);
  // A jamb embedded between the sill and the lintel exposes three faces.
  // Keep both returns for grazing street views, omit the three buried caps.
  const jamb = (f: Face, x: number, bottom: number, top: number, width: number,
    back: number, front: number, m: Surface) => {
    const a = x-width/2, b = x+width/2;
    const row = (y: number) => [f(a,y,back), f(a,y,front), f(b,y,front), f(b,y,back)];
    ribbon(g, row(top), row(bottom), m);
  };
  const bar = (f: Face, a: Vec3, b: Vec3, w: number, m: Surface, round = false) =>
    g.beam(f(...a), f(...b), w, m, w, round);
  const pane = (f: Face, x: number, y: number, z: number, w: number, h: number, m: Surface) =>
    onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, z), m);
  const relief = (f: Face, p: Point[], z: number, depth: number, m: Surface) => {
    const shape = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
    if (depth === 0) {
      onFace(g, f, new THREE.ShapeGeometry(shape).translate(0, 0, z), m);
    } else {
      const geo = new THREE.ExtrudeGeometry(shape, { bevelEnabled: false, depth });
      removeCollinearCaps(geo);
      onFace(g, f, geo.translate(0, 0, z), m);
    }
  };
  const arc = (x: number, y: number, r: number, n = 24, start = 0, end = pi): Point[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = start + (end - start) * i / n;
      return [x + r * Math.cos(a), y + r * Math.sin(a)];
    });
  const ring = (f: Face, x: number, y: number, z: number, r: number, w: number, d: number, m: Surface, n = 24) =>
    relief(f, [...arc(x,y,r,n), ...arc(x,y,r+w,n).reverse()], z, d, m);
  const rim = (f: Face, cx: number, y: number, z: number, w: number, h: number, b: number, d: number, m: Surface) => {
    for (const s of sides) {
      box(f,cx+s*(w-b)/2,y,z,b,h,d,m);
      box(f,cx,y+s*(h-b)/2,z,w-2*b,b,d,m);
    }
  };
  // A pressure-cast letter or a painted glyph can follow a circular lintel.
  // Tilt each letter about its own centre, keeping every stroke planar.
  const script = (f: Face, text: string, at: Vec3, w: number, h: number, m: Surface,
    depth = 0, tilt = 0, slant = 0, cast = false, draped = false) => {
    if ([...text].some(c => !font.data.glyphs[c])) throw Error('Sassoon House sign glyph missing in ' + text);
    const shapes = font.generateShapes(text, 1);
    const geo = depth ? new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: cast, curveSegments: 3,
      bevelThickness: .013, bevelSize: .012, bevelSegments: 1 })
      : new THREE.ShapeGeometry(shapes, h<.08 ? 2:3);
    if (geo instanceof THREE.ExtrudeGeometry) removeCollinearCaps(geo);
    geo.computeBoundingBox();
    const center = geo.boundingBox!.getCenter(new THREE.Vector3()), size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.translate(-center.x, -center.y, 0).scale(w / size.x, h / size.y, 1);
    if (slant) geo.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, slant, 0, 0, 0));
    geo.rotateZ(tilt);
    if (draped) return onFace(g, f, geo.translate(...at), m);
    // Preserving font normals avoids recomputing tiny bevels at the far end of
    // the long wing, where Float32 rounding has a measurable effect on strokes.
    const a = f(0, 0), b = f(1, 0);
    geo.rotateY(-Math.atan2(b[2]-a[2], b[0]-a[0]));
    g.add(geo, m, f(...at));
  };
  function sill(f: Face, width: number, reach: number, back: number, run = .306) {
    // Three equal risers between the pedestrian street and the lobby datum.
    for (let i = 0; i < 3; i++) {
      const top = .045 - (.485 / 3) * i;
      const front = reach - (2 - i) * run;
      const rear = i ? front - run + .002 : back;
      box(f, 0, (top-.477)/2, (rear+front)/2, width, top+.477, front-rear, base);
      box(f, 0, top-.024, front+.012, width+.006, .046, .038, patina);
      for (const d of [.077, .099, .121]) pane(f, 0, top - d, front + .003, width - .08, .005, iron);
    }
  }
  const complete = () => {
    const building = group();
    // The arcade shader reads clamped UV as (openness, incident light).
    // Unobstructed exterior opal is fully open, with no applied lamp bake.
    // Leave enough UV area for the welded geometry and Blender round trip.
    for (const mesh of building.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      if (![opal, blue, frosted].includes(mesh.material)) continue;
      const uv = mesh.geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; ++i)
        uv.setXY(i, 1.5 + .05 * uv.getX(i), -.7 + .05 * uv.getY(i));
    }
    return building;
  };
  return { g, group: complete, finish, north, south, east, corner, northCorner, stone, cut, shade, edgeStone,
    base, iron, patina, copper, gold, ivory, warm, opal, blue, frosted, clear, drape, unlit, bedroom, display, dark, teak,
    canvas, flagCloth, leaf, rose, box, jamb, bar, pane, relief, arc, ring, rim, script, sill };
}
