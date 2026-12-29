import { ExtrudeGeometry, Shape, type Material } from 'three';
import { block, front, length, onFace, panel, planPoint, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The Kunming Road East Works is distinct from the factory in Luojing.
// This visit records No. 100, its vertical sign, workshop and second floor.
// https://paper.xinmin.cn/html/xmwb/2025-03-13/12/206357.html
// https://www.openstreetmap.org/way/1034705148
// February 2020 street survey: two rows of blue letters above a recessed
// gate, red vertical plaque on the right pier, ducts and paired upper lights.
// https://map.baidu.com/?panotype=street&pid=0900030012200217141852050HH&heading=134&pitch=12
// https://map.baidu.com/?panotype=street&pid=0900030012200217141853378HH&heading=190&pitch=14
// https://map.baidu.com/?panotype=street&pid=0900030012200217141850659HH&heading=90&pitch=12
// World Imagery at z19, columns 439095–96, rows 214179–80. The pale long
// roof, two blue roofs and the red returns are visible in plan. Eaves,
// roof pitches, rear openings, gate depth and lighting are estimates.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439096
const way = 1034705148;
const anchor: Point = [414, -442];

export const bankM05: ShanghaiSite = {
  key: 'bankM05', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Kunming Road 100 East Works', anchor, lots, material);
    const ring = outline(way);
    if (ring.length !== 7 || Math.abs(length(ring[0], ring[6]) - 37.44) > .08 ||
      Math.abs(length(ring[0], ring[1]) - 49.5) > .08 || ring[6][1] > ring[0][1]) {
      throw new Error('Recheck the Kunming Road corner of the East Works');
    }
    // Two edges of the OSM polygon coincide with road centre lines.
    // Measure across from the lane and back from Kunming Road, keeping
    // both half carriageways and the pedestrian margins outside the walls.
    const road = front(ring[0], ring[6]), half = length(ring[0], ring[6]) / 2;
    const at: Face = (u, y, v = 0) => road(half - u, y, -v);
    const point = (u: number, v: number) => planPoint(at, u, v);
    const plaster = exteriorFinish(finish('Lime render', 0xcec5ac, .04, .78, .035), 'dash');
    const brick = exteriorFinish(finish('Kiln brick', 0xa3644e, .02, .81, .036), 'brick');
    const tile = exteriorFinish(finish('Clay ridges', 0x985038, .034, .78, .026), 'tile');
    const zinc = finish('Weathered zinc', 0xc9c8be, .31, .515, .042);
    const blue = finish('Blue sheet roofing', 0x54738a, .32, .47, .044);
    const trim = finish('Painted steel', 0x293d40, .37, .416, .037);
    const stone = finish('Cast concrete', 0x8f8d82, .053, .763, .044);
    const windows = new Members(g, curtain(finish('Factory sash', 0x506a73, .447, .222, .001), 'laminate'));
    const occupied = new Members(g, finish('Occupied workrooms', 0xb5aa86, .33, .315, .89));
    const lamp = finish('Ceiling lamps', 0xffd398, .108, .333, 1.82);
    const steel = new Members(g, trim);
    const seams = new Members(g, stone);
    const redInk = new Members(g, tile);
    const blueInk = new Members(g, blue);
    const ribs = new Members(g, zinc);

    // A reveal rather than a print on the wall. The rows of pivoting
    // transoms are closer together in the machine shop than in the offices.
    function windowBay(f: Face, x: number, width: number, low: number, high: number,
      industrial: boolean, index: number, floor: number) {
      const left = x - width / 2, right = x + width / 2;
      const cols = industrial ? 6 : width > 2.42 ? 4 : 3;
      const lit = (index * 17 + floor * 11) % 13 < (industrial ? 2 : 3);
      const mid = low + (high - low) * (industrial ? .71 : .744);
      const ul = index * 3;
      sheet(lit ? occupied : windows, f, low - .009, high + .009, left - .013, right + .013,
        -.19, ul, floor, ul + 2, floor + 1);
      for (let j = 0; j <= cols; j++) {
        const u = left + width * j / cols;
        if (j === 0 || j === cols || j * 2 === cols) {
          steel.strut(f(u, low - .027, -.162), f(u, high + .019, -.162), j * 2 === cols ? .065 : .086);
        } else {
          sheet(steel, f, low, high, u - .022, u + .022, -.155);
        }
      }
      for (const y of industrial ? [low, low + (high - low) * .358, mid, high] : [low, mid, high]) {
        const half = y === low || y === high ? .042 : .031;
        sheet(steel, f, y - half, y + half, left, right, -.146);
      }
      panel(g, f, [width + .266, .116, .411], [x, low - .068, -.066], stone);
      if (lit) panel(g, f, [width * .81, .069, .132], [x, high - .033, -.125], lamp);
    }

    // A steel folding leaf set in the ground-floor opening of the sheds.
    function loadingDoor(f: Face, x: number, width: number, h: number) {
      panel(g, f, [width + .031, h + .372, .215], [x, (h - .372) / 2, -.26], blue);
      for (let j = -5; j <= 5; j++) {
        panel(g, f, [j ? .037 : .082, h + .304, .126], [x + j * width / 10, (h - .318) / 2, -.107], trim);
      }
      for (const y of [.065, h * .76, h - .034]) {
        panel(g, f, [width + .135, .104, .237], [x, y, -.088], trim);
      }
      for (const s of [-1, 1]) {
        const u = x + s * width / 4;
        panel(g, f, [width * .459, h * .144, .102], [u, h * .869, -.062], zinc);
        sheet(windows, f, h * .813, h * .926, u - width * .214, u + width * .214, -.009, 0, 0, 3, 1);
        steel.strut(f(u, h * .789, .004), f(u, h * .947, .004), .052);
      }
      panel(g, f, [width + .39, .144, .417], [x, h + .155, .065], stone);
      panel(g, f, [width * .681, .079, .128], [x, h + .054, .153], lamp);
    }

    let serial = 0;
    function elevation(a: Point, b: Point, height: number, bays: number, finish: Material,
      floors: number, shop: boolean, door = -1) {
      const f = front(a, b), w = length(a, b);
      const band = (lo: number, hi: number, depth: number, m: Material, t = .373) =>
        panel(g, f, [w, hi - lo, t], [0, (lo + hi) / 2, depth - t / 2], m);
      if (!bays) {
        band(-.391, height, -.028, finish);
        return;
      }
      const pitch = (w - .522) / bays, opening = pitch - (shop ? .664 : .771);
      const storey = height / floors;
      for (let j = 0; j <= bays; j++) {
        const x = pitch * (j - bays / 2);
        const width = j === 0 || j === bays ? .261 + (pitch - opening) * .5 : pitch - opening;
        const inset = (width - pitch + opening) / 2;
        panel(g, f, [width, height + .432, .482],
          [x + (j === 0 ? -inset : j === bays ? inset : 0), (height - .362) / 2, -.189], finish);
        if (shop && j > 0 && j < bays) {
          panel(g, f, [.331, height + .331, .222], [x, (height - .377) / 2, .108], plaster);
        }
      }
      for (let k = 0; k < floors; k++) {
        const lo = k * storey + (shop ? .849 : .747), hi = (k + 1) * storey - .578;
        for (let j = 0; j < bays; j++) {
          const x = (j + .5 - bays / 2) * pitch;
          if (k === 0 && j === door) {
            loadingDoor(f, x, opening, hi);
            continue;
          }
          const base = k ? k * storey - .014 : -.398;
          panel(g, f, [opening + .025, lo - base, .388], [x, (lo + base) / 2, -.189], finish);
          if (!k) panel(g, f, [pitch - .028, .588, .17], [x, -.086, -.005], stone);
          windowBay(f, x, opening, lo, hi, shop, ++serial, k);
        }
        band(hi, (k + 1) * storey, -.012, finish);
        if (k + 1 < floors) band((k + 1) * storey - .22, (k + 1) * storey - .05, .112, stone, .328);
      }
      band(height - .284, height - .044, .13, plaster, .424);
    }

    // Each roof is a bent section, closed at both ends. The roof return
    // across the rear lane runs at right angles to the main machine hall.
    function roof(frame: Face, w: number, d: number, h: number, rise: number,
      metal: Material, face: Material) {
      const half = w / 2, end = d / 2;
      const section = (profile: Point[], depth: number, m: Material) => {
        const shape = new Shape();
        shape.moveTo(...profile[0]);
        for (let i = 1; i < profile.length; ++i) shape.lineTo(...profile[i]);
        shape.closePath();
        onFace(g, frame, new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), m);
      };
      section([[-half, h - .257], [half, h - .257], [half, h + .013], [0, h + rise + .013],
        [-half, h + .013]], d - .06, face);
      const zincRoof = metal !== tile;
      const edge = half + .21, reach = end + .227;
      const top = h + rise + .115, low = h + .115 - rise * .21 / half;
      section([[-edge, low], [0, top], [edge, low], [edge, low - .166],
        [0, top - .166], [-edge, low - .166]], 2 * reach, metal);
      panel(g, frame, [zincRoof ? .294 : .363, .183, 2 * reach + .106],
        [0, top + .018, 0], zincRoof ? stone : tile);
      const stepCount = Math.ceil(d / (zincRoof ? 1.115 : 1.395));
      for (const side of [-1, 1]) {
        const sign = (u: number, y: number, v: number) => frame(side * u, y, v);
        if (zincRoof) {
          for (let i = 1; i < stepCount; i++) {
            const v = d * (i / stepCount - .5);
            (metal === zinc ? ribs : seams).strut(sign(.066, top + .014, v), sign(edge, low + .022, v), .067);
          }
        } else {
          const rows = Math.floor(half / .453);
          for (let j = 1; j < rows; j++) {
            const t = j / rows;
            panel(g, frame, [.096, .094, 2 * reach - .086], [side * edge * t, top + (low - top) * t, 0], tile);
          }
        }
        const eave = side * (edge + .015);
        panel(g, frame, [.198, .139, 2 * reach + .053], [eave, low - .148, 0], trim);
        const endFace: Face = (x, y, z = 0) => frame(side * x, y, side * (end + z));
        for (const dir of [-1, 1]) {
          seams.strut(endFace(0, top - .064, .252), endFace(dir * edge, low - .064, .252), .142);
          const u = dir * (half - .19);
          steel.chain([endFace(u, -.387, .132), endFace(u, h - .532, .132),
            endFace(dir * edge, low - .174, .121)], .109, 6);
          for (const y of [.452, h - .781]) panel(g, endFace, [.153, .117, .219], [u, y, .055], stone);
        }
        if (rise > 1.27 && !(metal === zinc && side < 0)) {
          const width = w * .221;
          panel(g, endFace, [width, rise * .342, .194], [0, h + rise * .393, .012], trim);
          for (let j = 0; j < 5; ++j) {
            panel(g, endFace, [width - .124, .039, .133], [0, h + rise * (.277 + .058 * j), .125], stone);
          }
        }
      }
    }

    // Widths follow the changes of roof colour in the aerial. Do not fill
    // the entire mapped yard: retain the passage alongside the machine hall.
    function range(u: number, v: number, right: number, rear: number, height: number, rise: number,
      wall: Material, cover: Material, bays: [number, number, number, number], floors = 2,
      sideways = false, doorSide = -1, doorBay = -1) {
      const w = right - u, d = rear - v, x = u + w / 2, z = v + d / 2;
      const corners = [point(u, v), point(right, v), point(right, rear), point(u, rear)];
      const recess = bays[0] < 0 ? 1.37 : 0;
      panel(g, at, [w - .626, height + .427, d - .626 - recess],
        [x, (height - .455) / 2, z + recess / 2], stone);
      for (let i = 0; i < 4; i++) {
        if (bays[i] < 0) continue;
        elevation(corners[i], corners[(i + 1) % 4], height, bays[i], wall,
          floors, cover === zinc || floors === 1, i === doorSide ? doorBay : -1);
      }
      const frame: Face = sideways
        ? (a, y, b = 0) => at(x + b, y, z - a)
        : (a, y, b = 0) => at(x + a, y, z + b);
      roof(frame, sideways ? d : w, sideways ? w : d, height, rise, cover, wall);
    }

    // Paving ties the separate ranges to the service alley. The concrete
    // toes extend beneath the city's -1.002 m surface on all seven volumes.
    g.extrude({ points: [point(3.29, 4.176), point(37.24, 4.176), point(37.24, 38),
      point(44.18, 38), point(44.18, 48.93), point(30.14, 48.93), point(30.14, 46.7),
      point(3.29, 46.7)] }, -.452, .134, stone);
    range(10.38, 5.55, 26.02, 36.64, 8.436, 1.693, plaster, zinc, [-1, 6, 3, 0]);
    range(3.68, 5.91, 9.66, 19.74, 5.172, 1.016, plaster, blue, [1, 0, 0, 4], 1, false, 0, 0);
    range(3.52, 20.54, 9.63, 46.27, 6.872, 1.557, brick, tile, [0, 0, 2, 7]);
    range(27.84, 10.34, 36.89, 36.51, 7.578, 1.442, plaster, stone, [2, 6, 2, 0], 2, false, 0, 1);
    range(10.57, 37.46, 29.72, 44.83, 4.754, .731, plaster, blue, [0, 2, 4, 2], 1, true, 2, 1);
    range(30.59, 38.45, 43.82, 48.55, 6.968, 1.995, brick, tile, [3, 3, 4, 3], 2, true);
    range(27.591, 4.826, 36.932, 9.462, 3.817, .924, plaster, blue, [3, 1, 0, 1], 1, false, 0, 1);

    // Facing the factory from Kunming Road. The gate recess interrupts
    // the ground floor, while the first-floor offices span over it.
    const gate = front(point(12.7, 5.55), point(27.7, 5.55));
    const gateBox = (x: number, y: number, z: number, w: number, h: number, d: number, m: Material) =>
      panel(g, gate, [w, h, d], [x, y, z], m);
    const left = -5.82, right = 9.82, edge = 2.721;
    const strip = (a: number, b: number, lo: number, hi: number, out: number, mat: Material) =>
      gateBox((a + b) / 2, (lo + hi) / 2, (out - 1.789) / 2, b - a, hi - lo, out + 1.789, mat);

    // The continuous grey apron below seven pairs of sliding casements.
    strip(left, right, 3.991, 5.892, -.049, plaster);
    strip(left, right, 7.72, 8.426, .061, plaster);
    gateBox(2, 8.097, .115, 15.93, .163, .361, stone);
    gateBox(2, 8.224, .139, 15.941, .084, .423, zinc);
    strip(3.388, right, 4.112, 5.846, .268, stone);
    const count = 7, pitch = (right - left - .628) / count;
    for (let j = 0; j <= count; j++) {
      const u = left + .314 + j * pitch;
      gateBox(u, 6.803, -.802, .628, 1.889, 1.846, plaster);
      if (j === count) break;
      const x = u + pitch / 2, width = pitch - .604;
      sheet(j === 2 || j === 5 ? occupied : windows, gate, 5.881, 7.733,
        x - width / 2, x + width / 2, -.133, 12 + 2*j, 1, 14 + 2*j, 2);
      for (const du of [-.5, 0, .5]) gateBox(x + width * du, 6.799, -.068, .092, 1.857, .157, zinc);
      for (const h of [5.922, 7.686]) gateBox(x, h, -.042, width, .092, .208, zinc);
      gateBox(x, 5.846, .05, width + .201, .115, .422, zinc);
    }

    for (const side of [-1, 1]) {
      // Fluted brown piers and the two dark leaves set well behind them.
      const u = side * 2.402;
      gateBox(u, 1.865, -.708, .664, 4.588, 2.131, brick);
      gateBox(u, -.056, .263, .737, .713, .389, stone);
      for (let j = -2; j <= 2; j++) gateBox(u + .121*j, 2.171, .359, .073, 3.836, .046, stone);
      gateBox(side * 1.036, .512, -1.18, 2.061, 1.532, .154, stone);
      for (let j = 1; j <= 11; j++) {
        const x = side * j * .171;
        steel.strut(gate(x, 1.214, -1.14), gate(x, 2.978, -1.14), .049);
      }
      for (const y of [-.197, 1.233, 2.843]) gateBox(side * 1.046, y, -1.115, 2.074, .091, .168, trim);
      for (const x of [.043, 2.058]) gateBox(side * x, 1.36, -1.104, .084, 3.121, .162, trim);
      for (const x of [.541, 1.539]) {
        steel.chain([[x - .367, 2.036], [x, 2.467], [x + .367, 2.036], [x, 1.606]]
          .map(([s, h]) => gate(side*s, h, -1.102)), .047, 4, true);
      }
      gateBox(side * 1.228, 3.971, -.613, .863, .073, .279, lamp);
    }

    gateBox(0, 1.841, -1.661, 4.191, 4.357, .132, trim);
    gateBox(0, 3.793, -1.541, 2.11, .074, .152, zinc);

    // A shutter to the left and a barred ground-floor window to the right.
    strip(left, -5.541, -.401, 4.012, .003, plaster);
    strip(-5.542, -edge, -.391, 4.001, -.32, stone);
    for (let j = 0; j < 22; j++) {
      gateBox(-4.146, .32 + .111 * j, -.212, 2.798, .098, .282, zinc);
    }
    for (let i = 0; i < 3; i++) {
      gateBox(-4.138, -.067 - i * .082, .039 + i * .279, 2.479, .615 - i * .164, .321, stone);
    }
    gateBox(-4.207, 3.351, .109, 3.222, 1.281, .977, zinc);
    gateBox(-4.207, 3.116, .598, 3.201, .529, .09, tile);
    strip(edge, 4.969, -.389, 3.999, -.017, plaster);
    gateBox(3.723, 1.612, .036, 1.516, 1.88, .158, blue);
    sheet(windows, gate, .728, 2.495, 3.024, 4.422, .119, 6, 0, 8, 1);
    for (let j = 0; j < 8; j++) {
      steel.strut(gate(3.034 + .197 * j, .674, .151), gate(3.034 + .197 * j, 2.522, .151), .047);
    }
    for (const h of [.711, 1.696, 2.479]) gateBox(3.725, h, .131, 1.521, .063, .182, trim);
    gateBox(3.824, 3.298, .267, 2.082, 1.237, .658, blue);
    strip(4.952, right, -.407, 4.011, -.297, plaster);
    gateBox(6.672, 1.292, -.193, 3.25, 3.287, .217, trim);
    sheet(windows, gate, -.201, 2.671, 5.116, 8.223, -.079, 12, 0, 16, 1);
    for (let j = 0; j <= 6; j++) gateBox(5.128 + j * .512, 1.233, -.033, .092, 2.966, .143, zinc);
    gateBox(7.341, 3.494, .134, 4.948, 1.115, .902, zinc);
    gateBox(9.122, 1.26, -.021, 1.393, 3.363, .617, plaster);
    // Box-section extract ducts seen flanking the name, with folded joints.
    for (const x of [-3.319, 5.167]) {
      gateBox(x, 6.319, .544, .411, 4.878, .531, zinc);
      gateBox(x, 4.105, .251, .417, .423, .969, zinc);
      gateBox(x, 8.578, .544, .473, .112, .593, stone);
      for (let j = 0; j < 5; j++) {
        gateBox(x, 4.519 + j * .812, .554, .444, .048, .551, stone);
        gateBox(x, 4.519 + j * .812, .144, .173, .075, .613, trim);
      }
    }
    for (const x of [-2.313, .68, 1.923, 5.824]) {
      gateBox(x, 6.103, .38, .968, .659, .436, zinc);
      gateBox(x - .074, 6.102, .601, .571, .522, .043, stone);
      for (let j = -2; j <= 2; j++) gateBox(x - .074, 6.104 + j * .087, .624, .557, .039, .043, trim);
      for (const dx of [-.321, .321]) gateBox(x + dx, 5.758, .218, .066, .079, .928, trim);
    }

    // The shared sign font lacks four characters on the enamel board.
    // These centre lines are drawn in a nine-unit square, top left first.
    // The paint is flush with the board, not another luminous billboard.
    const strokes: Record<string, string> = {
      上: '4049 4484 0999',
      海: '0112 0415 0926 5033 4191 43837969 2595 5364 5667 433898',
      减: '0122 0825 3292 323619 706377899997 8091 4363 4565674745 948669',
      速: '0122 04242709 274898 3191 6067 3383853533 5537 7597',
      机: '0333 2029 2307 2335 39565171798996',
      械: '0333 2029 2307 2335 3292 3448 5458 2666 7076889997 8091 948668',
      厂: '2191 212507',
      有: '0292 503406 3439 34848979 3686 3888',
      限: '1911412225261716 41818545414978 4383 657799 9677',
      公: '3105 6195 442888 6599',
      司: '11818979 2363 2565682825',
      '1': '325159 3979',
      '0': '316172786939282231',
    };
    function paint(text: string, x: number, y: number, z: number, pitch: number, ink: Members, vertical = false) {
      const unit = pitch * .081;
      for (let i = 0; i < text.length; i++) {
        const u = x + (vertical ? 0 : i * pitch), h = y - (vertical ? i * pitch : 0);
        for (const line of strokes[text[i]].split(' ')) {
          const path = line.match(/../g)!.map((p): Point =>
            [u + (+p[0] - 4.5) * unit, h + (4.5 - +p[1]) * unit]);
          for (let j = 1; j < path.length; j++) {
            const [x1, y1] = path[j - 1], [x2, y2] = path[j];
            const r = unit * (vertical ? .35 : .448) / length(path[j], path[j - 1]);
            const dx = (x2 - x1) * r, dy = (y2 - y1) * r;
            // Fold the stroke edges into the sign face. No detached decals.
            const base = z - (pitch > .5 ? .008 : .0024);
            const a = gate(x1 - dx, y1 - dy, z), b = gate(x2 + dx, y2 + dy, z);
            ink.quad(gate(x1 + dy - dx, y1 - dx - dy, base), gate(x2 + dy + dx, y2 - dx + dy, base), b, a);
            ink.quad(a, b, gate(x2 - dy + dx, y2 + dx + dy, base), gate(x1 - dy - dx, y1 + dx - dy, base));
          }
        }
      }
    }

    gateBox(0, 4.922, .363, 5.987, 1.464, .952, zinc);
    gateBox(0, 4.131, .302, 6.148, .175, 1.178, plaster);
    gateBox(0, 5.664, .353, 6.181, .129, 1.13, trim);
    paint('上海减速机械厂', -2.369, 5.238, .846, .7897, blueInk);
    paint('有限公司', -.809, 4.619, .846, .54, blueInk);
    gateBox(2.402, 1.294, .432, .449, 2.022, .118, zinc);
    paint('上海减速机械厂有限公司', 2.402, 2.13, .493, .167, redInk, true);
    gateBox(2.402, 2.503, .41, .443, .251, .102, trim);
    paint('100', 2.277, 2.503, .463, .125, ribs);

    for (const batch of [windows, occupied, steel, seams, ribs, redInk, blueInk]) batch.flush();
    return group();
  },
};
