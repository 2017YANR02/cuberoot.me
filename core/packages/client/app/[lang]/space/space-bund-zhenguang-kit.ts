import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, offsetPoint, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const sides = [-1, 1];
export const sill = (storey: number) => 4.38 + 3.025 * (storey - 2);
export type Mat = THREE.Material;
export type Front = { face: Face; span: number };
export const elevation = (a: Point, b: Point): Front => ({ face: front(a, b), span: length(a, b) });
export const shift = (face: Face, x: number, z = 0): Face => (u, y, d = 0) => face(x + u, y, z + d);

export function trueLightKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group, outline } = block('True Light and Guangxue', [-1511, 942], lots, material);
  g.group.position.y = -.44; // Local y = 0 is the finished pedestrian surface.
  // North-open U. The shared diagonal from the court to Hong Kong Road
  // divides the titles only. There is no return wall or gap at this seam.
  const [joint, court, innerE, nE, ne, se] = outline(446934740);
  const [innerW, nW, nw, sw] = outline(494084421);
  const plan = [nw, nW, innerW, court, innerE, nE, ne, se, joint, sw];
  const east = elevation(ne, se), west = elevation(sw, nw);
  const south = [elevation(joint, sw), elevation(se, joint)];
  const surface = (name: string, colour: number, role: Parameters<typeof heritageFinish>[1],
    light = .061, metal = .032, rough = .84) => heritageFinish(finish(name, colour, metal, rough, light), role);
  const m = {
    plum: surface('Taishan pier bricks', 0x543e3b, 'brick', .098),
    red: surface('claret spandrels', 0x7d493f, 'brick', .077),
    umber: surface('umber spandrels', 0x6d4941, 'brick', .056),
    soldier: surface('soldier headers', 0x75443b, 'granite', .066),
    mortar: surface('lime pointing', 0xab9482, 'granite', .052),
    claw: surface('cast stone finials', 0xd9cbb6, 'trim', .092),
    stone: surface('washed stone', 0xbab0a1, 'granite', .076),
    joints: surface('coursed plinth', 0xb5a998, 'ashlar', .078),
    jamb: surface('shadowed rebates', 0x95836f, 'trim', .057),
    rose: surface('rose arch', 0x9e706b, 'granite', .079),
    rear: surface('court render', 0xc1b69e, 'granite', .034),
    roof: surface('waterproofing', 0x746d64, 'granite', .026),
    tile: surface('clay roof terrace', 0x905b50, 'paving', .027),
    metal: surface('patinated bronze', 0x554032, 'bronze', .071, .53, .42),
    steel: finish('steel casements', 0x211f20, .42, .46, .043),
    brass: surface('polished fittings', 0xc79a62, 'bronze', .16, .65, .29),
    zinc: finish('zincwork', 0x585351, .47, .52, .055),
    shade: finish('deep reveals', 0x302b2a, .026, .88, .02),
    glass: [
      surface('glazing', 0x475865, 'window', .02, .14, .29),
      surface('drawn sheers', 0x7b8184, 'window', .074, .11, .37),
      surface('offices at night', 0x605446, 'window', .449, .12, .32),
    ],
    fanlight: surface('opal transoms', 0xbfc0bd, 'window', .046, .126, .383),
    clear: architecturalGlass(finish('shop glass', 0x96adb7, .067, .19, .001)),
    clay: surface('Yixing clay', 0x996656, 'granite', .258),
    oak: surface('oak cabinetry', 0x6e4a38, 'wood', .245),
    display: surface('illuminated vitrines', 0x916953, 'display', .496, .075, .437),
    pale: surface('gallery walls', 0xcdc2b1, 'granite', .193),
    light: finish('warm luminaires', 0xffcc91, .045, .33, 2.69),
    white: finish('enamel letters', 0xfff3df, .113, .39, .835),
  };

  // Most sash and reveal parts have only one or three exposed sides.
  // Emit these as flat faces directly, retaining a full UV square per pane.
  const surfaces = new Map<Mat, { xyz: number[]; uv: number[] }>();
  type UVRect = [u0: number, u1: number, v0: number, v1: number];
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d?: Vec3, uv?: UVRect) {
    let mesh = surfaces.get(mat);
    if (!mesh) { mesh = { xyz: [], uv: [] }; surfaces.set(mat, mesh); }
    mesh.xyz.push(...a, ...b, ...c);
    const [l, r, bottom, top] = uv ?? [0, 1, 0, 1];
    mesh.uv.push(l, bottom, r, bottom, r, top);
    if (d) {
      mesh.xyz.push(...a, ...c, ...d);
      mesh.uv.push(l, bottom, r, top, l, top);
    }
  }
  function rect(f: Face, l: number, r: number, b: number, t: number, z: number, mat: Mat) {
    quad(mat, f(l, b, z), f(r, b, z), f(r, t, z), f(l, t, z));
  }
  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    if (mat !== m.oak) return panel(g, f, [w, h, d], [x, y, z], mat);
    // The wood shader takes UVs in metres, along the grain.
    const boards = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const uv = boards.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const axis = Math.floor(i / 8);
      uv.setXY(i, x + uv.getX(i) * (axis === 0 ? d : w), y + uv.getY(i) * (axis === 1 ? d : h));
    }
    onFace(g, f, boards, mat);
  }
  // Signed distances from one real downlight, using the shared wall shader.
  // Only a single exposed face receives this lighting coordinate system.
  function sconce(f: Face, l: number, r: number, b: number, t: number, z: number, x: number, y: number, mat: Mat) {
    quad(mat, f(l, b, z), f(r, b, z), f(r, t, z), f(l, t, z), [256 + l - x, 256 + r - x, 256 + b - y, 256 + t - y]);
  }
  function section(f: Face, pts: Plan, back: number, out: number, mat: Mat) {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const mesh = new THREE.ExtrudeGeometry(shape, { depth: out - back, bevelEnabled: false });
    onFace(g, f, mesh.translate(0, 0, back), mat);
  }
  // Shared bends are mitred in plan. Separate boxes would leave two
  // coincident upper faces at the inner corners of the court.
  function coping(path: Plan, inner: number, outer: number, y: number, height: number, mat: Mat) {
    const edge = (d: number) => path.map((_, i) => offsetPoint(path, i, d));
    const points = [...edge(inner), ...edge(outer).reverse()];
    g.extrude({ points }, y, height, mat);
  }
  function build() {
    for (const [mat, { xyz, uv }] of surfaces) {
      const mesh = new THREE.BufferGeometry();
      mesh.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      mesh.computeVertexNormals();
      g.add(mesh, mat);
    }
    return group();
  }
  return { g, font, m, plan, east, west, south, quad, rect, box, sconce, section, coping, build };
}

export type TrueLight = ReturnType<typeof trueLightKit>;
