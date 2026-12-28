import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { charteredHallFinish, type HallSurface } from './space-bund-chartered-hall-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { localFace, type Point, type block } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import hotels from './space-shanghai-north-hotels.json';
import type { Vec3 } from './space-state';

export const hotel = hotels.kempinski;
export const ground = hotel.parts.find(p => p.id === 'kh-base-1')!;
export const floorY = .23;
export const pi = Math.PI;
export const pair = [-1, 1] as const;
export type Finish = THREE.Material;

// In the published plan (Architecture Design Data Set 5, p. 121) the
// street is on the left. Set zero on the middle revolving door, positive
// X towards the meeting entrance, negative Z into the hotel. Keep the
// entire group in the original podium coordinate system, including Y.
const [a, b] = ground.base.slice(7, 9);
const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
const origin = hotel.parts.find(p => p.id === 'kh-lobby-door-2')!.base;
const [ox, oz] = origin.reduce(([u, v], [x, z]) =>
  [u + x / origin.length, v + z / origin.length], [0, 0]);
const base = localFace(ox, oz, angle);
const c = Math.cos(angle), s = Math.sin(angle);
export const axes = (x: number, z: number): Point =>
  [(x - ox) * c + (z - oz) * s, (z - oz) * c - (x - ox) * s];

export function lobbyKit(site: ReturnType<typeof block>) {
  const { finish, g } = site;
  const coat = (name: string, role: Parameters<typeof regentFinish>[1], color: number,
    light = .43, rough = .55, metal = .03) => regentFinish(finish(name, color, metal, rough, light), role);
  const hard = (name: string, role: HallSurface, color: number, rough = .28, metal = .09) =>
    charteredHallFinish(finish(name, color, metal, rough, .056), role);
  const m = {
    pane: regentGlass(finish('clear street glazing', 0xa5c7ce, .15, .12, .001)),
    stone: hard('cafe au lait marble', 'marble', 0x96877b, .18),
    cream: hard('pale marble inlay', 'marble', 0xf3ead7),
    dark: coat('black marble', 'calacatta', 0x372e2c, .38, .22, .2),
    milk: coat('plaster', 'solid', 0xfff3df, .52, .79),
    wood: hard('macassar veneer', 'wood', 0x4a322a, .23, .19),
    lacquer: hard('ebony lacquer', 'enamel', 0x231918, .18, .26),
    weave: hard('gilt mosaic', 'smalti', 0x624a30, .29, .37),
    gold: hard('brushed champagne', 'metal', 0xc89e62, .26, .54),
    bronze: hard('relief bronze', 'metal', 0x674b38, .32, .49),
    trim: coat('door mullions', 'metal', 0xb79b84, .38, .33, .46),
    veil: coat('fluted pearl', 'frost', 0xc4d7de, .69, .25, .18),
    opal: hard('opal column light', 'shade', 0xc5dbee, .33),
    silk: hard('champagne diffuser', 'shade', 0xefd6b6, .34),
    crystal: coat('cut drops', 'crystal', 0xe6c598, .34, .19, .47),
    light: coat('silk pendants', 'shade', 0xffdaa4, .58, .28),
    beam: coat('downlights', 'wick', 0xffefca, .82, .24),
    red: hard('scarlet glass', 'ruby', 0xd81a18, .23, .38),
    honey: coat('amber glass', 'solid', 0xf5a60f, .72, .18, .33),
    leaf: coat('foliage', 'solid', 0x486333, .38),
    bloom: coat('ranunculus', 'peony', 0xca143d, .56),
    orchid: coat('orchids', 'peony', 0xaf2378, .55),
    ecru: coat('upholstery', 'cloth', 0xead8bf, .51, .87),
    taupe: coat('oatmeal weave', 'linen', 0xa59280, .47, .88),
    indigo: coat('indigo velvet', 'velvet', 0x304464, .49, .88),
    straw: coat('saffron wool', 'cloth', 0xe2ac4a, .54, .87),
    azure: coat('steel blue wool', 'cloth', 0x60779a, .49, .89),
    mist: coat('pearl wool', 'cloth', 0xbcb5ab, .47, .93),
  };
  const strokes = new Map<Finish, Members>();
  function batch(mat: Finish) {
    let item = strokes.get(mat);
    if (!item) { item = new Members(g, mat); strokes.set(mat, item); }
    return item;
  }

  const contacts: Vec3[] = [], sources: Vec3[] = [];
  function frame(x = 0, z = 0, turn = 0, y = 0) {
    const [X, Y, Z] = base(x, floorY + y, z);
    const face = localFace(X, Z, angle + turn);
    const p = (u: number, v: number, w = 0) => face(u, Y + v, w);
    function at(u: number, w: number, yaw = 0, h = 0) {
      const [a,, b] = p(u, 0, w), [tx, tz] = axes(a, b);
      return frame(tx, tz, turn + yaw, y + h);
    }
    const contact = (r: number) => contacts.push([X, r, Z]);
    const lamp = (u: number, v: number, w: number) => sources.push(p(u, v, w));
    const add = (mat: Finish, shape: THREE.BufferGeometry, u = 0, v = 0, w = 0) =>
      g.add(shape.rotateY(-angle - turn), mat, p(u, v, w));
    function box(mat: Finish, u: number, v: number, w: number,
      width: number, height: number, depth: number, bevel = 0, tilt = 0, roll = 0) {
      const geo = bevel ? new RoundedBoxGeometry(width, height, depth, 1, bevel) :
        new THREE.BoxGeometry(width, height, depth);
      if (tilt) geo.rotateX(tilt);
      if (roll) geo.rotateZ(roll);
      add(mat, geo, u, v, w);
    }
    function disc(mat: Finish, u: number, v: number, w: number, r: number, h: number,
      top = r, count = 12, aspect = 1) {
      add(mat, new THREE.CylinderGeometry(top, r, h, count).scale(1, 1, aspect), u, v, w);
    }
    function lathe(mat: Finish, u: number, w: number, profile: Point[],
      count = 16, ratio = 1, start = 0, arc = 2 * pi) {
      const outline = profile.map(([r, h]) => new THREE.Vector2(r, h));
      add(mat, new THREE.LatheGeometry(outline, count, start, arc).scale(1, 1, ratio), u, 0, w);
      // Upholstered backs and curved settees also expose the two ends
      // of the section. Close their actual silhouette, including concavities.
      if (arc < 2 * pi && outline.length > 2) {
        const faces = THREE.ShapeUtils.triangulateShape(outline, []);
        for (const a of [start, start + arc]) {
          const edge = profile.map(([r, h]) => p(u + r * Math.sin(a), h, w + ratio * r * Math.cos(a)));
          for (const [i, j, l] of faces) {
            if (a === start) batch(mat).triangle(edge[i], edge[j], edge[l]);
            else batch(mat).triangle(edge[i], edge[l], edge[j]);
          }
        }
      }
    }
    function rod(mat: Finish, a: Vec3, b: Vec3, width: number, depth = width, sides = 4) {
      batch(mat).strut(p(...a), p(...b), width, sides, depth);
    }
    function stroke(mat: Finish, pts: Vec3[], width: number, depth = width, sides = 4) {
      batch(mat).chain(pts.map(q => p(...q)), width, sides, false, depth);
    }
    function quad(mat: Finish, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      batch(mat).quad(p(...a), p(...b), p(...c), p(...d));
    }
    function pad(mat: Finish, left: number, right: number, back: number, front: number, h: number) {
      quad(mat, [left, h, front], [right, h, front], [right, h, back], [left, h, back]);
    }
    function ball(mat: Finish, u: number, v: number, w: number, rx: number, ry: number, rz: number,
      n = 7, tilt = 0, roll = 0) {
      add(mat, new THREE.SphereGeometry(1, n, Math.max(4, Math.floor(n * .6)))
        .scale(rx, ry, rz).rotateX(tilt).rotateZ(roll), u, v, w);
    }
    return { p, at, add, box, disc, lathe, rod, stroke, quad, pad, ball, contact, lamp };
  }

  // Store contact and local diffuse return in the channels already read by
  // the room shaders. The glow stays with a column, lamp or counter as
  // visitors turn around. No per-bulb lights are created in the browser.
  function done() {
    for (const b of strokes.values()) b.flush();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, Finish>[]) {
      if (mesh.material === m.pane) continue;
      const { position, normal, uv } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), z = position.getZ(i), y = position.getY(i);
        const ny = normal.getY(i), h = y - floorY;
        const [u, v] = axes(x, z);
        let ao = .944 - .22 * Math.max(0, -ny) - .255 * Math.max(0, 1 - Math.abs(h) * 2.8) * (1 - Math.abs(ny));
        let light = .068 + .221 * Math.max(0, -ny) + .12 * Math.max(0, 1 + v / 9);
        if (h < .05 && ny > .9) {
          let shade = 0;
          for (const [a, r, b] of contacts) {
            if (Math.abs(x - a) > r + 1.5 || Math.abs(z - b) > r + 1.5) continue;
            const d = Math.max(0, Math.hypot(x - a, z - b) - r);
            shade = Math.max(shade, 1 / (1 + 9 * d * d));
          }
          ao *= 1 - .748 * shade;
          light *= 1 - .7 * shade;
        }
        if (v < -39 && v > -51 && u < -4) light += .058;
        for (const [a, b, d] of sources) {
          const dx = a - x, dz = d - z;
          if (Math.abs(dx) > 3.8 || Math.abs(dz) > 3.8) continue;
          const dy = b - y, r2 = dx * dx + dz * dz + dy * dy;
          // The crown lights are too high for the tiny accent-light
          // radius. Store their broad pools on upward-facing tiles.
          if (dy > 4.2 && ny > .93 && h < .05) {
            const spread = Math.max(0, 1 - (dx * dx + dz * dz) / 8.37);
            light += .133 * spread * spread * ao;
          }
          if (r2 > 18) continue;
          const facing = dx * normal.getX(i) + dy * ny + dz * normal.getZ(i);
          if (facing > 0) light += .28 * facing * (1 - r2 / 18) / (.39 + r2);
        }
        uv.setXY(i, ao, Math.min(.94, light));
      }
    }
    return group;
  }
  return { g, m, frame, batch, done };
}
export type Lobby = ReturnType<typeof lobbyKit>;
export type Frame = ReturnType<Lobby['frame']>;
