import * as THREE from 'three';
import { block, localFace, removeCollinearCaps, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const grade = .27;
export const sides = [-1, 1] as const;
export const anchor: Point = [1888.575, 235.675];
export const way = 1370141322;
export type Steel = THREE.Material;

export function shipyardKit(lots: Lot, material: MaterialFactory) {
  const site = block('Yangpu Shipyard open frame', anchor, lots, material);
  const { g, finish } = site;
  const [nw, ne, se, sw] = site.outline(way);
  // The industrial service block follows the old surveyed bay edges. The
  // surviving gantry extends further west over the outdoor working apron.
  const azimuth = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
  const m = {
    steel: finish('pearl grey portal webs', 0xadbabe, .34, .48, .105),
    edge: finish('pale rolled flanges', 0xc4ccca, .34, .42, .14),
    brace: finish('blue grey angles', 0x7b8f99, .35, .58, .11),
    graphite: finish('hoist guides and conduit', 0x485358, .48, .43, .073),
    zinc: finish('galvanised handrails', 0xb9c4c9, .51, .34, .126),
    iron: finish('worn iron plates', 0x735744, .42, .62, .099),
    oxide: finish('weathered oxide', 0xa86644, .39, .67, .13),
    void: finish('vents and channel beds', 0x292f31, .18, .81, .032),
    render: exteriorFinish(finish('sanded ochre render', 0xe2d2b6, .018, .864, .102), 'dash'),
    lining: finish('painted cream cladding', 0xe9d4b1, .12, .683, .142),
    stone: exteriorFinish(finish('cast stone edges', 0xbdb8a8, .042, .784, .124), 'dash'),
    apron: exteriorFinish(finish('rough aggregate', 0xb2aaa0, .035, .823, .098), 'tarmac'),
    roof: exteriorFinish(finish('weathered roofing', 0x989997, .068, .802, .081), 'tarmac'),
    rail: finish('rail crown', 0x9b8063, .56, .394, .13),
    bronze: finish('track pins', 0xd8a569, .46, .477, .131),
    warm: finish('amber rail diffusers', 0xffbc6b, .053, .382, 1.39),
    lamp: finish('opal bulkheads', 0xffefcf, .081, .412, 1.32),
    bark: finish('plane bark', 0x6f6450, .025, .827, .083),
    canopy: plantMaterial(finish('quayside tree sprays', 0xc7d59f, .013, .86, .026)),
    soil: finish('earth', 0x645a42, .013, .953, .034),
    leaf: finish('deep green foliage', 0x435b36, .021, .826, .079),
    sun: finish('olive foliage tips', 0x84904a, .018, .778, .121),
    reed: finish('pale grass seedheads', 0xb2a06c, .027, .77, .129),
  };
  const buffers = new Map<Steel, Members>();
  function batch(metal: Steel) {
    let found = buffers.get(metal);
    if (!found) {
      found = new Members(g, metal);
      buffers.set(metal, found);
    }
    return found;
  }

  // Each drawing frame maps directly to the common metre group. The apron
  // follows the river, so the track and its lights stay level across sites.
  function drawing(x: number, z: number, bearing: number) {
    const at = localFace(x, z, bearing);
    const point = (v: Vec3) => at(...v);
    function bar(mat: Steel, a: Vec3, b: Vec3, width: number, depth = width, count = 4) {
      batch(mat).strut(point(a), point(b), width, count, depth);
    }
    function tube(mat: Steel, path: Vec3[], diameter: number, count = 8) {
      batch(mat).chain(path.map(point), diameter, count);
    }
    function box(mat: Steel, x: number, y: number, z: number, w: number, h: number, d: number) {
      const p = batch(mat);
      const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2;
      const l = y - h / 2, t = y + h / 2;
      const A = at(a, l, c), B = at(b, l, c), C = at(b, l, e), D = at(a, l, e);
      const E = at(a, t, c), F = at(b, t, c), G = at(b, t, e), H = at(a, t, e);
      p.quad(A, B, C, D, 0, 0, d, w);
      p.quad(E, H, G, F, 0, 0, w, d);
      p.quad(A, E, F, B, 0, 0, w, h);
      p.quad(B, F, G, C, 0, 0, d, h);
      p.quad(C, G, H, D, 0, 0, w, h);
      p.quad(D, H, E, A, 0, 0, d, h);
    }

    // Plate in the transverse Z/Y plane. The lightening ports are true
    // openings. Their reveals, the web and both faces share a single mesh.
    function plate(mat: Steel, x: number, thickness: number, outline: Plan, holes: Vec3[] = []) {
      const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
      for (const [z, y, radius] of holes) {
        const hole = new THREE.Path();
        hole.absarc(z, y, radius, 0, Math.PI * 2, false);
        shape.holes.push(hole);
      }
      const web = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 9 });
      // Repeated risers and rows of ports put several cap vertices on a
      // common tangent. Remove collinear earcut caps before the site yaw.
      removeCollinearCaps(web);
      web.rotateY(-Math.PI / 2).translate(x + thickness / 2, 0, 0).rotateY(-bearing);
      g.add(web, mat, at(0, 0, 0));
    }

    // Short hex heads laid into a plate. Both base and cap use the same
    // clock angle and the hidden base needn't be sealed a second time.
    function head(mat: Steel, face: Vec3, axis: 'x' | 'y' | 'z', sign: number, r = .028) {
      const [x, y, z] = face;
      const p = batch(mat);
      const clock = (u: number, v: number, h: number) => {
        if (axis === 'x') return at(x + sign * h, y + u, z + sign * v);
        if (axis === 'y') return at(x + sign * v, y + sign * h, z + u);
        return at(x + u, y + sign * v, z + sign * h);
      };
      const outer = clock(0, 0, r * .82);
      let a = clock(r, 0, -.003), b = clock(r, 0, r * .82);
      for (let i = 1; i <= 6; i++) {
        const u = r * Math.cos(i * Math.PI / 3), v = r * Math.sin(i * Math.PI / 3);
        const c = clock(u, v, -.003), d = clock(u, v, r * .82);
        p.quad(a, c, d, b);
        p.triangle(outer, b, d);
        a = c;
        b = d;
      }
    }
    return { at, box, bar, tube, plate, head };
  }
  const frame = drawing(0, 0, azimuth);
  const court = drawing(-anchor[0], -anchor[1], 0);
  function group() {
    for (const mesh of buffers.values()) mesh.flush();
    return site.group();
  }
  return { g, m, batch, frame, court, group };
}

export type Yard = ReturnType<typeof shipyardKit>;
