import * as THREE from 'three';
import { block, front, length, localFace, offsetPoint, onFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Tongbei Road at Huimin Road. The hotel POI marks the shopfront at 337.
// Yangpu Times identifies the single tower at Lane 335 as Jingjiang Apartments,
// 21 floors. The 12 m fallback for the unlabelled outline misses the tower.
// https://yptimes.shyp.gov.cn/html/2017-07/06/content_2_1.htm
// https://www.openstreetmap.org/way/1353919130
// https://shanghai.anjuke.com/prop/view/S4763838689992715
// https://hotels.ctrip.com/hotels/8379543.html
// Oblique view of the projecting east balconies, split southern elevation
// and stepped headhouse, Esri World Imagery near 31.259401, 121.515450.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214176/439113
const parcel = 1353919130;
const podium = 8.14, pitch = 2.94, storeys = 21 - 2, roof = podium + pitch * storeys;

export const bankV08: ShanghaiSite = {
  key: 'bankV08',
  ways: [parcel],
  build(lots, material, font) {
    const { g, finish, outline, group } = block('Jingjiang Apartments', [1556, -668], lots, material);
    const [nw, ...rest] = outline(parcel);
    const ring = [nw, ...rest.reverse()];
    if (ring.length !== 8 || length(ring[6], ring[7]) < 35 || ring[3][0] < nw[0] + 20)
      throw Error('Recheck Jingjiang tower and the recessed hotel corner');
    const azimuth = Math.atan2(ring[6][1] - ring[7][1], ring[6][0] - ring[7][0]);
    const grid = localFace(...nw, azimuth);
    const edges = ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length];
      return { f: front(a, b), span: length(a, b) };
    });
    const cream = finish('ivory masonry', 0xd9cfb6, .064, .69, .154);
    const sand = finish('buff stone', 0xb29b87, .083, .68, .136);
    const shade = finish('bronze window frames', 0x393b3b, .32, .41, .067);
    const glass = finish('smoked glass', 0x405460, .31, .29, .092);
    const grey = finish('light grey reveals', 0x8e928d, .19, .54, .116);
    const amber = finish('amber windows', 0xc99e68, .12, .45, 1.08);
    const frost = finish('cool windows', 0x91adba, .14, .42, .64);
    const brass = finish('gilt trim', 0xc8954e, .53, .35, .266);
    const red = finish('hotel LED display', 0xc62f1f, .085, .36, 1.63);
    const floors = new Members(g, cream), rails = new Members(g, grey);
    const warm = new Members(g, amber), cool = new Members(g, frost), screen = new Members(g, shade);
    const box = (f: Face, m: THREE.Material, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], m);
    function pane(f: Face, m: Members, a: number, b: number, y: number, top: number, d: number) {
      m.quad(f(b, y, d), f(b, top, d), f(a, top, d), f(a, y, d));
    }
    function rim(plan: Plan, offset: number): Plan {
      const path = [plan[plan.length - 1], ...plan, plan[0]];
      return plan.map((_, i) => offsetPoint(path, i + 1, offset));
    }

    // Hold the survey at street level. Above two commercial levels the long
    // apartment front divides into two banks either side of a narrow return.
    const south = edges[6].f, bay = 2.42;
    const tower = [...ring.slice(0, 7), planPoint(south, bay), planPoint(south, bay, -2.23),
      planPoint(south, -bay, -2.23), planPoint(south, -bay), ring[7]];
    g.extrude({ points: rim(ring, -.072) }, -.427, .964, grey);
    g.extrude({ points: ring }, .476, podium - .476, sand);
    g.extrude({ points: rim(ring, -.14), holes: [rim(ring, .17)] }, 4.74, .237, cream);
    g.extrude({ points: rim(ring, -.21) }, podium - .294, .342, cream);
    g.extrude({ points: tower }, podium + .017, roof - podium, glass);
    g.extrude({ points: rim(tower, -.199) }, roof - .146, .284, grey);
    g.extrude({ points: rim(tower, -.105), holes: [rim(tower, .214)] }, roof + .077, .856, cream);

    // Carved-out lights between full-height rendered piers. The sills
    // project past the mullions. Adjacent panes share a room's light.
    function elevation(f: Face, start: number, end: number, n: number, phase: number, wide = false) {
      const step = (end - start) / n, pier = step * (wide ? .224 : .355);
      const bottom = podium - .033, top = roof + .092;
      for (let i = 0; i <= n; i++) {
        const x = start + i * step, w = !i || i === n ? pier * .5 : pier;
        const u = !i ? x + w / 2 : i === n ? x - w / 2 : x;
        box(f, wide ? cream : sand, u, (bottom + top) / 2, .087, w, top - bottom, .233);
        if (i === n) break;
        box(f, grey, x + step / 2, (bottom + top) / 2, .034, .09, top - bottom - .036, .119);
        if (wide && i > 0)
          box(f, sand, u, (bottom + top) / 2, .199, .114, top - bottom - .172, .085);
      }
      for (let k = 0; k < storeys; k++) {
        const y = podium + k * pitch;
        floors.strut(f(start, y + .358, .054), f(end, y + .358, .054), .181, 4, 1.126);
        if (wide)
          rails.strut(f(start, y + .912, .106), f(end, y + .912, .106), .234, 4, .079);
        for (let j = 0; j < n; j++) {
          const a = start + j * step;
          const seed = (Math.imul(phase * 557 + j * 29 + k * (37 + j * 3), 2654435761) >>> 17) % 37;
          if (seed > 15 && seed < 32) continue;
          const m = seed < 7 ? warm : seed < 13 ? cool : screen;
          const stop = a + step * (seed % 4 === 0 ? .5 : 1) - (seed % 4 === 0 ? 0 : pier / 2);
          pane(f, m, a + pier / 2, stop, y + .887, y + pitch - .181, .019);
        }
      }
    }
    for (const [i, count] of [[0, 4], [1, 1], [2, 2], [3, 1], [4, 4], [7, 7]]) {
      const { f, span } = edges[i];
      elevation(f, -span / 2 + .275, span / 2 - .275, count, i);
    }
    const outer = edges[6].span / 2 - .135;
    elevation(south, -outer, -bay - .144, 5, 9, true);
    elevation(south, bay + .144, outer, 5, 10, true);
    const recess: Face = (x, y, d = 0) => south(x, y, d - 2.23);
    elevation(recess, -bay + .18, bay - .18, 2, 11);
    for (const dir of [-1, 1]) {
      box(south, sand, dir * (bay + .011), (roof + podium) / 2, -1.025, .183, roof - podium + .18, 2.417);
      for (const x of [outer + .028, bay + .169])
        box(south, cream, x * dir, (roof + podium) / 2, .148, .304, roof - podium + .211, .451);
    }

    // The eastern stack has projecting L-shaped balcony fronts. Retain
    // the solid end wall beside them and a slender screen in the cleft.
    const east = edges[5].f;
    elevation(east, -2.96, 8.49, 3, 12);
    box(east, cream, -5.823, (roof + podium) / 2, .071, 5.763, roof - podium + .157, .212);
    for (let i = 0; i <= storeys; i++) {
      const y = podium + i * pitch;
      box(east, cream, 2.76, y + .092, 1.114, 10.85, .181, 2.307);
      if (i === storeys) break;
      box(east, cream, 2.76, y + .461, 2.184, 10.82, .628, .156);
      for (const side of [-1, 1]) {
        const x = 2.76 + side * 5.314;
        floors.strut(east(x, y + .453, .031), east(x, y + .453, 2.199), .153, 4, .598);
        rails.strut(east(x, y + 1.22, -.016), east(x, y + 1.22, 2.173), .056);
      }
      rails.strut(east(-2.55, y + 1.22, 2.181), east(8.07, y + 1.22, 2.181), .065);
      box(recess, grey, 0, y + .193, .414, 4.787, .214, .936);
      box(recess, sand, 0, y + .614, .802, 4.737, .741, .121);
      rails.strut(recess(-2.378, y + .988, .804), recess(2.378, y + .988, .804), .083);
    }
    for (const x of [-2.547, .051, 2.76, 5.477, 8.058])
      box(east, grey, x, (podium + roof) / 2, 2.174, .098, roof - podium + .125, .095);

    // The roof plan is read off the oblique image. The heights of the
    // service rooms and the shallow gold cap over the square drum are fitted.
    for (const [u, v, w, d, h] of [[16.9, 18.1, 21.26, 7.96, 3.11], [11.72, 9.77, 16.38, 8.54, 3.29],
      [9.41, 3.07, 9.67, 4.79, 2.58], [3.239, 19.04, 5.86, 7.23, 1.49]]) {
      box(grid, cream, u, roof + h / 2, v, w, h, d);
      box(grid, shade, u, roof + h + .025, v, w + .048, .114, d + .137);
      box(grid, grey, u, roof + h + .109, v, w - .32, .111, d - .349);
    }
    box(grid, sand, 14.58, roof + 3.74, 9.16, 7.41, .819, 7.407);
    box(grid, cream, 14.58, roof + 4.16, 9.16, 7.598, .151, 7.565);
    const dome = new THREE.SphereGeometry(3.46, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, .686, 1);
    g.add(dome, brass, grid(14.58, roof + 4.206, 9.16));

    // At the cut-in NE corner the daytime and night photos show three
    // glazed sections behind two pale piers, bronze pulls, a curved fascia
    // and a fan of granite treads. The moving LED copy is not reproduced.
    // https://dimg04.c-ctrip.com/images/0222n1200090vdp7aE0AA.jpg
    // https://dimg04.c-ctrip.com/images/200l1d000001ehyz050CD.jpg
    const lobby = .789, radius = 6.12;
    function around(theta: number, r: number, y: number) {
      const a = Math.PI / 4 + theta;
      return grid(23.33 + Math.cos(a) * r, y, 11.21 - Math.sin(a) * r);
    }
    function corner(theta: number, r: number): Plan[number] {
      const [x, , z] = around(theta, r, 0);
      return [x, z];
    }
    function sector(r: number, limit: number, n = 14): Plan {
      return [planPoint(grid, 23.14, 11.36), ...Array.from({ length: n + 1 }, (_, j) =>
        corner(limit - 2 * limit * j / n, r))];
    }
    for (let j = 0; j < 7; j++) {
      const top = lobby - j * .163, r = 6.48 + .319 * j;
      g.extrude({ points: sector(r, .811 + .002 * j) }, top - .198, .198, grey);
      g.extrude({ points: sector(r + .022, .81 + .002 * j) }, top - .069, .049, cream);
    }
    const turns = [.817, .351, -.351, -.817];
    const jambs = turns.map(a => corner(a, radius));
    g.extrude({ points: [planPoint(grid, 23.021, 11.49), ...jambs] }, lobby - .012, 3.31, glass);
    for (let j = 0; j < 3; j++) {
      const f = front(jambs[j], jambs[j + 1]);
      const half = length(jambs[j], jambs[j + 1]) / 2;
      for (const y of [lobby + .08, 1.953, 3.226, 3.967])
        box(f, shade, 0, y, .026, 2 * half - .036, .079, .129);
      box(f, shade, 0, 2.419, .045, .091, 3.27, .146);
      for (const dir of [-1, 1]) {
        box(f, shade, dir * (half - .08), 2.417, .039, .094, 3.255, .139);
        if (j === 1) {
          const u = dir * (half - .168) * .5;
          box(f, shade, u, 2.042, .039, .056, 2.37, .147);
          for (const offset of [-.092, .092])
            box(f, brass, u + offset, 1.799, .069, .057, .94, .175);
        } else {
          pane(f, dir > 0 ? cool : warm, dir < 0 ? -half + .128 : 0, dir < 0 ? 0 : half - .126,
            1.93, 3.263, .023);
        }
      }
      if (j === 1) {
        box(f, shade, 0, 3.679, .082, 3.815, .491, .216);
        box(f, red, 0, 3.687, .185, 3.645, .163, .057);
        pane(f, cool, -half + .079, half - .079, 3.214, 3.463, .021);
        pane(f, warm, -half + .079, -.008, .854, 1.968, .018);
        pane(f, cool, .013, half - .079, 1.923, 3.248, .017);
      }
    }
    const signRadius = 6.269;
    const drum: Face = (x, y, d = 0) => around(x / signRadius, signRadius + d, y);
    const tangent = (a: number, r: number) => localFace(...corner(a, r), azimuth - 3 * Math.PI / 4 - a);
    for (const dir of [-1, 1]) {
      const pi = tangent(.351 * dir, radius);
      box(pi, cream, 0, 2.429, -.075, .441, 3.339, .513);
    }
    g.extrude({ points: sector(signRadius, .822, 24) }, 4.045, 1.286, sand);
    g.extrude({ points: sector(signRadius + .091, .824, 24) }, 4.029, .155, cream);
    g.extrude({ points: sector(signRadius + .055, .826, 24) }, 5.267, .105, cream);
    g.extrude({ points: sector(5.18, .819) }, 5.217, 2.676, sand);
    g.extrude({ points: sector(5.281, .827) }, 7.562, .235, cream);
    g.extrude({ points: sector(5.226, .825) }, 7.752, .256, grey);

    // Bend the existing sign font around the fascia. Only two characters
    // are absent in the scene's subset, traced here as raised strokes.
    function letter(ch: string, x: number, height: number) {
      const geo = new THREE.ExtrudeGeometry(font.generateShapes(ch, 1),
        { depth: .087, bevelEnabled: false, curveSegments: 1 });
      geo.computeBoundingBox();
      const b = geo.boundingBox!, scale = height / (b.max.y - b.min.y);
      geo.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, 0);
      geo.scale(scale, scale, 1);
      geo.translate(x, 4.73, -.039);
      onFace(g, drum, geo, amber);
    }
    function strokes(x: number, lines: number[][]) {
      lines.forEach(([a, b, c, d], i) => {
        const stroke = new THREE.BoxGeometry(Math.hypot(a - c, b - d) * .038 + .018, .037, .086)
          .rotateZ(Math.atan2(b - d, c - a))
          .translate(x + (a + c - 16) * .019, 4.73 + (16 - b - d) * .019, .001 + i * .0012);
        onFace(g, drum, stroke, amber);
      });
    }
    [...'ibox'].forEach((ch, j) => letter(ch, -3.988 + j * .36, ch === 'i' || ch === 'b' ? .414 : .301));
    letter('博', -2.22, .64);
    letter('克', -1.398, .619);
    strokes(-.505, [[0, 3, 7, 3], [4, 0, 1, 8], [1, 8, 7, 8], [4.5, 5, 4.5, 16],
      [0, 12, 7, 10], [8, 1, 15, 1], [15, 1, 11, 6], [11, 6, 7, 8], [11, 4, 16, 8],
      [8, 9, 15, 9], [11.5, 9, 11.5, 15], [7, 15, 16, 15]]);
    strokes(.33, [[1, 2, 15, 2], [8, 0, 7, 3], [7, 3, 4, 5], [4, 5, 0, 6], [9, 2, 12, 5], [12, 5, 16, 6],
      [5, 6, 11, 6], [8, 4, 8, 8], [1, 8, 15, 8], [12, 5, 7, 10], [7, 10, 0, 13],
      [5, 10, 5, 16], [5, 10, 13, 10], [13, 10, 13, 16], [5, 12.5, 13, 12.5], [5, 15, 13, 15]]);
    letter('酒', 1.163, .634);
    letter('店', 1.996, .613);
    [...'北外滩店'].forEach((ch, i) => letter(ch, 2.889 + i * .436, .356));

    // Street-level glazing and fan-coil cabinets on the short wall to
    // the left of the sign. Away from the photographed entrance, opening
    // widths and the distribution of occupied rooms are approximations.
    function shop(i: number, n: number, trimLeft = 0, trimRight = 0) {
      const { f, span } = edges[i];
      const left = -span / 2 + .653 + trimLeft, right = span / 2 - .653 - trimRight;
      const width = right - left, mid = (left + right) / 2, step = width / n;
      box(f, glass, mid, 4.057, .039, width, 6.353, .119);
      for (let j = 0; j <= n; j++) {
        const x = left + step * j;
        const column = j % 3 === 0 || j === n;
        box(f, column ? cream : shade, x, 4.05, .082, column ? .311 : .097, 6.418, column ? .288 : .178);
        if (j === n) break;
        const seed = (i * 17 + j * 3) % 11;
        if (seed < 5) pane(f, seed < 3 ? warm : cool, x, x + step, .897, 3.447, .114);
        if (seed >= 8) pane(f, seed === 9 ? warm : cool, x, x + step, 5.15, 6.679, .115);
      }
      for (const y of [.896, 1.626, 3.446, 4.211, 5.17, 6.674, 7.242])
        screen.strut(f(left, y, .108), f(right, y, .108), .11, 4, .092);
      box(f, cream, mid, 4.681, .089, width + .226, .915, .196);
      box(f, grey, mid, .788, .113, width + .356, .237, .312);
    }
    shop(0, 7);
    shop(1, 2);
    shop(4, 3, 0, 6.686);
    shop(5, 7);
    shop(6, 14);
    shop(7, 10);
    const plant = edges[4].f;
    for (let j = 0; j < 4; j++) {
      const x = -5.76 + j * 1.507;
      box(plant, grey, x, 5.36, .274, .978, .688, .612);
      box(plant, cream, x, 4.998, .307, 1.064, .079, .701);
      box(plant, shade, x - .093, 5.365, .576, .641, .548, .046);
      for (let k = 0; k < 5; k++)
        rails.strut(plant(x - .411, 5.16 + k * .104, .604), plant(x + .213, 5.16 + k * .104, .604), .038);
    }
    const vent = tangent(-.218, 5.163);
    box(vent, cream, 0, 5.651, .355, 2.009, .811, .822);
    box(vent, shade, 0, 5.664, .777, 1.827, .694, .071);
    for (let i = 0; i < 6; i++)
      rails.strut(vent(-.864, 5.391 + i * .109, .811), vent(.864, 5.391 + i * .109, .811), .043);

    for (const m of [floors, rails, warm, cool, screen]) m.flush();
    return group();
  },
};
