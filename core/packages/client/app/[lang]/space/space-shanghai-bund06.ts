import type * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, localFace, wordmark, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { centreZ, cut, deckY, doors, floorBand, gableFoot, gableX, jamb,
  pi, sides, terraceTools, type Terrace } from './space-shanghai-bund06-kit';
import { roofDining } from './space-shanghai-bund06-terrace';
import { attic } from './space-shanghai-bund06-attic';

// Cover only the lower portion left by the south end cut, preserving the
// existing slope, ridge, dormers, historic parapet and all street windows.
function entrance(k: Terrace) {
  const { m, solid, end, rod, plane, box } = k;
  const z = centreZ, x = gableX, doorHeight = 2.376;
  const ratio = (cut - gableFoot) / (21.69 * .94 - deckY - gableFoot);
  const edge = (u: number) => u + (z - u) * ratio;
  end(k.slate, x - .0555, .111, [
    [1.158, gableFoot], [z - doors, gableFoot], [z - doors, doorHeight],
    [z + doors, doorHeight], [z + doors, gableFoot], [15.043, gableFoot],
    [edge(15.043), cut - .001], [edge(1.158), cut - .001],
  ]);
  solid(m.bronze, x + .005, cut - .014, z, .045, .056, 8.257);
  // Timber sill bridging the 110 mm paving setback and the old wall.
  solid(m.oak, x + .026, -.047, z, .319, .092, 2 * doors + .044);
  for (const offset of [-.056, .026, .079]) solid(m.bronze, x + offset, .004, z, .017, .011, 2 * doors);
  for (const side of sides) {
    const returnZ = z + 3.033 * side;
    solid(m.plaster, x + .068, 1.284, returnZ, .136, 2.592, 1.989);
    solid(m.wenge, x + .143, .068, returnZ, .032, .136, 1.98);
    solid(m.gold, x + .162, .137, returnZ, .011, .012, 1.984);
    solid(m.smoke, x + .013, 1.202, z + side * doors, .24, 2.417, .088);
    // Both leaves are stacked against their respective sidelights, not
    // stretched across the navigable aperture. Metal rails hide the ends.
    for (const n of [0, 1]) {
      const centre = z + side * (doors + jamb) * .5;
      const planeX = x - .089 + n * .096, span = doors - jamb - .043;
      plane(m.glass, [planeX, 1.184, centre], span - .046, 2.208, pi / 2);
      for (const s of sides) {
        solid(m.smoke, planeX, 1.173, centre + s * span / 2, .058, 2.285, .056);
        solid(m.bronze, planeX, 1.173 + s * 1.111, centre, .07, .068, span + .042);
      }
    }
    const handleZ = z + side * (jamb + .149);
    rod(m.gold, [x + .117, .804, handleZ], [x + .117, 1.428, handleZ], .025);
    for (const y of [.868, 1.368]) rod(m.gold, [x + .001, y, handleZ], [x + .119, y, handleZ], .017);
    // Shielded opal pendants carried by shallow return-wall brackets.
    const at = z + side * 2.309;
    solid(m.bronze, x + .163, 2.145, at, .053, .142, .104);
    rod(m.bronze, [x + .181, 2.15, at], [x + .445, 2.15, at], .033);
    k.disc(m.bronze, x + .438, 2.089, at, .054, .155, .054, 1.124, 12);
    k.ball(m.glow, x + .438, 1.924, at, .135, .142, .135, 12);
  }
  solid(m.plaster, x + .069, 2.483, z, .138, .194, 4.094);
  solid(m.smoke, x + .018, 2.348, z, .253, .09, 4.177);
  solid(m.gold, x + .153, 2.368, z, .022, .028, 4.156);
  solid(m.smoke, x + .146, 2.601, z, .319, .056, 8.014);
  // Recessed herb shelves on the inner side of the terrace.
  for (const v of [-1, 1]) solid(m.plaster, x + .255, 1.231, 11.243 + v * .713, .314, 2.431, .084);
  const shelfLevels = [.054, .841, 1.622, 2.419];
  for (const [i, y] of shelfLevels.entries()) {
    solid(m.plaster, x + .253, y, 11.246, .326, .076, 1.426);
    if (i === 0) continue;
    solid(m.glow, x + .317, y - .042, 11.242, .026, .011, 1.312);
    for (const d of [-.391, 0, .391]) {
      const t = shelfLevels[i - 1] + .038;
      k.disc(m.walnut, x + .301, t + .0915, 11.241 + d, .085, .183, .085, 1.323, 10);
      k.herb(x + .297, t + .167, 11.242 + d, .178, 11, 8.01 * d + i);
    }
  }
  box(m.plaster, x + .242, .345, 4.837, .422, .686, 1.562, .023);
  solid(m.wenge, x + .24, .694, 4.837, .361, .016, 1.493);
  for (let i = 0; i < 5; ++i) k.herb(x + .237, .699, 4.269 + i * .289, .24, 13, 4.191 * i);
}

/**
 * Pre-repair dining terrace of Six on the Bund, level 4B. Fit-out, opening
 * and seating dimensions are inferred from photographs, not a measured plan.
 * https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-spend-summer-night-with-a-terrace-in-shanghai-3k0ed40n
 * https://www.smartshanghai.com/venue/13584/casanova
 */
export function bund06Terrace(lots: Lot, material: MaterialFactory, font: Font) {
  const p = lots.get('way/178408827')?.points;
  if (!p || p.length !== 12 || Math.abs(length(p[10], p[9]) - 32.177321) > .002 ||
      length(p[7], [-1216.9, 1872.2]) > .002) throw new Error('Bund 6 annex or frontage changed');
  const front = between(p[10], p[9], .5);
  const yaw = -Math.atan2(p[9][1] - p[10][1], p[9][0] - p[10][0]);
  const c = Math.cos(yaw), s = -Math.sin(yaw);
  const site = block('Bund 6 south terrace',
    [front[0] + c * gableX - s * centreZ, front[1] + s * gableX + c * centreZ], lots, material);
  site.g.group.position.y = deckY - floorBand;
  const k = terraceTools(site);
  k.place(-gableX, floorBand, -centreZ, 0, () => {
    entrance(k);
    roofDining(k);
    attic(k);
  });
  wordmark(site.g, localFace(.146, 4.872 - centreZ, -pi / 2), font, 'CASANOVA',
    [0, 1.73 + floorBand, 0], 1.34, .139, k.m.smoke, { depth: .017, weight: 0, spacing: .118, curveSegments: 2 });
  const group = site.group();
  // Extruded lettering supplies texture coordinates. All other brushed
  // nickel already uses the studio's unit exposure before the light bake.
  for (const mesh of group.children as THREE.Mesh[]) {
    if (mesh.material !== k.m.smoke) continue;
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; ++i) uv.setXY(i, 1, 0);
  }
  bakeInterior(group, k.sources);
  for (const mesh of group.children as THREE.Mesh[]) {
    const { geometry, material: finish } = mesh;
    if (finish === k.decking) {
      // The deck shader expects metre UVs. Align the longitudinal grain
      // with the river-facing table before baking the building's yaw.
      const { position, uv } = geometry.attributes;
      for (let i = 0; i < position.count; ++i) {
        uv.setXY(i, position.getZ(i), position.getX(i) - .054);
      }
    }
    geometry.rotateY(yaw);
    geometry.computeBoundingSphere();
  }
  return group;
}
