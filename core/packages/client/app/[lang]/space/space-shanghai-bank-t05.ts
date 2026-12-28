import { ShapeGeometry } from 'three';
import { block, front, length, localFace, offsetPoint, wall, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

// Huoshan Building, No. 288 Huoshan Road. The residential inventory lists 26 floors,
// the office listing 28. Use 23 residential repeats above the three shared floors
// and the tall lift overrun visible in the older photograph. Heights are estimates.
// https://www.openstreetmap.org/way/1352904845
// https://www.shanghai.gov.cn/qjzccs/20220420/f8ca0eb4b6a14e16b49d63fc3a7b1cda.html
// https://shanghai.anjuke.com/sale/hongkou/l3-o4-fl2/
// https://www.quanhuaoffice.com/office/2743.html (pre-renovation silhouette)
// https://m.fang.com/xiaoqu/photo/sh/1210755934.html (repaint, entrance and north wings)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214179/439103 (single overrun, dark roof)
const way = 1352904845;
const deck = 12, joint = deck - .05, pitch = 2.89, floors = 23;
const roof = deck + floors * pitch + .53;
type Paint = Record<'ivory' | 'stair' | 'rim' | 'frame' | 'grey' | 'sky' | 'tea' | 'lit' | 'gold', Members>;

// The dark, splayed sash sits against the render. Share the mullion edges
// with the panes to preserve the spacing of the horizontal stair windows.
function sash(m: Paint, face: Face, x: number, y: number, w: number, h: number,
  glass: Members, divisions = 1, depth = .075, base = 0) {
  const l = x - w * .5, r = x + w * .5, b = y - h * .5, t = y + h * .5;
  const bevel = depth > .2 ? .13 : .065;
  const a = face(l - bevel, b - bevel, base - .014), c = face(r + bevel, b - bevel, base - .014);
  const e = face(r + bevel, t + bevel, base - .014), j = face(l - bevel, t + bevel, base - .014);
  const A = face(l, b, depth), C = face(r, b, depth), E = face(r, t, depth), J = face(l, t, depth);
  m.frame.quad(a, c, C, A);
  m.frame.quad(c, e, E, C);
  m.frame.quad(e, j, J, E);
  m.frame.quad(j, a, A, J);
  const [px, , pz] = face(x, y);
  const step = w / divisions;
  for (let i = 0; i < divisions; i++) {
    const start = l + step * i + (i ? .036 : 0);
    const end = l + step * (i + 1) - (i + 1 < divisions ? .036 : 0);
    // Members.quad maps the first edge to V. Give every sash its own UV cell
    // so the apartment shader can place the shades behind the right pane.
    const u = Math.round(11 * px + 7 * pz) + i, v = Math.round(y / pitch);
    glass.quad(face(end, b, depth), face(end, t, depth), face(start, t, depth), face(start, b, depth),
      u + 1, v, u, v + 1);
    if (i) panel(m.frame, start - .036, y, depth, .072, h, face);
  }
}

// Individual condensers are staggered below the kitchen windows.
function condenser(m: Paint, f: Face, x: number, y: number) {
  box(m.rim, x, y, .21, .93, .62, .49, f);
  m.grey.quad(f(x - .39, y - .23, .448), f(x + .25, y - .23, .448),
    f(x + .25, y + .23, .477), f(x - .39, y + .23, .477));
}

// The existing sign font lacks 霍. These four small gilt characters follow
// the metalwork on the horizontal brown slats in the entrance photograph.
function nameplate(m: Paint, f: Face) {
  const glyphs: number[][][] = [
    [[2,11,10,11],[1,8,1,10,11,10,11,8],[6,11,6,7.5],[2,9,4.7,9],[7.3,9,10,9],
      [2,8,4.7,8],[7.3,8,10,8],[4.7,7.3,1,4],[3,5.8,3,.3],[6.6,7.1,7.4,6.1],
      [3.3,6,10.7,6],[7,6,7,1],[3,4.3,10,4.3],[3,2.7,10,2.7],[3,1,11,1]],
    [[6,11,6,1.8],[1.5,8,1.5,1.8,10.5,1.8],[10.5,8,10.5,.9]],
    [[1,7.5,11,7.5],[6.1,11.4,5.9,7.3,4.4,3.6,.9,.7],[6,7,8.2,3,11,.8]],
    [[.6,8,4.6,8],[2.8,11.4,2.8,.4],[2.7,7.6,.4,3.5],[2.8,7.6,4.6,5.5],
      [5.1,11,6.3,9.3],[10.6,11,9.4,9.3],[4.7,8.5,11.6,8.5],[8,11.6,8,5.8],
      [7.7,8.5,4.7,6],[8.4,8.5,11.6,6],[4.3,4.7,11.6,4.7],[7.5,6,5.6,3,11,.6],
      [10,4.7,8.6,2.3,4.4,.5]],
  ];
  glyphs.forEach((parts, i) => {
    for (const path of parts) for (let k = 2; k < path.length; k += 2) {
      const point = (n: number): Point => [(i - 1.5) * 1.9 + (path[n] - 6) * .066,
        4.07 + path[n + 1] * .066];
      const a = point(k - 2), b = point(k);
      const u = .035 * (b[1] - a[1]) / length(a, b), v = .035 * (a[0] - b[0]) / length(a, b);
      m.gold.quad(f(a[0] + u, a[1] + v, 2.026), f(b[0] + u, b[1] + v, 2.026),
        f(b[0] - u, b[1] - v, 2.083), f(a[0] - u, a[1] - v, 2.083));
    }
  });
}

function entrance(m: Paint, faces: Face[], spans: number[]) {
  // T06 carries the warm brown backing. The ivory wall returns around the
  // sunken court, leaving the northern gate and outer railings to T06.
  for (const i of [4, 5, 6, 7]) {
    box(i === 4 ? m.stair : m.ivory, 0, 5.764, .045, spans[i], 12.448, .15, faces[i]);
  }
  const f = faces[5];
  for (const y of [6.2, 10.03]) {
    sash(m, f, -.08, y, 5.69, 1.43, m.grey, 6, .196, .12);
    sash(m, faces[6], -.35, y, 4.73, 2.48, m.sky, 5, .2, .12);
    sash(m, faces[7], .81, y, 1.5, 1.61, m.grey, 2, .2, .12);
  }
  for (const x of [-3.9, 3.49]) sash(m, f, x, 2.52, 1.04, 1.48, m.grey, 1, .206, .12);
  sash(m, f, .16, 2.29, 3.44, 2.91, m.grey, 4, .2, .12);
  box(m.frame, .16, 3.21, .21, 3.56, .081, .1, f);
  for (const x of [.07, .25]) box(m.rim, x, 2, .249, .04, .62, .124, f);
  for (const x of [-.27, .59]) {
    box(m.tea, x, 2.08, .204, .74, .079, .031, f);
    box(m.tea, x, 2.147, .203, .74, .029, .032, f);
  }
  for (const x of [-1.6, 1.92]) box(m.frame, x, 2.28, .187, .093, 3.03, .162, f);
  box(m.tea, -.05, 4.16, 1.03, 8.52, .52, 1.94, f);
  box(m.tea, -.05, 4.44, 1.924, 8.67, 1.07, .21, f);
  for (let j = 0; j < 6; j++) box(m.frame, -.05, 4.02 + .17 * j, 2.029, 8.7, .022, .019, f);
  for (const x of [-2.25, 0, 2.25]) box(m.gold, x, 3.903, 1.27, .54, .046, .21, f);
  nameplate(m, f);
  // Raised vestibule, five steps and a separate inclined approach on the left.
  box(m.rim, -.32, .188, .806, 7.67, 1.274, 1.556, f);
  for (let j = 0; j < 5; j++) {
    const h = .82 - .153 * j;
    const x = -1.765, right = 3.425, near = 1.566 + j * .354, far = near + .354;
    const top = f(x, h, near), corner = f(right, h, near), lip = f(right, h, far), edge = f(x, h, far);
    m.rim.quad(top, edge, lip, corner);
    m.rim.quad(f(x, -.46, far), f(right, -.46, far), lip, edge);
    m.rim.quad(top, f(x, -.46, near), f(x, -.46, far), edge);
    m.rim.quad(corner, lip, f(right, -.46, far), f(right, -.46, near));
  }
  const l = -3.95, r = -1.85;
  const a = f(l, .822, 1.557), b = f(r, .822, 1.557), c = f(r, -.044, 7.15), d = f(l, -.044, 7.15);
  m.rim.quad(a, d, c, b);
  m.rim.quad(a, f(l, -.46, 1.557), f(l, -.46, 7.15), d);
  m.rim.quad(c, f(r, -.46, 7.15), f(r, -.46, 1.557), b);
  m.rim.quad(d, f(l, -.46, 7.15), f(r, -.46, 7.15), c);
  for (const offset of [.43, .86]) m.grey.strut(f(-1.92, .82 + offset, 1.51), f(-1.92, offset, 6.94), .047);
  for (let j = 0; j <= 4; j++) {
    const y = .82 - j * .205, z = 1.51 + j * 1.3575;
    m.grey.strut(f(-1.92, y - .092, z), f(-1.92, y + .87, z), .046);
  }
}

export const bankT05: ShanghaiSite = {
  key: 'bankT05', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('bankT05 Huoshan Building', [928, -452], lots, material);
    const m: Paint = {
      ivory: new Members(g, exteriorFinish(finish('ivory render', 0xe1ddcf, .025, .86, .038), 'dash')),
      stair: new Members(g, finish('butter stairwell', 0xe6d19e, .035, .79, .031)),
      rim: new Members(g, finish('concrete seams and grilles', 0xb8b5aa, .18, .61, .017)),
      frame: new Members(g, finish('deep reveals', 0x373c43, .35, .51, .016)),
      grey: new Members(g, finish('corridor glass', 0x485864, .38, .29, .047)),
      sky: new Members(g, curtain(finish('glazed loggias', 0x69818e, .29, .26, .019), 'apartment')),
      tea: new Members(g, finish('entrance canopy', 0x775752, .25, .51, .028)),
      lit: new Members(g, curtain(finish('warm flats', 0xd6b88e, .12, .46, .82), 'apartment')),
      gold: new Members(g, finish('brass and lamplit curtains', 0xf6daa1, .24, .48, .69)),
    };
    const p = outline(way);
    if (p.length !== 23 || length(p[5], [-7.4, -5.4]) > .05 || length(p[8], [2.8, -20.1]) > .05 ||
      length(p[13], [13.8, 1.5]) > .05) throw Error('Recheck Huoshan Building against its shared podium');
    const faces = p.map((a, i) => front(a, p[(i + 1) % p.length]));
    const spans = p.map((a, i) => length(a, p[(i + 1) % p.length]));
    // Three shared corners with way/1352904846. Only the east wing extends
    // beyond that podium, so only this part runs down to grade on its own.
    wall(g, p.slice(8, 14), -.49, joint, m.ivory.material);
    wall(g, p, joint, roof, m.ivory.material);
    const cap = new ShapeGeometry(shanghaiShape({ points: p })).rotateX(-Math.PI / 2);
    g.add(cap, m.frame.material, [0, roof, 0]);
    entrance(m, faces, spans);

    const full = roof - deck;
    // Exposed service drops, beside the condenser racks on the north wing.
    for (const [i, x] of [[7, -.39], [6, -1.2], [0, 1.13]]) {
      const f = faces[i];
      m.rim.strut(f(x, deck - .04, .042), f(x, roof, .042), .124, 6);
      for (let k = 2; k < floors; k += 4) box(m.grey, x, deck + k * pitch + .39, .068, .174, .09, .177, f);
    }
    box(m.stair, 0, deck + full / 2, .037, spans[3] + .036, full + .06, .167, faces[3]);
    box(m.stair, 0, deck + full / 2, .044, spans[4] + .023, full + .04, .158, faces[4]);
    for (const y of [2.53, 6.23, 10.02]) {
      for (const x of [-4.79, -.7, 3.45]) sash(m, faces[9], x, y, 1.83, 1.59, m.grey, 2);
      sash(m, faces[8], .18, y, 1.05, 1.54, m.grey);
      sash(m, faces[11], .46, y, 2.4, 1.7, m.sky, 2);
      sash(m, faces[12], -.34, y, 2.83, 1.84, m.grey, 3);
    }

    for (let k = 0; k < floors; k++) {
      const line = deck + k * pitch, y = line + 1.54;
      const room = (n: number) => {
        const factor = (n * 731 + k * 277 + n * n * 41 + k * k * 7 + n * k * 53) % 101;
        return factor < 12 ? m.lit : factor < 21 ? m.gold : factor < 58 ? m.grey : m.sky;
      };
      // The long, shaded ribbon terminates against a thin yellow stair shaft.
      sash(m, faces[5], -.23, y, 5.63, 1.38, k % 9 === 4 ? m.lit : m.grey, 6);
      sash(m, faces[3], .14, y, .68, 1.23, m.grey, 1, .195, .12);
      sash(m, faces[6], -.12, y, 1.43, 1.55, room(1), 2);
      sash(m, faces[7], .9, y, 1.58, 1.59, room(2), 2);
      sash(m, faces[7], -1.55, y, 1.02, 1.51, room(3));
      sash(m, faces[0], -3.17, y, .93, 1.36, m.grey);
      sash(m, faces[0], -.49, y, 1.37, 1.59, room(4), 2);
      sash(m, faces[0], 2.23, y, 1.63, 1.58, room(5), 2);
      sash(m, faces[21], -.16, y, 1.2, 1.65, room(6));
      sash(m, faces[18], 0, y, 1.45, 1.63, room(7));
      sash(m, faces[16], -.54, y, 1.29, 1.54, room(8));
      // Wider enclosed balconies face south, divided between the projecting
      // west end, the recessed centre and the small step in the east wing.
      const balcony = (i: number, x: number, w: number, seed: number) => {
        const glass = room(seed);
        sash(m, faces[i], x, y + .14, w, 1.76, glass, 3, .43);
        const b = faces[i], l = x - w * .5 - .07, r = x + w * .5 + .07;
        const foot = b(l, line + .31, -.03), toe = b(r, line + .31, -.03);
        const left = b(l, line + .81, .47), right = b(r, line + .81, .47);
        const backL = b(l, line + .81, -.03), backR = b(r, line + .81, -.03);
        m.rim.quad(foot, toe, right, left);
        m.rim.quad(left, right, backR, backL);
        m.rim.triangle(foot, left, backL);
        m.rim.triangle(toe, backR, right);
        m.frame.quad(b(l + .05, line + 2.15, .417), b(r - .05, line + 2.15, .417),
          b(r - .05, line + 2.21, .46), b(l + .05, line + 2.21, .46));
      };
      balcony(15, -2.07, 3.65, 9);
      sash(m, faces[15], 1.79, y, 2.06, 1.65, room(10), 2);
      sash(m, faces[14], .44, y, 1.54, 1.57, room(11));
      balcony(13, -4.63, 3.59, 12);
      sash(m, faces[13], -.5, y, 2.04, 1.63, room(13), 2);
      balcony(13, 4.11, 3.81, 14);
      sash(m, faces[12], -2.08, y, 1.81, 1.69, room(15), 2);
      balcony(12, 1.49, 3.04, 16);
      sash(m, faces[11], .16, y, 1.73, 1.68, room(17), 2);
      sash(m, faces[10], -.04, y, 1.48, 1.54, room(18));
      for (const x of [-4.81, -.32, 3.12]) sash(m, faces[9], x, y, 1.67, 1.56, room(19 + Math.floor(x)));
      if (k % 4 !== 1) {
        condenser(m, faces[7], .83, line + .43);
        for (const h of [.35, .52]) box(m.rim, .83, line + h, .454, .97, .031, .047, faces[7]);
      }
      if (k % 4 !== 0) condenser(m, faces[6], .24, line + .43);
      if (k % 3 !== 0) condenser(m, faces[0], 1.92, line + .42);
      if (k % 3 !== 1) condenser(m, faces[9], -4.49, line + .42);
      if (k % 5 !== 2) condenser(m, faces[15], 1.72, line + .41);

      // Shallow grey storey seams, with returns into the wall.
      for (const i of [0, 5, 6, 7, 9, 12, 13, 15]) {
        const f = faces[i], l = -.5 * spans[i], r = .5 * spans[i];
        m.rim.quad(f(l, line, -.009), f(r, line, -.009), f(r, line+.106, .034), f(l, line+.106, .034));
      }
    }

    // The narrow, raised lift enclosure is offset toward the stair, leaving
    // the north-east wing and both south faces with simple flat parapets.
    const axis = localFace(0, 0, -Math.atan(.5));
    box(m.ivory, -.16, roof + 3.49, -5.57, 8.16, 7.13, 5.17, axis);
    box(m.rim, -.16, roof + 7.074, -5.57, 8.42, .2, 5.38, axis);
    const back: Face = (x, y, d = 0) => axis(-x, y, -8.155 - d);
    for (const h of [1.72, 4.35]) sash(m, back, .31, roof + h, 1.45, 1.38, m.grey, 2);
    for (const x of [-2.49, 1.59]) {
      box(m.grey, x, roof + 1.26, -2.992, 1.21, 1.68, .15, axis);
      for (let j = 0; j < 6; j++) box(m.rim, x, roof + .52 + j * .26, -2.887, 1.29, .079, .12, axis);
    }
    const loop = [p[p.length - 1], ...p, p[0]];
    const outer = p.map((_, i) => offsetPoint(loop, i + 1, .087));
    const inner = p.map((_, i) => offsetPoint(loop, i + 1, -.16));
    const coping = roof + .26;
    wall(g, outer, roof - .115, coping, m.ivory.material);
    wall(g, inner.slice().reverse(), roof - .115, coping, m.ivory.material);
    const lift = ([x, z]: Point): [number, number, number] => [x, coping, z];
    for (let i = 0; i < p.length; i++) {
      const next = (i + 1) % p.length;
      m.ivory.quad(lift(outer[i]), lift(inner[i]), lift(inner[next]), lift(outer[next]));
    }
    for (const part of Object.values(m)) part.flush();
    return group();
  },
};
