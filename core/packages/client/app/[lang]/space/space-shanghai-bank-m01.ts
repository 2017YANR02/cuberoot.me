import { between, block, front, length, localFace, offsetPoint, panel, sides, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Greenland North Bund Centre, retail podium at 988 East Daming Road.
// https://www.openstreetmap.org/way/1320354280 (retail, no height)
// Municipal plan and Gongping Road corner, site 090440101B3S:
// https://lhsr.sh.gov.cn/cmsres/2f/2f1d9f855a9b43518155ffdc31897e03/af369b88ab4312a551ab6924607e4cc0.pdf#page=58
// Street survey: the open roof frame belongs to the west wing. The tall
// office slab on the left is a separate footprint, way 1279602004.
// https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/b7cbff0d7a96b3a2308bb6705aa54a4a.jpg
// https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/98c6db5ee29bae2b8ae025bc99c90bff.jpg
// https://www.beiwaitanzhongxin.cn/images/0loupantu/1.jpg
// Estimate the five levels, drum radius and pier spacing from the 16.23 m
// end facade. The south windows, roof plant and night colours are inferred.
const retail = 1320354280;
const sill = .68, eaves = 22.1, parapet = 25.61;
const levels = [sill, 4.9, 9.1, 13.3, 17.5, 21.7];

export const bankM01: ShanghaiSite = {
  key: 'bankM01',
  ways: [retail],
  build(lots, material, font) {
    const { g, outline, group, finish } = block('Greenland North Bund Centre shops', [348, 15], lots, material);
    g.group.position.y = -1.002;
    const p = outline(retail);
    if (p.length !== 13 || lots.get('way/' + retail)?.minHeight !== 0) throw Error('Review East Daming 988 podium');
    const batch = (name: string, tint: number, metal: number, rough: number, night: number) =>
      new Members(g, finish(name, tint, metal, rough, night));
    const stone = batch('honed limestone', 0xcebba2, .062, .67, .169);
    const sand = batch('travertine', 0xab9177, .074, .62, .132);
    const bronze = batch('bronze frame', 0x453934, .56, .33, .072);
    const edge = batch('mullion caps', 0x968269, .68, .32, .172);
    const dark = batch('spandrel glass', 0x25323e, .37, .31, .076);
    const cool = batch('reflected sky', 0x68818b, .42, .185, .281);
    const smoke = batch('vision glass', 0x40535e, .52, .218, .097);
    const amber = batch('window shades', 0xb99f79, .32, .336, .86);
    const glow = batch('warm lighting', 0xffe7b4, .17, .29, 1.24);
    const textile = batch('awning canvas', 0x74423f, .059, .811, .091);
    const box = (f: Face, m: Members, size: Vec3, at: Vec3) => panel(g, f, size, at, m.material);
    const pane = (f: Face, m: Members, l: number, r: number, bottom: number, top: number, d: number) =>
      m.quad(f(l, bottom, d), f(r, bottom, d), f(r, top, d), f(l, top, d));
    // Fold the two returns all the way to the supporting skin. Caps are
    // hidden under the projecting cornices at either end of each pier.
    function pier(f: Face, m: Members, x: number, w: number, low: number, high: number, back: number, out: number) {
      const a = x - w / 2, b = x + w / 2;
      pane(f, m, a, b, low, high, out);
      m.quad(f(a, low, back), f(a, low, out), f(a, high, out), f(a, high, back));
      m.quad(f(b, low, out), f(b, low, back), f(b, high, back), f(b, high, out));
    }

    // Round just the photographed corner between the staggered shop wings.
    // Project onto both measured tangents rather than assuming a right angle.
    const corner = (theta: number, out = 0): Point => {
      const radius = 5.48;
      const a = between(p[7], p[8], (radius - (radius + out) * Math.cos(theta)) / length(p[7], p[8]));
      const b = between(p[7], p[6], (radius - (radius + out) * Math.sin(theta)) / length(p[7], p[6]));
      return [a[0] + b[0] - p[7][0], a[1] + b[1] - p[7][1]];
    };
    const arc = Array.from({ length: 9 }, (_, i) => corner(i * Math.PI / 16));
    const ring: Plan = [...p.slice(0, 7), ...arc, ...p.slice(8)];
    const loop = [ring[ring.length - 1], ...ring, ring[0]];
    const inset = (d: number) => ring.map((_, i) => offsetPoint(loop, i + 1, d));
    // Share the mitres of the cornices across the curved and square bays.
    function band(i: number, m: Members, y: number, h: number, d: number, depth: number, fraction = 1) {
      const out = d + depth / 2, back = d - depth / 2;
      const low = y - h / 2, high = y + h / 2;
      const start = (s: number) => offsetPoint(loop, i + 1, -s);
      const end = (s: number) => offsetPoint(loop, (i + 1) % ring.length + 1, -s);
      function section(a: Point, b: Point, u: number, v: number) {
        const [x, z] = a;
        const [q, r] = b;
        m.quad([x, u, z], [x, v, z], [q, v, r], [q, u, r]);
      }
      const a = start(out), b = between(a, end(out), fraction);
      const c = start(back), e = between(c, end(back), fraction);
      section(a, b, low, high);
      section(e, c, low, high);
      m.quad([a[0], high, a[1]], [c[0], high, c[1]], [e[0], high, e[1]], [b[0], high, b[1]]);
      m.quad([a[0], low, a[1]], [b[0], low, b[1]], [e[0], low, e[1]], [c[0], low, c[1]]);
      if (fraction < 1) section(b, e, low, high);
    }
    g.extrude({ points: inset(.022) }, -.081, sill + .081, sand.material);
    g.extrude({ points: inset(.446) }, sill - .027, eaves - sill - .274, dark.material);
    g.extrude({ points: inset(.047) }, eaves - .347, .347, stone.material);
    const rear: Point = [p[6][0] + p[8][0] - p[7][0], p[6][1] + p[8][1] - p[7][1]];
    g.extrude({ points: [p[6], ...arc, p[8], rear] }, eaves - .048, parapet - eaves, dark.material);

    function entrance(f: Face, x: number, span: number) {
      const half = span / 2;
      for (let j = 0; j < 4; j++) {
        const depth = 2.67 - .345 * j;
        box(f, j % 2 ? sand : stone, [span + .94 - j * .117, .205, depth],
          [x, .071 + .17 * j, depth / 2 - .17 - .014 * j]);
      }
      for (const sign of [-1, 1]) {
        box(f, smoke, [half - .032, 2.94, .116], [x + sign * half / 2, 2.116, -.265]);
        box(f, bronze, [.065, 2.996, .139], [x + sign * .043, 2.136, -.184]);
        box(f, edge, [.044, .926, .061], [x + sign * .253, 1.913, -.077]);
        for (const y of [1.51, 2.313]) box(f, edge, [.049, .05, .155], [x + sign * .253, y, -.15]);
        box(f, bronze, [.116, 4.078, .66], [x + sign * half, 2.677, -.185]);
      }
      box(f, bronze, [span, .113, .52], [x, 3.602, -.194]);
      box(f, cool, [span - .044, 1.098, .128], [x, 4.141, -.266]);
      box(f, glow, [span - .19, .055, .092], [x, 3.557, .061]);
    }

    // The rounded hall projects over the entry. Full-height brass caps
    // continue through the upper screen above the adjoining shop roofs.
    function drum(f: Face, w: number, facet: number) {
      const n = Math.max(1, Math.round(w / 1.62)), pitch = w / n;
      for (let k = 0; k < n; k++) {
        const a = k * pitch - w / 2, b = a + pitch;
        for (let row = 0; row < 5; row++) {
          const y = levels[row + 1] - .05;
          const top = row === 4 ? parapet : y + 4.2;
          const glass = row === 2 && facet < 12 ? amber : row % 3 === 1 ? cool : smoke;
          pane(f, dark, a, b, y, y + .714, .087);
          pane(f, glass, a, b, y + .714, top - .84, .087);
          pane(f, row % 2 ? cool : smoke, a, b, top - .84, top, .087);
          pane(f, bronze, a, b, top - .893, top - .769, .124);
        }
        pier(f, bronze, a, .122, 4.75, parapet + .092, -.008, .244);
        box(f, edge, [.044, 20.864, .038], [a, 15.214, .244]);
      }
      band(facet, bronze, 4.788, .212, -.113, .934);
      band(facet, glow, 4.676, .043, .219, .087);
      band(facet, bronze, parapet + .035, .165, -.042, .606);
      if (facet === 6 || facet === 15) entrance(f, 0, w - .662);
      else {
        pane(f, facet < 10 ? cool : smoke, -w / 2, w / 2, sill - .011, 4.756, -.107);
        pier(f, bronze, -w / 2, .083, sill - .011, 4.746, -.308, .026);
      }
    }

    // Paired floors share a tall reveal. The stacked panes, vent heads
    // and narrow vertical lights are most legible across the river.
    function upper(f: Face, w: number, side: number) {
      const bays = side === 4 ? 5 : side === 8 ? 3 : Math.max(1, Math.round(w / 4.25));
      const pitch = (w - .316) / bays;
      const web = side === 8 ? 1.37 : side === 4 ? .836 : .928;
      for (let j = 0; j <= bays; j++) {
        const u = (j - bays / 2) * pitch;
        const trim = j === 0 ? web / 4 : j === bays ? -web / 4 : 0;
        const facing = trim ? web / 2 + .25 : web;
        pier(f, j % 3 === 1 ? sand : stone, u + trim, facing, 13.29, 21.711, -.474, .269);
        if (!trim) {
          for (const y of [14.964, 17.331, 19.698]) box(f, sand, [facing - .024, .04, .054], [u, y, .263]);
        }
        if (!trim && j % 2) {
          box(f, edge, [.111, 7.607, .101], [u, 17.527, .294]);
          box(f, glow, [.049, 7.375, .048], [u, 17.527, .348]);
        }
        if (j === bays) break;
        const l = u + web / 2 - .024, r = u + pitch - web / 2 + .024;
        const mid = (l + r) / 2;
        const tone = (side * 13 + j * 7) % 11;
        pane(f, tone < 3 ? amber : tone < 8 ? cool : smoke, l, r, 13.27, 17.012, -.099);
        pane(f, bronze, l, r, 17.012, 17.659, -.099);
        pane(f, tone > 8 ? amber : tone % 2 ? cool : smoke, l, r, 17.659, 20.638, -.099);
        pane(f, dark, l, r, 20.638, 21.622, -.099);
        if (r - l > 1.45) pier(f, bronze, mid, .079, 13.28, 21.59, -.11, .036);
        for (const y of [15.889, 19.819]) pane(f, bronze, l, r, y, y + .109, -.073);
        if (tone % 3) {
          const bottom = 16.693 - tone * .158;
          pane(f, tone < 4 ? amber : cool, l, mid, bottom, 17.008, -.067);
          pane(f, bronze, l, mid, bottom - .056, bottom, -.067);
        }
        for (let k = 0; k < 4; k++) {
          const y = 20.71 + k * .208;
          pane(f, edge, l, r, y, y + .079, -.055);
          bronze.quad(f(l, y + .079, -.055), f(r, y + .079, -.055), f(r, y + .118, -.103), f(l, y + .118, -.103));
        }
      }
    }

    function lower(f: Face, w: number, side: number) {
      const n = Math.max(1, Math.round(w / 2.079)), pitch = w / n;
      const street = side === 9 || side === 4;
      const doors = street || side === 3;
      const doorBay = Math.floor(n / 2);
      if (doors) entrance(f, doorBay * pitch - w / 2, 2 * pitch);
      for (let j = 0; j < n; j++) {
        const l = -w / 2 + j * pitch, r = l + pitch;
        const door = doors && (j === doorBay || j === doorBay - 1);
        const glass = (j * 5 + side * 13) % 11;
        if (!door) {
          pane(f, glass < 4 ? amber : smoke, l, r, sill - .008, 3.627, -.152);
          pane(f, dark, l, r, 3.627, 4.691, -.152);
          pier(f, bronze, l, .122, sill - .01, 4.688, -.287, -.034);
          pane(f, edge, l, r, 3.48, 3.571, -.134);
        }
        if (!(j % 4) && !door) {
          pier(f, stone, l + .139, .575, sill - .01, 4.732, -.48, .197);
          box(f, bronze, [.157, 1.354, .137], [l + .139, 3.3, .224]);
          box(f, glow, [.091, 1.167, .067], [l + .139, 3.3, .305]);
        }
        const projecting = side === 4 || side === 8 || (side === 9 && j >= n - 5);
        const d = projecting ? .467 : -.102;
        if (projecting && j === n - 1) {
          const facet = side === 4 ? 4 : side + 8;
          const fraction = side === 9 ? 5 / n : 1;
          band(facet, bronze, 5.236, .203, .07, 1.147, fraction);
          band(facet, bronze, 13.048, .166, .07, 1.147, fraction);
        }
        const blind = side === 4 && j < 4;
        pane(f, blind ? sand : glass < 4 ? amber : smoke, l, r, 5.132, 8.71, d);
        pane(f, blind ? sand : dark, l, r, 8.71, 9.273, d);
        pane(f, blind ? sand : glass > 8 ? amber : cool, l, r, 9.273, 13.138, d);
        pier(f, bronze, l, .101, 5.087, 13.193, -.254, d + .123);
        if (projecting && j === n - 1) pier(f, bronze, r, .153, 5.087, 13.193, -.41, d + .164);
        if (!projecting && j % 3 === 0) {
          pier(f, stone, l + .141, .687, 5.139, 13.149, -.47, .242);
          for (const y of [6.89, 9.108, 11.326]) box(f, sand, [.665, .042, .057], [l + .141, y, .228]);
        }
        for (const y of [7.91, 11.986]) pane(f, bronze, l, r, y, y + .092, d + .013);
      }
      if (street) {
        const canopy = (w - .47) / 3;
        for (let j = -1; j <= 1; j++) {
          const middle = canopy * j;
          const left = middle - canopy / 2 + .06, right = middle + canopy / 2 - .06;
          textile.quad(f(left, 4.324, 1.441), f(right, 4.324, 1.441), f(right, 4.711, .093), f(left, 4.711, .093));
          textile.quad(f(left, 4.287, 1.441), f(left, 4.674, .093), f(right, 4.674, .093), f(right, 4.287, 1.441));
          pane(f, textile, left, right, 4.129, 4.324, 1.441);
          for (const u of [left, middle, right]) bronze.strut(f(u, 4.654, .112), f(u, 4.281, 1.437), .067);
          box(f, glow, [right - left, .045, .096], [middle, 4.22, 1.397]);
        }
      }
    }

    sides(ring, (a, b, i, w) => {
      const f = front(a, b);
      if (i >= 6 && i <= 15) {
        drum(f, w, i);
        return;
      }
      const side = i < 6 ? i : i - 8;
      // The last two runs share the south and west walls of bankM04.
      if (side >= 11) return;
      if (side === 5) {
        // The corner light box is recessed into coursed stone, not glass.
        const pitch = w / 5;
        for (let j = 0; j < 5; j++) {
          const u = (j - 2) * pitch;
          for (let k = 0; k < 13; k++) {
            const height = (eaves - sill) / 13;
            box(f, (j + k * 3) % 11 ? stone : sand, [pitch - .018, height - .023, .816],
              [u, sill + (k + .5) * height, -.162]);
          }
        }
        return;
      }
      band(i, stone, 21.808, .522, -.084, .82);
      band(i, stone, 13.312, .432, -.099, .817);
      band(i, bronze, 4.752, .224, -.054, .92);
      band(i, sand, 5.012, .327, -.06, .83);
      band(i, glow, 4.632, .044, .301, .116);
      upper(f, w, side);
      lower(f, w, side);
    });

    const north = front(p[9], p[10]);
    const width = length(p[9], p[10]) - 1.71;
    for (const d of [-.656, -6.54]) {
      box(north, stone, [width + .735, .59, .718], [0, 27.305, d]);
      box(north, glow, [width + .23, .076, .132], [0, 27.001, d + .274]);
      for (let j = 0; j <= 6; j++) box(north, stone, [.687, 5.17, .692], [(j / 6 - .5) * width, 24.55, d]);
    }
    for (let j = 0; j <= 6; j++) {
      const u = (j / 6 - .5) * width;
      box(north, sand, [.659, .597, 5.33], [u, 27.258, -3.604]);
    }
    for (let j = 0; j < 2; j++) {
      const x = -11.6 + j * 19.7, d = -17 - j * 3.36;
      box(north, dark, [12.2, 2.37, 5.34], [x, 23.241, d]);
      box(north, edge, [12.55, .211, 5.57], [x, 24.433, d]);
      for (const dir of [-1, 1]) {
        for (let k = 0; k < 9; k++) box(north, bronze, [12.33, .102, .167], [x, 22.31 + k * .228, d + 2.691 * dir]);
      }
      for (let fan = -1; fan <= 1; fan++) {
        const cx = x + fan * 3.943;
        const radial = (i: number, radius: number, y: number) => {
          const angle = i * Math.PI / 8;
          return north(cx + radius * Math.cos(angle), y, d + radius * Math.sin(angle));
        };
        for (let i = 0; i < 16; i++) {
          bronze.quad(radial(i, 1.508, 24.506), radial(i, 1.508, 24.843),
            radial(i + 1, 1.508, 24.843), radial(i + 1, 1.508, 24.506));
          dark.triangle(radial(i, 0, 24.822), radial(i + 1, 1.508, 24.822), radial(i, 1.508, 24.822));
          edge.strut(radial(i, 1.53, 24.85), radial(i, .155, 24.85), .059);
          bronze.triangle(radial(i, 0, 25.018), radial(i + 1, .218, 24.808), radial(i, .218, 24.808));
        }
      }
    }

    // The city drawing limits the panel to 4 m by 8.4 m.
    const turn = front(p[5], p[6]);
    box(turn, bronze, [4, 8.4, .396], [.14, 15.64, .41]);
    box(turn, cool, [3.77, 8.17, .051], [.14, 15.64, .621]);
    const heading = Math.atan2(p[8][1] - p[7][1], p[8][0] - p[7][0]);
    const name = localFace(p[5][0], p[5][1], heading + 3 * Math.PI / 4);
    box(name, bronze, [2.25, 24.74, .842], [0, 12.33, .086]);
    for (let i = -3; i <= 3; i++) box(name, edge, [.098, 24.67, .133], [i * .332, 12.34, .544]);
    box(name, dark, [1.482, 11.11, .046], [0, 16.933, .586]);
    for (const [i, letter] of [...'北外滩中心'].entries()) {
      wordmark(g, name, font, letter, [0, 21.186 - i * 2.13, .596], 1.367, 1.232,
        glow.material, { depth: .106, weight: 0, curveSegments: 2 });
    }
    for (const m of [stone, sand, bronze, edge, dark, cool, smoke, amber, glow, textile]) m.flush();
    return group();
  },
};
