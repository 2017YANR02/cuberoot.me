import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { waitanyuanFinish } from './space-bund-waitanyuan-finish';
import { bundCanopyZone, bundDeckY, bundLampPiers, bundOpenings, bundWestX } from './space-bund-promenade-grade';
import { railFixtures } from './space-bund-esplanade-seats-rail';

// Outer Bund, upper terrace. The four long timbers and the short blocks
// across the return all run parallel to the river. Keep metre UVs on the
// timber, including the exposed ends and the small roundover at the seat.
function plank(length: number, width: number, offset: number) {
  const h = .123, bevel = .005;
  const part = new THREE.BoxGeometry(length, h, width, 1, 2, 1);
  const { position: p, uv, normal } = part.attributes;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) {
      x -= bevel * Math.sign(x);
      z -= bevel * Math.sign(z);
    } else if (y === 0) y = h / 2 - bevel;
    p.setXYZ(i, x, y, z);
    const u = Math.abs(normal.getX(i)) > .5 ? z : x;
    const v = Math.abs(normal.getY(i)) > .5 ? z : y;
    uv.setXY(i, u + offset * .73, v + offset * .29);
  }
  return part;
}

export function esplanadeSeats(lots: Lot, material: MaterialFactory, font: Font) {
  const anchor: Point = [-1185, 1620];
  const { g, finish, group } = block('Bund esplanade furniture', anchor, lots, material);
  g.group.position.y = bundDeckY(anchor[1]);
  const stones = [
    heritageFinish(finish('pale granite', 0xb6b4ab, .03, .81, .057), 'granite'),
    heritageFinish(finish('cool granite', 0xacaea9, .03, .84, .054), 'granite'),
  ];
  const boards = [
    heritageFinish(finish('oiled hardwood', 0x684837, .028, .51, .062), 'wood'),
    heritageFinish(finish('weathered hardwood', 0x704e3c, .033, .57, .062), 'wood'),
    heritageFinish(finish('dark hardwood', 0x614231, .024, .54, .061), 'wood'),
  ];
  const bed = finish('bedding joints', 0x47413b, .064, .83, .026);
  const sod = waitanyuanFinish(finish('lawn', 0x566d34, .019, .87, .04), 'lawn');

  // A continuous recessed bed remains visible only in the stone joints,
  // below the timber and at the foot. The vertical ends are honed granite.
  function plinth(f: Face, u: number, d: number, w: number, depth: number, sections: number) {
    panel(g, f, [w - .038, .326, depth - .041], [u, .163, d], bed);
    const along = w > depth;
    for (let j = 0; j < sections; ++j) {
      const du = along ? w / sections : w, dd = along ? depth : depth / sections;
      const offset = j - (sections - 1) / 2;
      panel(g, f, [du - .005, .299, dd - .005],
        [u + (along ? du * offset : 0), .1695, d + (along ? 0 : dd * offset)], stones[j % 2]);
    }
  }

  function timber(f: Face, u: number, d: number, length: number, width: number, seed: number) {
    const part = plank(length - .004, width - .004, seed % 127);
    const a = f(0, 0), b = f(1, 0);
    part.rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0]));
    // The bevel has its own normals rather than sharing those of the
    // broad polished face. Avoid recomputing them after city translation.
    const flat = part.toNonIndexed();
    flat.computeVertexNormals();
    g.add(flat, boards[[0, 1, 0, 2, 1, 0, 2][seed % 7]], f(u, .3855, d));
    part.dispose();
  }

  function seat(f: Face, length: number, n: number, wing: boolean) {
    plinth(f, 0, 0, length - .009, .608, Math.round(length / 1.17));
    for (let i = 0; i < 4; ++i) timber(f, 0, (i - 1.5) * .154, length, .154, n + i);
    if (!wing) return;
    const u = length / 2 - .308;
    plinth(f, u, .308 + 8 * .154, .608, 16 * .154 - .009, 2);
    for (let i = 0; i < 16; ++i) timber(f, u, .308 + (i + .5) * .154, .616, .154, n + i + 4);
  }

  // South of the financial plaza the timber continues along the edges
  // of rectangular lawns. Leave the planted parapet and ramp exits clear.
  function lawn(f: Face, length: number, depth: number, n: number) {
    const w = length / 3;
    for (let i = -1; i <= 1; ++i) seat((u, y, d) => f(u + i * w, y, d), w - .004, n + 4 * (i + 1), false);
    const d = -.31 - depth / 2;
    panel(g, f, [length - .025, .36, depth - .008], [0, .18, d], stones[1]);
    panel(g, f, [length - .156, .017, depth - .14], [0, .366, d], bed);
    panel(g, f, [length - .198, .031, depth - .168], [0, .388, d], sod);
  }

  // Bind the rhythm to the actual piers, not constant steps in world Z.
  // The pair at a paving band comprises a straight bench and an L, with
  // breaks between them for access to the timber strip behind the row.
  const piers = bundLampPiers;
  const clear = (z: number, buffer: number) =>
    bundOpenings.every(([a, b]) => z < a - buffer || z > b + buffer);
  for (let i = 1; i < piers.length; ++i) {
    const start = piers[i - 1].z, dz = piers[i].z - start;
    const at = (t: number) => {
      const z = start + t * dz;
      const heading = Math.atan2(-2, bundWestX(z - 1) - bundWestX(z + 1));
      const face = localFace(bundWestX(z) + 4.1 - anchor[0], z - anchor[1], heading);
      return { face, z, west: -Math.sin(heading) };
    };
    for (let k = 0; k < 4; ++k) {
      // Put the centre of each cross-seat on the darker paving course.
      const wing = k % 2 === 0, angle = piers[i - 1].angle;
      const shift = (1.512 * Math.sin(angle) + 1.54 * Math.cos(angle)) / dz;
      const { face, z } = at(k / 4 + (wing ? shift : .125));
      if (z < 1475 || z > 1825 || !clear(z, 7)) continue;
      if (z > bundCanopyZone[0] - 2 && z < bundCanopyZone[1] + 2) continue;
      seat(face, wing ? 3.64 : 3.36, i * 13 + k * 5, wing);
    }
    const { face, z, west } = at(.5);
    if (z > 1855 && z < 1960 && clear(z, 10)) lawn(face, 11.42, 3.16 * west - .31, i * 7);
  }
  railFixtures(g, anchor, finish, font);
  return group();
}
