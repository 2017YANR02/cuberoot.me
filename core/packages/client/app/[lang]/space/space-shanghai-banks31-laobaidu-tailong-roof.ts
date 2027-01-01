import { Vector3, type Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { GardenKit } from './space-shanghai-banks31-laobaidu-tailong-kit';
import { tailongGarden } from './space-shanghai-banks31-laobaidu-tailong-plan';
import { front } from './space-shanghai-block';
import { CityGeometry } from './space-shanghai-geometry';
import { bankName } from './space-shanghai-pudong-tailong-sign';
import type { Vec3 } from './space-state';

// Both southern photographs show the same open brow over the low corner
// and the second set of letters above the long south wall.
// https://obj.shine.cn/files/2025/06/11/742be2ba-d3cd-4d7d-a9c6-3da36f7a58e8_0.jpg
function pergola(k: GardenKit) {
  const { frame, box, slab, cream, reveal, granite, leaves, grass, shrub } = k;
  // Thin stone returns below the two outer posts follow the short
  // south elevation. Keep the host's two bands of office glazing.
  const [x, z] = tailongGarden.anchor;
  const end = front([858.8 - x, 3707.8 - z], [845.8 - x, 3702.8 - z]);
  const width = Math.hypot(13, 5), bay = width / 9;
  for (const s of [-1, 1]) {
    const u = s * (width / 2 - .487);
    box(granite, end, u, .209, .219, .387, 12.217, .356);
    box(cream, end, u, .255, .378, .361, 12.169, .067);
  }
  for (const [bottom, height] of [[.217, .681], [4.236, .852], [9.102, .766]]) {
    for (let i = -4; i <= 4; i++) box(granite, end, i * bay, bottom, .172, bay - .027, height, .188);
    box(cream, end, 0, bottom + height - .035, .241, width, .065, .114);
    box(reveal, end, 0, bottom - .059, .186, width, .064, .129);
  }
  // Stop short of the equipment at v=75.65, the skylight at u=17.1
  // and the diagonal roof planters in the existing Tailong model.
  for (const x of [.478, 13.407]) {
    box(granite, frame, x, 12.108, 90.03, .381, .366, 24.81);
    box(cream, frame, x, 12.469, 90.03, .405, .077, 24.87);
    for (let i = 0; i <= 6; i++) {
      const z = 77.88 + 4.05 * i;
      const w = i % 3 ? .19 : .426;
      box(granite, frame, x, 10.008, z, w, 2.123, w);
      if (i % 3 === 0) box(cream, frame, x - w / 2, 10.032, z, .077, 2.097, w + .02);
      if (x > 1) continue;
      box(i % 3 ? slab : granite, frame, 6.94, 12.168, z, 12.713, .271, w);
    }
  }
  for (const z of [77.88, 102.18]) box(cream, frame, 6.94, 12.395, z, 13.28, .123, .39);
  // The open centre reveals the roof walk. Narrow louvres shade the
  // planting along both edges, rather than spanning the full width.
  for (const x of [2.36, 11.371]) {
    for (let j = 0; j < 4; j++) box(cream, frame, x - .921 + j * .614, 12.396, 90.03, .089, .101, 24.11);
    for (let j = 0; j < 3; j++) {
      const z = 81.848 + j * 7.26;
      box(reveal, frame, x, 10.011, z, 2.108, .522, 5.981);
      box(leaves, frame, x, 10.518, z, 1.958, .339, 5.764);
      for (let i = 0; i <= 6; i++) shrub(i % 3 ? leaves : grass, frame, x + .403 * Math.cos(i),
        10.798, z + .792 * (i - 3), .841, .795 + .302 * Math.sin(i + x), .735);
    }
  }
}

export function southRoof(k: GardenKit, font: Font) {
  const { site, box, reveal, at, white, opal, orange, yellow } = k;
  pergola(k);
  const wall = at(0, 55.22);
  // The existing illuminated letters face west. Reuse the cast characters
  // for the southern view with its vermilion upper swash and yellow tail.
  const m = { white, ink: white, orange, yellow };
  const g = new CityGeometry();
  bankName({ g, font, m }, wall, 33.028, 62.734, .997, .996, false);
  // Only the white fronts emit light. Two small batches keep the four
  // characters in the distant city model. The metal returns can be
  // reduced along with the rest of the steelwork.
  const face = wall(0, 0, 1), origin = wall(0, 0);
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let caps = 0;
  for (const mesh of g.finish().children as Mesh[]) {
    if (mesh.material === orange.material || mesh.material === yellow.material) {
      site.g.add(mesh.geometry, mesh.material);
      continue;
    }
    const { position: p } = mesh.geometry.attributes;
    const pt = (i: number): Vec3 => [p.getX(i), p.getY(i), p.getZ(i)];
    for (let i = 0; i < p.count; i += 3) {
      // Rotation into the site's local frame can leave two nearly
      // collinear slivers on the cast character 隆.
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1).sub(a);
      c.fromBufferAttribute(p, i + 2).sub(a);
      const n = b.cross(c), area = n.length();
      if (area < .00001) continue;
      const dot = n.x * (face[0] - origin[0]) + n.z * (face[2] - origin[2]);
      const part = dot < .99 * area ? reveal : caps++ < 119 ? white : opal;
      part.triangle(pt(i), pt(i + 1), pt(i + 2));
    }
    mesh.geometry.dispose();
  }
  for (const h of [61.41, 63.683]) box(reveal, wall, 31.086, h, .919, 25.634, .099, .138);
  for (let i = 0; i <= 8; i++) {
    const x = 18.847 + i * 3.074;
    reveal.strut(wall(x, 61.259, .914), wall(x, 64.376, .914), .084);
    reveal.strut(wall(x, 61.334, .914), wall(x, 64.558, .188), .087);
    reveal.strut(wall(x, 64.298, .914), wall(x, 64.298, -.139), .118);
  }
  for (const x of [20.51, 21.998]) {
    reveal.strut(wall(x, 63.617, .919), wall(x, 67.873, .919), .101);
    reveal.strut(wall(x, 67.678, .919), wall(x, 65.004, -.693), .099);
  }
}
