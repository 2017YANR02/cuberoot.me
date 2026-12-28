import type { Mesh } from 'three';
import { block, length, localFace } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// West side of Zhoushan Road, between Changyang Road and Huoshan Park.
// https://www.shhk.gov.cn/zjhk/001003/001003002/20140619/39ee6fb3-b238-4ef0-ab12-b962be02efb3.html
// https://4travel.jp/travelogue/11269005
// The survey has one long residential footprint and only a fallback height.
// Estimate fifteen paired bays and the attic pitch from the three-storey
// street photographs. The yard elevation and party stacks are inferred.
export const bankC03: ShanghaiSite = {
  key: 'bankC03', ways: [449072574],
  build(lots, material) {
    const { g, outline, finish, group } = block('Zhoushan Road west terrace', [601, -305], lots, material);
    const [north, south, streetSouth, , streetNorth] = outline(449072574);
    const axis = Math.atan2(south[1] - north[1], south[0] - north[0]);
    const survey = localFace(north[0], north[1], axis);
    const run = length(north, south), depth = (length(north, streetNorth) + length(south, streetSouth)) / 2;
    const ground = -1.002 - g.group.position.y;
    const width = run - 2.24, back = depth - .12, pairs = 15, pitch = width / pairs;
    const storeys = [.29, 3.92, 7.27, 10.62], eaves = storeys[3];
    const grey = new Members(g, exteriorFinish(finish('grey fired brick', 0x7d7b77, .01, .84, .055), 'brick'));
    const red = new Members(g, exteriorFinish(finish('red brick dressings', 0xa44732, .012, .78, .085), 'brick'));
    const tile = new Members(g, exteriorFinish(finish('clay roof', 0x884333, .03, .67, .049), 'tile'));
    const stone = new Members(g, finish('limestone', 0xcbbc9e, .025, .66, .123));
    const iron = new Members(g, finish('ironwork', 0x303736, .37, .37, .03));
    const oak = new Members(g, finish('varnished joinery', 0x583328, .06, .48, .062));
    const sash = new Members(g, finish('painted frames', 0xe2d7be, .025, .55, .125));
    const window = new Members(g, curtain(finish('residential glass', 0x516d78, .32, .215, .003), 'apartment'));
    const amber = new Members(g, finish('warm fanlights', 0xffc87f, .04, .37, .83));
    function box(m: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
      g.box([w, h, d], [x, y, z], m.material);
    }
    // Positive local Z goes into the house. The exterior of the street wall
    // faces -Z. All the arch soffits run back to real recessed glazing.
    function front(m: Members, x0: number, x1: number, lo: number, hi: number, z: number) {
      m.quad([x0, lo, z], [x0, hi, z], [x1, hi, z], [x1, lo, z]);
    }
    function terraceStep(x: number, w: number, z: number) {
      const riser = (storeys[0] - ground) / 4;
      const l = x - w / 2, r = x + w / 2;
      for (let i = 0; i < 4; i++) {
        const low = ground + riser * i, top = low + riser, face = z - (4 - i) * .279;
        front(stone, l, r, low, top, face);
        const next = i === 3 ? z : face + .279;
        stone.quad([l, top, face], [l, top, next], [r, top, next], [r, top, face]);
        stone.quad([l, ground, face], [l, ground, next], [l, top, next], [l, top, face]);
        stone.quad([r, ground, next], [r, ground, face], [r, top, face], [r, top, next]);
      }
    }
    function opening(index: number, floor: number, z: number, door: boolean) {
      const unit = pitch / 2, x = (index + .5) * unit;
      const lo = storeys[floor], hi = storeys[floor + 1];
      const r = door ? .912 : floor === 0 ? 1.064 : .923;
      const rise = door ? .84 : floor === 1 ? .702 : .573;
      const sill = lo + (door ? 0 : floor ? .665 : .762);
      const spring = hi - rise - .396, pane = z + .235, rim = r + .218;
      const left = x - r, right = x + r;
      for (const hand of [-1, 1]) {
        const mid = x + hand * (unit / 2 + rim) / 2, half = (unit / 2 - rim) / 2;
        front(grey, mid - half, mid + half, lo, hi, z);
        const u = x + hand * r;
        const a = Math.min(u, u + hand * .218), b = Math.max(u, u + hand * .218);
        if (floor === 2) front(red, a, b, lo, spring, z);
        else {
          front(red, a, b, lo, spring - .118, z);
          front(stone, a, b, spring - .118, spring, z);
        }
        const first = hand < 0 ? z : pane, last = hand < 0 ? pane : z;
        red.quad([u, sill, first], [u, spring, first], [u, spring, last], [u, sill, last]);
      }
      const bay = index * 2, level = floor + .083;
      if (door) {
        terraceStep(x, 2.211, z);
        stone.quad([left, lo, z], [left, lo, pane], [right, lo, pane], [right, lo, z]);
        front(oak, left, right, lo, spring, pane);
        for (const hand of [-1, 1]) {
          const u = x + hand * r / 2;
          box(iron, u, lo + .436, pane - .004, .634, .579, .024);
          front(index % 3 ? window : amber, u - .287, u + .287, lo + .854, spring - .146, pane - .016);
          oak.strut([u, lo + .834, pane - .014], [u, spring - .111, pane - .014], .042);
          box(stone, x + hand * .104, lo + 1.021, pane - .058, .043, .331, .124);
        }
        oak.strut([x, lo, pane - .023], [x, spring, pane - .023], .083);
      } else {
        front(grey, left, right, lo, sill, z);
        window.quad([left, sill, pane], [left, spring, pane], [right, spring, pane], [right, sill, pane],
          bay + .02, level, bay + 1.98, floor + .725);
        box(stone, x, sill - .057, z + .043, 2 * rim + .134, .142, .426);
        sash.strut([x, sill, pane - .012], [x, spring, pane - .012], .065);
        front(sash, left, right, sill + .613, sill + .662, pane - .029);
      }
      const frame = door ? oak : sash;
      frame.strut([left, spring, pane - .01], [right, spring, pane - .01], .086);
      // A central pale keystone and a contrasting brick arch surround the
      // fanlight. Share the polygon between the soffit and its curved pane.
      function arc(i: number, extra: number, d: number): Vec3 {
        const theta = i * Math.PI / 7;
        return [x - (r + extra) * Math.cos(theta), spring + (rise + extra) * Math.sin(theta), d];
      }
      for (let i = 0; i < 7; i++) {
        const a = arc(i, 0, z), b = arc(i + 1, 0, z);
        const c = arc(i, .218, z), d = arc(i + 1, .218, z);
        const l = arc(i, 0, pane), h = arc(i + 1, 0, pane);
        grey.quad(c, [c[0], hi, z], [d[0], hi, z], d);
        (i === 3 ? stone : red).quad(a, c, d, b);
        red.quad(a, b, h, l);
        (door ? amber : window).triangle([x, spring, pane], l, h,
          bay + 1, floor + .725, bay + 1 + (l[0] - x) * .98 / r, floor + .725 + .245 * (l[1] - spring) / rise,
          bay + 1 + (h[0] - x) * .98 / r, floor + .725 + .245 * (h[1] - spring) / rise);
      }
      if (door) for (const i of [2, 3, 4, 5]) {
        oak.strut([x + .058 * (i - 3.5), spring + .016, pane - .021], arc(i, .007, pane - .021), .033);
      }
    }

    function balcony(x: number, z: number) {
      const deck = storeys[1] + .615, rail = deck + .856, out = z - .746;
      box(stone, x, deck - .068, z - .36, 2.724, .136, .856);
      iron.strut([x - 1.228, rail, out], [x + 1.228, rail, out], .059);
      for (let j = -5; j <= 5; j++) {
        const u = x + .241 * j;
        iron.strut([u, deck - .014, out], [u, rail, out], j % 5 ? .026 : .044);
      }
      for (const s of [-1, 1]) {
        const u = x + 1.205 * s;
        iron.strut([u, rail, out], [u, rail, z + .021], .053);
        for (const d of [.245, .506]) iron.strut([u, deck - .014, z - d], [u, rail, z - d], .03);
      }
    }

    // A raised stone plinth, recessed street bays and party-wall returns.
    box(grey, width / 2, (eaves + .274) / 2, (back + .36) / 2, width, eaves - .274, back - .36);
    box(stone, width / 2, (ground + .285) / 2, (back - .034) / 2, width + .012, .285 - ground, back + .122);
    for (const [i, y] of storeys.entries()) {
      if (!i) continue;
      box(red, width / 2, y - .04, .019, width + .018, .196, .836);
      box(stone, width / 2, y + .051, -.39, width + .039, i === 3 ? .145 : .065, .156);
    }
    for (let i = 0; i < pairs; i++) {
      const x = i * pitch, projected = i % 2 === 0, z = projected ? -.308 : 0;
      if (projected) {
        for (const u of [x, x + pitch]) {
          const start = u === x ? .36 : z, end = u === x ? z : .36;
          red.quad([u, .284, start], [u, eaves, start], [u, eaves, end], [u, .284, end]);
        }
        front(red, x, x + pitch, ground, .284, -.352);
        for (const u of [x, x + pitch]) {
          const a = u === x ? -.064 : -.352, b = u === x ? -.352 : -.064;
          red.quad([u, ground, a], [u, .284, a], [u, .284, b], [u, ground, b]);
        }
      }
      // Stop the cap at each door so that no string course cuts across
      // the top step or the threshold inside the deep reveal.
      const portal = x + (projected ? .25 : .75) * pitch;
      for (const [l, r] of [[x + .012, portal - .911], [portal + .911, x + pitch - .012]]) {
        box(red, (l + r) / 2, .232, z + .156, r - l, .155, .545);
      }
      for (const half of [0, 1]) {
        const entry = half === i % 2;
        for (let f = 0; f < 3; f++) opening(i * 2 + half, f, z, !f && entry);
        const u = x + (half + .5) * pitch / 2;
        if (!entry) box(iron, u, ground + .246, z - .063, .696, .229, .08);
        if (entry && !projected) balcony(u, z);
      }
    }
    // Wall-mounted condensers visible in the street photographs. Vary the
    // installation level, keeping each grille on a solid pier between arches.
    for (const [bay, level] of [[0, 1], [1, 2], [4, 1], [5, 2], [8, 2], [8, 1], [10, 1], [13, 2]]) {
      const x = (bay + .5) * pitch, z = bay % 2 ? 0 : -.308, y = storeys[level] + .961;
      box(sash, x, y, z - .139, .819, .561, .331);
      box(iron, x - .096, y, z - .31, .527, .411, .036);
      for (let j = -2; j <= 2; j++) {
        const t = y + j * .079;
        sash.quad([x - .35, t, z - .345], [x - .35, t + .032, z - .322],
          [x + .159, t + .032, z - .322], [x + .159, t, z - .345]);
      }
    }
    // Clay cross-gables meet the main roof on two valleys. The point where
    // each pair of valleys closes is on the main roof plane, not above it.
    const ridge = back / 2, peak = 13.976, edge = -.494, rear = back - edge;
    for (let i = 0; i < pairs; i++) {
      const a = pitch * i, b = a + pitch, x = (a + b) / 2;
      const left: Vec3 = [a, eaves, edge], right: Vec3 = [b, eaves, edge];
      const l: Vec3 = [a, peak, ridge], r: Vec3 = [b, peak, ridge];
      if (i % 2) tile.quad(left, l, r, right);
      else {
        const rise = (i === 0 || i === pairs - 1) ? 2.976 : 2.425;
        const apex: Vec3 = [x, eaves + rise, edge];
        const valley: Vec3 = [x, apex[1], edge + rise * (ridge - edge) / (peak - eaves)];
        const top: Vec3 = [x, peak, ridge];
        tile.quad(left, l, top, valley);
        tile.quad(valley, top, r, right);
        tile.triangle(left, valley, apex);
        tile.triangle(apex, valley, right);
        red.triangle([a, eaves, -.311], [x, apex[1], -.311], [b, eaves, -.311]);
        // Miter the projecting verge at the peak. Its top meets the
        // cross-gable tiles and its soffit runs back to the brickwork.
        for (const [start, end] of [[left, apex], [apex, right]]) {
          const [u, y] = start, [v, h] = end;
          stone.quad([u, y - .18, edge], start, end, [v, h - .18, edge]);
          stone.quad([u, y - .18, edge], [v, h - .18, edge], [v, h - .18, -.305], [u, y - .18, -.305]);
        }
        const h = eaves + rise * .393;
        // Paired louvres in the front attic, behind the rake stones.
        for (const dx of [-.325, .325]) {
          box(stone, x + dx, h, -.346, .534, .869, .1);
          box(iron, x + dx, h, -.39, .376, .712, .049);
          for (const dy of [-.174, 0, .174]) {
            const u = x + dx - .181, v = x + dx + .181;
            grey.quad([u, h + dy, -.449], [u, h + dy + .063, -.409],
              [v, h + dy + .063, -.409], [v, h + dy, -.449]);
          }
        }
      }
      tile.quad(l, [a, eaves, rear], [b, eaves, rear], r);
      if (i % 2) {
        // Brick party stacks cross both slopes at the central ridge.
        box(red, x, peak + .374, ridge, .974, 1.477, .727);
        box(stone, x, peak + 1.1, ridge, 1.126, .148, .887);
        for (const dx of [-.216, .216]) box(tile, x + dx, peak + 1.307, ridge, .278, .324, .313);
      }
    }
    tile.strut([0, peak, ridge], [width, peak, ridge], .213, 6);
    box(red, width / 2, eaves - .019, back + .143, width + .042, .23, .497);
    for (const x of [0, width]) {
      const a: Vec3 = [x, eaves, edge], b: Vec3 = [x, eaves, rear], top: Vec3 = [x, peak, ridge];
      grey.triangle(x ? b : a, x ? a : b, top);
      stone.strut(a, top, .169);
      stone.strut(b, top, .173);
    }

    // Less ornament on the back and end walls. Window coordinates span
    // distinct apartment cells, so the night blinds vary along the lane.
    function yard(x: number, z: number, turn: number, span: number, n: number, seed: number) {
      const face = localFace(x, z, turn);
      for (let floor = 0; floor < 3; floor++) {
        const y = storeys[floor], h = storeys[floor + 1];
        const end = turn === 0 ? .117 : .004;
        red.strut(face(end, h - .159, .025), face(span - end, h - .159, .025), .196, 4, .143);
        for (let i = 0; i < n; i++) {
          const centre = (i + .5) * span / n, u = centre - .751, v = centre + .751;
          const lo = y + .851, hi = h - .578, s = seed + i * 2;
          window.quad(face(v, lo, .022), face(v, hi, .022), face(u, hi, .022), face(u, lo, .022),
            s + 1.98, floor + .125, s + .02, floor + .939);
          stone.strut(face(u - .121, lo, .042), face(v + .121, lo, .042), .211, 4, .121);
          sash.quad(face(centre + .034, lo, .032), face(centre + .034, hi, .032),
            face(centre - .034, hi, .032), face(centre - .034, lo, .032));
          sash.quad(face(v, hi - .467, .019), face(v, hi - .414, .046),
            face(u, hi - .414, .046), face(u, hi - .467, .019));
        }
      }
    }
    yard(0, back, 0, width, pairs * 2, 117);
    yard(0, .36, Math.PI / 2, back - .36, 5, 203);
    yard(width, back, -Math.PI / 2, back - .36, 5, 226);
    for (const m of [grey, red, tile, stone, iron, oak, sash, window, amber]) m.flush();
    const result = group();
    // Retain the OSM yard line and taper the Changyang Road end. The
    // raw NW corner overlaps the mapped 11 m road by roughly 1.4 metres.
    for (const mesh of result.children as Mesh[]) {
      const geo = mesh.geometry, p = geo.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i), x = p.getX(i), taper = 1.52 * (z / back) * (1 - x / width);
        p.setXYZ(i, ...survey(2.1 + x - taper, p.getY(i), z - depth + .057));
      }
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
    return result;
  },
};
