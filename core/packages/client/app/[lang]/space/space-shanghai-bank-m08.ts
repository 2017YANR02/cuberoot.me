import * as THREE from 'three';
import { block, front, length, localFace, offsetPoint, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Eastern Harbor International Tower, separate eastern office annex.
// The engineering plan (fig. 5) shows both this outline and a glazed
// ground-floor link across the gap to the tower. The annex height is
// fitted to the published 21 m podium, not an independently surveyed level.
// https://www.openstreetmap.org/way/1322937145
// https://www.hellermanus.com/eastern-harbor-international-tower
// https://www.gbwindows.org/news/201907/12801.html
const annex = 1322937145;
const podium = 21, terrace = 20.18;

export const bankM08: ShanghaiSite = {
  key: 'bankM08',
  ways: [annex],
  build(lots, material) {
    const { g, finish, outline, group } = block('Eastern Harbor International Tower Annex', [526, 14], lots, material);
    const [origin, ...rest] = outline(annex);
    // Keep the NW corner as the origin when reversing the clockwise survey.
    const ring = [origin, ...rest.reverse()];
    if (ring.length !== 9 || ring[1][0] < origin[0] + 20 || ring[3][0] < ring[2][0])
      throw Error('Recheck the Eastern Harbor annex footprint and tower connection');
    const loop = [ring[8], ...ring, origin];
    const inset = (d: number): Plan => ring.map((_, i) => offsetPoint(loop, i + 1, d));
    const frame = localFace(...origin, Math.atan2(ring[1][1] - origin[1], ring[1][0] - origin[0]));
    const stone = finish('pale granite', 0xd3c2ae, .063, .61, .176);
    const joint = finish('stone joints', 0x928578, .15, .59, .112);
    const dark = finish('dark reveals', 0x1c2a35, .29, .41, .068);
    const silver = finish('brushed aluminium', 0xbcbfbd, .54, .35, .139);
    const slate = finish('louvre blades', 0x596974, .45, .39, .106);
    const blue = finish('blue low-E glass', 0x305478, .43, .22, .098);
    const aqua = finish('sky glass', 0x547e9e, .37, .25, .117);
    const amber = finish('warm window light', 0xc8a880, .14, .44, .94);
    const cool = finish('cool window light', 0x8faec2, .18, .31, .66);
    const grass = finish('rooftop lawn', 0x5a784b, .035, .82, .106);

    const rails = new Members(g, silver), blades = new Members(g, slate);
    const lit = new Members(g, amber), frost = new Members(g, cool), tint = new Members(g, aqua);
    const box = (f: Face, m: THREE.Material, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], m);
    function pane(f: Face, m: Members, left: number, right: number, y: number, top: number, d: number) {
      m.quad(f(right, y, d), f(right, top, d), f(left, top, d), f(left, y, d));
    }
    const walls = ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length];
      return { f: front(a, b), span: length(a, b) };
    });

    g.extrude({ points: inset(-.063) }, -.42, .575, joint);
    g.extrude({ points: ring }, .12, terrace - .12, stone);
    g.extrude({ points: inset(-.037), holes: [inset(.38)] }, terrace - .033, podium - terrace - .069, stone);
    g.extrude({ points: inset(-.091), holes: [inset(.418)] }, podium - .115, .115, silver);
    // Mitre the plinth and coping around the re-entrant wing corners too.
    g.extrude({ points: inset(-.061), holes: [inset(.041)] }, .139, .346, slate);
    g.extrude({ points: inset(-.082), holes: [inset(.022)] }, 20.084, .072, silver);
    for (const { f, span } of walls) {
      const n = Math.round(span / 1.48);
      for (let i = 1; i < n; i++)
        box(f, joint, span * (i / n - .5), 10.16, .001, .017, 20.05, .021);
      for (let i = 0; i < 14; i++)
        box(f, joint, 0, .93 + i * 1.45, .002, span - .052, .021, .029);
    }

    // The projecting windows have two glazed facets, each bisected by a
    // narrow mullion. A deep louvre bank interrupts the two blue registers.
    function oriel(f: Face, x: number, bay: number) {
      const triangle = (w: number, d: number, back: number): Plan =>
        [planPoint(f, x - w, back), planPoint(f, x, d), planPoint(f, x + w, back)];
      const bayPlan = triangle(1.74, 1.59, -.091);
      g.extrude({ points: bayPlan }, 4.88, 14.18, blue);
      g.extrude({ points: triangle(1.82, 1.696, -.084) }, 4.79, .158, slate);
      g.extrude({ points: triangle(1.85, 1.718, -.102) }, 18.99, .142, silver);
      for (let wing = 0; wing < 2; wing++) {
        const a = bayPlan[wing], b = bayPlan[wing + 1], side = front(b, a);
        const half = length(a, b) / 2, end = half - .027;
        // A single additional upright closes the shared tip of both facets.
        box(side, silver, 0, 11.984, .065, .094, 14.102, .165);
        for (const y of [6.66, 6.91, 8.13, 12.48, 12.74, 16.38])
          box(side, silver, 0, y, .049, end * 2, .105, .153);
        box(side, slate, 0, 6.78, .019, end * 2 - .04, .224, .099);
        box(side, dark, 0, 14.57, .023, end * 2 - .062, 3.62, .084);
        for (let i = 0; i < 25; i++) {
          const y = 12.81 + i * .145;
          blades.strut(side(-end, y, .087), side(end, y, .087), .145, 4, .068);
        }
        const light = bay === 1 || bay === 5 ? lit : bay === 3 ? frost : tint;
        pane(side, wing ? tint : frost, -end, end, 6.89, 8.136, .012);
        for (let i = 0; i < 2; i++) {
          const start = (i - 1) * end, stop = i * end;
          if (wing || bay % 2)
            pane(side, light, start, stop, 8.106, 12.51, .018);
          if ((bay + i + wing) % 3)
            pane(side, bay === 2 ? frost : tint, start, stop, 16.36, 19.01, .013);
        }
      }
      box(f, silver, x, 11.978, 1.612, .132, 14.129, .168);
      for (const dir of [-1, 1])
        box(f, silver, x + dir * 1.623, 11.967, .046, .119, 14.094, .167);
    }

    function windows(f: Face, x: number, w: number, low: number, top: number, count: number, band: number) {
      const mid = (top + low) / 2, h = top - low, pitch = w / count;
      const left = x - w / 2;
      box(f, dark, x, mid, .023, w + .13, h + .14, .109);
      box(f, blue, x, mid, .082, w, h, .057);
      for (let i = 0; i <= count; i++) {
        const u = left + i * pitch;
        box(f, silver, u, mid, .114, .087, h + .023, .127);
        if (i === count) break;
        const k = (band * 7 + i * 3) % 13;
        if (k < 8) pane(f, k < 2 ? lit : k < 4 ? frost : tint, u, u + pitch, low + .019, top - .789, .119);
        if (k % 3 === 0) pane(f, tint, u, u + pitch, top - .79, top - .02, .123);
      }
      for (const y of [low, top - .79, top])
        box(f, slate, x, y, .116, w + .142, .107, .095);
      box(f, silver, x, low - .058, .091, w + .226, .077, .211);
    }
    // Three folded bays face the arrival court, with a broad stone pier
    // on the east. The rear spacing and return windows are photo estimates.
    for (const index of [0, 6]) {
      const { f } = walls[index];
      const shift = index === 0 ? 1.91 : -.24;
      for (let i = 0; i < 3; i++) {
        const x = shift + (i - 1) * 4.62;
        oriel(f, x, index === 0 ? i : i + 3);
        windows(f, x, 3.31, .345, 4.17, 2, i + index);
      }
      for (let j = 0; j < 4; j++) {
        const x = shift + (j - 1.5) * 4.62;
        box(f, silver, x, 20.18, .059, .53, 1.21, .16);
        for (let i = 0; i < 3; i++) box(f, slate, x, 19.77 + i * .36, .139, .46, .071, .072);
        box(f, joint, x, 4.55, .121, .265, .268, .302);
        box(f, amber, x, 4.415, .19, .209, .044, .133);
      }
    }
    for (const i of [1, 2, 3, 4, 5, 7, 8]) {
      const { span, f } = walls[i];
      const count = i === 8 ? 8 : i === 7 || i === 4 ? 5 : 4;
      const width = Math.min(count * 1.48, span - 1.78);
      if (i !== 8) windows(f, 0, width, i === 7 ? .51 : 1.04, 4.17, count, i + 2);
      if (i !== 8) windows(f, 0, width, 5.46, 8.85, count, i + 3);
      windows(f, 0, width, 10.03, 13.52, count, i + 6);
      windows(f, 0, width, 14.84, 18.58, count, i + 9);
    }

    // A two-storey lobby connects the office wings in the ground-floor
    // daylighting plan. At the two ends the main tower skin is 8.45 and
    // 8.53 m west of this frame. Keep both doors at its entrance slab level.
    const link = -4.238, first = 1.18, last = 15.08;
    const centre = (first + last) / 2, depth = last - first;
    box(frame, joint, link, -.136, centre, 8.715, .573, depth + .164);
    box(frame, blue, link, 4.514, centre, 8.681, 8.786, depth);
    box(frame, silver, link, 8.884, centre, 8.747, .177, depth + .15);
    box(frame, slate, link, 8.993, centre, 8.516, .109, depth - .32);
    for (const sign of [-1, 1]) {
      const door: Face = (u, y, d = 0) => frame(link + u * sign, y, (sign > 0 ? last : first) + d * sign);
      for (let i = -3; i <= 3; i++)
        box(door, silver, i * 1.37, 4.48, .043, .09, 8.69, .198);
      for (const y of [3.24, 4.93, 6.21, 8.09])
        box(door, silver, 0, y, .027, 8.347, .109, .194);
      box(door, dark, 0, 5.59, .032, 8.265, 1.309, .093);
      for (let i = -3; i < 3; i++) {
        const u = i * 1.37;
        if ((i + sign) % 3) pane(door, sign > 0 ? tint : frost, u, u + 1.37, 6.2, 8.11, .018);
        if (i === -3 || i === 2)
          pane(door, i === -3 ? lit : tint, u, u + 1.37, .22, 3.26, .017);
      }
      box(door, dark, 0, 1.708, .064, 4.59, 3.143, .176);
      for (let j = 0; j < 4; j++) {
        const u = (j - 1.5) * 1.099;
        box(door, blue, u, 1.697, .154, 1.048, 3.013, .069);
        box(door, silver, u, .325, .189, 1.062, .226, .091);
        box(door, silver, u + (j % 2 ? -.416 : .416), 1.498, .208, .058, 1.32, .117);
      }
      box(door, slate, 0, 3.451, .883, 5.18, .174, 1.85);
      box(door, silver, 0, 3.448, 1.804, 5.211, .201, .082);
      box(door, amber, 0, 3.36, 1.661, 4.952, .042, .126);
      for (const u of [-1.83, 1.83])
        rails.strut(door(u, 4.87, .018), door(u, 3.463, 1.657), .047, 6);
      for (let j = 0; j < 3; j++) {
        const h = j === 2 ? .241 : .184, reach = 1.73 + j * .384;
        box(door, stone, 0, .155 - j * .169 - h / 2, reach / 2, 5.846 + j * .176, h, reach + .04 - j * .009);
      }
    }

    // The environmental study documents lawn over the annex and VRF
    // outdoor units. Bed extents, condenser layout and night occupancy
    // are estimates, contained inside the stepped roof.
    for (const [u, v, w, d] of [[10.6, 5.26, 17.89, 6.64], [6.5, 13.5, 9.64, 7.93], [16.2, 21.42, 14.12, 6.83]]) {
      box(frame, joint, u, terrace + .043, v, w + .251, .136, d + .251);
      box(frame, grass, u, terrace + .127, v, w, .094, d);
    }
    for (const [u, v, count] of [[17.43, 13.39, 4], [29.35, 13.58, 3]]) {
      box(frame, slate, u, terrace + .085, v, count * 1.96, .223, 1.99);
      for (let j = 0; j < count; j++) {
        const x = u + (j - (count - 1) * .5) * 1.96;
        box(frame, silver, x, terrace + .761, v, 1.674, 1.209, 1.524);
        for (const sign of [-1, 1]) {
          box(frame, dark, x, terrace + .783, v + sign * .763, 1.497, .931, .035);
          for (let i = 0; i < 6; i++)
            blades.strut(frame(x - .738, terrace + .406 + i * .144, v + sign * .779),
              frame(x + .738, terrace + .406 + i * .144, v + sign * .779), .055, 4, .063);
        }
        g.add(new THREE.CylinderGeometry(.602, .658, .131, 12), slate, frame(x, terrace + 1.418, v));
        g.add(new THREE.CylinderGeometry(.546, .546, .06, 12), dark, frame(x, terrace + 1.487, v));
        for (let i = -2; i <= 2; i++) {
          const dx = Math.sqrt(.55 ** 2 - (i * .196) ** 2);
          rails.strut(frame(x - dx, terrace + 1.52, v + i * .196), frame(x + dx, terrace + 1.52, v + i * .196), .041);
        }
      }
    }
    for (const mesh of [rails, blades, lit, frost, tint]) mesh.flush();
    return group();
  },
};
