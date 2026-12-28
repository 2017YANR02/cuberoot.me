import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, ribbon, scaled, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { atHeight, bays, ceiling, floor, loop, magnoliaKit, office, section, soffit, type Magnolia } from './space-shanghai-white-magnolia-kit';
import { magnoliaLobby } from './space-shanghai-white-magnolia-lobby';
import { magnoliaOffice } from './space-shanghai-white-magnolia-office';
import { whiteMagnoliaStage } from './space-shanghai-white-magnolia-stage';

const modules = Array.from({ length: bays }, (_, i) => i);
const sample = modules.filter(i => i % 4 === 0 || Math.abs(i % 32 - 16) < 4);

function officeWall({ g, m }: Magnolia, bottom: number, top: number, from: number, to: number) {
  // Keep the vertical pane and floor addresses integral for the shared curtain shader.
  const xyz: number[] = [], uv: number[] = [], indices: number[] = [];
  for (const i of [...sample, bays]) {
    const low = section(i, bottom), high = section(i, top);
    xyz.push(...atHeight(low, bottom), ...atHeight(high, top));
    uv.push(i, from * 4.32, i, to * 4.32);
    const j = xyz.length / 3 - 2;
    if (j) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const pane = new THREE.BufferGeometry();
  pane.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  pane.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  pane.setIndex(indices);
  pane.computeVertexNormals();
  // Coincident vertices at the UV seam must shade as a single curved pane.
  const normal = pane.getAttribute('normal');
  for (const i of [0, 1]) {
    const j = normal.count - 2 + i;
    const n = new THREE.Vector3().fromBufferAttribute(normal, i)
      .add(new THREE.Vector3().fromBufferAttribute(normal, j)).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    normal.setXYZ(j, n.x, n.y, n.z);
  }
  g.add(pane, m.unit);
}

// Recessed undersides and projecting lips are three continuous surfaces.
// Separate boxes per bay would intersect and leak at each concave join.
function shelf({ g, m }: Magnolia, path: Vec3[], width: number, h: number, amber = false, cap = true) {
  const rail = (dy: number, s: number) => loop(path.map(([x, y, z]): Vec3 => [s * x, y + dy, s * z]));
  const a = rail(-h, .998), b = rail(-h, 1 + width), c = rail(0, 1 + width), d = rail(0, .998);
  ribbon(g, a, b, m.rail);
  ribbon(g, b, c, amber ? m.edge : m.shade);
  if (cap) ribbon(g, c, d, m.rail);
}

function tower(k: Magnolia) {
  const { g, m } = k;
  for (let n = 2; n < 65; n++) {
    const low = n === 2 ? soffit : floor(n), high = floor(n + 1);
    if (n === 51) {
      // This whole level is modelled on the inside. No opaque shader behind
      // the vision glass. The plenum alone has a continuation of the frit.
      officeWall(k, ceiling, high, n + (ceiling - low) / (high - low), n + 1);
    } else if (n !== 36 && n !== 37) {
      // The L and UL vision glass and both spandrels belong to whiteMagnoliaHigh.
      officeWall(k, low, high, n, n + 1);
    }
    // Shelves below the retail parapet stop short of the shared west wall.
    shelf(k, sample.map(i => atHeight(section(i, low), low)), low < 19 ? .0102 : .0185, .357);
  }

  // Aluminium sunshades track the changing curvature. A small subset of the
  // channels carries narrow light strips. Office lights remain per-pane.
  for (const levels of [[soffit, 36, 63, 90, 117, 144, 172.8, 204.3, office],
    [floor(52), 267.3, floor(65)]]) {
    for (let i = 0; i < bays; i += 4) {
      const seam = (offset: number, s: number) => levels.map((y): Vec3 => {
        const [x, z] = section(i + offset, y);
        return [x * s, y, z * s];
      });
      const left = seam(.053, 1.0073), right = seam(-.053, 1.0073);
      ribbon(g, seam(.053, .999), left, m.frame);
      ribbon(g, left, right, i % 8 === 0 ? m.cove : m.rail);
      ribbon(g, right, seam(-.053, .999), m.frame);
    }
  }
}

function crown(k: Magnolia) {
  const { g, m } = k;
  // Count the six bands from the 65th-floor joint. Their vertical rise
  // increases towards the four petals but vanishes at the side midpoints.
  const heights = [295.1, 297.9, 300.58, 303.04, 305.31, 307.53, 309.62];
  const rises = [0, .59, 1.55, 2.94, 4.72, 6.86, 9.23];
  function point(i: number, j: number, scale = 1, dy = 0): Vec3 {
    const crest = Math.sin(i * Math.PI / 32) ** 2;
    const y = heights[j] + rises[j] * crest;
    const [x, z] = section(i, y);
    return [x * scale, y + dy, z * scale];
  }
  for (let j = 0; j < 6; j++) {
    const a = modules.map(i => point(i, j));
    const b = modules.map(i => point(i, j + 1));
    ribbon(g, loop(a), loop(b), m.crown);
    shelf(k, a, .021, .23, true);
    for (let i = 0; i < bays; i += 2) {
      // Each warm pool is strongest at the lens and dissipates towards the
      // next shade. Several shells use the shared dusk-only light material.
      const stripe = (centre: number, span: number, s: number, t: number) => {
        const at = (u: number): Vec3 => {
          const [x,y,z] = point(u, j, s, .033), [a,b,c] = point(u, j + 1, s, -.231);
          return [x + t * (a - x), y + t * (b - y), z + t * (c - z)];
        };
        return [at(centre - span), at(centre + span)];
      };
      for (const [w, s] of [[.852, .95], [.477, .717], [.352, .42], [.239, .21]]) {
        const depth = 1.006 + .009 * (1 - s);
        ribbon(g, stripe(i, w * .64, depth, 0), stripe(i, w * 1.078, depth, s), m.amber);
      }
      const lens = (dy: number) => [point(i - .155, j, 1.017, dy), point(i + .155, j, 1.017, dy)];
      ribbon(g, lens(.031), lens(.27), m.lamp);
      ribbon(g, stripe(i + 1, .036, 1.003, 0), stripe(i + 1, .036, 1.003, 1), m.rail);
    }
  }
  const rim = modules.map(i => point(i, 6, 1.018));
  const inner: Plan = modules.map(i => {
    const [x, z] = section(i, 318);
    return [x * .713, z * .713];
  });
  const throat = inner.map(p => atHeight(p, 309.47));
  shelf(k, modules.map(i => point(i, 6)), .018, .279, true, false);
  ribbon(g, loop(rim), loop(throat), m.metal);
  wall(g, inner.slice().reverse(), 306.34, 309.47, m.frame);
  g.extrude({ points: scaled(inner, 1.036) }, 306.13, .22, m.roof);
  whiteMagnoliaStage(k);
}

export function whiteMagnolia(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('White Magnolia Plaza', [-521.54, 236.7], lots, material);
  const outline = site.outline(442978949);
  // The mapped polygon includes the links to both retail wings. Use its
  // short edges to align the office axes, and its entire perimeter for the
  // paving. The actual office plate is the four-sided plan seen from above.
  const extreme = (axis: 0 | 1, s: number) => outline.reduce((a, b) => s * a[axis] > s * b[axis] ? a : b);
  const sw = extreme(0, -1), se = extreme(1, 1), nw = extreme(1, -1), ne = extreme(0, 1);
  const angle = Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
  const c = Math.cos(angle), s = Math.sin(angle);
  const local = outline.map(([x, z]): Point => [x * c + z * s, z * c - x * s]);
  const k = magnoliaKit(site, font);
  tower(k);
  crown(k);
  magnoliaLobby(k, local);
  magnoliaOffice(k);
  const group = site.group();
  for (const child of group.children as THREE.Mesh[]) child.geometry.rotateY(-angle);
  return group;
}
