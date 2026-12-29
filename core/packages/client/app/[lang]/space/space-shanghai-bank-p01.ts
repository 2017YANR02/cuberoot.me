import { DoubleSide } from 'three';
import {
  between, block, front, length, localFace, planPoint, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pair, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Qiantan Shang, 11-01 / B3. 2023 revised site plan, three above-grade
// levels, a 23.95 m envelope, west steps and a 2.70 m wide north link.
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2023/265/317046.html
// https://www.openstreetmap.org/way/1375762982
// Site photographs and design views. Estimate rib rake, glazing module,
// lobby fittings and evening lighting. The green strips follow aerial imagery.
// https://www.quanhuaoffice.com/office/3375.html
// https://www.fanghuitong.net/loupan/1423.html
const way = 1375762982;
const ground = -.35, floor = -.12, gallery = 4.75;
const soffit = ground + 9.15, upper = ground + 10.35;
const ceiling = ground + 21.45, parapet = ground + 23.95;

export const bankP01: ShanghaiSite = {
  key: 'bankP01',
  ways: [way],
  build(lots, material) {
    const anchor: Point = [-2536.65, 10297.3];
    const { g, outline, finish, group } = block('Qiantan Shang B3 Conference Centre', anchor, lots, material);
    const parcel = outline(way);
    const [nw, ne] = parcel;
    const yaw = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const frame = localFace(...nw, yaw);
    const pt = (x: number, z: number) => planPoint(frame, x, z);
    const project = (path: Plan) => path.map(([x, z]) => pt(x, z));
    const m = {
      blue: new Members(g, curtain(finish('smoky crystal panels', 0x688296, .38, .18), 'entrance')),
      clear: new Members(g, architecturalGlass(finish('foyer low iron', 0x708c99, .31, .16))),
      rib: new Members(g, exteriorFinish(finish('bright aluminium flutes', 0xd2d6d8, .48, .34, .081), 'aluminium')),
      side: new Members(g, finish('shadow returns', 0x6f7e89, .51, .33, .033)),
      steel: new Members(g, finish('steel frames', 0x303e48, .45, .37, .023)),
      stone: new Members(g, exteriorFinish(finish('travertine', 0xcfc8b7, .073, .53, .065), 'ashlar')),
      timber: new Members(g, finish('oak acoustic lining', 0x976947, .09, .58, .105)),
      glow: new Members(g, finish('warm diffusers', 0xffd89e, .09, .36, 1.18)),
      ice: new Members(g, finish('cool cove lights', 0xd3e9ff, .04, .37, .71)),
      green: new Members(g, exteriorFinish(finish('roof sedum', 0x697e4a, .03, .84, .014), 'terrace')),
    };
    m.green.material.side = m.rib.material.side = m.side.material.side = m.glow.material.side = m.ice.material.side = DoubleSide;
    const plate = (mat: Members, path: Plan, base: number, top: number) =>
      g.extrude({ points: project(path) }, base, top - base, mat.material);
    const solid = (mat: Members, x: number, z: number, w: number, d: number, y: number, h: number) =>
      box(mat, frame, x, y + h / 2, z, w, h, d);
    const lower: Plan = [[2.32, 1.22], [29.41, 3.86], [29.1, 44.6], [-4.06, 44.79], [-2.74, 31.04], [.52, 16.28]];
    const skirts: Plan = [[1.66, .92], [30.84, 3.46], [29.95, 45.58], [-4.7, 45.59], [-3.42, 31.02], [-.2, 16.17]];
    const rim: Plan = [[.06, 1.02], [30.63, 3.59], [29.69, 45.51], [-8.68, 45.82], [-6.62, 30.83], [-3.71, 15.53]];
    const core: Plan = [[6.6, 6.92], [26.14, 6.92], [26.14, 38.56], [5.06, 38.56], [5.06, 18.2]];
    g.extrude({ points: parcel }, -.48, floor + .48, m.stone.material);
    plate(m.timber, core, floor, soffit);
    plate(m.side, lower, gallery - .28, gallery);
    plate(m.steel, skirts, soffit - .26, soffit);
    plate(m.steel, rim, ceiling - .42, ceiling);

    // Raised conference hall. Each bay spans a slightly different pair
    // of bottom and top stations, so the southwest corner leans over the
    // drop-off while the long eastern facade is almost plumb.
    const bays = [18, 25, 22, 8, 9, 9];
    const heights = [soffit, upper, 13.55, 17.12, ceiling, parapet];
    for (let side = 0; side < lower.length; side++) {
      const next = (side + 1) % lower.length;
      const start = skirts[side], end = skirts[next], a = rim[side], b = rim[next];
      const n = bays[side], w = length(start, end);
      const skin = (t: number, y: number, out = 0): Vec3 => {
        const q = (y - soffit) / (parapet - soffit);
        const p = between(start, a, q), r = between(end, b, q);
        const [x, z] = between(p, r, t), dist = length(p, r);
        return frame(x + out * (r[1] - p[1]) / dist, y, z + out * (p[0] - r[0]) / dist);
      };
      for (let i = 0; i < n; i++) {
        const t = i / n, u = (i + 1) / n;
        const r = Math.abs(t - .5) * 2;
        // The narrow edge facing the street reads silver. The deep folded
        // returns catch the blue sky and become dark troughs at grazing angles.
        const d = .38 + .16 * r + .085 * Math.sin(i * .64 + side);
        const half = (.12 + .025 * r) / w;
        const fin = (edge: number, h: number, front: boolean) =>
          skin(t + edge * half, h, front ? d * (.85 + .15 * (h - soffit) / (parapet - soffit)) : -.041);
        const l = fin(0, soffit, true), h = fin(0, parapet, true);
        const j = fin(2, soffit, true), k = fin(2, parapet, true);
        const L = fin(0, soffit, false), H = fin(0, parapet, false);
        const J = fin(2, soffit, false), K = fin(2, parapet, false);
        m.rib.quad(l, h, k, j);
        m.side.quad(l, L, H, h);
        m.side.quad(j, k, K, J);
        m.rib.quad(h, H, K, k);
        m.side.quad(l, j, J, L);
        for (let course = 0; course < heights.length - 1; course++) {
          const y = heights[course], y1 = heights[course + 1];
          const panel = y >= ceiling ? m.clear : m.blue;
          const x = 40 * side + i;
          panel.quad(skin(t, y), skin(t, y1), skin(u, y1), skin(u, y), x, course / 4, x + 1, (course + 1) / 4);
          m.steel.quad(skin(t, y, .021), skin(t, y + .064, .021), skin(u, y + .064, .021), skin(u, y, .021));
        }
        m.rib.strut(skin(t, parapet, .028), skin(u, parapet, .028), .103);
        if (side > 1 && i % 5 !== 1) {
          m.glow.quad(skin(t + half * 2, soffit + .27, .023), skin(t + half * 2, soffit + .48, .023),
            skin(u, soffit + .48, .023), skin(u, soffit + .27, .023));
        }
        if ((side + i) % 4 === 0) {
          const top = 11.1 + .37 * Math.sin(i * .72);
          m.ice.strut(skin(t + half * 2, upper, d * .66), skin(t + half * 2, top, d * .69), .058);
        }
      }
      // A second, transparent skin at pavement level leaves the deep
      // lobby and its ceiling coffers visible from both streets.
      const p = pt(...lower[side]), q = pt(...lower[next]);
      const f = front(p, q), span = length(p, q), pitch = span / n;
      for (const [y, y1] of [[floor, gallery - .28], [gallery, soffit - .26]]) {
        sheet(m.clear, f, y, y1, -span / 2, span / 2, 0);
        for (let i = 0; i < n; i++) {
          const x = -span / 2 + i * pitch;
          m.steel.strut(f(x, y, -.029), f(x, y1, -.029), .078);
          if (i % 4 === 2) {
            box(m.stone, f, x, (y + y1) / 2, -.76, .36, y1 - y, .52);
            m.rib.strut(f(x, y, -.448), f(x, y1, -.448), .082);
          }
          if ((i + side * 5) % 7 < 4) {
            const lamp = (i + side) % 3 ? m.glow : m.ice;
            box(lamp, f, x + pitch * .5, y1 - .16, -1.63, pitch * .71, .074, .19);
          }
        }
        box(m.steel, f, 0, y1 - .14, .013, span, .23, .154);
        box(m.rib, f, 0, y + .11, .006, span, .14, .105);
        box(m.timber, f, 0, y1 - .071, -1.83, span * .93, .131, 3.31);
      }
      box(m.side, f, 0, gallery - .13, .066, span, .28, .21);
      if (side === 2 || side === 3) box(m.glow, f, 0, gallery - .214, .185, span - .21, .055, .031);
    }

    // Chamfered foyer entrances, full-height bronze jambs, warm wall washes
    // and a ribbon of suspended pendants above the east reception counter.
    const portal = (f: Face, centre: number, count: number) => {
      const w = count * 2.42;
      box(m.steel, f, centre, floor + 3.48, 1.25, w + 1.48, .21, 3.18);
      box(m.rib, f, centre, floor + 3.5, 2.84, w + 1.48, .14, .064);
      box(m.glow, f, centre, floor + 3.36, 2.29, w + .96, .063, .086);
      reveal(m.timber, f, centre - w / 2, centre + w / 2, floor, floor + 3.39, -.87, .2);
      for (let i = 0; i < count; i++) {
        const u = centre + (i + .5 - count / 2) * 2.42;
        sheet(m.clear, f, floor, floor + 3.16, u - 1.19, u + 1.19, .22);
        for (const s of pair) {
          box(m.steel, f, u + s * 1.16, floor + 1.72, .255, .105, 3.44, .143);
          box(m.rib, f, u + s * .129, floor + 1.33, .328, .052, .86, .075);
        }
        box(m.rib, f, u, floor + 3.13, .25, 2.32, .084, .135);
      }
    };
    const entry = front(pt(...lower[3]), pt(...lower[4]));
    portal(entry, -.71, 3);
    const curb = front(parcel[3], parcel[4]);
    box(m.stone, curb, -.51, -.35, .34, 10.24, .23, .76);
    box(m.glow, curb, -.51, -.269, .725, 9.86, .045, .021);
    // Backlit acoustic fins around the west foyer. Each bank of timber
    // stops at the mezzanine soffit, with pendant drops at the landings.
    for (let i = 0; i < 38; i++) {
      const z = 18.58 + i * .526;
      const h = 1.32 + .46 * Math.sin(i * .54);
      solid(i % 9 === 2 ? m.rib : m.timber, 4.89, z, .286, .217, floor, soffit - floor);
      if ((i + 1) % 5 !== 0) {
        solid(m.glow, 4.81, z + .173, .074, .041, 1.21, h);
        solid(m.glow, 4.81, z + .173, .074, .041, gallery + .67, h * 1.23);
      }
    }
    for (let i = 0; i < 19; i++) {
      const q = (i + .5) / 19, x = 2.56 + 1.41 * Math.sin(Math.PI * 2 * q);
      const z = 33.19 + 7.53 * q, y = 3.16 + .56 * Math.sin(i * .81);
      m.steel.strut(frame(x, y, z), frame(x, gallery - .275, z), .029);
      solid(i % 6 === 1 ? m.ice : m.glow, x, z, .147, .147, y - .63, .63);
    }
    // A diagonal public stair behind the glazed south corner.
    const foyer = localFace(...pt(5.5, 41.42), yaw - .14);
    const flight = (i: number) => foyer(-5.1 + i * .351, floor + i * (gallery - floor) / 29, 0);
    for (let i = 1; i <= 29; i++) {
      const x = -5.1 + (i - .5) * .351, y = floor + i * (gallery - floor) / 29;
      box(m.timber, foyer, x, y - .063, 0, .351, .126, 2.16);
      if (i % 3 === 1) box(m.glow, foyer, x - .18, y - .045, 0, .035, .045, 2.11);
    }
    const low = flight(0), high = flight(29);
    const edge = (a: Vec3, h: number, t: number): Vec3 =>
      [a[0] - Math.sin(yaw - .14) * t, a[1] + h, a[2] + Math.cos(yaw - .14) * t];
    for (const dir of pair) {
      const z = dir * 1.052;
      m.clear.quad(edge(low, 0, z), edge(high, 0, z), edge(high, 1.12, z), edge(low, 1.12, z));
      m.rib.strut(edge(low, 1.13, z), edge(high, 1.13, z), .081);
      m.steel.strut(edge(low, -.154, z), edge(high, -.154, z), .195);
    }
    portal(front(pt(...lower[0]), pt(...lower[1])), 9.4, 1);
    for (const s of pair) {
      const z = s > 0 ? 39.3 : 6.22;
      for (let i = 0; i < 20; i++) {
        const x = 6.95 + .945 * i;
        solid(i % 5 === 0 ? m.rib : m.timber, x, z, .39, .48, floor, soffit - floor);
        if (i % 5 !== 2) solid(m.glow, x - .28, z + s * .08, .115, .205, gallery + .14, 2.72);
      }
      solid(m.stone, 16, z + s * 1.68, 8.9, 1.11, floor, 1.03);
      solid(m.timber, 16, z + s * 1.68, 9.13, 1.23, floor + 1.03, .103);
    }
    for (let j = 0; j < 16; j++) {
      const z = 8 + 1.98 * j;
      const y = 7.04 + .41 * Math.sin(.83 * j);
      m.steel.strut(frame(27.61, y, z), frame(27.61, soffit - .29, z), .032);
      solid(m.glow, 27.61, z, .34, .34, y - .34, .34);
      solid(m.timber, 26.5, z, .29, .48, floor, soffit - floor);
    }

    // West stair to the second floor. Two runs share a landing, with a
    // continuous glass balustrade and recessed lights under the handrail.
    const stair = front(pt(...lower[4]), pt(...lower[5]));
    const rise = (gallery - floor) / 30, step = .394;
    const level = (i: number) => floor + rise * i;
    const tread = (i: number) => 6.56 - step * i - (i >= 15 ? 1.31 : 0);
    for (let i = 0; i < 30; i++) {
      const l = tread(i), r = tread(i + 1), h = level(i + 1);
      box(m.stone, stair, (l + r) / 2, (h + floor) / 2, 1.92, l - r, h - floor, 3.58);
      box(m.side, stair, l - .03, h + .006, 1.92, .056, .018, 3.53);
      if (i % 3 === 1) box(m.glow, stair, l + .014, h - .091, 1.92, .034, .043, 2.92);
      if (i % 3 === 0) m.rib.strut(stair(l, h, 3.69), stair(l, h + 1.14, 3.69), .07);
    }
    for (const [a, b] of [[0, 14], [14, 15], [15, 30]]) {
      const l = tread(a), r = tread(b), y = level(a), y1 = level(b);
      m.clear.quad(stair(l, y, 3.7), stair(r, y1, 3.7), stair(r, y1 + 1.23, 3.7), stair(l, y + 1.23, 3.7));
      m.rib.strut(stair(l, y + 1.23, 3.7), stair(r, y1 + 1.23, 3.7), .105);
    }
    box(m.stone, stair, tread(30) - 1.04, gallery - .16, 1.86, 2.08, .32, 3.7);
    box(m.side, stair, tread(30) - 1.04, (floor + gallery) / 2, 3.24, .31, gallery - floor, .33);

    // The two bridges are owned only by B3. Station zero is the opening
    // on the adjacent tower, measured in Shanghai world space. Intersect
    // the B3 glazing plane along the tower normal to keep both ends seated.
    function link(from: Vec3, normal: Point, side: number, width: number, panels: number) {
      const p = pt(...lower[side]), q = pt(...lower[(side + 1) % lower.length]);
      const dx = q[0] - p[0], dz = q[1] - p[1];
      const x = from[0] - anchor[0], z = from[2] - anchor[1];
      const [nx, nz] = normal;
      const run = ((p[0] - x) * dz - (p[1] - z) * dx) / (nx * dz - nz * dx);
      const start = from[1] - g.group.position.y;
      const half = width / 2;
      const bridge = (d: number, across: number, h: number): Vec3 => [
        x + nx * d - nz * across, start + (gallery - start) * d / run + h, z + nz * d + nx * across,
      ];
      const left = -.076, right = run + .46;
      const tx = x + nx * run, tz = z + nz * run;
      const entryFrame = front(p, q);
      const centre = ((p[0] - tx) * dx + (p[1] - tz) * dz) / length(p, q) + length(p, q) / 2;
      for (const sign of pair) {
        const jamb = centre + sign * (half - .15);
        box(m.rib, entryFrame, jamb, gallery + 1.74, -.105, .17, 3.48, .29);
        box(m.timber, entryFrame, centre + sign * (half - .38), gallery + 1.79, -.195, .29, 3.58, .146);
        box(m.steel, entryFrame, centre + sign * .102, gallery + 1.46, .052, .058, 1.12, .071);
      }
      box(m.side, entryFrame, centre, gallery + 3.51, -.132, width, .23, .26);
      box(m.glow, entryFrame, centre, gallery + 3.38, .043, width - .34, .06, .08);
      for (const [y, mat] of [[0, m.stone], [3.82, m.steel]] as const) {
        mat.quad(bridge(left, -half, y), bridge(right, -half, y), bridge(right, -half, y - .19), bridge(left, -half, y - .19));
        mat.quad(bridge(left, half, y), bridge(left, half, y - .19), bridge(right, half, y - .19), bridge(right, half, y));
        mat.quad(bridge(left, -half, y), bridge(left, half, y), bridge(right, half, y), bridge(right, -half, y));
        mat.quad(bridge(left, -half, y - .19), bridge(right, -half, y - .19), bridge(right, half, y - .19), bridge(left, half, y - .19));
      }
      for (const sign of pair) {
        const u = sign * (half - .075);
        for (let i = 0; i < panels; i++) {
          const a = left + (right - left) * i / panels, b = left + (right - left) * (i + 1) / panels;
          m.clear.quad(bridge(a, u, .02), bridge(b, u, .02), bridge(b, u, 3.64), bridge(a, u, 3.64));
          m.rib.strut(bridge(a, u, -.19), bridge(a, u, 3.82), .138);
          m.steel.strut(bridge(a, u, 1.11), bridge(b, u, 1.11), .084);
          m.side.strut(bridge(a, u, i % 2 ? .18 : 3.53), bridge(b, u, i % 2 ? 3.53 : .18), .094);
          if (i % 3 !== 2) m.glow.strut(bridge(a, u * .81, .24), bridge(b, u * .81, .24), .07);
        }
        m.rib.strut(bridge(left, u, 3.66), bridge(right, u, 3.66), .18);
        m.ice.strut(bridge(left, sign * half, -.079), bridge(right, sign * half, -.079), .074);
      }
    }
    link([-2551.6287, 4.1, 10246.6203], [.308, .951], 0, 2.7, 13);
    link([-2567.33805, 3.5, 10293.22152], [Math.cos(-.293), Math.sin(-.293)], 5, 3, 9);

    // The 2023 roof plan shows two hipped spans, a staggered south return
    // and a narrow service strip. Keep the equipment below the glass edge.
    for (const z of [14.51, 26.72]) {
      const x = 17.79, y = ceiling, cap = y + .97;
      const a = frame(x - 10.54, y, z - 6.08), b = frame(x + 10.54, y, z - 6.08);
      const c = frame(x + 10.54, y, z + 6.08), d = frame(x - 10.54, y, z + 6.08);
      const peak = frame(x - 5.65, cap, z), end = frame(x + 5.65, cap, z);
      m.stone.quad(a, peak, end, b);
      m.stone.quad(d, c, end, peak);
      m.stone.triangle(a, d, peak);
      m.stone.triangle(b, end, c);
      m.rib.strut(peak, end, .174);
      for (const [p, q] of [[a, peak], [b, end], [c, end], [d, peak]]) m.rib.strut(p, q, .115);
      for (const s of pair) {
        const ex = x + s * 10.52, ridge = x + s * 5.65;
        const outer = (v: number) => frame(ex, y + .027, z + v);
        const inner = (v: number) => frame((ex + ridge) * .5, y + .512, z + v);
        m.green.quad(outer(-5.95), outer(5.95), inner(2.96), inner(-2.96));
      }
    }
    solid(m.stone, 15.76, 36.42, 16.22, 6.07, ceiling, .63);
    solid(m.green, 15.8, 36.42, 15.83, 5.46, ceiling + .63, .056);
    for (const z of [21.93, 32.38]) {
      solid(m.side, 3.32, z, 3.89, 7.35, ceiling, .95);
      for (let i = 0; i < 14; i++) solid(m.rib, 3.32, z + (i - 6.5) * .49, 3.68, .153, ceiling + .95, .187);
    }
    for (const x of [10.3, 15.41, 20.52, 25.63]) {
      solid(m.side, x, 6.08, 4.76, 2.23, ceiling, 1.42);
      for (let i = 0; i < 6; i++) solid(m.steel, x, 7.23, 4.55, .078, ceiling + .17 + i * .20, .086);
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
