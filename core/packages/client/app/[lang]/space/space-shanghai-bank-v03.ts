import { block, localFace, panel, wordmark, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Shidong Experimental School, on the track's east side. The school's aerial
// and basketball court photos show the ten side windows, eight on an end,
// dark three-light steel frames, a sand-coloured roof and rooftop arrays.
// https://www.sohu.com/a/382819616_700531 (campus overview and 室内篮球馆)
// https://www.openstreetmap.org/way/1353922540 includes node 12529095043,
// north of the project crop. Use that corner to restore the full rectangle.
// Roof planes and eastern equipment strip:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214175/439110
// Liaoyang Road, February 2021: tall round heads, brick piers and the
// shallow pool entrance arches below a separate row of deep windows.
// https://map.baidu.com/?panotype=street&pid=0900030012210220102850516HH&heading=235&pitch=15
// https://map.baidu.com/?panotype=street&pid=0900030012210220102851735HH&heading=225&pitch=12
// Heights, court-side lower openings, low wing and services are estimates.
export const bankV03: ShanghaiSite = {
  key: 'bankV03', ways: [1353922540],
  build(lots, material, font) {
    const { g, finish, group } = block('Shidong School east sports hall', [1336.068, -729.176], lots, material);
    const ground = -1.002 - g.group.position.y;
    // Campus axes in the same projection as huangpu.json. The long axis
    // runs from node 12529095044 to 12529095043, projected length 44.129 m.
    const theta = -.648399, W = 44.13, D = 37.825;
    const map = localFace(0, 0, theta);
    function face(x: number, z: number, turn = 0): Face {
      const [u, , v] = map(x, 0, z);
      const faceAt = localFace(u, v, theta + turn * Math.PI / 2);
      return (s, h, d) => faceAt(s, h + ground, d);
    }
    const south = face(0, D), west = face(0, 0, 1), north = face(W, 0, 2), east = face(W, D, -1);
    const plan = face(0, 0);
    const plaster = new Members(g, exteriorFinish(finish('ivory render', 0xe7ddcb, .025, .798, .082), 'dash'));
    const stone = new Members(g, finish('tinted reveals', 0xc4ae91, .069, .705, .053));
    const trim = new Members(g, finish('cast sills', 0xf2ede1, .055, .641, .072));
    const steel = new Members(g, finish('gunmetal', 0x3c4248, .414, .353, .033));
    const metal = new Members(g, finish('zinc', 0x97a9b5, .377, .312, .108));
    const brick = new Members(g, exteriorFinish(finish('clay brickwork', 0xb57460, .03, .782, .061), 'brick'));
    const glass = new Members(g, finish('smoked glass', 0x43596c, .348, .216, .047));
    const warm = new Members(g, finish('court glazing', 0xa48667, .207, .291, .763));
    const red = new Members(g, finish('pool sign', 0xb52932, .185, .318, .272));
    const box = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    function slab(points: Plan, y: number, h: number, m: Members) {
      g.extrude({ points: points.map(([x, z]) => {
        const [u, , v] = map(x, 0, z);
        return [u, v];
      }) }, y + ground, h, m.material);
    }
    const wing = 5.85, end = 42.55, nose = 57.225;
    slab([[0, 0], [W, 0], [W, 38.76], [end, 38.76], [end, nose], [wing, nose],
      [wing, D], [0, D]], 0, .352, stone);

    // Recess the glazing behind actual openings. Side returns and sill
    // bridge between the front wall at z=0 and the rear glass plane.
    function opening(f: Face, l: number, r: number, y: number, h: number, d: number, m: Members) {
      sheet(m, f, y, h, l, r, -d);
      stone.quad(f(l, y), f(l, y, -d), f(l, h, -d), f(l, h));
      stone.quad(f(r, y, -d), f(r, y), f(r, h), f(r, h, -d));
      trim.quad(f(l, y), f(r, y), f(r, y, -d), f(l, y, -d));
    }
    const pitch = 5.182, mezz = .352 + 2 * pitch, eaves = 20.625;
    function arch(f: Face, x: number, half: number, lit: boolean) {
      const street = f === east, casing = street ? brick : trim;
      const sill = mezz + (street ? .842 : 2.724);
      const spring = sill + (street ? 6.576 : 2.445);
      const r = street ? 1.187 : 1.084, band = r + .145, l = x - r, b = x + r, d = .283;
      const pane = lit ? warm : glass;
      sheet(plaster, f, mezz, sill, x - half, x + half, 0);
      sheet(plaster, f, sill, eaves, x - half, x - band, 0);
      sheet(plaster, f, sill, eaves, x + band, x + half, 0);
      sheet(casing, f, sill, spring, x - band, l, 0);
      sheet(casing, f, sill, spring, b, x + band, 0);
      opening(f, l, b, sill, spring, d, pane);
      // Slice the wall and the arch ring at the same angles,
      // so the head is a true semicircle with a continuous inner soffit.
      const p = (i: number, radius: number, z = 0) => {
        const angle = Math.PI * i / 10;
        return f(x + Math.cos(angle) * radius, spring + Math.sin(angle) * radius, z);
      };
      const cap = (i: number) => f(x + Math.cos(Math.PI * i / 10) * band, eaves);
      for (let i = 0; i < 10; i++) {
        const j = i + 1;
        plaster.quad(p(i, band), cap(i), cap(j), p(j, band));
        casing.quad(p(i, r), p(i, band), p(j, band), p(j, r));
        stone.quad(p(i, r, -d), p(i, r), p(j, r), p(j, r, -d));
        pane.triangle(f(x, spring, -d), p(i, r, -d), p(j, r, -d));
      }
      box(stone, f, x, sill - .077, .018, 2.581, .172, .322);
      box(trim, f, x, sill + .013, .007, 2.628, .093, .264);
      // The original steel windows have two short uprights below the
      // transom and a single central bar that reaches the arched head.
      for (const s of [-1, 1]) steel.strut(f(x + s * .366, sill, -.259),
        f(x + s * .366, spring + .023, -.259), .069);
      steel.strut(f(x, spring - .018, -.244), f(x, spring + r, -.244), .092);
      if (street) {
        // The tall windows have a smaller arched transom between the two mullions.
        const light = (i: number, radius: number) => {
          const t = i * Math.PI / 7;
          return f(x + Math.cos(t) * radius, spring + Math.sin(t) * radius, -.218);
        };
        for (let i = 0; i < 7; i++) {
          steel.quad(light(i, .33), light(i, .406), light(i + 1, .406), light(i + 1, .33));
        }
      }
      for (const h of street ? [sill + 1.221, sill + 2.579, sill + 3.892, sill + 5.231, spring] : [sill + .959, spring]) {
        steel.strut(f(l - .024, h, -.227), f(b + .024, h, -.227), .091);
      }
    }

    function lower(f: Face, x: number, half: number, storey: number, m: Members) {
      const lo = .352 + storey * pitch, hi = lo + pitch;
      const a = lo + 1.272, b = hi - 1.165;
      const l = x - 1.283, r = x + 1.283;
      sheet(plaster, f, lo, a, x - half, x + half, 0);
      sheet(plaster, f, b, hi, x - half, x + half, 0);
      sheet(plaster, f, a, b, x - half, l, 0);
      sheet(plaster, f, a, b, r, x + half, 0);
      opening(f, l, r, a, b, .223, m);
      stone.quad(f(l, b, -.223), f(r, b, -.223), f(r, b), f(l, b));
      box(trim, f, x, a - .056, .021, 2.835, .136, .225);
      for (const s of [-1, 1]) {
        const u = x + s * .431;
        sheet(steel, f, a - .01, b + .01, u - .038, u + .038, -.179);
      }
      sheet(steel, f, b - .621, b - .533, l - .01, r + .01, -.151);
    }

    function elevation(f: Face, span: number, n: number, side: number) {
      const w = span / n;
      for (let i = 0; i < n; i++) {
        const x = (i + .5) * w;
        arch(f, x, w / 2, side < 2 || (side === 2 ? i < 7 : i === 3 || i === 4));
        if (f === east) {
          const a = x - 1.11, b = x + 1.11;
          sheet(brick, f, 5.788, mezz, x - w / 2, a, 0);
          sheet(brick, f, 5.788, mezz, b, x + w / 2, 0);
          opening(f, a, b, 5.788, mezz, .392, i === 5 ? metal : glass);
          steel.strut(f(x, 5.78, -.364), f(x, mezz, -.364), .096);
          steel.strut(f(a, 8.872, -.348), f(b, 8.872, -.348), .122);
          continue;
        }
        for (let k = 0; k < 2; k++) {
          const y = .352 + k * pitch;
          if (side === 0 && k === 1) {
            // The high strip remains visible just above the pool roof.
            const a = x - 1.126, b = x + 1.126;
            sheet(plaster, f, y, 8.029, i * w, (i + 1) * w, 0);
            sheet(brick, f, 8.029, mezz, i * w, a, 0);
            sheet(brick, f, 8.029, mezz, b, (i + 1) * w, 0);
            opening(f, a, b, 8.029, mezz, .263, glass);
            steel.strut(f(x, 8.015, -.237), f(x, mezz, -.237), .095);
          } else if (side === 0 || (side === 1 && k === 0 && (i === 3 || i === 4))) {
            sheet(plaster, f, y, y + pitch, i * w, (i + 1) * w, 0);
          } else {
            lower(f, x, w / 2, k, (i * 3 + k * 5 + side) % 9 === 1 ? metal : glass);
          }
        }
      }
    }
    elevation(south, W, 10, 0);
    elevation(west, D, 8, 1);
    elevation(north, W, 10, 2);
    elevation(east, D, 8, 3);
    box(stone, plan, W / 2, mezz - .218, D / 2, W + .359, .368, D + .359);
    box(trim, plan, W / 2, mezz - .027, D / 2, W + .571, .139, D + .571);
    box(stone, plan, W / 2, eaves - .257, D / 2, W + .356, .211, D + .356);

    // The four shallow arches on Liaoyang Road span two upper bays each.
    const wide = D / 4, pool = wide * 2.5;
    for (let i = 0; i < 4; i++) {
      const x = (i + .5) * wide, l = x - 4.176, r = x + 4.176;
      sheet(plaster, east, .352, 5.788, x - wide / 2, l, 0);
      sheet(plaster, east, .352, 5.788, r, x + wide / 2, 0);
      opening(east, l, r, .352, 3.343, .396, i === 2 ? warm : glass);
      const brow = (j: number, d: number) => east(x + 4.176 * (j - 4) / 4,
        3.343 + .775 * (1 - ((j - 4) / 4) ** 2), d);
      for (let j = 0; j < 8; j++) {
        const a = l + j * 1.044, b = a + 1.044;
        plaster.quad(brow(j + 1, 0), east(b, 5.788), east(a, 5.788), brow(j, 0));
        stone.quad(brow(j, 0), brow(j, -.396), brow(j + 1, -.396), brow(j + 1, 0));
        glass.triangle(east(x, 3.343, -.396), brow(j + 1, -.396), brow(j, -.396));
        if (j) steel.strut(east(a, .349, -.365), brow(j, -.365), .082);
      }
      steel.strut(east(l, 3.343, -.33), east(r, 3.343, -.33), .118);
    }
    box(stone, east, D / 2, 5.799, .057, D + .16, .185, .339);
    for (const s of [-1, 1]) {
      const u = pool + s * .187;
      box(steel, east, u, 1.764, -.296, .062, 1.31, .069);
      for (const h of [1.193, 2.351]) box(steel, east, u, h, -.343, .077, .082, .129);
    }
    for (let i = 0; i < 5; i++) {
      const x = pool + (i - 2) * 1.113, y = 4.943 - .073 * (i - 2) ** 2;
      if (i !== 3) {
        wordmark(g, east, font, '市东游泳馆'[i], [x, y, -.023], 1.092, 1.008, red.material,
          { weight: 0, depth: .108, curveSegments: 1 });
      } else {
        // 泳 is missing from the shared city typeface. Form its eight
        // strokes directly on the fascia, keeping the font unchanged.
        const stroke = (a: number, b: number, c: number, d: number, out = .03) =>
          red.strut(east(x + a, y + b, out), east(x + c, y + d, out), .101, 4, .12);
        stroke(-.44, .429, -.278, .284);
        stroke(-.48, .148, -.313, .015);
        stroke(-.447, -.449, -.283, -.124);
        stroke(-.024, .49, .192, .347);
        stroke(-.113, .231, .151, .232);
        stroke(.108, .24, .107, -.429, .042);
        stroke(.15, -.408, -.051, -.409);
        stroke(-.247, .019, -.056, .018);
        stroke(-.064, .031, -.225, -.345, .038);
        stroke(.439, .181, .216, -.039);
        stroke(.145, .047, .271, -.193, .036);
        stroke(.253, -.178, .469, -.36);
      }
    }

    // Entrance faces the track. Keep the canopy inside the narrow verge
    // next to the mapped service lane on the western side of the hall.
    const middle = D / 2;
    box(stone, west, middle, 2.562, .062, 8.432, 4.485, .263);
    box(steel, west, middle, 2.281, .217, 7.723, 3.868, .116);
    for (let i = 0; i < 6; i++) {
      const x = middle + (i - 2.5) * 1.253;
      box(i === 0 || i === 5 ? glass : warm, west, x, 1.966, .278, 1.157, 3.167, .068);
      box(glass, west, x, 3.895, .289, 1.149, .495, .054);
      if (i > 0 && i < 5) {
        const u = x + (i % 2 ? .459 : -.459);
        box(metal, west, u, 1.711, .358, .061, 1.215, .112);
      }
    }
    box(steel, west, middle, 4.292, .454, 8.705, .186, .967);
    box(trim, west, middle, 4.389, .475, 8.846, .083, 1.052);
    // Treads end at the plinth. Leave out the buried back and bottom faces.
    for (let i = 0; i < 3; i++) {
      const l = middle - 4.384 + i * .09, r = D - l, d = 1.003 - i * .287;
      const a = i * .117, b = (i + 1) * .117;
      sheet(stone, west, a, b, l, r, d);
      stone.quad(west(l, b, d), west(r, b, d), west(r, b), west(l, b));
      stone.quad(west(l, a), west(l, a, d), west(l, b, d), west(l, b));
      stone.quad(west(r, a, d), west(r, a), west(r, b), west(r, b, d));
    }

    // The setback between the basketball hall and the separate school
    // building is covered by a much lower, ribbed light roof.
    const canopy = 6.56;
    function wingWall(f: Face, span: number, n: number) {
      sheet(stone, f, .352, 1.226, 0, span, 0);
      sheet(plaster, f, 5.185, canopy, 0, span, 0);
      const w = span / n;
      for (let i = 0; i < n; i++) {
        const x = i * w;
        sheet(plaster, f, 1.226, 5.185, x, x + .213, 0);
        sheet(plaster, f, 1.226, 5.185, x + w - .213, x + w, 0);
        opening(f, x + .213, x + w - .213, 1.226, 5.185, .154, i % 4 ? glass : metal);
        stone.quad(f(x + .213, 5.185, -.154), f(x + w - .213, 5.185, -.154),
          f(x + w - .213, 5.185), f(x + .213, 5.185));
        steel.strut(f(x + w / 2, 1.223, -.142), f(x + w / 2, 5.19, -.142), .093);
        steel.strut(f(x + .21, 4.292, -.107), f(x + w - .21, 4.292, -.107), .106);
      }
    }
    wingWall(face(wing, D, 1), nose - D, 5);
    wingWall(face(wing, nose), end - wing, 10);
    wingWall(face(end, nose, -1), nose - 38.76, 5);
    sheet(plaster, face(end, 38.76), .352, canopy, 0, W - end, 0);
    sheet(plaster, face(W, 38.76, -1), .352, canopy, 0, 38.76 - D, 0);
    box(metal, plan, (end + W) / 2, canopy - .017, D + .462, W - end + .147, .228, 1.037);
    box(metal, plan, (end + wing) / 2, canopy, (D + nose) / 2,
      end - wing + .239, .233, nose - D + .153);
    function vault(s: number) {
      return canopy + .091 + 1.157 * 4 * s * (1 - s);
    }
    const rib = (x: number, i: number, h = 0) => plan(x, vault(i / 10) + h, D + (nose - D) * i / 10);
    const edge = (x: number, i: number) => plan(x, canopy + .049, D + (nose - D) * i / 10);
    for (let i = 0; i < 10; i++) {
      const skin = i === 2 || i === 4 || i === 7 ? glass : metal, k = i + 1;
      skin.quad(rib(wing, i), rib(wing, k), rib(end, k), rib(end, i));
      stone.quad(edge(wing, i), edge(wing, k), rib(wing, k), rib(wing, i));
      stone.quad(edge(end, k), edge(end, i), rib(end, i), rib(end, k));
      for (let j = 0; j <= 10; j++) {
        const x = wing + (end - wing) * j / 10;
        const a = x - .065, b = x + .065;
        trim.quad(rib(a, i), rib(a, k), rib(a, k, .087), rib(a, i, .087));
        trim.quad(rib(b, k), rib(b, i), rib(b, i, .087), rib(b, k, .087));
        trim.quad(rib(a, i, .087), rib(a, k, .087), rib(b, k, .087), rib(b, i, .087));
      }
    }

    // Upper roof: low capped cornice, standing seams, two rows of tilted
    // collectors and a separate recessed service strip by the eastern edge.
    box(stone, plan, W / 2, eaves + .011, D / 2, W + .268, .257, D + .268);
    box(trim, plan, W / 2, eaves + .159, D / 2, W + .553, .124, D + .553);
    const deck = eaves + .346;
    box(stone, plan, W / 2, deck - .077, D / 2, W + .156, .154, D + .156);
    for (let i = 1; i < 37; i++) {
      const x = .945 * i;
      stone.strut(plan(x, deck - .003, .044), plan(x, deck - .003, D - .044), .071);
    }
    for (let i = 0; i < 2; i++) {
      const z = 16.46 + 6.051 * i;
      const high = deck + .955, low = deck + .24;
      for (let j = 0; j < 8; j++) {
        const x = 6.211 + j * 2.812;
        const plate = i === 0 ? metal : glass;
        const corners = (h: number) => [
          plan(x, high + h, z), plan(x, low + h, z + 4.371),
          plan(x + 2.771, low + h, z + 4.371), plan(x + 2.771, high + h, z),
        ] as const;
        const top = corners(0), underside = corners(-.061);
        plate.quad(...top);
        steel.quad(underside[3], underside[2], underside[1], underside[0]);
        for (let k = 0; k < 4; k++) {
          const t = (k + 1) % 4;
          metal.quad(top[k], underside[k], underside[t], top[t]);
        }
        metal.strut(plan(x, high, z), plan(x, low, z + 4.371), .092);
        for (const s of [0, 1]) steel.strut(plan(x + 1.365, deck - .018, z + 4.215 * s),
          plan(x + 1.365, (s ? low + .041 : high) + .01, z + 4.215 * s), .104);
      }
      for (const k of [0, .5, 1]) trim.strut(plan(6.151, high + (low - high) * k, z + 4.371 * k),
        plan(28.768, high + (low - high) * k, z + 4.371 * k), .084);
    }
    box(steel, plan, 38.481, deck + .047, 18.415, 6.73, .126, 31.284);
    for (const x of [35.149, 41.801]) {
      box(stone, plan, x, deck + .341, 18.413, .286, .716, 31.427);
    }
    for (let i = 0; i < 5; i++) {
      const z = 6.615 + i * 5.604;
      box(metal, plan, 38.513, deck + .716, z, 3.322, 1.263, 3.675);
      for (let k = 0; k < 4; k++) {
        box(steel, plan, 36.84, deck + .417 + .212 * k, z, .081, .102, 2.955);
      }
      box(trim, plan, 38.516, deck + 1.367, z, 3.402, .118, 3.778);
    }
    for (const m of [plaster, stone, trim, steel, metal, brick, glass, warm, red]) m.flush();
    return group();
  },
};
