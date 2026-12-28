import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, onFace, panel, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The pinned OSM data has two adjoining outlines with the SAME relation/12894550
// id. A Map can only retain one. Use their common site frame, with +x along the
// junction between the pale service blade and the bowed block on Pudong Avenue.
export const origin: Point = [780.87, 1386.869];
export const bearing = Math.atan2(-18.089, 53.844);
export const pi = Math.PI, pair = [-1, 1] as const;
export const south = localFace(0, 0, 0);
export const grade = .21, hall = .69, soffit = 10.49;
export const floorAt = (floor: number) => 10.91 + (floor - 3) * 4.12;
export const office = floorAt(26), deck = floorAt(29), crest = deck + 12.36;
export const head = office + 3.36;
export const span = 56.8, shoulder = 65.4, back = -7.62;
export const bays = 40;
// The west corner stands ~4 m further out. Fair the short runs of the
// mapped polyline into a continuous concave curve, keeping the end returns.
export const bow = (x: number) => 13.31 + .0072 * (x-33) ** 2 + .86 * Math.exp(-(((x-12)/9) ** 2));
export const glazing: Face = (x, y, offset = 0) => [x, y, bow(x) + offset];
export const plan: Plan = [[0, back], [shoulder, back], [shoulder, 0], [span, 0],
  ...Array.from({ length: bays + 1 }, (_, i): Point => {
    const x = span * (1 - i / bays);
    return [x, bow(x)];
  })];

export function centuryKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shuzhi Financial Tower', origin, lots, material);
  const { g, finish } = site;
  const batch = (mat: THREE.Material) => new Members(g, mat);
  const m = {
    sea: batch(curtain(finish('Smoked vision panels', 0x355b70, .39, .22, .002), 'laminate')),
    sky: batch(curtain(finish('Pewter glass', 0x5c8891, .35, .231, .001), 'crease')),
    coat: batch(curtain(finish('Solar control coating', 0x1d4457, .403, .219, .002), 'pleat')),
    clear: batch(regentGlass(finish('Clear glazing', 0x9bc6ce, .12, .137, .001))),
    canopy: batch(architecturalGlass(finish('Skylight glass', 0x548290, .21, .175, .003))),
    alabaster: batch(exteriorFinish(finish('Ivory panels', 0xd9d8d1, .16, .398, .144), 'cladding')),
    alloy: batch(exteriorFinish(finish('Titanium casings', 0xbcbab2, .46, .31, .129), 'aluminium')),
    blade: batch(finish('Folded sun fins', 0xbec5c6, .32, .344, .127)),
    steel: batch(finish('Edge nosings', 0xe9e7dd, .45, .293, .243)),
    seal: batch(finish('Glazing channels', 0x29333d, .36, .32, .049)),
    vent: batch(exteriorFinish(finish('Ventilation slots', 0x41474a, .25, .424, .08), 'louvre')),
    night: batch(finish('Architectural uplights', 0xffdda2, .1, .36, 1.31)),
    vermilion: batch(finish('Enamel seals', 0xd31931, .16, .324, .836)),
    stone: batch(heritageFinish(finish('Black granite', 0x333238, .133, .279, .207), 'granite')),
    marble: batch(exteriorFinish(finish('Honed cream marble', 0xe3d7bf, .085, .274, .23), 'marble')),
    square: batch(exteriorFinish(finish('Paving setts', 0xada59b, .089, .616, .085), 'square')),
    walnut: batch(heritageFinish(finish('Sliced walnut', 0x864e32, .04, .495, .245), 'wood')),
    bronze: batch(finish('Anodized bronze', 0xc89150, .464, .287, .39)),
    white: batch(finish('Coffered ceilings', 0xf4f1e8, .04, .642, .361)),
    lamp: batch(regentFinish(finish('Opaline lamps', 0xffefcf, .08, .247, 1.71), 'shade')),
    carpet: batch(regentFinish(finish('Carmine rugs', 0x8d202e, .018, .787, .271), 'rug')),
    textile: batch(regentFinish(finish('Herringbone carpet', 0x89939a, .026, .819, .236), 'cloth')),
    leather: batch(finish('Leather upholstery', 0x29252a, .061, .464, .26)),
    screen: batch(finish('Digital displays', 0x227c99, .12, .202, .69)),
    green: batch(finish('Evergreen foliage', 0x355931, .027, .76, .171)),
    palm: batch(finish('Leaf tips', 0x80a34c, .019, .712, .19)),
    leaves: batch(plantMaterial(finish('Camphor trees', 0x8dad79, .02, .74, .06))),
  };
  for (const part of [m.green, m.palm, m.blade]) part.material.side = THREE.DoubleSide;
  function box(part: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w, h, d], [x, y, z], part.material);
  }
  function tile(part: Members, face: Face, u: number, y: number, v: number, w: number, h: number, d: number) {
    panel(g, face, [w, h, d], [u, y, v], part.material);
  }
  function slab(part: Members, points: Plan, y: number, thickness: number) {
    g.extrude({ points }, y-thickness, thickness, part.material);
  }
  function cylinder(part: Members, x: number, y: number, z: number, r: number, h: number, n = 12, base = r) {
    g.add(new THREE.CylinderGeometry(r, base, h, n), part.material, [x, y, z]);
  }
  function band(part: Members, face: Face, a: number, b: number, low: number, high: number, out = 0,
    col = 0, row = 0, cols = 1, rows = 1) {
    part.quad(face(b, low, out), face(b, high, out), face(a, high, out), face(a, low, out),
      col+.015, row+.028, col+cols-.015, row+rows-.028);
  }
  function print(part: Members, face: Face, text: string, at: Vec3, width: number, height: number, depth = .04) {
    wordmark(g, face, font, text, at, width, height, part.material, { depth, weight: 0, spacing: .054, curveSegments: 2 });
  }
  function channel(part: Members, face: Face, shape: THREE.Shape, depth: number) {
    onFace(g, face, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 }), part.material);
  }
  // The openwork seal reads as a coin with the 工 cut out, not as a
  // solid letter on a disc. Give the raised strokes real sides and depth.
  function seal(face: Face, u: number, y: number, out: number, r: number) {
    const at: Face = (x, h, d = 0) => face(u + r*x, y + r*h, out + d*r);
    const ring = new THREE.Shape();
    ring.absarc(0,0,1,0,pi*2,false);
    const hole = new THREE.Path();
    hole.absarc(0,0,.846,0,pi*2,true);
    ring.holes.push(hole);
    onFace(g, at, new THREE.ExtrudeGeometry(ring, { depth:.108, bevelEnabled:false, curveSegments:18 }), m.vermilion.material);
    for (const s of pair) {
      const profile: Point[] = [[.54,.54],[.034,.54],[.034,.384],[.384,.384],[.384,.228],
        [.071,.228],[.071,-.228],[.384,-.228],[.384,-.384],[.034,-.384],[.034,-.54],
        [.54,-.54],[.54,-.071],[.228,-.071],[.228,.071],[.54,.071]];
      channel(m.vermilion, at, new THREE.Shape(profile.map(([x,y]) => new THREE.Vector2(s*x,y))), .108);
    }
  }
  function initials(face: Face, u: number, y: number, out: number, w: number, h: number, depth: number) {
    const at: Face = (x, v, d = 0) => face(u + w*(x/3.22-.5), y + h*(v-.5), out + d);
    tile(m.seal, at, .098,.5,depth/2,.196,1,depth);
    for (const x of [.364, 2.387]) {
      const c = new THREE.Shape();
      c.moveTo(x+.833,1).lineTo(x+.501,1);
      c.bezierCurveTo(x-.163,1,x-.163,0,x+.501,0);
      c.lineTo(x+.833,0).lineTo(x+.833,.194).lineTo(x+.501,.194);
      c.bezierCurveTo(x+.107,.194,x+.107,.806,x+.501,.806);
      c.lineTo(x+.833,.806);
      channel(m.seal,at,c,depth);
    }
    const b = new THREE.Shape();
    b.moveTo(1.366,1).lineTo(1.894,1);
    b.bezierCurveTo(2.208,1,2.299,.65,2.116,.514);
    b.bezierCurveTo(2.345,.378,2.242,0,1.946,0);
    b.lineTo(1.366,0);
    for (const v of [.194,.596]) {
      const hole = new THREE.Path();
      hole.moveTo(1.562,v).lineTo(1.918,v);
      hole.bezierCurveTo(2.063,v,2.063,v+.21,1.918,v+.21);
      hole.lineTo(1.562,v+.21);
      b.holes.push(hole);
    }
    channel(m.seal,at,b,depth);
  }
  // Stiff, pleated leaves instead of a horizontal disc in each planter.
  function fronds(x: number, y: number, z: number, scale: number, n = 13) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + x + z, c = Math.cos(a), s = Math.sin(a);
      const at = (r: number, h: number, w = 0): Vec3 =>
        [x + scale*(c*r-s*w), y + scale*h, z + scale*(s*r+c*w)];
      const h = .26 + .46*i/n, spread = .56 - .28*i/n;
      const root = at(.032, -.028), eye = at(.54*spread, h), tip = at(spread, h-.15+.29*i/n);
      const part = i % 4 === 0 ? m.palm : m.green;
      for (const side of pair) {
        const edge = at(.62*spread, h-.077, side*.089);
        part.triangle(root, eye, edge);
        part.triangle(eye, tip, edge);
      }
    }
  }
  function pot(x: number, y: number, z: number, scale = 1) {
    cylinder(m.marble, x, y+.244*scale, z, .266*scale, .49*scale, 10, .19*scale);
    cylinder(m.bronze, x, y+.465*scale, z, .268*scale, .036*scale, 10);
    cylinder(m.stone, x, y+.49*scale, z, .24*scale, .012*scale, 10);
    fronds(x, y+.498*scale, z, scale);
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    const result = site.group();
    // The city partitions consume translation-only groups in the same frame.
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  }
  return { g, m, box, tile, slab, cylinder, band, print, seal, initials, fronds, pot, group };
}
export type CenturyKit = ReturnType<typeof centuryKit>;
