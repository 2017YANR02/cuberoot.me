import type { Material, Mesh } from 'three';
import {
  block, front, length, localFace, offsetPoint, panel, wordmark, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Sichuan North Road 1318. District planning notice, attached site plan
// and west/north elevations, 1:400. The five-level podium is 23.35 m high.
// https://www.shhk.gov.cn/xwzx/002002/20190128/37db5b0c-6cbc-4037-99e7-417cf2e0812d.html
// The SIP photo and tenant plan show the curved NW office bay, the two
// pale breaks in the curtain and the service core projecting to the east.
// https://www.shhk.gov.cn/qyfwy/030003/030003007/20240708/67ba02ee-876a-4e52-9196-9924cfb6619c.html
// The planning sheet indicates 29 physical floors. Use the advertised
// 3.9 m office pitch above the podium. Roof equipment heights are estimates.
// https://www.hksbgj.cn/  (typical floor, office door and street address)
const way = 326196925;
const grade = .454, parapet = grade + 23.35, office = grade + 21.7;
const pitch = 3.9, roof = office + 24 * pitch;
const west = localFace(0, 0, 0);
const north = localFace(-35.46, -25.46, Math.PI / 2);

// Work along the surveyed Sichuan North Road edge. In this frame the
// long axis points south, the other points out to the west pavement.
function quarter(u: number, d: number, r: number, n: number): Plan {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i * Math.PI / (2 * n);
    return [u - r * Math.sin(t), d + r * Math.cos(t)];
  });
}
function out(path: Plan, reach: number) {
  const loop = [path[path.length - 1], ...path, path[0]];
  return path.map((_, i) => offsetPoint(loop, i + 1, -reach));
}
const lift = ([x, z]: Point, h: number): Vec3 => [x, h, z];
const screen = quarter(-22.5, -13.68, 12.96, 14);
const base: Plan = [
  [35.43, -.72], ...screen, [-35.46, -18.54], [-33.82, -20.54],
  [-33.82, -35.03], [-16.23, -35.03], [-16.23, -37.67], [19.49, -37.67],
  [19.49, -36.71], [29.56, -36.71], [29.56, -5.43], [35.43, -5.43],
];
const tower: Plan = [
  [29.02, -4.15], ...quarter(-23.48, -12.14, 7.99, 9),
  [-31.47, -29.06], [-9.92, -29.06], [-9.92, -33.53],
  [14.22, -33.53], [14.22, -29.06], [29.02, -29.06],
];

// Map whole bays, including the two returns of the lift core. A single
// continuous glazing surface carries the office daylight and night grid.
function glazing(path: Plan, low: number, high: number, units: number, glass: Members, post: Members) {
  let start = 0;
  path.forEach((a, i) => {
    const b = path[(i + 1) % path.length];
    const count = Math.max(1, Math.round(length(a, b) / 1.52));
    glass.quad(lift(a, low), lift(a, high), lift(b, high), lift(b, low),
      start, 0, start + count, units);
    start += count;
    for (let j = 0; j < count; j++) {
      const x = a[0] + (b[0] - a[0]) * j / count;
      const z = a[1] + (b[1] - a[1]) * j / count;
      post.strut([x, low, z], [x, high, z], .068, 4, .098);
    }
  });
}

// Three folded faces on each projecting sill. Keep the hem continuous
// through the rounded corner, including the short edges of the returns.
function shelves(silver: Members, graphite: Members) {
  const back = out(tower, -.029), edge = out(tower, .342);
  for (let i = 0; i <= 24; i++) {
    const y = office + i * pitch;
    tower.forEach((_, j) => {
      const k = (j + 1) % tower.length;
      const top = y + .087, low = y - .112;
      graphite.quad(lift(back[j], low), lift(edge[j], low), lift(edge[k], low), lift(back[k], low));
      silver.quad(lift(edge[j], low), lift(edge[j], top), lift(edge[k], top), lift(edge[k], low));
      silver.quad(lift(edge[j], top), lift(back[j], top), lift(back[k], top), lift(edge[k], top));
    });
  }
}

// The new glazed corner turns an arc of 90 degrees. Each diagonal has
// its ends on two adjacent mullion stations. Keep the crossing strips
// embedded in the glass rather than suspending them above the chord.
function lattice(gold: Members, silver: Members, bottom: number) {
  const stations = out(base, .019).slice(1, screen.length + 1);
  const rows = 12;
  for (let j = 1; j < stations.length; j++) {
    const a = stations[j - 1], b = stations[j];
    for (let row = 0; row < rows; row++) {
      const y = bottom + row * (parapet - bottom - .144) / rows;
      const t = bottom + (row + 1) * (parapet - bottom - .144) / rows;
      const heavy = (row - j) % 4 === 0;
      gold.strut(lift(a, y), lift(b, t), heavy ? .094 : .044);
      gold.strut(lift(b, y), lift(a, t), (row + j) % 4 === 1 ? .096 : .047);
    }
    silver.strut(lift(a, parapet - .16), lift(b, parapet - .16), .32);
  }
  for (const p of [stations[0], stations[stations.length - 1]]) {
    silver.strut(lift(p, bottom - .093), lift(p, parapet - .1), .347);
  }
}

// The Wujin Road blades turn outward above the shop windows to form
// the underside of the entrance hood. Widths read from the elevation.
function blades(bronze: Members, silver: Members, bottom: number) {
  const along = (p: Face, x: number, start: number, end: number, reveal: number) => {
    const profile = [
      [start, -.033], [start, reveal], [end, reveal], [end, -.033],
    ];
    if (p === north) profile.splice(1, 1, [start, 2.42], [start + .29, 1.34],
      [start + .96, .77], [start + 1.84, reveal]);
    const face = (i: number, sign: number) => {
      const [h, d] = profile[i];
      return p(x + sign * .045, h, d);
    };
    for (let k = 1; k < profile.length; k++) {
      const a = k - 1;
      const trim = k === profile.length - 2 ? silver : bronze;
      trim.quad(face(a, -1), face(a, 1), face(k, 1), face(k, -1));
      for (const side of [-1, 1]) {
        const [i, j] = side === 1 ? [k, a] : [a, k];
        const top = profile[j][0], low = profile[i][0];
        if (top === low) continue;
        const l = p(x + side * .045, low, -.026);
        const h = p(x + side * .045, top, -.026);
        bronze.quad(l, face(i, side), face(j, side), h);
      }
    }
  };
  for (let i = 0; i < 78; i++) {
    const x = -22.19 + i * .731;
    if (x > 11 && x < 17.1) continue;
    along(localFace(0, -.72, 0), x, bottom, parapet - .16, .504);
  }
  for (let i = 0; i < 30; i++) {
    const x = -8.92 + .682 * i;
    if (x < 5) {
      const p = localFace(-33.82, -25.46, Math.PI / 2);
      along(p, x, bottom, parapet - .173, .446);
    } else if (x > 7.06) along(north, x, bottom, parapet - .173, .469);
  }
}

// The site alphabet has the other five characters. Trace the open strokes
// of 盛 on the same cap line, including the low four-stroke vessel.
function sheng(strokes: Members, sign: Face) {
  const paths: Plan[] = [
    [[.05, .84], [.896, .84]], [[.17, .85], [.159, .595], [.066, .44]],
    [[.16, .69], [.404, .69], [.375, .526], [.25, .526]],
    [[.506, .998], [.545, .76], [.629, .606], [.768, .475], [.88, .458], [.938, .57]],
    [[.831, .764], [.722, .619], [.565, .505], [.421, .444]],
    [[.699, .988], [.802, .909]],
    [[.154, .033], [.154, .347], [.836, .347], [.836, .033]],
    [[.382, .045], [.382, .344]], [[.611, .045], [.611, .344]], [[0, .043], [1, .043]],
  ];
  for (const line of paths) {
    const p = (i: number) => sign(-7.62 + 1.91 * line[i][0], 18.91 + 1.94 * line[i][1], .622);
    for (let i = 1; i < line.length; i++) strokes.strut(p(i - 1), p(i), .146);
  }
}

export const bankA01: ShanghaiSite = {
  key: 'bankA01',
  ways: [way],
  build(lots, material, font) {
    const { g, finish, group, outline } = block('Shanghai International Plaza', [-1790, 3], lots, material);
    const plan = outline(way);
    const [nw, ne, se, sw] = plan;
    if (plan.length !== 4 || Math.abs(length(sw, nw) - 74.33) > .25 ||
        Math.abs(length(nw, ne) - 42.02) > .25 || se[0] < sw[0]) throw Error('Recheck SIP street corner');
    const street = front(sw, nw);
    const [x, , z] = street(0, 0);
    const theta = Math.atan2(sw[1] - nw[1], sw[0] - nw[0]);
    const glass = new Members(g, curtain(finish('Cyan office glass', 0x2e6178, .33, .185, .001), 'ifc'));
    const display = new Members(g, curtain(finish('Shop displays', 0x62838b, .23, .214, .001), 'entrance'));
    const silver = new Members(g, finish('Bright aluminium', 0xbfcace, .54, .32, .109));
    const bronze = new Members(g, finish('Champagne louvres', 0xb48b55, .47, .343, .194));
    const graphite = new Members(g, finish('Shadow reveals', 0x25343b, .38, .39, .032));
    const ivory = new Members(g, finish('Frosted glass', 0xb4d0d1, .172, .21, .327));
    const letters = new Members(g, finish('Opal letters', 0xfff5de, .01, .28, 1.68));
    const stone = finish('Warm limestone', 0xb5ad9d, .064, .759, .07);
    const sun = finish('Interior brass light', 0xffce91, .032, .317, .734);
    const box = (m: Material, w: number, h: number, depth: number, u: number, y: number, d: number) =>
      g.box([w, h, depth], [u, y, d], m);

    // The NW corner retracts behind the pavement. Keep the nearby
    // pedestrian route and two carriageways clear of the three risers.
    g.extrude({ points: out(base, 2.52) }, -.424, .594, stone);
    g.extrude({ points: out(base, 2.074) }, .147, .173, graphite.material);
    g.extrude({ points: out(base, 1.61) }, .3, grade - .3, stone);
    const soffit = grade + 4.08;
    const shop = out(base, -.753);
    glazing(shop, grade - .032, soffit, 1, display, graphite);
    g.extrude({ points: out(base, .119) }, soffit - .06, .389, silver.material);
    g.extrude({ points: out(base, .253) }, soffit + .234, .079, letters.material);
    glazing(base, soffit + .21, parapet - .087, 4 * 4.32, glass, graphite);
    g.extrude({ points: out(base, .055) }, parapet - .21, .21, stone);
    // The main office stack starts directly on the podium roof. Keep the
    // as-built street elevations continuous where its base lies behind it.
    const faceStart = soffit + .283;
    lattice(bronze, silver, faceStart);
    blades(bronze, silver, faceStart);
    for (const u of [-19.8, -14.4, -8.96, -3.52, 1.92, 7.36, 10.6, 17.54, 22.85, 28.16, 33.5]) {
      box(stone, .403, 4.15, .678, u, 2.48, -1.204);
    }
    // Silver-edged entrance blade at 1318 and the office's inset doors.
    const door = 14.05;
    box(ivory.material, 6.11, parapet - 4.98, .33, door, (parapet + 4.78) / 2, -.594);
    for (let i = 0; i < 7; i++) box(silver.material, 6.21, .068, .436, door, 5.09 + i * 3, -.566);
    for (const s of [-1, 1]) {
      box(stone, .723, 4.116, 1.165, door + s * 3.21, 2.478, -.948);
      box(silver.material, .076, 3.713, .138, door + s * 1.26, 2.281, -1.334);
      box(bronze.material, .067, 1.02, .089, door + s * .16, 1.631, -1.284);
      for (const h of [1.19, 2.066]) box(bronze.material, .048, .052, .196, door + s * .16, h, -1.387);
      box(letters.material, .073, .058, 2.253, door + s * 1.14, 4.076, -.529);
    }
    box(graphite.material, 6.02, .212, 3.15, door, 4.172, -.271);
    box(sun, 5.61, .48, .091, door, 3.707, -1.433);
    box(silver.material, 5.69, .069, .18, door, 3.45, -1.364);
    box(graphite.material, .623, .328, .049, door - 3.21, 1.984, -.357);
    wordmark(g, west, font, '1318', [door - 3.21, 1.984, -.335], .49, .137, letters.material,
      { depth: .016, weight: 0, curveSegments: 1 });
    for (let j = 0; j < 6; j++) {
      const u = -19.31 + j * 5.39;
      box(sun, 4.93, .67, .084, u, 3.69, -1.437);
      box(graphite.material, 4.99, .061, .217, u, 3.31, -1.366);
    }
    // Wujin Road lettering and the shorter return over the corner shops.
    const sign = localFace(-33.82, -25.46, Math.PI / 2);
    panel(g, sign, [13.78, 2.154, .186], [-1.13, 19.878, .506], graphite.material);
    sheng(letters, sign);
    wordmark(g, sign, font, '邦国际大厦', [.069, 19.87, .57], 11.03, 1.92, letters.material,
      { depth: .145, weight: 0, curveSegments: 1 });
    panel(g, north, [5.06, .214, 2.474], [9.369, faceStart - .096, 1.18], bronze.material);

    glazing(tower, office, roof + 2.98, (24 + 2.98 / pitch) * 4.32, glass, graphite);
    shelves(silver, graphite);
    for (const [p, w] of [[localFace(-19.95, -4.15, 0), 5.925],
      [localFace(-31.47, -15.39, Math.PI / 2), 5.703]] as const) {
      const h = roof - office + 1.331;
      panel(g, p, [w, h, .423], [0, office + h / 2, .214], ivory.material);
      for (const side of [-1, 1]) panel(g, p, [.303, h, .578], [side * w / 2, office + h / 2, .218], silver.material);
      for (let j = 1; j <= 24; j++) panel(g, p, [w, .113, .158], [0, office + j * pitch, .419], graphite.material);
    }
    box(graphite.material, 8.47, 8.21, .55, 24.74, roof - 5.82, -3.927);
    wordmark(g, west, font, 'SIP', [24.74, roof - 5.81, -3.681], 7.325, 5.49, letters.material,
      { depth: .19, weight: 0, curveSegments: 2 });

    g.extrude({ points: out(tower, .015) }, roof + 2.845, .247, graphite.material);
    g.extrude({ points: out(tower, .113), holes: [out(tower, -.353)] }, roof + 3.06, .631, silver.material);
    box(silver.material, 18.81, 5.1, 11.8, 2, roof + 5.563, -22.02);
    box(graphite.material, 19.093, .242, 12.21, 2, roof + 8.121, -22.02);
    for (let j = 0; j < 5; j++) {
      box(graphite.material, 17.96, .188, .221, 2, roof + 4.05 + j * .689, -16.11);
    }
    for (const side of [-1, 1]) for (let j = 0; j < 4; j++) {
      const u = side * (13.94 + j * 3.169);
      box(stone, 2.741, 1.831, 5.346, u, roof + 3.971, -17.515);
      for (let k = 0; k < 6; k++)
        box(graphite.material, 2.441, .073, .163, u, roof + 4.898, -19.625 + k * .826);
    }
    for (const batch of [glass, display, silver, bronze, graphite, ivory, letters]) batch.flush();
    const result = group();
    for (const m of result.children as Mesh[]) m.geometry.rotateY(-theta).translate(x, 0, z);
    return result;
  },
};
