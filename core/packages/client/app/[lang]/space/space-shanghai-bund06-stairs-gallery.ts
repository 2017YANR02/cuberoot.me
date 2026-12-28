import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { ceiling, circle, corner, floors, opening, pi, signs, type Stair } from './space-shanghai-bund06-stairs-kit';

// Facing the landing, the hinged pair opens back against the return walls.
// The old jambs remain in the wine display, outside the 1.89 m aperture.
function atticDoors(k: Stair) {
  const { m, place, solid, rod } = k;
  for (const s of signs) {
    place(8.018, floors[3] + .012, .878 * s, -s * (pi / 2 + .108), () => {
      const z = -.462 * s;
      solid(m.wenge, 0, 1.222, z, .093, 2.444, .921);
      for (const d of signs) {
        for (const y of [.641, 1.84]) {
          solid(m.walnut, d * .052, y, z, .019, 1.044, .788);
          for (const a of signs) solid(m.bronze, d * .068, y, z + .386 * a, .017, 1.048, .017);
        }
        solid(m.gold, d * .113, 1.2, -.806 * s, .044, .442, .026);
        for (const y of [1.02, 1.38]) rod(m.gold, [d * .049, y, -.806 * s], [d * .113, y, -.806 * s], .019);
      }
      for (const y of [.264, 1.212, 2.152]) k.disc(m.bronze, 0, y, 0, .022, .13, .022, 1, 8);
    });
  }
}

function deck(k: Stair, floor: number) {
  const { m, slab, band, solid, rod } = k;
  const y = floors[floor], r = corner, half = 2 * r;
  const end = floor ? -r : -7.407;
  const oil = floor === 3 ? m.walnut : m.shale;
  const stone = floor === 3 ? m.oak : m.shell;
  slab(stone, [[-r, end], [r, end], [r, r], [-r, r]], y - .219, .219,
    floor ? [circle(opening)] : []);
  // A slim metal lip and a second inset line mark the edge of the void.
  band(oil, opening + .021, opening + .17, y + .002, y + .002);
  for (const radius of [opening + .024, opening + .176]) {
    band(m.gold, radius, radius + .012, y + .004, y + .004);
  }
  if (floor) {
    band(m.gold, opening - .003, opening - .003, y - .199, y - .178, 3, 29);
    band(m.smoke, opening - .002, opening - .002, y - .161, y - .036, 3, 29);
  } else {
    k.disc(m.shale, 0, y + .002, 0, 1.215, .006, 1.215, 1, 48);
    // Marble disc under the central light. No rails through the foot of
    // the first step or across the route from the three entrance arches.
    for (const radius of [.256, .721, .789, 1.157]) {
      band(m.gold, radius, radius + .019, y + .008, y + .008);
    }
    for (let i = 0; i < 16; ++i) {
      const a = pi / 8 * i, x = Math.cos(a), z = Math.sin(a);
      const reach = i % 2 === 0 ? .721 : .489;
      for (const s of signs) rod(m.bronze, [.29 * x - s * .049 * z, y + .008, .29 * z + s * .049 * x],
        [reach * x, y + .008, reach * z], .012, .006, false);
    }
  }
  for (const s of signs) {
    solid(oil, s * 3.715, y + .001, (r + end) / 2, .134, .003, r - end);
    solid(m.gold, s * 3.628, y + .002, (r + end) / 2, .014, .003, r - end);
  }
  for (const v of [end + .453, r - .453]) {
    solid(oil, 0, y + .001, v, 7.284, .003, .134);
    solid(m.gold, 0, y + .002, v - Math.sign(v) * .087, 7.228, .003, .014);
  }
  if (!floor) {
    // Return of the second-storey ceiling above the vestibule.
    solid(m.plaster, 0, floors[1] - .13, -5.772, half, .167, 3.271, 0, [11, 1, 5]);
    solid(m.shale, 0, y + .006, -6.24, 6.48, .013, 1.187);
    for (let i = -7; i <= 7; ++i) solid(m.bronze, 0, y + .013, -6.24 + .069 * i, 6.398, .006, .027);
  }
}

function wallLamp(k: Stair, x: number, y: number, z: number, side: number) {
  const { m, solid, disc } = k;
  solid(m.smoke, x, y, z, .045, .742, .178);
  for (const s of signs) {
    solid(m.gold, x - .054 * side, y + .262 * s, z, .124, .028, .051);
    disc(m.gold, x - .101 * side, y + .267 * s, z, .074, .063, .074, 1, 10);
  }
  disc(m.glow, x - .101 * side, y, z, .061, .486, .061, 1, 12);
  for (const s of signs) solid(m.bronze, x - .124 * side, y, z + .065 * s, .031, .508, .012);
}

function landingNumeral(k: Stair, font: Font, n: number, x: number, y: number, z: number, side: number) {
  // Raised numerals, readable from inside the gallery on either wall.
  const label = String(n + 1);
  if (!font.data.glyphs[label]) throw new Error('Bund 6 stair number is missing');
  const shape = font.generateShapes(label, 1);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .035, bevelEnabled: false, curveSegments: 3 });
  geo.computeBoundingBox();
  const scale = .204 / geo.boundingBox!.getSize(new THREE.Vector3()).y;
  geo.center().scale(scale, scale, .21).rotateY(-side * pi / 2);
  k.solid(k.m.smoke, x, y, z, .053, .48, .326);
  k.solid(k.m.bronze, x - side * .03, y, z, .013, .404, .256);
  k.add(k.m.gold, geo, x - side * .044, y, z);
}

function landingDoor(k: Stair, y: number, side: number) {
  const { m, solid, rod } = k;
  const x = side * (corner - .049);
  solid(m.smoke, x, y + 1.28, 0, .122, 2.56, 2.213);
  for (const s of signs) {
    const z = s * .497;
    solid(m.wenge, x - .064 * side, y + 1.225, z, .035, 2.45, .987);
    for (const [v, height] of [[.431, .575], [1.62, 1.502]]) {
      solid(m.walnut, x - .087 * side, y + v, z, .024, height, .813);
      for (const edge of signs) solid(m.bronze, x - .103 * side, y + v,
        z + .398 * edge, .015, height, .017);
    }
    solid(m.gold, x - .061 * side, y + 1.226, 1.02 * s, .02, 2.454, .027);
    rod(m.gold, [x - .158 * side, y + .875, s * .127], [x - .158 * side, y + 1.405, s * .127], .027);
    for (const v of [.95, 1.33]) solid(m.bronze, x - .119 * side, y + v, s * .127, .092, .018, .021);
  }
  solid(m.gold, x - .07 * side, y + 2.466, 0, .02, .021, 2.071);
  solid(m.glow, x - .084 * side, y + 2.55, 0, .02, .015, 1.752);
}

function galleryWalls(k: Stair, font: Font, level: number) {
  const { m, solid, section } = k;
  const y = floors[level], r = corner, end = level ? -r : -7.407;
  const span = r - end, top = level === 3;
  const knee = top ? 2.238 : floors[level + 1] - y - .207;
  const height = ceiling - y, ridge = 2.152;
  for (const side of signs) {
    const x = side * r;
    if (!level) {
      solid(m.plaster, x, y + knee / 2, (r + end) / 2, .127, knee, span, 0, [1, 7, 13]);
    } else if (!top) {
      // Paired joinery closes the two intermediate landings. Keep the
      // opening in the wall true to the inner edges of its timber frame.
      section(m.plaster, x, .127, [
        [-r, y], [-r, y + knee], [r, y + knee], [r, y],
        [.967, y], [.967, y + 2.438], [-.967, y + 2.438], [-.967, y],
      ]);
    } else {
      const outline: [number, number][] = [
        [-r, y], [-r, y + knee], [-ridge, ceiling], [ridge, ceiling], [r, y + knee], [r, y],
      ];
      if (side > 0) outline.push([1.259, y], [1.259, y + 2.712], [-1.259, y + 2.712], [-1.259, y]);
      section(m.plaster, x, .127, outline);
    }
    if (!top || side < 0) landingDoor(k, y, side);
    landingNumeral(k, font, level, x - side * .093, y + 1.543, -1.623, side);
    for (const s of signs) {
      const w = r - 1.282;
      const z = s * (r - w / 2);
      solid(m.wenge, x - side * .072, y + .425, z, .043, .85, w);
      solid(m.gold, x - side * .091, y + .857, z, .065, .019, w);
      solid(m.shale, x - side * .093, y + .076, z, .067, .152, w);
      wallLamp(k, x - side * .09, y + 1.709, 2.833 * s, side);
      for (const u of [2.3, 3.344]) {
        solid(m.bronze, x - side * .092, y + knee / 2, u * s, .071, knee, .031);
      }
    }
    const z = side * r;
    if (level || side > 0) {
      solid(m.plaster, 0, y + knee / 2, z, 2 * r, knee, .127, 0, [14, 7, 1]);
      solid(m.wenge, 0, y + .417, z - side * .081, 2 * r, .834, .044);
      solid(m.bronze, 0, y + .851, z - side * .109, 2 * r, .045, .051);
      for (let j = -2; j <= 2; ++j) {
        const x = 1.436 * j, h = knee - 1.284;
        solid(m.walnut, x, y + .974 + h / 2, z - side * .078, 1.232, h, .048);
        solid(m.shale, x, y + .974 + h / 2, z - side * .114, 1.13, h - .111, .03);
        for (const u of signs) solid(m.gold, x + u * .489, y + .974 + h / 2,
          z - side * .133, .017, h - .144, .011);
      }
      solid(m.smoke, 0, y + knee - .099, z - side * .127, 2 * r, .151, .187);
      solid(m.glow, 0, y + knee - .181, z - side * .195, 2 * r - .204, .015, .014);
    }
    if (!top) continue;
    const depth = r - ridge, rise = height - knee;
    solid(m.plaster, 0, y + (height + knee) / 2, side * (r + ridge) / 2,
      2 * r + .03, .097, Math.hypot(depth, rise) + .075, side * Math.atan2(rise, depth), [12, 1, 5]);
    for (const x of [-3.697, -1.918, 1.918, 3.697]) {
      k.rod(m.wenge, [x, y + knee - .068, side * (r - .053)],
        [x, ceiling - .041, side * (ridge - .046)], .126, .145, false);
    }
    solid(m.wenge, 0, ceiling - .041, side * ridge, 2 * r, .126, .131);
    if (side === 1) solid(m.plaster, 0, ceiling + .043, 0, 2 * r, .086, 2 * ridge + .05, 0, [12, 1, 7]);
  }
}

function vestibule(k: Stair) {
  const { m, solid, rod, add, disc } = k;
  const y = floors[0], xPitch = 32.17732120609166 * .0715;
  // Only the inside finish of the three existing entrances. The original
  // doors, glass, exterior mouldings, threshold and lights remain in place.
  const z = .707 - 8.1;
  const spring = (4.45 - 32.17732120609166 * .027) * .94;
  const top = floors[1] - .217;
  solid(m.shell, 0, (y + top) / 2, z - .014, 2 * corner, top - y, .054, 0, [12, 7, 1]);
  for (const j of [-1, 0, 1]) {
    const x = xPitch * j;
    const fan = new THREE.Shape();
    fan.absellipse(0, 0, .821, .772, pi, 0, true, 0).closePath();
    add(m.frost, new THREE.ShapeGeometry(fan, 16), x, spring, z + .037);
    const arc = (r: number, t: number, d: number): [number, number, number] =>
      [x + r * Math.cos(pi * t), spring + .94 * r * Math.sin(pi * t), z + d];
    for (const [r, width] of [[.841, .046], [.781, .013]]) {
      k.tube(r > .82 ? m.wenge : m.gold, Array.from({ length: 17 }, (_, i) => arc(r, i / 16, .074)), width, 20);
    }
    for (let i = 1; i <= 3; ++i) rod(m.bronze, [x, spring, z + .074], arc(.806, i / 4, .074), .027);
    solid(m.wenge, x, (y + spring) / 2, z + .036, 1.764, spring - y, .041);
    for (const side of signs) {
      const u = x + .407 * side;
      solid(m.walnut, u, y + 1.319, z + .061, .746, 2.591, .024);
      solid(m.frost, u, y + 1.483, z + .079, .634, 1.955, .021);
      for (let i = 0; i <= 4; ++i) solid(m.bronze, u, y + .5 + i * .491,
        z + .107, .646, .023, .041);
      solid(m.bronze, u, y + 1.484, z + .098, .031, 1.969, .036);
      solid(m.wenge, x + .846 * side, (y + spring) / 2, z + .086, .086, spring - y, .136);
      solid(m.gold, x + .165 * side, y + 1.28, z + .215, .03, .562, .03);
      for (const v of [1.041, 1.522]) solid(m.gold, x + .165 * side, y + v, z + .165, .038, .036, .121);
    }
    solid(m.frost, x, spring - .168, z + .064, 1.564, .241, .023);
    for (const height of [spring, spring - .327]) solid(m.wenge, x, height, z + .078, 1.744, .079, .104);
    for (let p = -2; p <= 2; ++p) solid(m.bronze, x + p * .263, spring - .164, z + .095, .024, .27, .044);
    disc(m.smoke, x, top - .009, -6.027, .168, .04, .168, 1, 16);
    disc(m.glow, x, top - .035, -6.027, .126, .023, .126, 1, 16);
  }
  for (const side of signs) {
    const x = side * (corner - .084);
    solid(m.wenge, x, y + .425, -5.724, .048, .85, 3.235);
    solid(m.gold, x, y + .856, -5.724, .082, .019, 3.235);
    wallLamp(k, x, y + 1.897, -5.809, side);
  }
}

function restaurantPassage(k: Stair, font: Font) {
  const { m, solid, disc } = k;
  const y = floors[3], a = corner - .035, b = 8.0265;
  const x = (a + b) / 2, w = b - a, depth = 1.372;
  solid(m.oak, x + .0175, y - .056, 0, w - .035, .112, 2 * depth, 0, [8, 1, 6]);
  solid(m.plaster, x, y + 2.933, 0, w + .029, .116, 2 * depth, 0, [8, 1, 6]);
  for (const s of signs) {
    const z = s * depth;
    solid(m.plaster, x, y + 1.438, z, w + .025, 2.88, .1, 0, [9, 7, 1]);
    solid(m.wenge, x, y + .419, z - .068 * s, w + .025, .838, .049);
    solid(m.gold, x, y + .839, z - .081 * s, w + .025, .033, .051);
    solid(m.wenge, x, y + 2.791, z - .096 * s, w, .167, .123);
    solid(m.glow, x, y + 2.706, z - .138 * s, w - .146, .018, .018);
    solid(m.wenge, corner - .065, y + 1.368, 1.267 * s, .237, 2.73, .092);
    solid(m.gold, corner - .193, y + 1.368, 1.257 * s, .025, 2.73, .028);
    solid(m.wenge, b - .005, y + 1.239, .948 * s, .184, 2.478, .047);
  }
  solid(m.wenge, corner - .063, y + 2.706, 0, .239, .074, 2.621);
  solid(m.wenge, b - .005, y + 2.473, 0, .184, .056, 1.931);
  // The existing attic is behind the first phase's 4B door.
  if (font.data.glyphs.B) {
    const shape = font.generateShapes('B', 1);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: .045, bevelEnabled: false, curveSegments: 3 });
    geo.center().scale(.167, .167, .18).rotateY(-pi / 2);
    solid(m.smoke, b - .023, y + 1.54, 1.136, .055, .324, .198);
    k.add(m.gold, geo, b - .058, y + 1.54, 1.136);
  }
  for (const u of [4.912, 6.658]) {
    disc(m.smoke, u, y + 2.864, 0, .116, .031, .116, 1, 12);
    disc(m.glow, u, y + 2.843, 0, .086, .019, .086, 1, 12);
  }
  atticDoors(k);
}

export function galleries(k: Stair, font: Font) {
  for (let i = 0; i < floors.length; ++i) {
    deck(k, i);
    galleryWalls(k, font, i);
  }
  vestibule(k);
  restaurantPassage(k, font);
}
