import * as THREE from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { between, counterclockwise, front, length, sides, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { footing, ground, lattice, signs, yard } from './space-shanghai-banks31-jiangnan-kit';

// The eight ways are one museum. The last polygon is a roof over the open
// entrance court, not a building to extrude through the pedestrian approach.
// https://www.expo-museum.org/sbbwg/n281/n282/n283/n284/n289/index.html
export const worldExpoMuseum: ShanghaiSite = {
  key: 'jiangnanExpoMuseum',
  ways: [490656158, 490656159, 490656160, 490656161, 490656162, 490656163, 490656164, 490656165],
  build(lots, material, font) {
    const { g, outline, paint, axes, box, foundation } = yard('World Expo Museum', [-2063, 6322], lots, material);
    const [nw, ne] = outline(490656160);
    const { plan, build } = axes(nw, ne);
    const stone = paint('Limestone envelope', 0xe6e1d7, .08, .59, .103, 'cladding');
    const rust = paint('Fired clay valley', 0x9e4936, .12, .58, .095, 'cladding');
    const sills = paint('Oxide reveals', 0x663932, .17, .47, .088);
    const frames = paint('Window frames', 0x343c42, .32, .41, .052);
    const glass = paint('Entrance glass', 0x416070, .35, .21, .009, 'glass');
    const steel = paint('Lattice', 0xc6d1d1, .56, .33, .14);
    const crown = paint('Celebration Cloud', 0x8ab6c9, .38, .17, .26);
    const facets = paint('Sky facets', 0x739caf, .42, .22, .21);
    const lamp = paint('Gallery lights', 0xffe8bf, .08, .28, 1.29);
    const deck = paint('Walkways', 0xc1ac97, .04, .74, .089, 'terrace');
    const shrubs = paint('Roof gardens', 0x708140, .01, .93, .054);
    const plant = paint('Air handlers', 0x8e9494, .37, .55, .062, 'louvre');
    const valley = counterclockwise(plan(490656161));
    const lobbyEdge = valley.findIndex(([x, z], i) => {
      const [u, v] = valley[(i + 1) % valley.length];
      return z > 80 && z < 90 && u - x > 10 && v - z > 20;
    });
    if (lobbyEdge < 0) throw new Error('Check the World Expo Museum entrance wall');

    // The longitudinal grain of the marble panels continues over the folded
    // ends. Short cuts through the base frame the two sides of the plaza.
    function wing(way: number, height: number) {
      const ring = counterclockwise(plan(way));
      const east = way === 490656158 || way === 490656160;
      const south = way === 490656158 || way === 490656159;
      const core: Point = [east ? 72 : 15, south ? 151 : 42];
      const inset = ring.map(p => between(p, core, .0021));
      const low = inset.map(([x, z]): Point => {
        const corner = east && x > 60 && (south ? z > 159 || z < 130 : z > 72 || z < 8);
        return corner ? [x - 5.14, z + (z < core[1] ? 3.78 : -3.78)] : [x, z];
      });
      const top = inset.map(([x, z]) => height - (east && (south || z > 30) ? Math.max(0, 81 - x) * .113 : 0)
        - (south ? Math.max(0, z - 164) * .086 : 0));
      const at = ([x, z]: Point, h: number): Vec3 => [x, h, z];
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(inset.map(p => new THREE.Vector2(...p)), []))
        stone.triangle(at(inset[i], top[i]), at(inset[k], top[k]), at(inset[j], top[j]));

      sides(inset, (a, b, i, width) => {
        const j = (i + 1) % inset.length;
        const f = front(a, b), base = front(low[i], low[j]);
        const normal = f(0, 0, 1), mid = f(0, 0);
        const dx = normal[0] - mid[0], dz = normal[2] - mid[2];
        const exterior = (east ? dx > .67 : dx < -.72) || (south ? dz > .72 : dz < -.72);
        const skin = exterior ? stone : rust;
        const cut = length(low[i], a) > 1 || length(low[j], b) > 1;
        const cap = Math.min(top[i], top[j]);
        const waist = 7.4;
        const foot = (u: Point, v: Point) => between(u, v, .42);
        if (cut && exterior && dx > .67 && width > 29) {
          const l = foot(a, b), r = foot(b, a);
          // The ends of both blocks are undercut. Carry the exposed
          // middle section to grade and turn the warm soffits underneath.
          skin.quad(at(a, waist), at(a, top[i]), at(b, top[j]), at(b, waist));
          skin.quad(at(l, footing), at(a, waist), at(b, waist), at(r, footing));
          skin.triangle(at(low[i], footing), at(a, waist), at(l, footing));
          skin.triangle(at(r, footing), at(b, waist), at(low[j], footing));
          sheet(glass, f, 2.28, 3.42, -width * .132, width * .11, .046, 0, 0, 7, 1);
          sheet(glass, f, 4.91, 5.87, -width * .207, -width * .068, .046, 0, 0, 5, 1);
        } else {
          skin.quad(at(a, waist), at(a, top[i]), at(b, top[j]), at(b, waist));
          (cut ? rust : skin).quad(at(low[i], footing), at(a, waist), at(b, waist), at(low[j], footing));
        }
        const baseWidth = length(low[i], low[j]);
        const lobby = way === 490656161 && i === lobbyEdge;
        if (baseWidth > 10 && !cut && !exterior && !lobby) {
          const span = baseWidth * .33;
          sheet(glass, base, ground, 3.96, -span, span, .079, 0, 0, Math.round(span), 1);
          box(frames, 0, 4, .19, span * 2 + .22, .2, .37, base);
        }
        if (width < 7) return;
        const bays = Math.max(2, Math.round(width / 3.23));
        for (let row = 0; row < 5; row++) {
          const bottom = 8.18 + row * 3.67;
          if (bottom + 1.9 > cap) break;
          if (lobby && bottom < 12.1) continue;
          const shift = (row * 5 + way + i * 3) % 6;
          for (let col = shift; col < bays - 1; col += 6) {
            const left = (col / bays - .5) * width + .43;
            const right = (Math.min(bays, col + 2 + (shift + col) % 4) / bays - .5) * width - .43;
            if (way === 490656160 && dx > .9 && right > 20 && bottom > 18) continue;
            const h = (row + i) % 4 === 2 ? .64 : 1.59;
            box(frames, (left + right) / 2, bottom + h / 2, .056, right - left + .17, h + .17, .136, f);
            sheet(glass, f, bottom, bottom + h, left, right, .147, col, row, col + 4, row + 1);
          }
        }
        if (!exterior) {
          sills.strut(at(a, top[i]), at(b, top[j]), .175);
          for (let h = 6; h < cap - 1; h += 6) {
            box(sills, 0, h, .055, width - .13, .108, .16, f);
          }
        }
      });
    }
    wing(490656158, 24.87);
    wing(490656159, 23.9);
    wing(490656160, 25.16);
    wing(490656161, 24.69);

    // Public passages are held clear below the connecting galleries.
    for (const way of [490656162, 490656163, 490656164]) {
      const ring = plan(way);
      const levels = way === 490656164 ? [12, 24] : [6, 12];
      for (const level of levels) {
        g.extrude({ points: ring }, level - .41, .62, rust.material);
        sides(ring, (a, b, _i, span) => {
          if (span < 7 || (way === 490656164 && span > 15)) return;
          if (way === 490656162 && level === 6 && a[1] > 164 && b[1] > 164) return;
          const f = front(a, b), y = level + ground;
          box(steel, 0, y + 1.13, 0, span - .08, .094, .145, f);
          box(lamp, 0, y - .21, .034, span - .17, .061, .09, f);
          for (let k = .3; k < span; k += 1.49)
            steel.strut(f(k - span / 2, y), f(k - span / 2, y + 1.11), .072);
        });
      }
    }
    const stair = (x: number, z: number, width: number) => {
      const rises = 36, run = .32;
      foundation(deck, x, ground + 1 / 6, z, width, run);
      for (let i = 1; i < rises; i++) {
        box(deck, x, ground + (i + .5) / 6, z - i * run, width, .168, run);
      }
      for (const s of signs) {
        const edge = x + s * (width / 2 - .08);
        const a: Vec3 = [edge, ground, z + run / 2];
        const b: Vec3 = [edge, ground + 6, z - run * (rises - .5)];
        sills.strut(a, b, .264, 4, .52);
        steel.strut([edge, a[1] + 1, a[2]], [edge, b[1] + 1, b[2]], .085);
        for (let k = 0; k <= rises; k += 6) {
          const low = a[1] + k / 6, step = a[2] - run * k;
          steel.strut([edge, low - .08, step], [edge, low + 1, step], .072);
        }
      }
    };
    stair(60.2, 176.76, 6.04);
    box(deck, 60.2, 6.046, 164.907, 6.28, .319, 2.576);
    const court: Plan = [[29.3, 72.2], [57.7, 70.1], [61.3, 83.7], [84.3, 84.7],
      [84.2, 117.4], [55.7, 114.3], [54.7, 143.4], [32.9, 145.1], [39.2, 111],
      [35.26, 106.91], [25.69, 89.63]];
    g.extrude({ points: court }, footing, ground - footing, deck.material);
    box(deck, 45.76, 6.035, 154.46, 20.6, .35, 11.42);
    foundation(rust, 40.7, 6.09, 154.46, 7.62, 11.42);
    // Turn into the clipped west wall before crossing the southern court.
    const bridge: Plan = [[22.21, 144.1], [25.76, 142.66], [30.06, 146.34], [59.45, 146.34],
      [59.45, 150.4], [29.45, 150.4]];
    g.extrude({ points: bridge }, 11.81, .4, deck.material);
    sides(bridge, (a, b, i, span) => {
      if (i === 0 || i === 3) return;
      const f = front(a, b);
      box(rust, 0, 12.67, 0, span, 1.16, .24, f);
      box(steel, 0, 13.31, 0, span + .056, .15, .27, f);
    });
    // Follow the surveyed oblique wall. The public doors are in the
    // southern half of it, clear of the western hourglass foot.
    const entry = front(valley[lobbyEdge], valley[(lobbyEdge + 1) % valley.length]);
    sheet(glass, entry, ground, 11.91, -11.85, 4.62, .141, 0, 0, 9, 2);
    for (let k = 0; k <= 9; k++)
      box(steel, k * 1.83 - 11.85, 6.1, .207, .128, 11.8, .27, entry);
    for (const y of [4.24, 7.98, 11.93])
      box(frames, -3.614, y, .224, 16.61, .152, .276, entry);
    box(frames, -5.31, 4.26, 1.34, 9.8, .221, 2.56, entry);
    box(lamp, -5.31, 4.113, 2.54, 9.32, .067, .09, entry);
    for (let k = -2; k <= 2; k++) {
      const x = -5.31 + k * 2.23;
      box(frames, x, 2.18, .346, .17, 4.02, .617, entry);
      if (k === 2) continue;
      for (const y of [.362, 1.302, 3.524])
        box(steel, x + 1.115, y, .492, 2.076, .092, .082, entry);
      box(steel, x + 1.115, 1.324, .558, .069, .931, .099, entry);
    }
    box(steel, 54.1, 6.69, -.59, 8.62, .51, 2.32);
    const facade = front(plan(490656160)[1], plan(490656160)[2]);
    printSign(g, facade, font, '世博会博物馆', [28, 22.05, .086], 13.38, 1.48, frames.material);
    printSign(g, facade, font, 'WORLD EXPO MUSEUM', [28, 20.7, .086], 13.33, .59, frames.material);

    // Alternating white and planted terraces beside the west parapet.
    for (const [x, z, width, depth, h] of [[15.5, 125, 16, 25, 24.73], [22, 165, 26, 8, 23.94],
      [25, 35, 26, 10, 24.73], [66, 20, 13, 18, 25.21]]) {
      box(deck, x, h - .72, z, width, 1.7, depth);
      for (let j = -1; j <= 1; j++) {
        const w = (width - 3.8) / 3;
        box(shrubs, x + j * (w + .63), h + .28, z + j * .72, w, .43, depth - 2.7);
      }
      for (const s of signs)
        box(rust, x + s * width / 2, h + .52, z, .28, 1.04, depth + .17);
    }
    for (const [x, z] of [[53, 8.6], [13.3, 55.6], [14.1, 93.8]]) {
      box(frames, x, 24.974, z, 15.61, .752, 8.4);
      for (let i = 0; i < 4; i++) {
        const u = x - 5.42 + 3.57 * i;
        box(plant, u, 26.11, z, 3.18, 1.66, 7.23);
        for (const s of signs)
          box(frames, u, 26.97, z + s * 1.76, 2.38, .095, 2.46);
      }
    }

    // The mapped outline has three necks. Split there, keeping the real
    // perimeter and sharing the exact same seam at each lobe junction.
    const cloud = plan(490656165);
    const junction: Point = [47, 86];
    const pole = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
    const lift = ([x, y, z]: Vec3): Vec3 => [x, y + .051, z];
    function lobe(start: number, stop: number, centre: Point, foot: Point) {
      const rim: Plan = [];
      for (let k = start; k <= stop; k++) rim.push(cloud[k % cloud.length]);
      const count = rim.length;
      const a = rim[0], b = rim[count - 1];
      rim.push(between(b, junction, .5), junction, between(a, junction, .5));
      // An edge seen from behind the neck produces a folded roof fan
      // and inverted hourglass panels. Catch a changed OSM ring early.
      rim.forEach(([x, z], i) => {
        const [u, v] = rim[(i + 1) % rim.length];
        if ((x - centre[0]) * (v - centre[1]) >= (u - centre[0]) * (z - centre[1]))
          throw new Error('Check the Celebration Cloud survey necks');
      });
      const skin = (n: number) => n % 4 ? crown : facets;
      const ring = (t: number) => rim.map(p => pole(between(centre, p, t), ground + 34.8 - 3.5 * t * t));
      let previous = ring(0);
      const seam = (p: Vec3, q: Vec3) => lattice(frames, lift(p), lift(q), .072, [0, 1, 0]);
      for (let level = 1; level <= 4; level++) {
        const next = ring(level / 4);
        for (let i = 0; i < rim.length; i++) {
          const j = (i + 1) % rim.length;
          const p = previous[i], q = previous[j], r = next[i], s = next[j];
          skin(i + level).triangle(p, r, s);
          if (level > 1) {
            skin(i + 2 * level).triangle(p, s, q);
            seam(p, s);
          }
          seam(p, r);
          if (level < 4 || i < count - 1) seam(r, s);
        }
        previous = next;
      }
      for (let i = 1; i < count; i++) {
        const p = previous[i - 1], q = previous[i];
        const bottom = (v: Vec3): Vec3 => [v[0], 30.98, v[2]];
        steel.quad(p, bottom(p), bottom(q), q);
      }

      // The three hourglass supports lean back into the cloud. Keep the
      // pedestrian axis open. Each fan changes section smoothly into its rim.
      const spoke = rim.map(p => Math.atan2(p[1] - centre[1], p[0] - centre[0]));
      let lower: Vec3[] = [];
      for (const [h, r, weight] of [[.12, 5.45, 0], [4.6, 4.06, 0], [10.4, 3.55, 0],
        [15.6, 4.03, 0], [20.6, 4.77, .048], [24.5, 5.42, .121], [27.9, 5.86, .36],
        [29.9, 5.9, .68], [31.01, 6, 1]]) {
        const upper = spoke.map((az, i) => {
          const p: Point = [foot[0] + r * Math.cos(az), foot[1] + r * Math.sin(az)];
          return pole(between(p, rim[i], weight), h);
        });
        if (lower.length) {
          for (let i = 0; i < upper.length; i++) {
            const j = (i + 1) % upper.length;
            const p = lower[i], q = lower[j], u = upper[i], v = upper[j];
            skin(i).triangle(p, q, u);
            skin(i + 1).triangle(u, q, v);
            const normal = new THREE.Vector3().subVectors(new THREE.Vector3(...q), new THREE.Vector3(...p))
              .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...u), new THREE.Vector3(...p))).normalize();
            const raised = (pt: Vec3): Vec3 => [pt[0] + normal.x * .073, pt[1] + normal.y * .073,
              pt[2] + normal.z * .073];
            const n = normal.toArray();
            lattice(steel, raised(p), raised(q), .131, n);
            lattice(steel, raised(p), raised(u), .121, n);
            lattice(steel, raised(q), raised(u), .115, n);
          }
        }
        lower = upper;
      }
    }
    const west = 62, south = 15, east = 42;
    lobe(west, south + cloud.length, [30.43, 81.35], [31.45, 84]);
    lobe(south, east, [41.92, 128.54], [46.58, 126.14]);
    lobe(east, west, [67.83, 72.4], [65, 88.82]);
    return build();
  },
};
