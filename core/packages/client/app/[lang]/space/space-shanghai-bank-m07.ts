import * as THREE from 'three';
import { block, front, length, onFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Changjiang Apartments, 1096 East Daming Road. The 12 m in the city data
// is a fallback for way/1322937144. This is the residential slab north of
// Eastern Harbor International Tower, not part of the bank's office podium.
// https://www.shhk.gov.cn/xwzx/002008/002008040/20230103/a518953c-c328-43e3-8699-7c8397ac3ec0.html
// Hongkou records 16 floors, 144 homes and the exposed services to the west.
// https://www.shhk.gov.cn/xwzx/002008/002008040/20221130/30b9c8ff-10ec-4f93-9dc0-5187632c9055.html
// Entrance, granite cladding, ramp and the turquoise awning on the side door.
// https://m.haofangdp.com/SecondhouseCommunityDetail?hid=71163880
// https://m.lianjia.com/news/sh/xiaoqu/5011000004809.html
// https://sh.sina.cn/news/2020-06-24/detail-iircuyvk0236401.d.html
// Roof survey, adjoining tiles to the north and west included:
// https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/19/214186/439097
// Lighting schedule, p. 82, item 93: 3000 K flood, linear and wall wash.
// https://sh-gov-open-doc.oss-cn-shanghai.aliyuncs.com/1024FPA/319900/2100000000055140/202112/3717d315-b1cb-40db-967f-244ad6231096#page=82
// Typical floor height, balcony spacing, service positions and the distribution
// of lit rooms are fitted estimates. No sign or lettering on the skyline.
const parcel = 1322937144;
const lobby = 3.44, pitch = 2.81, deck = lobby + 15 * pitch;
const signs = [-1, 1] as const;

export const bankM07: ShanghaiSite = {
  key: 'bankM07', ways: [parcel],
  build(lots, material) {
    const { g, group, outline, finish } = block('Changjiang Apartments', [497, -43], lots, material);
    g.group.position.y = -1.002;
    const ring = outline(parcel);
    const [a, b, c, d] = ring;
    if (ring.length !== 4 || d[0] <= a[0] || b[1] <= a[1] ||
        Math.abs(length(a, d) - 32.145) > .1 || Math.abs(length(a, b) - 18.697) > .1)
      throw Error('Check the Changjiang Apartments footprint on East Daming Road');
    const x = (length(a, d) + length(b, c)) / 4, z = (length(a, b) + length(d, c)) / 4;
    const origin = front(d, a);
    const axes: Face = (u, y, v = 0) => origin(u + .036, y, v + z);
    const south: Face = (u, y, v = 0) => axes(u, y, z + v);
    const north: Face = (u, y, v = 0) => axes(-u, y, -z - v);
    const east: Face = (u, y, v = 0) => axes(x + v, y, -u);
    const west: Face = (u, y, v = 0) => axes(-x - v, y, u);
    const paint = (name: string, color: number, metal: number, rough: number, light: number) =>
      new Members(g, finish(name, color, metal, rough, light));
    const plaster = paint('warm grey render', 0xd0c7b8, .021, .83, .12);
    const stone = paint('ochre granite', 0xa39280, .046, .72, .093);
    const coping = paint('cream balcony edges', 0xe2dcd1, .056, .61, .192);
    const roof = paint('bitumen and shadow joints', 0x323437, .092, .83, .042);
    const rail = paint('weathered aluminium', 0x787e7c, .49, .41, .139);
    const glass = paint('deep blue green glazing', 0x324d58, .37, .24, .044);
    const haze = paint('cloud reflections', 0x728892, .38, .25, .109);
    const hearth = paint('warm rooms', 0xcba77b, .13, .35, .94);
    const pearl = paint('cool rooms', 0xa4bdc8, .16, .32, .71);
    const light = paint('3000 K wall wash', 0xffca85, .14, .39, 1.128);
    const box = (f: Face, m: Members, u: number, y: number, v: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [u, y, v], m.material);
    const patch = (f: Face, m: Members, l: number, r: number, low: number, high: number, v: number) =>
      m.quad(f(l, low, v), f(r, low, v), f(r, high, v), f(l, high, v));
    const slab = (loop: Plan, y: number, h: number, m: Members) =>
      g.extrude({ points: loop.map(([u, v]) => planPoint(axes, u, v)) }, y, h, m.material);
    const course = (f: Face, m: Members, l: number, r: number, y: number, v: number, h: number, t: number) =>
      m.strut(f(l, y, v), f(r, y, v), t, 4, h);
    // The plinth follows the actual four survey vertices. The stepped loggias
    // sit outside the inner glass line but inside the projecting drip edges.
    g.extrude({ points: ring }, -.079, .412, stone.material);
    box(axes, glass, 0, (deck + .286) / 2, 0, 2 * x - .46, deck - .286, 2 * z - .46);
    box(axes, stone, 0, 1.797, 0, x * 2 - .114, 3.017, 2 * z - .114);
    box(axes, coping, 0, deck, 0, x * 2 + .123, .242, 2 * z + .123);

    // Upper windows sit between solid returns. Open outer cheeks on the
    // balcony stacks make their depth readable from the shipyard promenade.
    function sash(f: Face, l: number, r: number, y: number, top: number, v: number,
      bays: number, code: number, loggia: boolean) {
      const w = r - l;
      const tint = code < 8 ? hearth : code < 13 ? pearl : code < 25 ? haze : glass;
      patch(f, tint, l, r, y, top, v);
      const railY = top - (loggia ? .398 : .286);
      patch(f, rail, l, r, railY - .029, railY + .029, v + .026);
      if (code < 13 || code > 39)
        patch(f, haze, l, r, railY + .016, top, v + .014);
      for (let j = 1; j < bays; j++) {
        const u = l + w * j / bays;
        // The wide sliding pair has a deeper central meeting rail.
        const half = j * 2 === bays ? .044 : .027;
        patch(f, rail, u - half, u + half, y, top, v + .04);
        if (j * 2 === bays) {
          for (const side of signs) {
            const U = u + side * half;
            rail.quad(f(U, y, v + .02 - side * .02), f(U, top, v + .02 - side * .02),
              f(U, top, v + .02 + side * .02), f(U, y, v + .02 + side * .02));
          }
        }
      }
      if (code % 4 === 1) {
        const edge = l + w / bays;
        patch(f, code < 13 ? stone : rail, l, edge, y, railY, v + .013);
      }
    }
    function stack(f: Face, l: number, r: number, n: number, proj: number, salt: number,
      style: 'balcony' | 'window' | 'stairs' = 'window') {
      const balcony = style === 'balcony', stairs = style === 'stairs';
      const width = r - l, centre = (r + l) / 2, step = width / n;
      const pier = balcony ? .251 : stairs ? .433 : .649;
      const base = lobby - .246;
      const wall = stairs ? stone : plaster;
      const sill = balcony ? .746 : stairs ? .386 : .902;
      const depth = balcony ? .311 : .192;
      const back = -.264;
      for (let j = 0; j <= n; j++) {
        const edge = j === 0 || j === n;
        const w = edge ? pier / 2 : pier, u = l + j * step + (j === 0 ? w / 2 : j === n ? -w / 2 : 0);
        box(f, wall, u, (base + deck) / 2, (proj + back) / 2, w, deck - base, proj - back);
      }
      for (let k = 0; k < 15; k++) {
        const y = lobby + pitch * k;
        const face = proj - .044, bottom = y + sill, top = y + pitch - .235;
        box(f, wall, centre, y + (sill - .251) / 2, (face + back) / 2,
          width - .015, sill + .251, face - back);
        course(f, balcony ? coping : rail, l + .013, r - .013, y - .083, proj + .007, .143, .18);
        if (balcony)
          course(f, coping, l + .036, r - .036, bottom - .018, proj - .125, .081, .406);
        for (let j = 0; j < n; j++) {
          const u = l + j * step;
          const random = (salt + 19 * j + 13 * k + 6 * j * k + 3 * k * k + 5 * j * j) % 43;
          sash(f, u + pier / 2 - .01, u + step - pier / 2 + .01, bottom - .011, top + .007,
            proj - depth, balcony ? 4 : stairs ? 2 : 3, stairs && k % 3 ? 11 : random, balcony);
        }
      }
      box(f, coping, centre, deck - .078, (proj + back) / 2, width + .016, .438, proj - back + .143);
      box(f, plaster, centre, deck + .538, proj - .14, width, .944, .266);
      box(f, coping, centre, deck + 1.03, proj - .152, width + .009, .113, .402);
    }

    // South: two pairs of enclosed balcony banks with recessed bedroom
    // windows between them. The west and east returns are mostly solid.
    stack(south, -x, -12.56, 1, .146, 7);
    stack(south, -12.56, -5.92, 2, .942, 18, 'balcony');
    stack(south, -5.92, 5.92, 4, .179, 26);
    stack(south, 5.92, 12.56, 2, .942, 4, 'balcony');
    stack(south, 12.56, x, 1, .146, 35);
    stack(north, -x, -2.14, 5, .124, 28);
    stack(north, -2.14, 2.14, 2, .023, 1, 'stairs');
    stack(north, 2.14, x, 5, .124, 37);
    for (const s of signs) {
      const f = s > 0 ? east : west;
      stack(f, -z + 2.32, -z + 5.453, 1, .094, s + 12);
      stack(f, z - 6.339, z - 2.534, 1, .157, s + 26, s > 0 ? 'window' : 'stairs');
      for (const [left, right] of [[-z, -z + 2.32], [-z + 5.453, z - 6.339], [z - 2.534, z]]) {
        const mid = (left + right) / 2;
        box(f, plaster, mid, (deck + 1.01 + 3.113) / 2, -.154, right - left, deck + 1.01 - 3.113, .431);
        box(f, coping, mid, deck + 1.032, -.107, right - left, .117, .448);
        box(f, coping, mid, deck - .018, -.054, right - left, .335, .37);
      }
    }
    // Ground floor in stone, with a dark glazed entry and a shallow
    // wheelchair ramp below the fixed fanlights. Keep the full route open.
    for (const f of [north, south, east, west]) {
      const span = f === south || f === north ? x : z;
      box(f, roof, 0, .321, -.008, span * 2 + .059, .227, .162);
      box(f, coping, 0, 3.141, -.061, span * 2 + .132, .219, .381);
      for (const y of [.966, 1.683, 2.4]) course(f, rail, -span, span, y, -.056, .018, .037);
      const count = span === x ? 10 : 6;
      for (let j = 0; j < count; j++) {
        const u = (j + .5 - count / 2) * (2 * span - 1.744) / count;
        if (Math.abs(u) < 2.68 && (f === north || f === west)) continue;
        for (const side of signs)
          box(f, rail, u + side * .889, 1.857, .012, .098, 1.604, .177);
        box(f, rail, u, 2.611, .017, 1.699, .11, .173);
        sash(f, u - .866, u + .866, 1.094, 2.594, .014, 3, (11 * j + (f === south ? 4 : 21)) % 43, false);
        box(f, coping, u, 1.057, .047, 2.064, .111, .263);
        if (f === north || f === east) {
          for (let k = -3; k <= 3; k++)
            rail.strut(f(u + k * .243, 1.076, .113), f(u + k * .243, 2.643, .113), .032);
          course(f, rail, u - .905, u + .905, 2.626, .059, .05, .16);
        }
      }
    }
    box(north, plaster, 0, 1.758, .046, 4.752, 2.796, .253);
    box(north, roof, 0, 1.721, .183, 3.814, 2.705, .171);
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * .927;
      box(north, i === 2 ? haze : glass, u, 1.431, .263, .877, 2.057, .076);
      box(north, i < 3 ? hearth : haze, u, 2.774, .272, .877, .528, .052);
      if (i === 1 || i === 2)
        box(north, rail, Math.sign(u) * .096, 1.399, .348, .052, .433, .172);
    }
    box(north, rail, 0, 1.724, .295, .124, 2.711, .072);
    box(north, stone, 0, 1.724, .354, .152, .273, .065);
    box(north, roof, 0, 1.749, .386, .108, .176, .026);
    for (const y of [1.06, 1.728, 2.396])
      box(north, roof, 1.389, y, .306, .829, .058, .05);
    for (const u of [1.136, 1.646])
      box(north, roof, u, 1.727, .318, .06, 1.945, .044);
    box(north, stone, 0, .153, .719, 4.29, .431, 1.622);
    box(north, coping, 0, .366, .772, 4.363, .066, 1.638);
    for (let i = 0; i < 2; i++)
      box(north, stone, -1.034, .112 - .067 * i, 1.725 + .324 * i, 2.182, .294 - .125 * i, .335);
    const ramp: Face = (u, y, t = 0) => north(u, y + .396 - (t - 1.569) * .083, t);
    const bed: Face = (u, y, t = 0) => y > 0 ? ramp(u, 0, t) : north(u, -.034, t);
    box(bed, stone, 1.045, 0, 3.974, 2.089, .396, 4.847);
    for (const u of [.051, 2.033]) {
      for (const v of [1.561, 3.178, 4.735, 6.356])
        g.beam(ramp(u, -.069, v), ramp(u, .893, v), .052, rail.material, .052, true);
      for (const h of [.438, .886])
        g.beam(ramp(u, h, 1.522), ramp(u, h, 6.386), .061, rail.material, .061, true);
    }
    box(north, roof, 0, 3.146, .623, 4.816, .121, 1.421);
    box(north, light, 0, 3.079, 1.238, 4.416, .024, .089);

    // The second doorway has a shallow barrel-shaped blue-green canopy.
    box(west, plaster, 0, 1.698, .041, 3.353, 2.865, .209);
    box(west, glass, -.318, 1.509, .134, 1.873, 2.526, .115);
    box(west, rail, -.32, 1.546, .182, .068, 2.471, .084);
    box(west, rail, -.32, 2.27, .184, 1.964, .067, .085);
    box(west, stone, -.321, .11, .331, 2.239, .314, .997);
    box(west, stone, .995, 1.888, .156, .633, .345, .043);
    const canopy = (u: number, j: number, h = 0) => west(u, 2.795 + .302 * Math.sin(j * .245) + h,
      -.037 + 1.742 * j / 7);
    for (let j = 0; j < 7; j++) {
      const a = canopy(-1.707, j), b = canopy(1.707, j);
      const c = canopy(1.707, j + 1), d = canopy(-1.707, j + 1);
      glass.quad(a, d, c, b);
      glass.quad(canopy(-1.707, j, -.022), canopy(1.707, j, -.022),
        canopy(1.707, j + 1, -.022), canopy(-1.707, j + 1, -.022));
      for (const u of [-1.704, 0, 1.704]) rail.strut(canopy(u, j), canopy(u, j + 1), .059);
    }
    rail.strut(canopy(-1.727, 7), canopy(1.727, 7), .087);

    // The exposed western service risers run beside the stair windows.
    // Keep the brackets and meters on the opaque strips beside the stair.
    for (let j = 0; j < 4; j++) {
      const u = 1.761 + j * .248;
      rail.strut(west(u, 3.116, .187), west(u, deck + .019, .187), j === 3 ? .17 : .128, 7);
    }
    for (let k = 0; k < 15; k++) {
      const y = lobby + pitch * k;
      box(west, rail, 2.124, y + 1.093, .136, 1.031, .87, .245);
      box(west, plaster, 2.117, y + 1.093, .261, .891, .747, .029);
      course(west, roof, 1.589, 2.69, y + 2.223, .17, .073, .271);
    }
    for (const side of signs) {
      for (const f of [north, south]) {
        const u = side * (f === south ? 5.727 : 2.31);
        const d = f === south ? .294 : .223;
        rail.strut(f(u, .192, d), f(u, deck + .141, d), .157, 8);
        for (let k = 0; k < 16; k++)
          course(f, roof, u - .117, u + .117, lobby + pitch * k - .134, d - .105, .052, .269);
      }
    }

    // Outdoor compressors sit on shelves at the solid ends of the slab,
    // not in front of the glazed openings. The installation varies by flat.
    function condenser(f: Face, u: number, y: number) {
      box(f, rail, u, y - .319, .263, .971, .088, .494);
      box(f, coping, u, y, .302, .873, .578, .353);
      const grille = new THREE.CircleGeometry(.221, 10);
      // A dished fan cover connects to the motor at its centre.
      grille.getAttribute('position').setZ(0, -.015);
      onFace(g, f, grille.translate(u - .113, y, .49), roof.material);
      for (let i = -2; i <= 2; i++) {
        const span = i * i === 4 ? .147 : .215;
        patch(f, rail, u - .113 - span, u - .113 + span, y + i * .072 - .011, y + i * .072 + .011, .487);
      }
    }
    for (let k = 0; k < 15; k++) {
      const y = lobby + pitch * k;
      if (k !== 2 && k !== 11) condenser(east, -3.146, y + .982);
      if (k % 5 !== 3) condenser(east, 2.281, y + 1.624);
      if (k % 3 !== 2) condenser(west, -3.091, y + 1.421);
    }

    // The long dark upper roof has a white coping, an interruption on the
    // north and two distinct lower strips with segmented covers to the south.
    const upper = deck + 1.887;
    const top: Plan = [
      [-14.841, -6.338], [-2.034, -6.338], [-2.034, -4.672], [2.022, -4.672],
      [2.022, -6.338], [14.823, -6.338], [14.823, 4.714], [-14.841, 4.714],
    ];
    slab(top, deck + .068, upper - deck - .087, plaster);
    slab(top, upper - .034, .109, roof);
    top.forEach(([u, v], i) => {
      const [a, b] = top[(i + 1) % top.length];
      const w = Math.abs(a - u), t = Math.abs(b - v);
      box(axes, coping, (a + u) / 2, upper + .11, (b + v) / 2, w + .218, .378, t + .218);
    });
    box(axes, plaster, -12.775, upper + .303, -.793, 3.996, .516, 10.862);
    box(axes, roof, -12.775, upper + .573, -.793, 3.489, .081, 10.35);
    box(axes, rail, 3.816, upper + .392, -3.048, 3.591, .647, 3.149);
    for (let j = -3; j <= 3; j++)
      box(axes, roof, 3.816, upper + .724, -3.048 + .349 * j, 3.284, .027, .249);
    for (const s of signs) {
      const u = s * 7.583;
      box(axes, rail, u, deck + .587, 6.986, 13.255, .991, 3.537);
      for (let j = 0; j < 8; j++) {
        const p = u + (j - 3.5) * 1.629;
        box(axes, s > 0 ? haze : plaster, p, deck + 1.104, 6.999, 1.571, .124, 3.392);
      }
      for (let j = -2; j <= 2; j++) {
        const p = u + j * 2.78;
        box(axes, stone, p, deck + .477, -7.778, 2.539, .78, 2.055);
        for (let b = 0; b < 4; b++) {
          box(axes, plaster, p, deck + .829, -8.407 + .417 * b, 2.373, .169, .347);
        }
      }
    }
    // A continuous amber cornice and short returns give a coherent line
    // from across the Huangpu, distinct from the individual room lights.
    for (const f of [south, north, east, west]) {
      const hx = f === north || f === south ? x : z;
      const ledges = f === south
        ? [[-x,-12.56,.146],[-12.56,-5.92,.942],[-5.92,5.92,.179],[5.92,12.56,.942],[12.56,x,.146]]
        : f === north ? [[-x,-2.14,.124],[-2.14,2.14,.023],[2.14,x,.124]] : [[-z,z,.161]];
      for (const [l, r, out] of ledges) {
        course(f, light, l + .017, r - .017, deck + 1.021, out + .039, .078, .077);
        course(f, light, l + .025, r - .025, deck - .076, out + .054, .116, .161);
      }
      for (const dir of signs) {
        const u = dir * (hx - .37), out = f === south ? .148 : f === north ? .127 : .065;
        box(f, coping, u, (deck + 3.131) / 2, out, .182, deck - 3.131, .197);
        const lamps = f === south || f === north ? [3.375, deck - .458] : [23.103];
        for (const y of lamps) {
          box(f, rail, u, y, out + .115, .371, .198, .238);
          box(f, light, u, y + .092, out + .139, .315, .046, .184);
        }
      }
    }
    for (const m of [plaster, stone, coping, roof, rail, glass, haze, hearth, pearl, light]) m.flush();
    return group();
  },
};
