import { block, front, length, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Yaohua Riverside Apartments, northwest tower of the southern compound.
// The district identifies the block south of Yaoyuan Rd as Phase II.
// https://www.pudong.gov.cn/zwgk/qt-qzf/2024/135/326873.html
// https://www.openstreetmap.org/way/862247010
// The photos from across the river and above the neighbouring offices
// show twelve paired window courses and a four-floor stepped top. The
// lantern is an open screen, not an additional pair of occupied floors.
// https://www.shzjy.com/Project/Info/10198
// https://pdskds021.51cbd.com/static/picture/11.jpg
// https://news.sina.com.cn/o/2012-09-25/125925248862.shtml
// https://static.zhoudaosh.com/files/cnews/2021/20211219/03AF9D49746EBD244F6840371776D1F175C56E60F18AEB954C5DC0A20983A232/11.html
const way = 862247010;
const grade = .23, lobby = 4.51, pitch = 2.96, skirt = lobby + 2 * pitch;
const shaft = 12 * 2, penthouse = 4;
const setback = skirt + shaft * pitch, eaves = setback + penthouse * pitch;
const roof = eaves + .72, crown = roof + 5.32;
type Bay = [left: number, right: number, type: 'room' | 'loggia' | 'vent' | 'stair'];

export const bankX05: ShanghaiSite = {
  key: 'bankX05', ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Yaohua Riverside II Northwest', [-2591, 8951], lots, material);
    const stone = new Members(g, exteriorFinish(finish('Buff ashlar', 0xd8cabb, .074, .61, .087), 'ashlar'));
    const trim = new Members(g, finish('Light stone reveals', 0xe6dacb, .085, .557, .102));
    const bronze = new Members(g, finish('Bronze infill', 0x4f4946, .355, .469, .021));
    const frame = new Members(g, finish('Mullions and guards', 0x343536, .497, .39, .016));
    const glass = new Members(g, curtain(finish('Shadowed windows', 0x47535e, .33, .21, .004), 'apartment'));
    const lattice = new Members(g, finish('Champagne roof lattice', 0x96877a, .53, .39, .039));
    const warm = new Members(g, finish('Amber interiors', 0xffd49c, .092, .52, .914));
    const shade = new Members(g, finish('Curtains', 0xd6bc9c, .091, .58, .429));
    const cool = new Members(g, finish('Cool rooms', 0xb3c9dd, .085, .49, .669));

    // x runs east along the long facade and v north from the southwest
    // corner. Use the survey angle on both sides of the recessed crown.
    const [sw, nw, , se] = outline(way), width = length(sw, se), depth = length(sw, nw);
    const axis = front(se, sw);
    const south: Face = (u, y, out = 0) => axis(u - width / 2, y, out);
    const west: Face = (u, y, out = 0) => south(-out, y, u - depth);
    const north: Face = (u, y, out = 0) => south(width - u, y, -depth - out);
    const east: Face = (u, y, out = 0) => south(width + out, y, -u);
    const faces: [Face, number][] = [[south, width], [west, depth], [north, width], [east, depth]];
    const plan = (p: Plan) => p.map(([u, v]) => planPoint(south, u, -v));
    const box = (m: Members, f: Face, a: number, b: number, lo: number, hi: number, back: number, out: number) =>
      panel(g, f, [b - a, hi - lo, out - back], [(a + b) / 2, (lo + hi) / 2, (back + out) / 2], m.material);
    const beam = (m: Members, f: Face, a: number, b: number, y: number, d: number, z: number, h: number) =>
      m.strut(f(a, y, d), f(b, y, d), z, 4, h);
    const bar = (m: Members, f: Face, u: number, lo: number, hi: number, d: number, w: number) =>
      m.strut(f(u, lo, d), f(u, hi, d), w);
    const roll = (a: number, b: number) => {
      const n = Math.sin(17.183 * a + b * 71.779 + 3.087) * 73561.401;
      return n - Math.floor(n);
    };

    // The narrow west end faces the river. It has two unequal central
    // lights, a wide solid pier, and service slots at opposite ends.
    const ends: Bay[] = [
      [.96, 2.39, 'vent'], [3.84, 5.83, 'room'], [7.14, 9.93, 'room'], [15.8, 17.06, 'vent'],
    ];
    const frontBays: Bay[] = [
      [1.05, 2.62, 'room'], [3.42, 6.17, 'loggia'], [6.87, 9.46, 'loggia'], [10.08, 12.71, 'loggia'],
      [13.48, 16.16, 'loggia'], [17.21, 18.9, 'room'], [20.15, 21.84, 'room'],
      [22.88, 25.56, 'loggia'], [26.33, 28.96, 'loggia'], [29.58, 32.17, 'loggia'],
      [32.87, 35.62, 'loggia'], [36.42, 37.99, 'room'],
    ];
    const rear: Bay[] = [
      [1.56, 3.58, 'room'], [4.65, 7.11, 'room'], [8.31, 10.9, 'stair'],
      [12.17, 14.86, 'room'], [15.96, 18.27, 'room'], [20.76, 23.07, 'room'],
      [24.17, 26.86, 'room'], [28.13, 30.72, 'stair'], [31.92, 34.38, 'room'], [35.45, 37.47, 'room'],
    ];
    const inset = 1.46;
    function elevation(f: Face, w: number, bays: Bay[], seed: number, upper: boolean) {
      const lo = upper ? setback : skirt, rows = upper ? penthouse : shaft;
      const start = upper ? inset : 0, end = w - start, hi = lo + rows * pitch;
      const edge = -start, back = edge - 1.14;
      const apertures = upper ? bays.filter(([l, r, type]) => l > start && r < end && type !== 'vent') : bays;
      let last = start;
      for (const [i, [a, b, type]] of apertures.entries()) {
        const key = seed + i, vent = type === 'vent', open = type === 'loggia';
        const d = edge - (open ? .974 : .321);
        const mid = (a + b) / 2;
        box(stone, f, last, a, lo, hi, back, edge);
        last = b;
        const offset = 97 * seed + i * 3;
        sheet(vent ? bronze : glass, f, lo, hi, a, b, d, offset, 13, offset + 2, 13 + rows);
        if (!vent) {
          bar(frame, f, mid, lo, hi, d + .051, .074);
          if (open) bar(bronze, f, a + .114, lo, hi, edge - .156, .172);
        }
        for (let level = 0; level < rows; level++) {
          const y = lo + level * pitch;
          if (vent) {
            for (const shift of [.59, 1.18, 1.77, 2.36]) {
              sheet(lattice, f, y + shift, y + shift + .142, a, b, d + .06);
            }
            continue;
          }
          const floor = level + (upper ? shaft : 0), tint = roll(key, floor), cut = roll(key + 25, floor);
          const sill = open ? .23 : .72;
          if (tint > .604) {
            const panelLeft = cut < .16 ? mid + .037 : a + .09;
            const panelRight = cut > .845 ? mid - .037 : b - .09;
            const lamp = tint > .916 ? cool : tint > .762 ? warm : shade;
            sheet(lamp, f, y + sill, y + 2.614, panelLeft, panelRight, d + .024);
            if (cut > .31 && cut < .72) sheet(shade, f, y + 2.14, y + 2.612, a + .122, mid, d + .057);
          }
          // The dark spandrel between two floors is recessed relative
          // to the deep limestone lintel above each pair.
          if (level % 2) sheet(bronze, f, y - .367, y + sill, a, b, d + .119);
          if (type === 'room' && (f === west || f === east)) {
            sheet(frame, f, y + .641, y + .739, a, b, edge - .047);
          }
          if (type === 'stair') sheet(frame, f, y + 1.51, y + 1.629, a, b, d + .09);
          if (open) {
            beam(bronze, f, a, b, y + .061, edge - .526, 1.073, .244);
            sheet(frame, f, y + .127, y + .859, a + .217, b - .018, edge - .138);
            sheet(lattice, f, y + .806, y + .916, a + .19, b, edge - .113);
            sheet(frame, f, y + 1.027, y + 1.129, a + .19, b, edge - .113);
            sheet(frame, f, y + .128, y + 1.094, mid - .039, mid + .039, edge - .069);
          }
        }
      }
      box(stone, f, last, end, lo, hi, back, edge);
      for (let j = 0; j < rows; j += 2) {
        const y = lo + pitch * j;
        beam(stone, f, start, end, y + .126, edge - .513, 1.102, .939);
      }
    }

    // The last four storeys lose their end slots and stand behind
    // a projecting cornice. Closed floor plates cap each level change.
    for (const [i, [f, w]] of faces.entries()) {
      const bays = i === 0 ? frontBays : i === 2 ? rear : ends;
      elevation(f, w, bays, 91 + 22 * i, false);
      elevation(f, w, bays, 91 + 22 * i, true);
    }
    // The blind pier and the return of the top four floors step away
    // from one another. The narrow bronze reveal is dark even at noon.
    for (const f of [west, east]) {
      box(stone, f, 10.14, 13.43, skirt, setback - .19, -.17, .179);
      box(trim, f, 13.37, 13.58, skirt, setback - .19, -.19, .218);
      box(bronze, f, 12.13, 12.88, setback + .09, eaves, -1.72, -1.313);
      box(stone, f, 12.85, 15.82, setback + .09, eaves, -1.69, -.91);
      for (let i = 1; i < 12; i++) {
        const y = skirt + 2 * pitch * i;
        sheet(lattice, f, y, y + .048, 10.16, 13.33, .187);
      }
    }
    function slab(m: Members, edge: number, base: number, thickness: number) {
      const x = width - edge, z = depth - edge;
      g.extrude({ points: plan([[edge, edge], [x, edge], [x, z], [edge, z]]) }, base, thickness, m.material);
    }
    slab(trim, -.206, skirt - .312, .441);
    slab(trim, -.245, setback - .349, .495);
    slab(trim, inset - .237, eaves - .151, roof - eaves + .151);

    // Open ground floor. The smaller central vestibule and cores leave
    // both end bays free, framed by the stone piers of the two-storey base.
    slab(stone, -.71, -.45, grade + .45);
    slab(trim, -.109, lobby - .335, .446);
    box(bronze, south, 6.44, width - 6.44, grade, lobby - .21, 1.75 - depth, -2.56);
    for (const [i, [f, w]] of faces.entries()) {
      const n = i % 2 === 0 ? 10 : 5, span = (w - 1.42) / n;
      sheet(glass, f, lobby, skirt, .46, w - .46, -.332, 178 + i * 24, 0, 178 + i * 24 + n * 2, 2);
      for (let j = 0; j <= n; j++) {
        const c = .71 + span * j;
        box(stone, f, c - .595, c + .595, lobby, skirt - .14, -1.33, -.018);
        if (j % 2 === 0 || j === n) {
          box(stone, f, c - .525, c + .525, grade, lobby - .28, -1.326, -.171);
          box(bronze, f, c - .572, c + .572, grade, grade + .362, -1.378, -.146);
        }
        if (j === n) continue;
        const x = c + span / 2;
        bar(frame, f, x, lobby, skirt, -.239, .107);
        if (roll(36 + i, j) > .54) sheet(shade, f, lobby + .64, lobby + 2.46, c + .63, c + span - .63, -.281);
      }
      beam(stone, f, .21, w - .21, lobby + pitch + .073, -.331, .711, .88);
    }
    const middle = width / 2;
    // Glazed lobby returns are visible through the end colonnades.
    function lobbyGlass(f: Face, a: number, b: number, out: number, n: number) {
      const span = (b - a) / n;
      sheet(glass, f, grade + .21, lobby - .51, a, b, out, 521, 9, 521 + n, 10);
      for (let i = 0; i <= n; i++) {
        const x = a + span * i;
        bar(frame, f, x, grade + .11, lobby - .472, out + .097, .107);
        if (i < n && i % 3 !== 2) sheet(i ? shade : warm, f, grade + .5, 3.115, x + .088, x + span - .079, out + .047);
      }
      beam(lattice, f, a, b, 3.207, out + .094, .128, .139);
    }
    lobbyGlass(west, 2.25, depth - 3.03, -6.392, 6);
    lobbyGlass(east, 3.09, depth - 2.19, -6.392, 6);
    lobbyGlass(north, 7.01, width - 7.01, -1.715, 12);
    lobbyGlass(south, 7.2, middle - 4.35, -2.509, 4);
    lobbyGlass(south, middle + 4.35, width - 7.2, -2.509, 4);
    box(bronze, south, middle - 4.54, middle + 4.54, 3.54, 3.812, -2.73, 1.478);
    beam(warm, south, middle - 4.21, middle + 4.21, 3.481, 1.214, .195, .125);
    for (let j = -3; j <= 3; j++) {
      const x = middle + j * 1.258;
      bar(frame, south, x, grade, 3.552, -2.355, .096);
      if (j === 3) continue;
      sheet(j === -1 || j === 0 ? warm : shade, south, grade + .1, 3.436, x + .078, x + 1.18, -2.413);
    }
    for (const x of [middle - .18, middle + .18]) {
      bar(lattice, south, x, .946, 1.879, -2.231, .069);
      for (const y of [1.034, 1.797]) box(frame, south, x - .038, x + .038, y - .042, y + .042, -2.44, -2.199);
    }
    box(trim, south, middle - 3.76, middle + 3.76, grade - .037, grade + .074, -2.55, .56);
    for (let j = 0; j < 3; j++) {
      box(stone, south, middle - 3.91, middle + 3.91, -.376, grade - j * .148, .66 + j * .383, 1.048 + j * .383);
    }

    // The two service groups are visible on the northwest roof in
    // https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214323/439049
    // Keep the sky visible between the lattice and the lift housings.
    box(lattice, south, 2.08, width - 2.08, roof - .012, roof + .049, 3.12 - depth, -3.12);
    for (const x of [10.14, width - 10.14]) {
      box(stone, south, x - 3.47, x + 3.47, roof, roof + 3.84, -12.71, -6.39);
      box(lattice, south, x - 3.62, x + 3.62, roof + 3.725, roof + 4.02, -12.87, -6.24);
      box(bronze, south, x - 2.84, x + 2.84, roof + .39, roof + 2.9, -6.56, -6.275);
      for (let j = 0; j < 5; j++) beam(lattice, south, x - 2.76, x + 2.76, roof + .712 + j * .44, -6.214, .148, .121);
      for (const u of [x - 2.31, x, x + 2.31]) {
        box(bronze, south, u - .996, u + .996, roof + .037, roof + 1.52, -5.71, -4.09);
        box(lattice, south, u - 1.04, u + 1.04, roof + 1.46, roof + 1.647, -5.78, -4.03);
        for (const shift of [.46, .78, 1.1]) {
          sheet(lattice, south, roof + shift, roof + shift + .124, u - .874, u + .874, -4.053);
        }
      }
    }
    for (const [i, [f, w]] of faces.entries()) {
      const a = i % 2 ? 3.09 : 2.02, b = w - a, d = i % 2 ? -2.02 : -3.09;
      const segments = i % 2 ? 7 : 25;
      for (let j = 0; j < segments; j++) {
        bar(j % 5 ? lattice : trim, f, a + (b - a) * j / segments, roof - .09, crown, d, j % 5 ? .148 : .315);
      }
      for (let j = 0; j < 5; j++) beam(lattice, f, a, b, roof + .23 + j * 1.244, d + .03, .26, j % 2 ? .119 : .216);
      for (let j = 0; j < 8; j++) {
        const y = roof + .46 + j * .622;
        sheet(j % 2 ? lattice : bronze, f, y, y + .186, a, b, d - .059);
      }
    }
    for (const parts of [stone, trim, bronze, frame, glass, lattice, warm, shade, cool]) parts.flush();
    return group();
  },
};
