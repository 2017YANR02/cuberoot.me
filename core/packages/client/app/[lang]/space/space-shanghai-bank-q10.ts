import { between, block, front, length, localFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua Road to Deheng Road, central part of the compound west of Yaolong Road.
// https://www.openstreetmap.org/way/862247041
// Compare the 2025-04-07 Vantor orthophoto with the remaining rows at the
// left of the view across the river. No completed tower is visible here.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214330/439045
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439045
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// The older Deheng Road view is useful for panel colour, sash proportions
// and the blue roof trim. Keep the shorter roof runs from the later aerial.
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001011402230035O&pos=1_3&z=4
// Heights, shadow lengths, landings and night occupancy are approximations.
const pad = 862247041;
const rows = [862247042, 862247043, 862247049, 862247050, 862247052];

export const bankQ10: ShanghaiSite = {
  key: 'bankQ10',
  ways: [pad, ...rows],
  build(lots, material) {
    const { g, group, outline, finish } = block('Yaohua central yard', [-2897.3, 9402.3], lots, material);
    g.group.position.y = -.77;
    const m = {
      apron: new Members(g, exteriorFinish(finish('Compacted yard', 0xafa38e, .015, .93), 'tarmac')),
      flags: new Members(g, exteriorFinish(finish('Concrete slabs', 0xc7c0b1, .024, .78), 'terrace')),
      shell: new Members(g, finish('White panels', 0xe0dfd8, .18, .63, .027)),
      zinc: new Members(g, finish('Weathered zinc', 0x9ea7a7, .52, .48, .011)),
      blue: new Members(g, finish('Blue roof trims', 0x396689, .37, .46, .031)),
      oxide: new Members(g, finish('Red sheet roof', 0xb95542, .25, .56, .038)),
      dark: new Members(g, finish('Shadowed bays', 0x26383f, .16, .57, .008)),
      glass: new Members(g, regentGlass(finish('Sash glass', 0x8babb5, .15, .21))),
      blind: new Members(g, finish('Fawn roller blinds', 0xc6a35f, .042, .64, .19)),
      warm: new Members(g, finish('Interior lighting', 0xf4dab0, .025, .51, 1.13)),
    };
    const base = outline(pad);
    const axis = localFace(...base[0], Math.atan2(base[1][1] - base[0][1], base[1][0] - base[0][0]));
    const bed: Plan = [[-9, -50], [31.4, -58.8], [42.4, -35.8], [42.2, 4.6], [34.4, 8.3], [-9, 8.3]];
    g.extrude({ points: bed.map(([x, z]) => planPoint(axis, x, z)) }, -.42, .42, m.apron.material);
    function bar(f: Face, u: number, h: number, d: number, w: number, t: number, depth: number, mat: Members) {
      panel(g, f, [w, t, depth], [u, h, d], mat.material);
    }
    function sheet(f: Face, u: number, h: number, d: number, w: number, t: number, mat: Members) {
      const l = u - w / 2, r = u + w / 2, y = h - t / 2;
      mat.quad(f(l, y + t, d), f(l, y, d), f(r, y, d), f(r, y + t, d));
    }

    // A bare strip with a few remaining sleepers lies where the 2020 map
    // still shows the southern row. Do not reinstate the 12 m placeholder.
    g.extrude({ points: base }, -.08, .144, m.flags.material);
    for (const d of [.26, 4.92]) {
      bar(axis, 14.65, .093, d, 28.96, .059, .136, m.apron);
      for (let i = 0; i < 9; i++) {
        const x = 1.3 + i * 3.32;
        bar(axis, x, .133, d, .36, .044, .235, m.zinc);
        if ((i + Math.round(d)) % 3 === 0) bar(axis, x, .192, d, .093, .074, .08, m.dark);
      }
    }
    for (let i = 1; i < 8; i++) {
      bar(axis, i * 3.68, .067, 3.42, .051, .01, 6.75, m.apron);
    }

    // Window reveals stand proud of the box by the depth of the profiled
    // casing. Each sash has a separate recessed back, blinds and head rail.
    function opening(f: Face, x: number, low: number, w: number, seed: number, door: boolean) {
      const sill = low + (door ? .045 : 1.014);
      const top = low + (door ? 2.29 : 2.23);
      const h = (sill + top) / 2;
      const l = x - w / 2, r = x + w / 2;
      sheet(f, x, h, .016, w, top - sill, m.dark);
      const state = (seed * 11 + 3) % 17;
      if (door) {
        sheet(f, x, low + .815, .08, w - .064, 1.5, state < 6 ? m.blue : m.zinc);
        bar(f, r - .17, low + 1.11, .149, .172, .042, .1, m.dark);
      } else if (state < 4) {
        sheet(f, x, h + .04, .037, w * .94, top - sill - .11, m.blind);
      } else if (state < 8) {
        sheet(f, x, h + .175, .041, w * .96, .74, m.warm);
        sheet(f, x + .068, h + .223, .067, w * .27, .65, m.blind);
        sheet(f, x - w * .2, h - .106, .073, .39, .32, m.dark);
      } else if (state > 13) {
        sheet(f, x, top - .185, .062, w * .93, .37, m.zinc);
      }
      sheet(f, x, h, .125, w, top - sill, m.glass);
      for (const u of [l, r]) m.zinc.strut(f(u, sill, .091), f(u, top, .091), .096, 4, .15);
      for (const y of [sill, top]) m.zinc.strut(f(l, y, .088), f(r, y, .088), .077, 4, .137);
      if (door) {
        m.dark.strut(f(l, low + 1.54, .136), f(r, low + 1.54, .136), .055);
      } else {
        for (const split of [-1, 1]) sheet(f, x + split * w / 6, h, .137, .045, top - sill, m.zinc);
      }
    }

    function modules(f: Face, w: number, cols: number, floors: number, code: number, doors: boolean) {
      const pitch = w / cols;
      const entry = (5 - code % 4) % 4;
      // The flight from the upper landing passes in front of bay two.
      const firstDoor = floors > 1 && entry === 1 ? 2 : entry;
      for (let k = 0; k <= cols; k++) {
        const x = k * pitch - w / 2;
        m.zinc.strut(f(x, .16, .028), f(x, floors * 3.04 + .16, .028), .07);
        if (k === cols) break;
        for (let j = 0; j < floors; j++) {
          const seed = k * 3 + code + j * 7;
          const door = doors && (j === 0 ? k % 4 === firstDoor : k === 0);
          const u = x + pitch / 2;
          const y = .182 + j * 3.04;
          opening(f, u, y, door ? 1.015 : Math.min(1.845, pitch * .552), seed, door);
          if (door && j === 0) {
            bar(f, u, .082, .381, 1.44, .2, .765, m.flags);
            bar(f, u, y + 2.55, .361, 1.76, .096, .744, m.blue);
            sheet(f, u, y + 2.429, .072, .529, .052, m.warm);
          }
        }
      }
      for (let j = 1; j < floors; j++) {
        bar(f, 0, .158 + j * 3.04, .028, w, .137, .094, m.zinc);
      }
    }

    function access(f: Face, x: number, floors: number) {
      if (floors < 2) return;
      const top = 3.22;
      bar(f, x, top - .087, .897, 2.26, .164, 1.8, m.zinc);
      for (const u of [x - .97, x + .97]) {
        m.blue.strut(f(u, 0, 1.608), f(u, top + 1.014, 1.608), .084);
      }
      const run = 4.285, start = x + 1.13;
      for (let i = 0; i < 17; i++) {
        const u = start + run * (i + .5) / 17;
        const y = top * (17 - i) / 18;
        bar(f, u, y - .026, 1.15, run / 17, .051, 1.22, m.zinc);
        if (i % 4 === 0) {
          for (const d of [.53, 1.772]) m.blue.strut(f(u, y, d), f(u, y + 1.012, d), .041);
        }
      }
      for (const d of [.53, 1.772]) {
        m.blue.strut(f(start, top - .083, d), f(start + run, .073, d), .163, 4, .074);
        for (const h of [.51, 1.007]) {
          m.blue.strut(f(start, top + h, d), f(start + run, .078 + h, d), .045);
        }
      }
      for (const y of [top + .51, top + 1.007]) {
        m.blue.chain([f(x - .97, y, .055), f(x - .97, y, 1.608), f(start, y, 1.608)], .051);
      }
    }

    function foldedRoof(f: Face, w: number, depth: number, h: number, rise: number, roof: Members) {
      const half = w / 2 + .176, back = -depth - .224, ridge = -depth / 2;
      const eaves = .224;
      const p = (x: number, d: number) => f(x, d === ridge ? h + rise : h, d);
      for (const [a, b] of [[back, ridge], [ridge, eaves]]) {
        roof.quad(p(-half, a), p(-half, b), p(half, b), p(half, a));
      }
      const trim = roof === m.oxide ? m.oxide : m.blue;
      for (const x of [-half, half]) {
        const a = p(x, back), b = p(x, ridge), c = p(x, eaves);
        if (x < 0) m.shell.triangle(c, b, a);
        else m.shell.triangle(a, b, c);
        trim.chain([a, b, c], .102);
      }
      for (const d of [back, eaves]) {
        bar(f, 0, h - .07, d, 2 * half, .17, .088, trim);
        const from = d === back ? -depth : eaves;
        const to = d === back ? back : 0;
        roof.quad(f(-half, h - .094, from), f(-half, h - .094, to),
          f(half, h - .094, to), f(half, h - .094, from));
      }
      trim.strut(p(-half, ridge), p(half, ridge), .137);
      const seams = Math.ceil(w / 1.626);
      for (let i = 1; i < seams; i++) {
        const u = (i / seams - .5) * w;
        const batten = roof === m.oxide ? roof : m.zinc;
        batten.chain([p(u, back), p(u, ridge), p(u, eaves)], .052);
      }
    }

    // Edge index names the right end of the surveyed main elevation. A
    // fraction along that edge trims an incomplete row without changing its
    // direction. The perpendicular service range has its own west frontage.
    function range(way: number, edge: number, from: number, to: number, floors: number,
      cols: number, rise: number, roof: Members) {
      const p = outline(way);
      const right = p[edge], left = p[(edge + 1) % 4];
      const a = between(left, right, from), b = between(left, right, to);
      const w = length(a, b);
      const depth = (length(left, p[(edge + 2) % 4]) + length(right, p[(edge + 3) % 4])) / 2;
      const f = front(b, a);
      const far: Face = (u, y, d = 0) => f(-u, y, -depth - d);
      const h = .168 + 3.04 * floors;
      bar(f, 0, -.144, -depth / 2, w + .19, .612, depth + .19, m.flags);
      bar(f, 0, (h + .153) / 2, -depth / 2, w, h - .153, depth, m.shell);
      modules(f, w, cols, floors, way % 13, true);
      modules(far, w, cols, floors, way % 19, false);
      for (const sign of [-1, 1]) {
        const end: Face = (u, y, d = 0) => f(sign * (w / 2 + d), y, -depth / 2 - sign * u);
        for (let j = 0; j < floors; j++) {
          const y = .187 + 3.04 * j;
          opening(end, depth * .192, y, 1.42, way % 23 + j, false);
          if (depth > 6.3) opening(end, -depth * .192, y, 1.42, way % 37 + j, false);
          else {
            sheet(end, -1.21, y + 1.81, .035, 1.18, .486, m.dark);
            for (let i = 0; i < 4; i++) {
              bar(end, -1.21, y + 1.61 + i * .131, .087, 1.24, .043, .125, m.zinc);
            }
          }
        }
        const pipe = depth / 2 - .378;
        m.zinc.chain([end(pipe, h - .126, .045), end(pipe, h - .373, .125),
          end(pipe, .371, .125), end(pipe, .112, .35)], .103, 6);
      }
      foldedRoof(f, w, depth, h, rise, roof);
      access(f, (1 / cols - 1) * w / 2, floors);
      return { f, w, depth, h };
    }
    // Partial west and east runs, opposite one another across the short
    // alley. Two bare concrete strips remain beyond their respective ends.
    const west = range(rows[0], 2, .012, .541, 1, 5, .133, m.shell);
    const east = range(rows[1], 2, .335, .907, 2, 5, .164, m.shell);
    const cross = range(rows[2], 3, .017, .982, 2, 9, .217, m.shell);
    const north = range(rows[3], 3, .003, .997, 2, 9, .374, m.shell);
    range(rows[4], 3, .017, .973, 1, 6, .581, m.oxide);
    bar(axis, 21.578, .019, -6.817, 14.67, .044, 6.89, m.flags);
    bar(axis, 1.931, .018, -16.81, 10.26, .047, 7.05, m.flags);

    // Two darker stacks on the former bay, with open slots between them.
    for (let pile = 0; pile < 2; pile++) {
      const x = 21.151 + pile * 3.845;
      for (let layer = 0; layer < 4 + pile; layer++) {
        const h = .116 + layer * .144;
        for (const side of [-1, 1]) {
          bar(axis, x + side * .985, h, -6.9, .172, .134, 4.01, m.dark);
        }
        bar(axis, x, h + .065, -6.9, 2.62, .029, 4.11, pile === 1 ? m.zinc : m.apron);
      }
    }

    // Corrugated returns and drip edges break up the pale roofs facing the
    // river. The north row is deeper and has a covered walk on one side.
    const { f, w } = north;
    const cut = 7.83;
    // The upper landing needs a clear stairwell. Stop the walk canopy
    // before the stringers and keep braces above the ground-floor doors.
    bar(f, cut / 2, 3.052, 1.028, w - cut, .126, 2.103, m.blue);
    bar(f, cut / 2, 2.936, 1.988, w - cut + .031, .127, .16, m.zinc);
    for (let i = 0; i < 6; i++) {
      const x = -w / 2 + cut + i * (w - cut) / 6;
      m.zinc.strut(f(x, 3.13, .04), f(x, 3.13, 2.036), .054);
    }
    for (let j = 0; j < 11; j++) {
      const u = (j / 10 - .5) * (w - .389);
      if (j < 3) continue;
      m.zinc.strut(f(u, .007, 1.879), f(u, 3.025, 1.879), .104);
      m.zinc.strut(f(u, 2.369, 1.879), f(u, 3.044, 1.21), .073);
      if (j % 2 === 0) bar(f, u, 2.975, 1.006, 1.117, .045, .124, m.warm);
    }
    for (const row of [west, east, cross, north]) {
      for (const sign of [-1, 1]) {
        const x = sign * (row.w / 2 - .295);
        m.blue.strut(row.f(x, .21, .069), row.f(x, row.h - .035, .069), .094);
        if (row.h < 5) continue;
        bar(row.f, x, row.h - .317, .113, .157, .093, .156, m.zinc);
        bar(row.f, x, row.h - .382, .111, .102, .054, .114, m.warm);
      }
    }
    // One open lane survives between the north block and the two short
    // rows. Offset the concrete slabs and joints to match the skew corner.
    bar(axis, 13.42, -.025, -27, 33.18, .107, 9.13, m.flags);
    for (let i = 1; i < 9; i++) {
      const x = -3.17 + i * 3.687;
      bar(axis, x, .036, -27, .041, .016, 9.11, m.apron);
    }
    bar(axis, 32.021, -.022, -18.948, 2.024, .111, 37.4, m.flags);
    bar(axis, 30.987, .026, -18.948, .087, .081, 37.46, m.zinc);
    for (let i = 0; i < 8; i++) {
      const z = -35.31 + i * 4.637;
      bar(axis, 32.021, .036, z, 2.01, .009, .039, m.apron);
      if (i % 3 === 0) {
        bar(axis, 31.36, .051, z + .65, .392, .04, .761, m.dark);
        for (let n = -3; n <= 3; n++) {
          bar(axis, 31.36, .074, z + .65 + n * .09, .396, .02, .041, m.zinc);
        }
      }
    }
    for (const row of [north, cross, east]) {
      const side = row.f;
      const x = row.w / 2;
      // Simple service screens mounted clear of the end windows.
      for (const d of [-.54, -3.18]) {
        bar(side, x + .245, 1.004, d, .469, .688, .914, m.zinc);
        bar(side, x + .494, 1.004, d, .032, .587, .805, m.dark);
        for (let j = 0; j < 5; j++) {
          bar(side, x + .535, .79 + j * .105, d, .059, .037, .771, m.shell);
        }
        for (const offset of [-.33, .33]) {
          m.zinc.strut(side(x + .021, .241, d + offset), side(x + .387, .668, d + offset), .045);
        }
      }
    }
    for (const member of Object.values(m)) member.flush();
    return group();
  },
};
