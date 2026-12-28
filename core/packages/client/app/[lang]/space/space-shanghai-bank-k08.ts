import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, offsetPoint, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Lane 309 East Hanyang Road, middle of the three northern apartment slabs.
// OSM 612173026 has two north projections and a 46.97 m garden face,
// between the longer three-core slabs 612173025 and 612173027.
// https://www.openstreetmap.org/way/612173026 (31 levels, 93 m)
// https://www.fang.com/xiaoqu/sh-1210021031/ (front view over the gate)
// https://sh.jiwu.com/loupan/155746.html (oriels, balcony pairs and base)
// The two shallow bows, six tall blue lights and intervening pair of
// dark bays follow the front photograph. Depth and occupancy are estimates.
const way = 612173026;
const floor = (n: number) => n < 3 ? 3.04 * n : 9.12 + (n - 3) * 2.87;
const roof = floor(31);

export const bankK08: ShanghaiSite = {
  key: 'bankK08',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Mingjiang Qixingcheng centre tower', [-839, -56], lots, material);
    const trace = outline(way);
    const width = length(trace[1], trace[2]);
    if (trace.length !== 13 || Math.abs(width - 46.97) > .12)
      throw new Error('Review the two central bays on East Yuhang Road');
    const garden = front(trace[2], trace[1]);
    const centres = [-width / 4, width / 4];
    const radius = .102 * width;
    const render = finish('warm render', 0xe1d7c5, .041, .747, .068);
    const stone = heritageFinish(finish('sandstone courses', 0xbca487, .071, .63, .072), 'granite');
    const white = finish('ivory slab edges', 0xf2ecdd, .074, .51, .117);
    const metal = finish('silver cupolas', 0xb2bcbf, .506, .334, .154);
    const frame = finish('anthracite metalwork', 0x344149, .37, .41, .022);
    const sash = heritageFinish(finish('bay windows', 0x476070, .236, .267, .023), 'window');
    const warm = heritageFinish(finish('lit apartments', 0x748487, .187, .32, .825), 'window');
    const blue = heritageFinish(finish('teal crown lights', 0x348090, .272, .237, .042), 'window');
    const clear = architecturalGlass(finish('balcony guards', 0x93a9ac, .104, .232, .014));
    const opal = finish('entrance soffit lights', 0xffd49c, .132, .34, 1.673);
    type Finish = typeof render;
    const members = new Map<Finish, Members>();
    function batch(m: Finish) {
      let mesh = members.get(m);
      if (!mesh) { mesh = new Members(g, m); members.set(m, mesh); }
      return mesh;
    }
    function box(f: Face, mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number) {
      panel(g, f, [w, h, d], [x, y, z], mat);
    }
    function pane(f: Face, mat: Finish, x: number, w: number, y: number, h: number, z: number) {
      const a = x - w / 2, b = x + w / 2;
      batch(mat).quad(f(b, y, z), f(b, y + h, z), f(a, y + h, z), f(a, y, z), 1, 0, 0, 1);
    }
    // One household controls a balcony and the neighbouring bedroom.
    // The other bedroom can be dark while the living room is occupied.
    function room(level: number, flat: number, bedroom = false) {
      const seed = Math.sin((level + 3) * 173.347 + flat * 54.421 + level * flat * 1.719) * 251.127;
      const n = seed - Math.floor(seed);
      return n < (bedroom ? .164 : .287) || (bedroom && n > .948) ? warm : sash;
    }

    // Set the wall behind each terrace into the measured footprint. The
    // same recess runs down to the sheltered garden doors at ground level.
    const plan: Plan = [trace[0], trace[1]];
    for (const x of centres) {
      // The central pier stands just proud of the outer two. Breaking
      // the long collinear cut also keeps the cap triangulation stable.
      const left = x > 0 ? .038 : 0, right = x < 0 ? .038 : 0;
      for (const [u, z] of [[-radius, left], [-radius, left - .654], [radius, right - .654], [radius, right]])
        plan.push(planPoint(garden, x + u, z));
    }
    plan.push(...trace.slice(2));
    g.extrude({ points: plan }, -.461, roof + .461, render);
    const ring = [plan[plan.length - 1], ...plan, plan[0]];
    const outlineAt = (d: number) => plan.map((_, i) => offsetPoint(ring, i + 1, d));
    function belt(mat: Finish, lo: number, hi: number, reach: number) {
      const ring = (d: number, y: number) => outlineAt(d).map(([x, z]): Vec3 => [x, y, z]);
      let lower = ring(-.043, lo);
      for (const [d, y] of [[reach, lo + .024], [reach, hi - .021], [-.031, hi]]) {
        const upper = ring(d, y);
        for (let i = 0; i < plan.length; i++) {
          const j = (i + 1) % plan.length;
          batch(mat).quad(lower[i], lower[j], upper[j], upper[i]);
        }
        lower = upper;
      }
    }
    belt(stone, -.407, floor(3), .052);
    belt(white, floor(3) - .149, floor(3) + .112, .212);
    belt(stone, floor(9), floor(18), .028);
    belt(white, floor(23) - .137, floor(23) + .135, .21);
    belt(white, roof - .241, roof - .012, .268);
    g.extrude({ points: outlineAt(.082), holes: [outlineAt(-.248)] }, roof - .074, .489, render);
    g.extrude({ points: outlineAt(.174), holes: [outlineAt(-.316)] }, roof + .397, .108, white);

    // Shallow trapezoidal oriels expose two glazed returns. The dark
    // transom is flush between the projecting pale sill and the next bay.
    function oriel(x: number, y: number, mat: Finish) {
      const ring = (h: number, extent: number) => [
        garden(x - 1.101, h, -.042), garden(x - .854, h, extent),
        garden(x + .854, h, extent), garden(x + 1.101, h, -.042),
      ];
      const base = ring(y + .326, .667), sill = ring(y + .512, .638);
      const head = ring(y + 2.544, .568), lip = ring(y + 2.638, .606);
      batch(white).quad(base[3], base[2], base[1], base[0]);
      batch(frame).quad(lip[0], lip[1], lip[2], lip[3]);
      for (let j = 0; j < 3; j++) {
        batch(white).quad(base[j], base[j + 1], sill[j + 1], sill[j]);
        batch(mat).quad(sill[j + 1], head[j + 1], head[j], sill[j], 1, 0, 0, 1);
        batch(frame).quad(head[j], head[j + 1], lip[j + 1], lip[j]);
      }
    }
    function casement(f: Face, x: number, w: number, y: number, h: number, z: number, mat: Finish) {
      pane(f, mat, x, w, y, h, z);
      const a = x - w / 2, b = x + w / 2, bevel = z > .3 ? .272 : .047;
      const lowerL = f(a - bevel, y - .072, -.017), lowerR = f(b + bevel, y - .072, -.017);
      const upperL = f(a - bevel, y + h + .036, -.017), upperR = f(b + bevel, y + h + .036, -.017);
      const jamb = z > .3 ? mat : frame;
      batch(white).quad(lowerL, lowerR, f(b, y, z), f(a, y, z));
      batch(frame).quad(f(a, y + h, z), f(b, y + h, z), upperR, upperL);
      batch(jamb).quad(lowerL, f(a, y, z), f(a, y + h, z), upperL);
      batch(jamb).quad(f(b, y, z), lowerR, upperR, f(b, y + h, z));
    }
    function bedrooms(axis: number, pair: number) {
      for (const s of [-1, 1]) {
        const flat = 2 * pair + (s < 0 ? 1 : 2);
        for (const [index, offset] of [.141, .212].entries()) {
          const x = axis + s * width * offset;
          const ribbon = index === 0 || (pair === 0 ? s < 0 : s > 0);
          for (let level = 0; level < 31; level++) {
            const y = floor(level), mat = room(level, flat, index === 1);
            if (level < 3) casement(garden, x, 1.942, y + .594, 1.911, .117, mat);
            else if (ribbon && level >= 23) {
              casement(garden, x, 1.971, y + .098, 2.652, .123, blue);
              pane(garden, frame, x, 1.975, y + 1.621, .106, .138);
            } else oriel(x, y, mat);
          }
          if (ribbon) box(garden, frame, x, (floor(23) + roof) / 2, .094, .074, roof - floor(23), .167);
        }
      }
    }

    // Six facets sample the shallow bow. All the floors land on the
    // same three vertical piers. Some balconies have glazed upper panels.
    function terraces(x: number, pair: number) {
      const front = (i: number, y: number, wall = false) => {
        const t = (i - 3) / 3;
        return garden(x + radius * t, y, wall ? -.667 : 1.68 - .58 * t * t);
      };
      function strip(i: number, y: number, top: number, mat: Finish) {
        batch(mat).quad(front(i + 1, y), front(i + 1, top), front(i, top), front(i, y), 1, 0, 0, 1);
      }
      function floorplate(y: number) {
        const lo = y - .119, hi = y + .129;
        for (let i = 0; i < 6; i++) {
          const j = i + 1;
          strip(i, lo, hi, white);
          batch(render).quad(front(i, hi), front(j, hi), front(j, hi, true), front(i, hi, true));
          batch(stone).quad(front(i, lo, true), front(j, lo, true), front(j, lo), front(i, lo));
        }
        for (const i of [0, 6])
          batch(white).quad(front(i, lo, i === 0), front(i, lo, i === 6),
            front(i, hi, i === 6), front(i, hi, i === 0));
      }
      const height = floor(29) - floor(1);
      for (const s of [-1, 1]) {
        box(garden, white, x + s * radius, (floor(1) + floor(29)) / 2, .254, .179, height, 1.89);
        box(garden, white, x + s * radius, roof - 2.878, .018, .242, 5.763, 1.414);
      }
      box(garden, white, x, (floor(1) + floor(29)) / 2, .517, .184, height, 2.466);
      for (let k = 1; k < 29; k++) {
        const y = floor(k), next = floor(k + 1);
        floorplate(y);
        for (let i = 0; i < 6; i++) {
          const flat = pair * 2 + (i < 3 ? 1 : 2);
          if (k < 3) {
            strip(i, y + .129, y + .871, render);
            strip(i, y + .871, next - .642, room(k, flat));
            strip(i, next - .642, next - .119, render);
          } else {
            strip(i, y + .129, y + 1.058, clear);
            strip(i, y + 1.058, y + 1.134, metal);
            if ((k * 13 + flat * 17) % 23 < 7) strip(i, y + 1.134, next - .119, clear);
          }
        }
        if (k < 3) continue;
        for (const s of [-1, 1]) {
          const centre = x + s * radius / 2;
          const flat = 2 * pair + (s < 0 ? 1 : 2);
          pane(garden, room(k, flat), centre, 3.887, y + .115, 2.507, -.554);
          for (const i of (s < 0 ? [1, 2] : [4, 5])) {
            const [u, , z] = front(i, y);
            const dx = .029 * (trace[2][0] - trace[1][0]) / width;
            const dz = .029 * (trace[2][1] - trace[1][1]) / width;
            batch(white).quad([u - dx, y + .108, z - dz], [u + dx, y + .108, z + dz],
              [u + dx, y + 1.103, z + dz], [u - dx, y + 1.103, z - dz]);
          }
        }
      }
      floorplate(floor(29));
      // A shallower two-storey sunroom spans each balcony pair.
      for (const s of [-1, 1]) {
        const u = x + s * radius / 2;
        for (const k of [29, 30]) {
          const h = floor(k);
          pane(garden, room(k, pair * 2 + 1 + (s > 0 ? 1 : 0)), u, radius, h + .212, 2.409, .51);
          pane(garden, white, u, radius, h - .249, .461, .51);
        }
        box(garden, frame, u, roof - 2.893, .506, .082, 5.704, .142);
      }
      box(garden, white, x, roof - 2.854, .018, .121, 5.742, 1.288);
      box(garden, white, x, roof - .106, .137, 2 * radius + .416, .292, 1.697);
    }

    function entrance(x: number) {
      box(garden, stone, x, -.157, .593, 2 * radius + .171, .651, 2.831);
      // Descend from the sheltered landing to the -1.002 m garden.
      // Step the bedding too so the buried lips do not share a plane.
      for (let i = 0; i < 3; i++) {
        const top = .038 - .13 * i, bottom = -.412 - .016 * i;
        box(garden, stone, x, (top + bottom) / 2, 2.187 + .381 * i, 4.231 + .075 * i, top - bottom, .393);
      }
      for (const s of [-1, 1]) {
        box(garden, render, x + s * (radius - .132), 1.518, .218, .414, 2.919, 1.816);
        box(garden, stone, x + s * 1.52, 1.488, -.265, .309, 2.862, .801);
        box(garden, frame, x + s * .908, 1.409, -.304, .075, 2.571, .209);
        box(garden, metal, x + s * .134, 1.137, -.192, .046, .69, .059);
        for (const y of [.85, 1.424])
          box(garden, metal, x + s * .134, y, -.284, .038, .041, .193);
        box(garden, opal, x + s * 1.508, 2.041, .132, .104, .425, .084);
      }
      pane(garden, warm, x, 2.881, .119, 2.813, -.357);
      box(garden, frame, x, 1.461, -.32, .071, 2.71, .148);
      box(garden, frame, x, 2.621, -.302, 2.991, .118, .18);
      box(garden, opal, x, 2.913, .704, 2.78, .055, .115);
    }

    // The domes are independent of the northern stair housings. Revolve
    // their stepped silver skins up to the mapped 93 m summit.
    function cupola(x: number) {
      const [cx, , cz] = garden(x, 0, -4.588);
      const section = (y: number, r: number) => Array.from({ length: 20 }, (_, i): Vec3 => {
        const a = i * Math.PI / 10;
        return [cx + r * Math.sin(a), y, cz + r * Math.cos(a)];
      });
      let lower = section(roof - .118, 3.208);
      function lift(y: number, r: number, m: Finish) {
        const next = section(y, r);
        for (let i = 0; i < lower.length; i++) {
          const j = (i + 1) % lower.length;
          batch(m).quad(lower[i], lower[j], next[j], next[i]);
        }
        lower = next;
      }
      lift(90.242, 3.213, render);
      lift(90.341, 3.361, white);
      lift(90.512, 3.256, white);
      lift(91.059, 2.911, metal);
      lift(91.754, 2.103, metal);
      lift(92.242, 1.127, metal);
      lift(92.381, .552, metal);
      lift(92.832, .514, frame);
      lift(92.869, .634, metal);
      lift(93, .634, metal);
      for (let i = 0; i < lower.length; i++)
        batch(metal).triangle([cx, 93, cz], lower[i], lower[(i + 1) % lower.length]);
    }
    centres.forEach((x, i) => {
      bedrooms(x, i);
      entrance(x);
      terraces(x, i);
      cupola(x);
    });

    // The two end walls differ by almost five metres. Cluster the slots
    // towards the service side and leave the garden corners in solid render.
    // Set the service stacks back between the north-facing bays.
    for (let i = 0; i < trace.length; i++) {
      if (i === 1) continue;
      const a = trace[i], b = trace[(i + 1) % trace.length];
      const f = front(b, a), span = length(a, b);
      const flank = i === 0 || i === 2;
      const axes = [3, 0, 3, 1, 0, 2, 0, 3, 0, 2, 1, 0, 1][i];
      for (let j = 0; j < axes; j++) {
        const x = flank ? (i === 0 ? 1 : -1) * (2.068 + j * 2.356 - span / 2)
          : span * ((j + .5) / axes - .5);
        const w = flank ? j === 0 ? 1.914 : .574 : Math.min(2.193, span / axes * .471);
        const corner = i === 3 || i === 12 || (i === 7 && j !== 1);
        for (let k = 0; k < 31; k++) {
          const mat = room(k, 9 + 4 * i + j, true);
          casement(f, x, w, floor(k) + .636, flank ? 1.514 : 1.746, corner && k >= 3 ? .457 : .103, mat);
        }
      }
      if (i === 4 || i === 11) {
        for (let k = 3; k < 29; k++) {
          if ((3 * k + i) % 7 === 0) continue;
          const y = floor(k) + .963;
          const rim = (w: number, h: number, z: number) =>
            [f(-w, y - h, z), f(w, y - h, z), f(w, y + h, z), f(-w, y + h, z)];
          const back = rim(.534, .357, -.018), edge = rim(.534, .357, .395);
          const grille = rim(.436, .269, .421);
          for (let j = 0; j < 4; j++) {
            const q = (j + 1) % 4;
            batch(white).quad(back[j], back[q], edge[q], edge[j]);
            batch(metal).quad(edge[j], edge[q], grille[q], grille[j]);
          }
          batch(frame).quad(grille[0], grille[1], grille[2], grille[3]);
        }
      }
    }
    // The western core kinks at node 10. Span its two outer edges with
    // one plant room, keeping the measured jog in the walls beneath it.
    for (const [l, r] of [[5, 6], [9, 11]]) {
      const a = trace[l], b = trace[r];
      const f = front(b, a), w = length(a, b);
      box(f, render, 0, roof + .814, -3.346, w - 1.151, 1.709, 4.08);
      box(f, white, 0, roof + 1.694, -3.346, w - .804, .196, 4.37);
      box(f, frame, 0, roof + .922, -1.282, w * .535, .865, .173);
      for (let i = -2; i <= 2; i++) box(f, metal, 0, roof + .922 + .156 * i, -1.157, w * .548, .048, .139);
    }
    for (const bin of members.values()) bin.flush();
    return group();
  },
};
