import { ExtrudeGeometry, Path, Shape, type Material, type Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, front, length, localFace, onFace, panel, wordmark, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 601 Liyang Road. Tianhua's 2024 renovation retained the triangular frame
// but moved the entrance to the west arch. The final three drawings give
// the ground, banquet and room layouts. The last two photos show the two
// projecting six-room wings, recessed rear corner and louvred plant floor.
// https://mydesignplus.cn/Work_detail.asp?ID=3134
// https://www.shhk.gov.cn/xwzx/002008/002008040/20230209/4d9e448a-0c7a-4cc7-8f7c-4991daaa3952.html
// Warm arch outlines and pink vertical strips follow the operating hotel.
// https://www.ahstatic.com/photos/b9g8_ho_02_p_1024x768.jpg
const way = 610570241;
// Dimensions fitted to the plans and elevation photos, in the local frame
// of the long diagonal. The OSM height is derived from 25 storeys, not
// surveyed. Include the double-height lobby and deeper banquet floors.
const h = 3.04, podium = 29.56, salon = podium + 18 * h, roof = salon + 6.84;
const half = 19.59, street = 3.49, wall = localFace(0, 0, 0);
const lift = ([u, d]: Point, y: number): Vec3 => [u, y, d];
const wings: Plan = [
  [-half, -.05], [-27.17, -7.63], [-22.91, -11.89], [-23.91, -12.89],
  [-8.46, -28.34], [-7.46, -27.34], [-.41, -34.39], [.54, -34.39],
  [7.5, -27.43], [8.56, -28.49], [24.01, -13.04], [22.95, -11.98],
  [22.95, -3.41], [half, -.05],
];
const plinth: Plan = [
  [-half, 2.628], ...wings.slice(0, 2), wings[6], wings[7], ...wings.slice(11), [half, 2.628],
];

function surfaces(g: CityGeometry, finish: ReturnType<typeof block>['finish']) {
  return {
    pale: finish('Ivory aluminium cladding', 0xd4cec1, .121, .56, .142),
    ash: finish('Grey window aprons', 0x969796, .277, .409, .082),
    brass: finish('Oxidised bronze', 0x83624d, .553, .33, .063),
    seal: finish('Recesses and frames', 0x242634, .364, .443, .018),
    rooms: new Members(g, curtain(finish('Guest room curtains', 0x435467, .243, .194, .001), 'room')),
    lobby: new Members(g, curtain(finish('Ballroom glazing', 0x6b7078, .252, .243, .001), 'entrance')),
    club: new Members(g, curtain(finish('Club glass', 0x375063, .309, .199, .001), 'guestbay')),
    gold: new Members(g, finish('Soft gold coves', 0xffc27b, .13, .354, 1.54)),
    pink: new Members(g, finish('Copper fin lights', 0xf6b491, .24, .34, .768)),
    white: new Members(g, finish('Roof lettering', 0xfff7e9, .047, .32, 1.88)),
  };
}
type Palette = ReturnType<typeof surfaces>;

function pane(sheet: Members, plane: Face, x: number, d: number, width: number, low: number, high: number,
  u: number, v: number, across: number, floors: number) {
  const l = x - width / 2, r = x + width / 2;
  sheet.quad(plane(r, low, d), plane(r, high, d), plane(l, high, d), plane(l, low, d),
    u + across, v, u, v + floors);
}

// A pierced limestone screen in front of a continuous recessed curtain.
// The five broad arch heads are elliptical. Above them the grid doubles.
function arcade(g: CityGeometry, p: Palette) {
  const pitch = 7.51, radius = 3.107, spring = 5.984, rise = 1.975;
  const outer = new Shape();
  outer.moveTo(-half, -.135); outer.lineTo(half, -.135);
  outer.lineTo(half, podium); outer.lineTo(-half, podium); outer.closePath();
  const back = 2.587;
  const b = (m: Material, size: Vec3, at: Vec3) => g.box(size, at, m);
  const arc = (x: number, i: number): Point => {
    const a = Math.PI * i / 16;
    return [x - radius * Math.cos(a), spring + rise * Math.sin(a)];
  };
  for (let i = -2; i <= 2; i++) {
    const x = pitch * i;
    const outline: Plan = [[x - radius, .052], ...Array.from({ length: 17 }, (_, j) => arc(x, j)), [x + radius, .052]];
    const path = new Path();
    path.moveTo(...outline[0]);
    for (const [u, y] of outline.slice(1)) path.lineTo(u, y);
    path.closePath(); outer.holes.push(path);
    p.gold.chain(outline.map(([u, y]) => [u, y, street - .031]), .124);
    pane(p.lobby, wall, x, 2.692, radius * 2 + .193, -.042, 8.06, (i + 2) * 3, 0, 3, 1);
    b(p.brass, [radius * 2 + .137, .851, .163], [x, 4.332, 2.745]);
    b(p.gold.material, [radius * 2 + .023, .087, .18], [x, 3.901, 2.787]);
    for (const side of [-1, 1]) {
      b(p.seal, [.079, 7.965, .164], [x + side * radius / 3, 4.019, 2.761]);
      b(p.brass, [.051, 6.115, .688], [x + side * (radius - .024), 3.012, 3.031]);
    }
    if (i === -2) {
      b(p.seal, [4.702, .303, .84], [x, 3.591, 3.017]);
      for (const j of [-1, 0, 1]) b(p.brass, [.134, 3.642, .441], [x + j * 1.76, 1.701, 2.889]);
      for (const sign of [-1, 1]) {
        const at = x + sign * .174;
        b(p.brass, [.044, 1.014, .076], [at, 1.557, 2.879]);
        for (const y of [1.115, 2.013]) b(p.brass, [.044, .052, .249], [at, y, 2.757]);
      }
    }
  }
  for (const side of [-1, 1]) {
    const end = localFace(side * half, 1.687, -side * Math.PI / 2);
    const r = 1.128, shoulder = 6.431;
    const crest = (i: number): Point => {
      const t = Math.PI * i / 10;
      return [-r * Math.cos(t), shoulder + 1.536 * Math.sin(t)];
    };
    const edge: Plan = [[-r, .071], ...Array.from({ length: 11 }, (_, i) => crest(i)), [r, .071]];
    p.gold.chain(edge.map(([u, y]) => end(u, y, .033)), .107);
    for (let i = 1; i < edge.length - 2; i++) {
      const [u, y] = edge[i], [v, t] = edge[i + 1];
      p.lobby.quad(end(v, .069, .032), end(v, t, .032), end(u, y, .032), end(u, .069, .032),
        17 + v / (2 * r) + .5, 0, 17 + u / (2 * r) + .5, 1);
    }
    panel(g, end, [2.282, .761, .179], [0, 4.312, .033], p.brass);
    panel(g, end, [.074, 7.985, .142], [0, 4.027, .036], p.seal);
  }
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * pitch * .5, r = 1.219, bottom = 9.661, top = 28.31;
    const hole = new Path();
    hole.moveTo(x - r, bottom); hole.lineTo(x - r, top);
    hole.lineTo(x + r, top); hole.lineTo(x + r, bottom); hole.closePath(); outer.holes.push(hole);
    pane(p.lobby, wall, x, 2.714, r * 2 + .219, bottom - .03, top + .03, 23 + 2 * i, 1, 2, 4);
    const span = (top - bottom) / 4;
    for (let floor = 1; floor <= 4; floor++) {
      const y = bottom + span * floor;
      b(p.brass, [2.526, 1.224, .356], [x, y - .58, 2.815]);
      b(p.ash, [2.492, .089, .459], [x, y - .033, 2.866]);
    }
    b(p.seal, [.067, 18.796, .153], [x, (bottom + top) / 2, 2.756]);
    b(p.gold.material, [2.477, .059, .321], [x, bottom - .003, 3.315]);
    for (const sign of [-1, 1]) b(p.brass, [.064, 18.701, .814], [x + sign * r, (bottom + top) / 2, 3.033]);
  }
  onFace(g, wall, new ExtrudeGeometry(outer, { depth: street - back, bevelEnabled: false })
    .translate(0, 0, back), p.pale);
  b(p.gold.material, [39.213, .123, .217], [0, podium - .194, 3.466]);
  b(p.ash, [39.481, .157, 4.036], [0, podium + .046, 1.625]);
}

// The entrance is offset to the westernmost bay. The shallow dish has
// two stepped brass rings, radial seams, pin lights and four tie rods.
function canopy(g: CityGeometry, p: Palette, font: Font) {
  const x = -15.02, z = 5.247;
  const rim = (a: number, r: number): Point => [x + Math.sin(a) * 4.163 * r, z + Math.cos(a) * 3.162 * r];
  const ring = (r: number): Plan => Array.from({ length: 40 }, (_, i) => rim(Math.PI * i / 20, r));
  g.extrude({ points: ring(1) }, 4.51, .236, p.seal);
  g.extrude({ points: ring(.943) }, 4.404, .146, p.brass);
  g.extrude({ points: ring(.712) }, 4.35, .09, p.seal);
  const trim = new Members(g, p.brass);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      trim.strut([x + side * (.302 + 1.109 * j), 8.19, 3.356],
        lift(rim(side * (.358 + .64 * j), .95), 4.687), .116, 8);
    }
    const u = x + side * 3.716;
    g.box([.301, .776, .315], [u, 2.551, 3.622], p.gold.material);
    for (const h of [2.12, 2.976]) g.box([.404, .111, .442], [u, h, 3.663], p.brass);
  }
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    trim.strut(lift(rim(a, .088), 4.351), lift(rim(a + .352, .704), 4.351), .033);
    for (let j = 0; j < 3; j++) {
      const pt = rim(a + j * .146, .284 + j * .204);
      if (pt[1] > street) g.box([.062, .064, .063], lift(pt, 4.338), p.gold.material);
    }
  }
  trim.flush();
  const mark: Face = (u, y, d = 0) => lift(rim(u / 4.163, 1 + d / 3.162), y);
  wordmark(g, mark, font, 'SOFITEL', [0, 4.787, -.059], 4.033, .419, p.white.material,
    { weight: 0, spacing: .229, depth: .124, curveSegments: 1 });
}

// Ten front rooms per row, six on either back wing. Keep the pale gables
// solid. The two narrow rear service slots recur between landing slabs.
function guestFloors(g: CityGeometry, p: Palette) {
  const muntins = new Members(g, p.seal);
  const row = (a: Point, b: Point, width: number, count: number, seed: number, main: boolean) => {
    const face = front(a, b);
    const span = width / count;
    const box = (m: Material, size: Vec3, at: Vec3) => panel(g, face, size, at, m);
    const top = salon + .045, tall = top - podium, mid = (top + podium) / 2;
    pane(p.rooms, face, 0, .074, width, podium, top, seed, 0, count, 18);
    const apron = main ? .917 : 1.463;
    for (let level = 0; level <= 18; level++) {
      const y = podium + level * h;
      box(main ? p.ash : p.pale, [width + .115, apron, .217], [0, y, .079]);
      box(p.seal, [width + .139, .094, .369], [0, y + apron / 2, .129]);
      if (!main) box(p.seal, [width + .162, .094, .362], [0, y - apron / 2, .125]);
    }
    for (let i = 0; i <= count; i++) {
      const u = span * (i - count / 2);
      box(p.seal, [main ? .346 : .175, tall + .08, .595], [u, mid, .268]);
      box(main ? p.ash : p.brass, [main ? .297 : .131, tall + .076, .306], [u, mid, .491]);
      if (main && i > 0 && i < count) {
        const end = Math.abs(u) <= 10.4 ? salon - 2 * h - .104 : salon + 1.39;
        p.pink.strut(face(u, podium + .305, .631), face(u, end, .631), .151);
      }
      if (i === count) continue;
      const splits = main ? [.64] : [1 / 3, 2 / 3];
      for (const fraction of splits) {
        const x = u + span * fraction;
        if (!main) {
          box(p.seal, [.129, tall, .508], [x, mid, .207]);
        } else {
          for (let j = 0; j < 18; j++) {
            const at = i % 2 ? x - .28 * span : x;
            const y = podium + h * j;
            muntins.strut(face(at, y + .39, .134), face(at, y + h - .39, .134), .219, 4, .096);
          }
        }
      }
    }
  };
  row(wings[13], wings[0], 34.06, 10, 0, true);
  row(wings[3], wings[4], 21.09, 6, 17, false);
  row(wings[9], wings[10], 21.09, 6, 38, false);
  for (const j of [5, 7]) {
    const face = front(wings[j], wings[j + 1]);
    const w = length(wings[j], wings[j + 1]);
    panel(g, face, [w + .03, salon - podium, .367], [0, (salon + podium) / 2, .154], p.seal);
    for (const side of [-1, 1]) {
      panel(g, face, [.453, salon - podium, 1.081], [side * (w - .487) / 2, (salon + podium) / 2, .48], p.pale);
    }
    for (let i = 0; i < 18; i++) {
      const y = podium + h * i;
      panel(g, face, [w, .462, 1.189], [0, y + .136, .502], p.pale);
      panel(g, face, [.281, 2.737, .689], [j === 5 ? -.981 : .981, y + 1.594, .474], p.ash);
      if (i % 2 === 0) panel(g, face, [w, .794, .786], [0, y + .691, .471], p.ash);
    }
  }
  const slit = front(wings[11], wings[12]);
  panel(g, slit, [.448, salon - podium - 1.832, .315], [2.18, (salon + podium) / 2, .044], p.seal);
  const slot = front(wings[1], wings[2]);
  panel(g, slot, [4.432, salon + .331, .241], [0, salon / 2, .083], p.seal);
  const blades = new Members(g, p.brass);
  for (let i = 0; i < 89; i++) {
    const y = 1 + i * .938;
    const lip = (u: number) => slot(u, y, .384);
    blades.quad(slot(-2.225, y + .123, .16), lip(-2.225), lip(2.225), slot(2.225, y + .123, .16));
    blades.quad(lip(-2.225), slot(-2.225, y - .037, .36), slot(2.225, y - .037, .36), lip(2.225));
  }
  blades.flush();
  muntins.flush();
}

function serviceRooms(g: CityGeometry, p: Palette) {
  const bars = new Members(g, p.seal);
  for (const side of [2, 4]) {
    const face = front(plinth[side], plinth[side + 1]);
    const span = (length(plinth[side], plinth[side + 1]) - .45) / 9;
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) * span;
      const broad = side === 2 ? i < 2 : i > 6;
      for (let j = 0; j < 4; j++) {
        const y = 6.982 + j * 5.476;
        const x = broad ? u : u - .265;
        const w = broad ? span - .336 : j === 1 ? 2.48 : 1.726;
        const ht = broad ? 2.77 : j > 1 ? 1.625 : 2.296;
        panel(g, face, [w + .149, ht + .153, .223], [x, y, .061], p.seal);
        pane(p.rooms, face, x, .223, w, y - ht / 2, y + ht / 2, 51 + i, 19 + j, 1, 1);
        bars.strut(face(x, y - ht / 2, .178), face(x, y + ht / 2, .178), .151);
      }
      panel(g, face, [.318, 29.41, .48], [u + span * .5, 14.584, .167], p.ash);
    }
    for (const y of [5.415, 10.193, 20.913, 28.953])
      panel(g, face, [9 * span + .233, .334, .526], [0, y, .194], p.ash);
  }
  bars.flush();
}

// The roof lettering is on the bow of the club lounge. The packaged
// alphabet lacks 辉 and 菲. Trace only those two characters as slim
// channel strokes, anchored in the same curved sill as the other letters.
function hotelName(g: CityGeometry, p: Palette, font: Font, bow: Face) {
  const row = roof - 2.002;
  const strokes: Record<string, Plan[]> = {
    辉: [
      [[.19,.97],[.19,.64]], [[.01,.87],[.105,.69]], [[.36,.88],[.267,.7]],
      [[.002,.604],[.378,.604]], [[.125,.61],[.112,.304],[.02,.061]],
      [[.261,.608],[.261,.108],[.416,.209]], [[.431,.775],[.431,.919],[.953,.919],[.953,.775]],
      [[.397,.707],[.973,.707]], [[.644,.864],[.44,.442],[.937,.442]],
      [[.395,.258],[.992,.258]], [[.729,.615],[.729,.019]],
    ],
    菲: [
      [[.031,.83],[.964,.83]], [[.297,.961],[.297,.714]], [[.687,.961],[.687,.714]],
      [[.385,.693],[.385,.024]], [[.615,.693],[.615,.024]],
      [[.071,.579],[.382,.579]], [[.083,.394],[.382,.394]], [[.019,.17],[.382,.23]],
      [[.618,.58],[.929,.58]], [[.618,.394],[.932,.394]], [[.618,.195],[.983,.195]],
    ],
  };
  [...'金辉索菲特酒店'].forEach((letter, i) => {
    const x = (i - 3) * 2.258;
    if (strokes[letter]) {
      for (const line of strokes[letter]) p.white.chain(line.map(([u, y]) =>
        bow(x + 2.011 * (u - .5), row + 2.066 * (y - .5), .304)), .184);
    } else wordmark(g, bow, font, letter, [x, row, .189], 2.195, 2.017, p.white.material,
      { weight: 0, depth: .182, curveSegments: 1 });
  });
  wordmark(g, bow, font, 'SOFITEL', [0, roof - 6.076, .193], 12.232, 1.274, p.white.material,
    { weight: 0, depth: .16, spacing: .367, curveSegments: 1 });
}

function crown(g: CityGeometry, p: Palette, font: Font) {
  const profile = [wings[0], wings[1], wings[3], wings[4], wings[6], wings[7],
    wings[9], wings[10], wings[12], wings[13]];
  g.extrude({ points: profile }, salon - .042, roof - salon, p.seal);
  profile.forEach((a, i) => {
    const b = profile[(i + 1) % profile.length];
    const w = length(a, b), n = Math.max(1, Math.round(w / 1.524)), f = front(a, b);
    pane(p.club, f, 0, .087, w, salon, roof, 2 * i + 60, 0, n, 2);
    for (let j = 0; j <= n; j++) {
      const x = (j / n - .5) * w, heavy = j % 3 === 0;
      panel(g, f, [heavy ? .207 : .098, roof - salon + .212, .369], [x, (roof + salon) / 2, .117], heavy ? p.ash : p.seal);
      if (heavy && i > 6) p.pink.strut(f(x, salon, .282), f(x, roof, .282), .097);
    }
    for (let k = 0; k < 3; k++) {
      panel(g, f, [w + .03, k === 1 ? .214 : .443, .324], [0, salon + k * 3.42, .132], p.ash);
    }
  });
  const radius = 19.542, angle = .573, start = salon - 2 * h;
  const bow: Face = (x, y, d = 0) =>
    [(radius + d) * Math.sin(x / radius), y, .721 - radius * Math.cos(angle) + (radius + d) * Math.cos(x / radius)];
  const curve = (step: number) => radius * angle * (step / 9 - 1);
  const flange = (reach: number): Plan => {
    const edge: Plan = [];
    for (let i = 0; i <= 18; i++) {
      const [x, , d] = bow(curve(i), 0, reach);
      edge.push([x, d]);
    }
    return [[-10.563, -.104], ...edge, [10.563, -.104]];
  };
  g.extrude({ points: flange(-.069) }, start, roof - start, p.seal);
  for (let j = 0; j <= 18; j++) {
    const x = curve(j);
    const post = new Members(g, j % 3 === 0 ? p.ash : p.seal);
    post.strut(bow(x, start, .034), bow(x, roof, .034), j % 3 ? .124 : .262);
    post.flush();
    if (j % 3 === 0) p.pink.strut(bow(x, start, .171), bow(x, roof, .171), .124);
    if (j === 18) continue;
    const next = curve(j + 1);
    p.club.quad(bow(next, start), bow(next, roof), bow(x, roof), bow(x, start), j + 1, 0, j, 3);
  }
  for (const [y, span, d] of [[start, .728, .169], [salon, .591, .136],
    [roof - 6.076, 1.622, .243], [roof - 2.002, 2.25, .247], [roof, .323, .212]]) {
    g.extrude({ points: flange(d) }, y - span / 2, span, span > 1 ? p.seal : p.ash);
  }
  hotelName(g, p, font, bow);
  g.extrude({ points: profile }, roof - .021, .211, p.ash);
  g.box([6.182, 1.87, 4.67], [.19, roof + 1.06, -26.725], p.pale);
  g.box([6.422, .211, 5.024], [.19, roof + 1.974, -26.725], p.ash);
  for (let i = 0; i < 5; i++) {
    g.box([5.681, .168, .349], [.19, roof + .546 + .273 * i, -24.389], p.seal);
  }
  for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
    const x = side * (5.13 + 3.435 * j), z = -19.686 + 3.396 * j;
    g.box([2.237, 1.122, 4.98], [x, roof + .673, z], p.ash);
    for (let k = 0; k < 5; k++) g.box([1.93, .079, .481], [x, roof + 1.24, z - 1.796 + .898 * k], p.seal);
  }
}

export const bankK01: ShanghaiSite = {
  key: 'bankK01', ways: [way],
  build(lots, material, font) {
    const { g, finish, group, outline } = block('Sofitel Shanghai North Bund', [-1088, -286], lots, material);
    const plan = outline(way);
    if (plan.length !== 6 || Math.abs(length(plan[4], plan[5]) - 47.34) > .18 || plan[4][0] <= plan[5][0])
      throw Error('Recheck the Liyang Road hotel footprint');
    const [x, , z] = front(plan[4], plan[5])(0, 0);
    const yaw = Math.atan2(plan[5][1] - plan[4][1], plan[4][0] - plan[5][0]);
    const p = surfaces(g, finish);
    g.extrude({ points: plinth }, -.508, podium + .497, p.pale);
    g.extrude({ points: [[-19.835, 2.56], [19.835, 2.56], [19.835, 3.94], [-19.835, 3.94]] },
      -.483, .569, p.ash);
    g.extrude({ points: wings }, podium - .067, salon - podium + .044, p.pale);
    arcade(g, p);
    canopy(g, p, font);
    guestFloors(g, p);
    serviceRooms(g, p);
    crown(g, p, font);
    for (const sheet of [p.rooms, p.lobby, p.club, p.gold, p.pink, p.white]) sheet.flush();
    const result = group();
    for (const m of result.children as Mesh[]) m.geometry.rotateY(yaw).translate(x, 0, z);
    return result;
  },
};
