import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { tangqiaoDock } from './space-shanghai-banks31-laobaidu-plan';
import { block, length, localFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Origin at the branch to the south bank promenade. Positive u runs up
// Tangqiao X Road, positive v towards the bus terminal at Embankment N1.
const { anchor, bearing, key, way, west, east, north, south, passage } = tangqiaoDock;
const axis = localFace(0, 0, bearing), span = east - west, centre = (west + east) / 2;
const bank = (u: number, v = 0, a = 0) => localFace(...planPoint(axis, u, v), a + bearing);
const street = bank(east, 0, -Math.PI / 2);
const riverside = (u: number) => bank(u, 0, Math.PI / 2);
const sideWall = 10.16, sill = 4.32, roof = 14.24;
const both = [-1, 1] as const;

function kit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const member = (m: Material) => new Members(g, m);
  const surfaces = {
    white: member(exteriorFinish(finish('Painted render', 0xe4e1d9, .024, .728, .064), 'cladding')),
    stone: member(exteriorFinish(finish('Lower wall', 0xb9a58c, .027, .684, .091), 'cladding')),
    // The office panes and ticket glass are not a continuously lit lobby.
    pane: member(curtain(finish('Station windows', 0x456673, .204, .339, .012), 'laminate')),
    frame: member(finish('Glazing bars', 0x18262c, .271, .374, .027)),
    steel: member(finish('Landing rail', 0x828f99, .434, .307, .082)),
    pale: member(finish('Galvanized tube', 0xdce2db, .242, .38, .062)),
    blue: member(finish('Blue enamel', 0x0759b1, .239, .341, .229)),
    canvas: member(finish('Landing canopy', 0x589dda, .12, .491, .186)),
    orange: member(finish('Safety stripe', 0xeb651f, .085, .348, .324)),
    red: member(finish('Ferry pennant', 0xb41821, .144, .278, .198)),
    green: member(finish('Wave', 0x086535, .123, .297, .152)),
    light: member(finish('Illuminated letters', 0xfff8e7, .081, .332, 1.673)),
  };
  function box(m: Members, f: Face, x: number, d: number, y: number, w: number, t: number, h: number) {
    panel(g, f, [w, h, t], [x, y + h / 2, d], m.material);
  }
  function sign(m: Members, f: Face, s: string, u: number, y: number, out: number, w: number, h: number) {
    printSign(g, f, font, s, [u, y, out], w, h, m.material);
  }
  function done() {
    for (const m of Object.values(surfaces)) m.flush();
    return site.group();
  }
  return { ...surfaces, box, sign, done };
}
type Kit = ReturnType<typeof kit>;

// Enamel cut-outs follow the two contours of each stroke. Only the roof
// badge needs a back. This keeps both colours intact in the distant mesh.
function emblem(k: Kit, f: Face, x: number, y: number, d: number, w: number, roofBadge = false) {
  const pos = (u: number, v: number) => f(x + u * w, y + v * w, d);
  function stroke(m: Members, s: number, u: Plan, v: Plan) {
    for (let i = 1; i < u.length; i++) {
      const a = pos(s * u[i - 1][0], u[i - 1][1]), b = pos(s * u[i][0], u[i][1]);
      const c = pos(s * v[i][0], v[i][1]), e = pos(s * v[i - 1][0], v[i - 1][1]);
      if (s > 0 || roofBadge) m.quad(a, b, c, e);
      if (s < 0 || roofBadge) m.quad(e, c, b, a);
    }
  }
  stroke(k.red, 1, [[-.061, -.214], [.061, -.214]], [[-.061, .482], [.061, .482]]);
  for (const s of both) {
    stroke(k.red, s, [[.061, .242], [.24, .242], [.476, .268]], [[.061, .332], [.24, .332], [.476, .36]]);
    stroke(k.red, s, [[.061, .091], [.231, .091], [.362, .103], [.34, .047], [.248, -.054], [.129, -.118]],
      [[.061, .182], [.231, .182], [.472, .201], [.424, -.013], [.308, -.138], [.129, -.218]]);
    for (const a of [-.292, -.416]) {
      const path: Plan = [[0, a - .066], [.098, a + .009], [.172, a + .017], [.256, a - .038],
        [.36, a + .019], [.459, a + .046]];
      stroke(k.green, s, path, path.map(([u, v]) => [u, v + .074]));
    }
  }
}

// The dark ticker and the folding gate sit behind the projecting blue
// fascia. The station name reads from the approach on Tangqiao X Road.
function entrance(k: Kit) {
  const { box, sign, steel, pale, blue, orange, light, frame, pane } = k;
  const f = street;
  box(steel, f, -.422, .78, 3.752, 11.164, 1.803, 1.352);
  box(blue, f, -.422, 1.686, 3.821, 11.121, .164, 1.243);
  sheet(orange, f, 3.839, 3.997, -5.979, 5.134, 1.774);
  sheet(pale, f, 3.806, 5.095, -5.368, -3.843, 1.788);
  emblem(k, f, -4.606, 4.443, 1.846, .947);
  glyph(light, f, '塘', -2.511, 4.495, 1.854, .571);
  for (const [j, ch] of [...'桥渡口'].entries()) sign(light, f, ch, -1.737 + j * .777, 4.495, 1.854, .558, .574);
  sign(light, f, 'TANG QIAO PIER', 2.623, 4.468, 1.853, 3.343, .334);
  for (let i = -3; i <= 3; i++) {
    box(frame, f, i * 1.47, .909, 3.707, .387, .374, .051);
    box(light, f, i * 1.47, .909, 3.679, .327, .311, .037);
  }
  // Use a fixed direction label, with no live sailing information.
  box(frame, f, 0, .148, 3.054, passage * 2 + .079, .339, .663);
  sign(orange, f, '上海轮渡', -.972, 3.389, .338, 2.229, .362);
  sign(light, f, 'SHANGHAI FERRY', 1.439, 3.404, .341, 2.102, .169);
  for (let j = 0; j < 6; j++) box(steel, f, -2.597 + j * 1.037, .042, 3.661, .053, .053, .195);
  const x = (passage - north) / 2;
  box(steel, f, x, .042, 1.024, 1.916, .137, 1.993);
  sheet(pane, f, 1.104, 2.91, x - .871, x + .871, .132, 2, 1, 4, 2);
  box(frame, f, x, .149, 1.136, .043, .065, 1.792);
  box(steel, f, x, .157, .988, 1.965, .396, .078);
  sheet(frame, f, 1.111, 1.498, x - .297, x + .297, .212);
  box(steel, f, x, .158, 2.338, 1.764, .086, .047);
  sheet(blue, f, 1.753, 2.199, x - .669, x + .081, .231);
  sheet(steel, f, 1.784, 2.168, x - .639, x + .051, .239);
  sheet(frame, f, 1.808, 2.143, x - .615, x + .027, .247);
  box(steel, f, x - .004, .239, 1.112, .691, .158, .059);
  for (const s of both) box(frame, f, x + s * .817, .074, 1.048, .117, .184, 1.827);
  box(blue, f, x, .104, 2.896, 1.993, .215, .676);
  sheet(orange, f, 2.908, 3.002, x - .996, x + .996, .224);
  (['售', '票', '处'] as const).forEach((ch, i) => glyph(light, f, ch, x + (i - 1) * .438, 3.371, .242, .264));
  sign(light, f, 'TICKETS', x, 3.132, .249, .683, .114);
  sheet(frame, f, .087, 2.789, -5.836, -3.449, .111);
  sheet(pane, f, .121, 2.713, -5.751, -3.526, .13, 0, 0, 2, 1);
  box(frame, f, -4.634, .138, .082, .062, .087, 2.671);
  sheet(blue, f, 2.883, 3.365, -3.703, -2.899, .147);
  sign(light, f, '出口', -3.301, 3.167, .154, .499, .2);
  sign(light, f, 'EXIT', -3.301, 2.984, .154, .267, .084);
  for (let j = 0; j < 17; j++) {
    const a = -5.132 + j * .111;
    steel.strut(f(a, .035, .893), f(a, 2.133, .893), .043);
    if (j < 16) for (const h of [.304, 1.304]) {
      steel.strut(f(a, h, .889), f(a + .111, h + .592, .889), .024);
      steel.strut(f(a, h + .592, .879), f(a + .111, h, .879), .024);
    }
  }
  for (const y of [.177, 1.003, 2.131]) steel.strut(f(-5.18, y, .891), f(-3.312, y, .891), .067);
}

function concourse(k: Kit) {
  const { box, white, stone, pane, frame, steel, light, blue } = k;
  for (const s of both) {
    box(stone, axis, centre, s * 1.866, -.432, span + 2.028, 1.986, .478);
    box(steel, axis, centre, s * .906, .038, span + 2.008, .058, .015);
    const depth = (s < 0 ? -north : south) - passage, v = s * (passage + depth / 2);
    box(white, axis, centre, v, -.449, span, depth, sill + .453);
    box(stone, axis, centre, v, -.442, span + .078, depth + .073, 1.599);
    const f = bank(centre, s * passage, s < 0 ? 0 : Math.PI);
    const outer = bank(centre, s * (depth + passage), s > 0 ? 0 : Math.PI);
    for (const [side, wall] of [f, outer].entries()) {
      for (let i = -3; i <= 3; i++) {
        const x = i * 3.119;
        if (i === 2 - 4 * side) {
          box(frame, wall, x, .074, -.024, 1.639, .173, 2.777);
          sheet(pane, wall, .387, 2.641, x - .724, x + .724, .179, 0, 0, 2, 1);
          box(steel, wall, x, .166, .036, .071, .076, 2.603);
          for (const dir of both) steel.strut(wall(x + dir * .135, .768, .247), wall(x + dir * .135, 1.51, .247), .035);
        } else {
          box(frame, wall, x, .066, 1.213, 2.144, .116, 1.472);
          const u = 3 * (i + 3), v = s > 0 ? side : 1 - side;
          sheet(pane, wall, 1.284, 2.614, x - 1.019, x + 1.019, .137, u, v, u + 3, v + 1);
          box(steel, wall, x, .105, 1.159, 2.242, .243, .109);
          for (const dir of both) box(frame, wall, x + dir * .351, .137, 1.268, .049, .063, 1.391);
        }
      }
    }
    const [u, d] = tangqiaoDock.gate;
    box(steel, axis, u, s * d, -.419, 1.525, .344, 1.386);
    box(frame, axis, u, s * d, .937, 1.537, .352, .101);
    box(blue, axis, u + .362, s * d, 1.031, .394, .273, .081);
    box(light, axis, u + .422, s * d, 1.112, .154, .131, .02);
    for (const h of [.357, .763]) steel.strut(axis(u, h, s * d), axis(u + .563, h, s * (d + .673)), .061, 6);
    for (let i = 0; i < 5; i++) {
      box(frame, axis, 6.537 + i * 4.441, s * 1.534, 3.693, 1.758, .271, .197);
      box(light, axis, 6.537 + i * 4.441, s * 1.534, 3.671, 1.641, .227, .032);
    }
    const landing = riverside(west);
    sheet(pane, landing, 1.194, 2.927, s * 4.028 - .828, s * 4.028 + .828, .062, 0, 0, 2, 1);
    box(steel, landing, s * 4.028, .082, 1.112, 1.812, .195, .091);
  }
  box(white, axis, centre, 0, 3.863, span, passage * 2 + .073, .465);
  const exit = riverside(west);
  box(white, exit, (sideWall + north) / 2, .403, 3.817, sideWall - north + .423, 1.082, .718);
  box(steel, exit, (sideWall + north) / 2, .91, 3.784, sideWall - north + .474, .134, .197);
  for (const v of [-2.193, 0, 2.193]) box(light, exit, v, .547, 3.749, .29, .274, .077);
  for (const v of [north + .178, sideWall - .178]) {
    steel.chain([exit(v, .088, .199), exit(v, 3.491, .199), exit(v, 3.797, .522)], .078, 6);
    for (const h of [.567, 2.991]) steel.strut(exit(v, h), exit(v, h, .218), .041);
  }
  // Open steel rails at the turnstiles keep the centre lane free.
  for (const s of both) {
    const [x, offset, post] = tangqiaoDock.gate, d = s * offset;
    for (const h of [.473, .96]) steel.strut(axis(post, h, d), axis(x - .671, h, d), .055, 6);
    for (const u of [post, (post + x - .671) / 2]) steel.strut(axis(u, .031, d), axis(u, .987, d), .061, 6);
  }
  // The lower, flat-roofed service wing south of the two terraces.
  const w = south - sideWall;
  box(white, axis, centre, sideWall + w / 2, 4.318, span + .212, w + .199, .392);
  for (const f of [street, riverside(west)]) {
    const right = f === street ? -1 : 1;
    for (const x of [7.461, 10.437, 13.662]) {
      sheet(frame, f, 1.337, 2.971, right * x - 1.22, right * x + 1.22, .062);
      sheet(pane, f, 1.424, 2.889, right * x - 1.159, right * x + 1.159, .085, 0, 0, 3, 1);
      for (const s of both) box(frame, f, right * x + s * .385, .067, 1.394, .052, .084, 1.533);
    }
  }
}

// Two stepped terraces face the river. The backs of the office floors
// share a continuous blue-green glass screen over the ticket window.
function station(k: Kit) {
  const { box, pane, frame, steel, white, pale, blue, canvas } = k;
  const z = (sideWall + north) / 2, depth = sideWall - north;
  const first = west + 2.682, second = first + 2.147;
  for (const [j, a] of [west, first, second].entries()) {
    const floor = [sill, 7.247, 10.471][j], top = [7.247, 10.471, roof][j];
    const mid = (east + a) / 2, w = east - a;
    box(white, axis, mid, z, floor - .037, w, depth, top - floor + .041);
    box(white, axis, mid, z, top - .158, w + .139, depth + .145, .15);
    for (const s of both) {
      const f = bank(mid, z + s * depth / 2, s < 0 ? Math.PI : 0);
      const n = Math.floor(w / 1.369), l = w / 2 - .613;
      sheet(frame, f, floor + .542, top - .582, -l, l, .031);
      sheet(pane, f, floor + .595, top - .653, -l + .08, l - .08, .063, 0, j, n, j + 1);
      for (let i = 0; i <= n; i++)
        box(steel, f, l * (i * 2 / n - 1), .068, floor + .547, .056, .079, top - floor - 1.121);
      box(white, f, 0, .098, floor + .418, l * 2 + .189, .243, .146);
    }
    const f = riverside(a);
    if (j > 0) {
      const left = north + .634, right = sideWall - .594;
      sheet(pane, f, floor + .508, floor + 2.48, left, right, .051, 0, j, 11, j + 1);
      for (let i = 0; i <= 11; i++) box(steel, f, left + (right - left) * i / 11, .067, floor + .508, .069, .093, 2.011);
      box(steel, f, z, .056, floor + 1.721, right - left, .131, .075);
      for (const u of j === 1 ? [3.959] : [.081, 8.012]) {
        const p = (x: number, out: number) => f(u + x, floor + 2.574 - .482 * out, out);
        const corners = [p(-1.641, .083), p(-1.641, 1.429), p(1.641, 1.429), p(1.641, .083)] as const;
        canvas.quad(...corners);
        blue.quad(corners[3], corners[2], corners[1], corners[0]);
        box(blue, f, u, 1.421, floor + 1.714, 3.307, .092, .194);
        for (const s of both) {
          white.strut(p(1.64 * s, .101), p(1.64 * s, 1.436), .068);
          steel.strut(p(1.64 * s, 1.434), f(u + 1.64 * s, floor + 1.126, .165), .046);
        }
      }
    }
    if (j < 2) {
      box(white, f, z, -.052, top - .043, depth, .229, j ? 1.067 : 1.222);
      const cap = top + (j ? 1.019 : 1.171);
      box(white, f, z, -.057, cap, depth + .157, .392, .089);
      const back = j === 0 ? first : second;
      for (const s of both) {
        const v = z + s * (depth / 2 - .105);
        box(white, axis, (back + a) / 2, v, top - .036, back - a + .05, .206, cap - top + .055);
        box(white, axis, (back + a) / 2, v, cap, back - a + .09, .301, .086);
      }
      for (let i = 0; i <= 13; i++) {
        const u = north + depth * i / 13;
        steel.strut(f(u, cap, -.051), f(u, cap + .346, -.051), .033);
      }
      steel.strut(f(north, cap + .343, -.051), f(sideWall, cap + .343, -.051), .052);
    }
  }
  const x0 = -5.912, x1 = 4.374;
  sheet(pane, street, 5.069, roof - .63, x0, x1, .094, 0, 1, 9, 4);
  for (let i = 0; i <= 9; i++) {
    const x = x0 + (x1 - x0) * i / 9;
    box(frame, street, x, .128, 5.043, .057, .114, roof - 5.598);
  }
  for (let j = 0; j < 7; j++)
    box(frame, street, (x0 + x1) / 2, .116, 5.071 + j * 1.426, x1 - x0, .109, .052);
  for (const [i, j] of [[1, 1], [2, 1], [6, 3], [5, 5]]) {
    const x = x0 + (x1 - x0) * i / 9, y = 5.051 + j * 1.426;
    const l = street(x, y - .551, .397), r = street(x + 1.145, y - .551, .397);
    const a = street(x, y, .153), b = street(x + 1.145, y, .153);
    pane.quad(l, r, b, a);
    frame.chain([l, r, b, a], .053, 4, true);
  }
  for (const s of both) box(white, street, s > 0 ? 4.789 : -8.084, .149, 5.067, s > 0 ? .904 : 4.221, .424, roof - 5.06);
  for (const s of both) {
    box(white, axis, 18.627, z + s * (depth / 2 - .082), roof, 18.357, .167, .55);
    box(white, axis, 18.627 + s * 9.04, z, roof, .183, depth, .55);
  }
  box(white, axis, 21.06, -1.895, roof, 4.712, 4.316, 1.821);
  box(white, axis, 21.06, -1.895, roof + 1.809, 4.973, 4.531, .139);
  const top = riverside(second);
  emblem(k, top, 5.114, roof + 1.767, .016, 3.329, true);
  for (const s of both) {
    const u = 5.114 + 1.018 * s;
    pale.strut(top(u, roof + .234, -.069), top(u, roof + 2.73, -.069), .093);
    steel.strut(top(u, roof, -1.552), top(u, roof + 2.583, -.083), .076);
  }
  for (const x of [14.783, 17.075, 19.367]) {
    box(steel, axis, x, 7.482, roof, 1.834, 1.722, 1.233);
    box(white, axis, x, 7.482, roof + 1.213, 1.938, 1.796, .107);
    for (const s of both) {
      const f = bank(x, 7.482 + s * .86, s > 0 ? 0 : Math.PI);
      sheet(frame, f, roof + .162, roof + 1.054, -.746, .746, .029);
      for (let i = 0; i < 7; i++) box(white, f, 0, .049, roof + .176 + i * .131, 1.518, .082, .04);
    }
  }
}

// Stop on the land side of the existing water polygon. The walking
// surface is level with the public path, with an open south turn at u=0.
function gangway(k: Kit) {
  const { box, pale, steel, frame, canvas, blue, orange, light } = k;
  const [a, b, edge] = tangqiaoDock.ramp;
  const len = b - a, mid = (a + b) / 2;
  const arch = Array.from({ length: 17 }, (_, j) => {
    const z = edge * (j / 8 - 1);
    return { z, y: 3.729 - .793 * (z / edge) ** 2 };
  });
  for (let j = 1; j < arch.length; j++) {
    const { z: l, y: lo } = arch[j - 1], { z: r, y: hi } = arch[j];
    canvas.quad(axis(a, lo, l), axis(a, hi, r), axis(b, hi, r), axis(b, lo, l));
    blue.quad(axis(a, lo - .073, l), axis(b, lo - .073, l), axis(b, hi - .073, r), axis(a, hi - .073, r));
  }
  for (let i = 0; i <= 5; i++) {
    const x = a + i * len / 5;
    k.white.chain(arch.map(({ z, y }) => axis(x, y - .069, z)), .11, 6);
    for (const s of both) {
      pale.strut(axis(x, .019, s * edge), axis(x, 2.917, s * edge), .104);
      k.white.strut(axis(x, 2.252, s * edge), axis(x, 3.149, s * 1.889), .082, 6);
    }
    if (i < 5) box(light, axis, x + len / 10, 0, 3.471, .894, .144, .089);
  }
  box(steel, axis, mid, 0, 3.548, len, .134, .132);
  for (const s of both) {
    const z = edge * s;
    for (const y of [1.16, 2.886]) box(k.white, axis, mid, z, y, len + .066, .159, .116);
    box(steel, axis, mid, s * 1.693, -.432, len, 1.637, .472);
    for (let j = 1; j <= 58; j++) box(frame, axis, a + j * len / 59, s * 1.703, .035, .014, 1.537, .014);
    box(frame, axis, mid, z, -.433, len, .214, .703);
    box(steel, axis, mid, z, .893, len, .18, .293);
    box(steel, axis, mid, z, .491, len, .071, .067);
    for (let j = 0; j < 20; j++) {
      const x = a + j * len / 20, next = a + (j + 1) * len / 20;
      steel.strut(axis(x, .136, z), axis(next, 1.004, z), .092);
      steel.strut(axis(x, 1.004, z), axis(next, .136, z), .092);
      box(steel, axis, x, z, .132, .117, .167, 1.058);
    }
    box(steel, axis, b, z, .113, .128, .178, 1.086);
    // White edge reflectors and an orange end stop outside the lane.
    for (let j = 0; j < 10; j++) box(k.white, axis, a + (.5 + j) * len / 10, z, .947, .629, .208, .106);
    box(orange, axis, a, z, -.427, .216, .259, 1.764);
    box(frame, axis, a, z, .708, .237, .277, .132);
    box(orange, axis, a - .441, s * 3.725, -.433, 1.552, 2.351, .519);
    for (const h of [.427, .801, 1.117]) box(orange, axis, a - 1.02, s * 3.634, h, .103, 2.261, .071);
    for (const d of [2.579, 3.638, 4.724]) box(steel, axis, a - 1.02, s * d, .068, .112, .131, 1.093);
    box(steel, axis, a - .83, s * 4.574, .07, .103, .123, 2.318);
    box(frame, axis, a - .83, s * 4.574, 2.263, .32, .348, .114);
    box(orange, axis, a - .83, s * 4.574, 2.372, .257, .26, .336);
    box(k.white, axis, a - .83, s * 4.574, 2.709, .369, .364, .054);
  }
}

export const tangqiaoPier: ShanghaiSite = {
  key, ways: [way],
  build(lots, material, font) {
    const site = block('Tangqiao Ferry Pier', anchor, lots, material);
    const outline = site.outline(way);
    if (outline.length !== 4 || length(outline[0], planPoint(axis, west, south)) > .35 ||
        length(outline[1], planPoint(axis, east, south)) > .85)
      throw Error('Review Tangqiao Ferry passage against the updated station footprint');
    const k = kit(site, font);
    concourse(k);
    entrance(k);
    station(k);
    gangway(k);
    return k.done();
  },
};
