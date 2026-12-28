import * as THREE from 'three';
import { avenueTree } from './space-shanghai-avenue';
import { block, counterclockwise, front, length, localFace, offsetPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { plantMaterial } from './space-shanghai-planting';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import entrances from './space-shanghai-tower-entry.json';
import { towerCentre } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';

// TOTO, J Hotel Shanghai Tower, p. 17, porte-cochère viewed from the drive.
// https://toto.com.cn/cn/resource/pdf/project/113.pdf#page=2
// Estimate the warm folded soffit and sloped end returns against the existing
// 206 mm flange. Keep the three rows of downlights and the bearer exposed.
function foldedTrim(metal: Members, face: Face, bottom: number, start: number, end: number, tip: boolean) {
  const low = tip ? -.014 : -.012, high = tip ? .156 : .009;
  const section = (u: number, slope: number): Vec3[] => [
    face(u + slope, bottom + low, -.093), face(u + slope, bottom + low, .093),
    face(u, bottom + high, .112), face(u, bottom + high, -.112),
  ];
  const a = section(start, 0), b = section(end, tip ? .041 : 0);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    metal.quad(a[i], b[i], b[j], a[j]);
  }
  metal.quad(a[0], a[1], a[2], a[3]);
  metal.quad(b[3], b[2], b[1], b[0]);
}

export const towerFinish: ShanghaiSite = {
  key: 'towerFinish',
  ways: [],
  requires: [967281057, 961634158],
  build(lots, material) {
    const { g, finish, group } = block('J Hotel canopy returns', towerCentre, lots, material);
    const bronze = new Members(g, finish('folded bronze soffits', 0xbb8e56, .59, .33, .145));
    const { ribs, lamps } = entrances.hotel;
    for (const [i, [a, b]] of ribs.entries()) {
      const root: Point = [a[0], a[2]], tip: Point = [b[0], b[2]];
      const span = length(root, tip);
      const face = localFace(...root, Math.atan2(tip[1] - root[1], tip[0] - root[0]));
      // Match hotelCanopy's lower flange and start beyond its saddle at 19%.
      const bottom = a[1] + .019 - .219;
      // The first two bays cross the porcelain visor. Measured along each
      // rib, clear both the projecting fascia and its light strip.
      const visorEnd = [2.88, 2.39][i] ?? 0;
      let start = Math.max(.19 * span + .19, visorEnd);
      for (let j = i; j < lamps.length; j += ribs.length) {
        const lamp = length(root, [lamps[j][0], lamps[j][2]]);
        if (lamp - .115 > start) foldedTrim(bronze, face, bottom, start, lamp - .115, false);
        start = Math.max(start, lamp + .115);
      }
      foldedTrim(bronze, face, bottom, start, span - .002, false);
      foldedTrim(bronze, face, bottom, span - .005, span + .012, true);
    }
    bronze.flush();
    return group();
  },
};

// In the same photograph the bronze piers support a continuous round
// bearer. Slip a folded skin around the existing 510 x 460 mm posts, keeping
// their two recessed straps. The beam centres and post angles are authored.
function canopyJackets(site: ReturnType<typeof block>, bronze: Members) {
  const { beam, posts } = entrances.hotel;
  for (const [x, z, angle] of posts) {
    const f = localFace(x, z, angle * Math.PI / 180);
    const outline: Plan = [
      [-.248, -.245], [.248, -.245], [.269, -.224], [.269, .224],
      [.248, .245], [-.248, .245], [-.269, .224], [-.269, -.224],
    ];
    for (const [i, [u, v]] of outline.entries()) {
      const [a, b] = outline[(i + 1) % outline.length];
      for (const [lo, hi] of [[.017, .132], [.211, 4.974], [5.062, 5.123]]) {
        bronze.quad(f(u, lo, v), f(u, hi, v), f(a, hi, b), f(a, lo, b));
      }
    }
  }
  // Keep the segmented beam axes. A smoothed spline cuts across the bends
  // and lets the old tube break through on the inside of the second bay.
  const path = beam.map<Point>(([x, , z]) => [x, z]);
  const sleeve = new Members(site.g, bronze.material);
  const normals: number[] = [];
  const rings = beam.map(([x, y, z], i) => {
    const [a, b] = offsetPoint(path, i, 1);
    const d = Math.hypot(a - x, b - z);
    return Array.from({ length: 16 }, (_, j) => {
      const angle = j * Math.PI / 8, c = Math.cos(angle), s = Math.sin(angle);
      return {
        point: [x + .218 * c * (a - x), y + .218 * s, z + .218 * c * (b - z)] as Vec3,
        normal: [c * (a - x) / d, s, c * (b - z) / d] as Vec3,
      };
    });
  });
  for (let i = 1; i < rings.length; i++) {
    for (let j = 0; j < 16; j++) {
      const k = (j + 1) % 16;
      const a = rings[i - 1][j], b = rings[i][j], c = rings[i][k], d = rings[i - 1][k];
      sleeve.quad(a.point, b.point, c.point, d.point);
      normals.push(...a.normal, ...b.normal, ...c.normal, ...a.normal, ...c.normal, ...d.normal);
    }
  }
  // The upper arc rises above the end posts. Close the exposed tips
  // separately so the cut faces do not acquire the tube's smooth normals.
  for (const i of [0, rings.length - 1]) {
    for (let j = 0; j < 16; j++) {
      const a = rings[i][j].point, b = rings[i][(j + 1) % 16].point;
      bronze.triangle(beam[i] as Vec3, i === 0 ? a : b, i === 0 ? b : a);
    }
  }
  sleeve.flush(g => g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)));
}

// Dark, finely flecked metal above the revolving door. Mipmap the grain
// so individual highlights converge to a uniform tone across the drive.
function mottledMetal() {
  const size = 128, data = new Uint8Array(size * size * 4);
  let seed = 6859;
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const tone = 38 + 211 * (seed / 4294967296) ** 4;
    data.set([tone, tone * .9 + 3, tone * .75 + 8, 255], i);
  }
  const map = new THREE.DataTexture(data, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function transom(site: ReturnType<typeof block>, bronze: Members) {
  const [a, b] = entrances.hotel.line as Plan;
  const f = front(a, b), width = length(a, b);
  const metal = site.finish('gilded transom', 0xe2c489, .34, .32, .018);
  if (metal instanceof THREE.MeshStandardMaterial) {
    const map = mottledMetal();
    metal.map = map;
    metal.addEventListener('dispose', () => map.dispose());
  }
  const filigree = new Members(site.g, metal);
  const row = (x: number, y: number) => f(x, y, .194);
  for (let i = 0; i <= 6; i++) {
    const u = (i / 6 - .5) * width;
    for (const offset of i === 0 || i === 6 ? [0] : [-.081, .081]) {
      const x = u + offset;
      bronze.strut(row(x, 3.046), row(x, 4.714), .023, 4, .048);
    }
    if (i === 6) break;
    const v = u + width / 6;
    filigree.quad(row(u, 3.056), row(v, 3.056), row(v, 4.69), row(u, 4.69),
      .37, u * .71, 1.58, v * .71);
  }
  for (const h of [3.053, 4.695]) bronze.strut(row(-width / 2, h), row(width / 2, h), .042);
  filigree.flush();
}

// Approximate planting from the gap behind the two middle piers, p. 17.
// Keep the curved granite path open between this island and the existing
// east lawn. The paving tops out at +.024 m in tower-ground-plan.
function forecourt(site: ReturnType<typeof block>, bronze: Members) {
  const { g, finish } = site;
  const edge = counterclockwise([
    [52.3, -4.98], [53.12, -3.57], [54.46, -3.2], [55.2, -3.38],
    [57.09, -5.01], [59.74, -6.58], [62.03, -7.51], [62.38, -8.03],
    [61.93, -9.4], [59.53, -13.23], [58.17, -14.18], [54.45, -13.46],
    [52.77, -12.65], [51.88, -10.41], [51.77, -7.15],
  ]);
  const bark = finish('tree trunks and mulch', 0x483827, .015, .93, .037);
  g.extrude({ points: edge }, .016, .055, bark);
  bronze.chain(edge.map(([x, z]) => [x, .054, z]), .031, 4, true, .065);
  // Both tints use the same branch atlas as the planted waterfront.
  const foliage = plantMaterial(finish('evergreen sprays', 0xc3ccad, 0, .88, .011));
  const russet = plantMaterial(finish('russet sprays', 0xff81e0, 0, .88, .003));
  avenueTree(g, [55.44, .07, -8.01, 1.29, 4.67, 2.27, 2.39, .72, 6], bark, foliage);
  avenueTree(g, [57.86, .07, -11.61, 1.83, 4.09, 1.87, 1.94, 1.13, 1], bark, foliage);
  avenueTree(g, [59.95, .07, -9.11, 1.12, 3.42, 1.5, 1.76, .47, 1], bark, foliage);
  const shrub = new Members(g, foliage), redTips = new Members(g, russet);
  const lower = finish('clipped lower foliage', 0xffffff, 0, .88, .002);
  lower.vertexColors = true;
  const green = new THREE.Color(0x233d1d), ruby = new THREE.Color(0x512c2c);
  for (const [x, z, r, h, red] of [
    [53.85, -4.61, .84, .57], [54.97, -5.07, .74, .76], [53.31, -6.19, 1.12, 1.28],
    [56.2, -5.9, .88, .71], [57.44, -6.78, .97, .92, 1], [55.99, -7.28, 1.18, .84],
    [58.99, -7.94, .96, .69], [60.75, -8.64, 1.04, .63], [59.52, -9.81, 1.3, 1.14, 1],
    [54.17, -9.15, 1.56, 1.37], [56.6, -10.04, 1.42, .94], [55.68, -11.92, 1.52, .88],
    [58.32, -12.41, .93, .74], [53.66, -11.35, 1.22, .86, 1],
  ]) {
    const mound = new THREE.SphereGeometry(1, 10, 5, 0, 2 * Math.PI, 0, Math.PI * .54);
    const tint = red ? ruby : green;
    const p = mound.getAttribute('position'), colours: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
      const leaf = .5 + .5 * Math.sin(x + u * 71 + v * 104 + w * 26);
      const density = (.44 + .75 * leaf) * (.78 + .51 * v);
      const k = .784 + .105 * leaf;
      p.setXYZ(i, u * r * k, v * h * k, w * r * k * .91);
      colours.push(density * tint.r, density * tint.g, density * tint.b);
    }
    mound.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.add(mound, lower, [x, .071, z]);
    for (let i = 0; i < 47; i++) {
      const a = 2.4 * i + x, t = Math.sqrt((i + .5) / 47);
      const y = .071 + h * .84 * Math.sqrt(1 - t * t);
      const f = localFace(x + r * t * Math.cos(a), z + r * t * .91 * Math.sin(a), a - Math.PI / 2);
      const w = .215 * r, top = y + (red ? .197 : .24) + .07 * Math.sin(4.7 * i);
      const base = Math.max(.064, y - .31);
      const tips = red && i % 6 !== 0 ? redTips : shrub;
      tips.quad(f(-w, base, -.19), f(-w, top, .14), f(w, top + .09, .14),
        f(w, base, -.16), .002, .995, .445, .005);
    }
  }
  shrub.flush();
  redTips.flush();
}

export const towerHotelForecourt: ShanghaiSite = {
  key: 'towerHotelForecourt', ways: [], requires: towerFinish.requires,
  build(lots, material) {
    const site = block('Shanghai Tower J Hotel arrival', towerCentre, lots, material);
    const bronze = new Members(site.g, site.finish('satin bronze', 0x92735a, .51, .37, .156));
    canopyJackets(site, bronze);
    transom(site, bronze);
    forecourt(site, bronze);
    bronze.flush();
    return site.group();
  },
};
