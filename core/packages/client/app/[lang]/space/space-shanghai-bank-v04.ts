import * as THREE from 'three';
import { block, counterclockwise, front, length, offsetPoint, panel, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The cut across the courtyard corner and the short western return match
// the published level-three plan of E, south of the two office towers.
// https://www.caomeiheqiezi.com/bangonglou/yangpuqu/guangdaanshizhongxin.html
// https://www.001zf.com/listing/show-2556.html (3,697.47 m², three floors)
// https://www.quanhuaoffice.com/nei/998building.html (5.5 + 4.5 + 4.5 m)
// Project aerial: planted roof and curved paths. Planting, soffit details
// and the distribution of lit windows are inferred, not a tenant survey.
export const bankV04: ShanghaiSite = {
  key: 'bankV04',
  ways: [1267812605],
  build(lots, material) {
    const { g, outline, finish, group } = block('EBA Center E', [1219, -506], lots, material);
    g.group.position.y = -1.002;
    const plan = counterclockwise(outline(1267812605));
    if (plan.length !== 6 || length(plan[0], plan[1]) < 50) throw Error('Review Huimin Road retail footprint');
    const loop = [plan[5], ...plan, plan[0]];
    const inset = (d: number) => plan.map((_, i) => offsetPoint(loop, i + 1, d));
    const south = front(plan[0], plan[1]);
    const roof = 14.5;
    const charcoal = finish('anodised frames', 0x27343f, .51, .32, .055);
    const silver = finish('satin aluminium', 0xb4c2c7, .59, .328, .104);
    const quartz = finish('paving', 0xb9aa92, .094, .73, .068);
    const sedum = finish('sedum beds', 0x586d48, .039, .91, .031);
    const leaf = finish('terrace shrubs', 0x8f9a57, .031, .79, .036);
    const glass = new Members(g, curtain(finish('vision panels', 0x597991, .426, .22, .11), 'laminate'));
    const shop = new Members(g, curtain(finish('shopfront glass', 0x5f818b, .32, .236, .231), 'entrance'));
    const amber = new Members(g, finish('linen shades', 0xb6a688, .21, .42, .798));
    const lamps = new Members(g, finish('soffit lights', 0xffdfad, .123, .27, 1.23));
    const frames = new Members(g, charcoal), fins = new Members(g, silver);
    const paths = new Members(g, quartz), hedge = new Members(g, leaf);

    g.extrude({ points: inset(-.18) }, -.084, .225, quartz);
    g.extrude({ points: inset(1.26) }, .095, roof - .143, charcoal);
    g.extrude({ points: inset(.61) }, .088, .213, charcoal);
    // Recess the ground glazing under the continuous metal overhang.
    g.extrude({ points: inset(-.36) }, 5.119, .376, charcoal);
    g.extrude({ points: inset(-.395) }, 5.419, .139, silver);
    g.extrude({ points: inset(-.093) }, 9.665, .473, charcoal);
    g.extrude({ points: inset(-.136) }, 9.937, .102, silver);
    g.extrude({ points: inset(-.211) }, roof - .447, .581, charcoal);
    g.extrude({ points: inset(-.258) }, roof + .066, .111, silver);
    g.extrude({ points: inset(.369) }, roof + .142, .278, sedum);

    function sheet(batch: Members, face: Face, l: number, r: number, low: number, high: number,
      u: number, level: number, d = 0) {
      batch.quad(face(r, low, d), face(r, high, d), face(l, high, d), face(l, low, d),
        u + 1, level, u, level + 1);
    }
    // Fold each fin back into the curtain wall. The change in projection
    // between adjoining banks leaves a narrow shadow along the silver edge.
    function blade(face: Face, centre: number, w: number, near: number, far: number, lean: number) {
      const a = centre - w / 2, b = centre + w / 2;
      const low = 5.509, high = roof - .338;
      for (const [l, ld, r, rd] of [[a, far, a + lean, near], [a + lean, near, b + lean, near], [b + lean, near, b, far]]) {
        fins.quad(face(l, low, ld), face(r, low, rd), face(r, high, rd), face(l, high, ld));
      }
    }

    // Form closed bands on two parallel mitred loops. This also joins the
    // canopy lighting cleanly across the concave corner of the court.
    const edgeBand = (set: Members, d: number, width: number, y: number, height: number) => {
      const outside = inset(d - width / 2), inside = inset(d + width / 2);
      const corner = ([x, z]: Point, level: number): [number, number, number] => [x, level, z];
      const lo = y - height / 2, hi = y + height / 2;
      outside.forEach((p, i) => {
        const j = (i + 1) % outside.length;
        const q = outside[j], u = inside[i], v = inside[j];
        const a = corner(p, lo), b = corner(q, lo), c = corner(v, lo), e = corner(u, lo);
        const ai = corner(p, hi), bi = corner(q, hi), ci = corner(v, hi), ei = corner(u, hi);
        set.quad(a, ai, bi, b);
        set.quad(e, c, ci, ei);
        set.quad(ai, ei, ci, bi);
        set.quad(a, b, c, e);
      });
    };
    for (const y of [6.572, 11.04]) edgeBand(frames, .065, .105, y, .097);
    edgeBand(frames, .68, .223, 3.619, .204);
    edgeBand(lamps, -.144, .124, 5.096, .096);
    edgeBand(frames, .285, .154, 15.748, .145);
    edgeBand(fins, .311, .145, 14.762, .194);
    edgeBand(frames, .285, .052, 15.22, .967);
    const entries = [[13, 25], [], [], [6], [], []];
    const upper = inset(.096);
    const base = inset(.765);
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length;
      const f = front(upper[i], upper[j]), ground = front(base[i], base[j]);
      const w = length(upper[i], upper[j]), span = length(base[i], base[j]);
      const n = Math.round(w / 1.51), bay = w / n, pitch = span / n;
      for (let k = 0; k < n; k++) {
        const l = -w / 2 + bay * k, r = l + bay, u = i * 43 + k;
        const a = -span / 2 + pitch * k, b = a + pitch;
        const cluster = Math.floor((k + 2 * i) / 4);
        const curtainX = l + (k ? 0 : .052);
        panel(g, f, [.097, 8.648, .188], [curtainX, 9.797, .035], charcoal);
        const portal = entries[i].some(centre => k >= centre - 2 && k <= centre + 2);
        const doorPane = entries[i].some(centre => k >= centre - 2 && k < centre + 2);
        if (portal) panel(g, ground, [.087, 1.975, .132], [a, 4.174, .028], charcoal);
        else panel(g, ground, [.087, 4.946, .132], [a + (k ? 0 : .038), 2.695, .028], charcoal);
        if (k) {
          const depth = k % 4 === 0 ? .419 : k % 2 === 0 ? .321 : .218;
          blade(f, l, .066, depth, .076, cluster % 2 ? .076 : -.069);
        }
        // The double-height grid reads as one screen. The interior transoms
        // vary independently above each bank of shops.
        for (let level = 0; level < 2; level++) {
          const bottom = level ? 10.061 : 5.527;
          const top = level ? 14.14 : 9.723;
          const suite = (i * 13 + cluster * 11 + level * 7 + Math.floor(k / 2) + cluster * level) % 19;
          const head = top - .641 - .117 * (k % 3);
          const shade = suite < 4;
          const half = suite === 4 || suite === 5;
          const hem = bottom + (half ? 1.058 + .493 * (k % 3) : 0);
          if (half) sheet(glass, f, l, r, bottom, hem, u, level + 4);
          sheet(shade || half ? amber : glass, f, l, r, hem, head, u, level + 6);
          sheet(shade ? lamps : frames, f, l, r, head, head + .086, u, level + 8);
          sheet(suite % 2 ? shop : glass, f, l, r, head + .086, top, u, level + 10);
        }
        const display = !doorPane && (cluster * 3 + i) % 5 === 1;
        const sill = display ? 1.087 : .265;
        if (display) sheet(glass, ground, a, b, .265, sill, u, 1);
        sheet(display ? amber : shop, ground, a, b, sill, 3.23, u, 1);
        sheet(!doorPane && (i + cluster) % 3 ? lamps : shop, ground, a, b, 3.23, 3.329, u, 1);
        sheet(shop, ground, a, b, 3.329, 3.429, u, 1);
        sheet(frames, ground, a, b, 3.429, 3.777, u, 2);
        sheet(display ? shop : glass, ground, a, b, 3.777, 5.167, u, 3);
        if (display) {
          frames.strut(ground(a, 1.106, .051), ground(b, 1.106, .051), .18, 4, .084);
        }
        if (k && k % 5 === 0 && !portal) {
          panel(g, ground, [.282, 5.071, .399], [a, 2.627, .109], silver);
          panel(g, ground, [.365, .312, .482], [a, .284, .123], charcoal);
        }
      }
      for (const centre of entries[i]) entrance(i, centre * pitch - span / 2, 4 * pitch);
    }

    // Clear entrance canopies sit on the Huimin Road side and towards the
    // diagonally cut court. Each bay is framed separately behind the fascia.
    function entrance(i: number, offset: number, width: number) {
      const f = front(base[i], base[(i + 1) % plan.length]);
      const slab = (x: number, y: number, d: number, w: number, h: number, depth: number, m: THREE.Material) =>
        panel(g, f, [w, h, depth], [offset + x, y, d], m);
      slab(0, .09, 1.403, width + .953, .327, 3.177, quartz);
      slab(0, .023, 3.224, width + .802, .244, .52, charcoal);
      slab(0, 3.843, 1.24, width + 1.43, .154, 2.861, shop.material);
      slab(0, 3.854, 2.615, width + 1.56, .273, .196, charcoal);
      slab(0, 3.847, 2.703, width + 1.497, .131, .06, silver);
      slab(0, 3.713, 2.576, width + 1.394, .049, .071, lamps.material);
      slab(0, 3.207, .171, width + .214, .19, .457, charcoal);
      for (let k = -2; k <= 2; k++) {
        slab(k * width / 4, 1.712, .133, k % 2 ? .076 : .129, 3.018, .334, charcoal);
        slab(k * (width + 1.24) / 4, 3.83, 1.273, .084, .208, 2.753, silver);
        if (k % 2) {
          for (const dir of [-1, 1]) {
            const x = k * width / 4 + dir * .157;
            slab(x, 1.691, .317, .044, .947, .055, silver);
            for (const y of [1.305, 2.071]) slab(x, y, .163, .063, .059, .358, charcoal);
          }
        }
      }
      for (const side of [-1, 1]) {
        const x = side * (width + 1.222) / 2;
        frames.strut(f(offset + x, 4.72, -.04), f(offset + x, 3.84, 2.504), .063, 6);
      }
    }

    // Set the narrow perimeter upstand inside the silver coping, following
    // the survey around the diagonal rather than closing it into a rectangle.
    const edge = inset(.285);
    edge.forEach((p, i) => {
      const q = edge[(i + 1) % edge.length], w = length(p, q);
      const f = front(p, q);
      const a = -w / 2;
      const count = Math.ceil(w / 2.81);
      for (let k = 0; k < count; k++) {
        const x = a + k * w / count + .017;
        fins.strut(f(x, 14.598, 0), f(x, 15.778, 0), .084);
      }
    });

    // The garden has two curved western terraces and a larger planted
    // eastern court. Paths and raised edges follow the same centre lines.
    function arc(set: Members, cx: number, cz: number, radius: number, width: number,
      y: number, start: number, end: number, steps: number) {
      const p = (s: number, r: number, h: number) => {
        const t = start + (end - start) * s / steps;
        return south(cx + Math.cos(t) * r, h, cz + Math.sin(t) * r);
      };
      for (let j = 0; j < steps; j++) {
        const lo = roof + .305;
        const a = p(j, radius, y), b = p(j + 1, radius, y);
        const c = p(j + 1, radius + width, y), d = p(j, radius + width, y);
        set.quad(a, b, c, d);
        set.quad(a, p(j, radius, lo), p(j + 1, radius, lo), b);
        set.quad(d, c, p(j + 1, radius + width, lo), p(j, radius + width, lo));
      }
      for (const j of [0, steps]) {
        const a = p(j, radius, y), b = p(j, radius + width, y);
        const c = p(j, radius + width, roof + .301), d = p(j, radius, roof + .301);
        if (j) set.quad(a, d, c, b);
        else set.quad(a, b, c, d);
      }
    }
    arc(paths, -12.09, -3.11, 10.79, 1.462, 15.017, 3.104, 4.795, 21);
    arc(hedge, -12.09, -3.11, 9.892, .933, 15.257, 3.125, 4.769, 21);
    arc(paths, -13.17, -20.04, 8.842, 1.227, 15.037, 3.039, 4.543, 19);
    arc(hedge, -13.17, -20.04, 8.053, .873, 15.268, 3.094, 4.518, 19);
    arc(paths, 13.63, -9.27, 5.718, 1.387, 14.991, -.681, 4.244, 36);
    arc(hedge, 13.63, -9.27, 4.716, 1.066, 15.311, .014, 4.182, 32);
    // A single polygon for the intersecting paths keeps the junctions
    // level. The diagonal pavilion sets the limit of the northwest walk.
    const route: Point[] = [
      [-10.746, -1.26], [-10.746, -25.116], [-9.231, -25.116],
      [-9.231, -15.707], [-1.992, -15.707], [-1.992, -12.257],
      [1.409, -12.257], [1.409, -13.766], [2.902, -13.766],
      [2.902, -10.783], [6.96, -10.783], [6.96, -9.31],
      [1.409, -9.31], [1.409, -10.771], [-3.533, -10.771],
      [-3.533, -14.182], [-9.231, -14.182], [-9.231, -1.26],
    ];
    const garden = (points: Point[], bottom: number, h: number, mat: THREE.Material) => {
      const ring: Point[] = points.map(([u, d]) => {
        const [x, , z] = south(u, 0, d);
        return [x, z];
      });
      g.extrude({ points: ring }, bottom, h, mat);
    };
    garden(route, 14.817, .207, quartz);
    garden([[-17.1, -30.19], [-16.35, -31.237], [-9.753, -24.851], [-10.632, -23.921]], 14.834, .198, quartz);
    garden([[-12.785, -15.298], [-12.693, -13.983], [-10.562, -14.112], [-10.56, -15.428]], 14.835, .179, quartz);

    // Narrow roof service enclosure on the garden side of the long wing.
    panel(g, south, [10.826, 2.015, 3.995], [4.089, 15.849, -15.779], charcoal);
    panel(g, south, [11.124, .172, 4.247], [4.094, 16.889, -15.773], silver);
    for (let i = 0; i < 14; i++) {
      const x = -.99 + .775 * i;
      panel(g, south, [.085, 1.979, 4.168], [x, 15.844, -15.778], silver);
    }
    for (const side of [-1, 1]) {
      panel(g, south, [1.049, 1.804, .105], [2.162 + .559 * side, 15.819, -13.75], silver);
    }
    for (let j = 0; j < 7; j++) {
      const y = 15.121 + .214 * j;
      frames.strut(south(3.64, y, -13.72), south(9.331, y, -13.72), .156, 4, .098);
    }

    // Integrated path lighting along the three curved planting edges.
    const lights = (cx: number, cz: number, r: number, start: number, end: number, n: number) => {
      for (let j = 0; j < n; j++) {
        const theta = start + (end - start) * j / (n - 1);
        const x = cx + r * Math.cos(theta), z = cz + r * Math.sin(theta);
        panel(g, south, [.139, .486, .139], [x, 15.176, z], charcoal);
        panel(g, south, [.154, .106, .154], [x, 15.426, z], lamps.material);
      }
    };
    lights(-12.09, -3.11, 10.93, 3.209, 4.627, 7);
    lights(-13.17, -20.04, 9.037, 3.14, 4.447, 6);
    lights(13.63, -9.27, 5.943, -.544, 4.071, 10);

    // Low clipped planting keeps the roof profile below the taller D block.
    const planting = (x: number, z: number, r: number, i: number) => {
      const stem = .49 + (i % 5) * .081;
      const geo = new THREE.IcosahedronGeometry(1, 0);
      geo.scale(r, stem, .823 * r).rotateY(i * 1.859);
      g.add(geo, i % 3 === 1 ? sedum : leaf, south(x, 14.871 + stem * .279, z));
    };
    const hedgeRow = (cx: number, cz: number, r: number, start: number, end: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const t = start + (end - start) * i / (n - 1);
        const distance = r + .236 * Math.cos(1.771 * i);
        planting(cx + Math.cos(t) * distance, cz + Math.sin(t) * distance, .728 + .157 * Math.sin(2.87 * i), 18 + i);
      }
    };
    hedgeRow(-12.09, -3.11, 8.657, 3.197, 4.709, 11);
    hedgeRow(-13.17, -20.04, 6.707, 3.187, 4.386, 7);
    hedgeRow(13.63, -9.27, 3.608, -.519, 3.844, 13);
    for (let i = 0; i < 21; i++) {
      const x = -23.013 + 2.248 * i;
      if (Math.abs(x + 10) > 1.61) planting(x, -1.818 - .358 * Math.sin(i), .881 + .168 * Math.sin(3 * i), i);
    }
    for (let i = 0; i < 7; i++) {
      planting(-24.162 + .26 * Math.sin(i), -12.776 - 2.93 * i, .994, i + 17);
      planting(23.446 + .23 * Math.cos(i * 2), -4.131 - 2.095 * i, 1.137, i + 28);
      planting(-6.796 + .753 * Math.cos(i * 2.371), -3.118 - i * 1.441, 1.079, i + 47);
    }
    for (const batch of [glass, shop, amber, lamps, frames, fins, paths, hedge]) batch.flush();
    return group();
  },
};
