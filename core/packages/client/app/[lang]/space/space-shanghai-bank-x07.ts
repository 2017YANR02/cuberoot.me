import { between, block, length, localFace, type Face } from './space-shanghai-block';
import { pane, panel } from './space-shanghai-bund-marina-twins-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua Binjiang, Phase I. Middle slab on the north side of Yaoyuan Road.
// https://www.openstreetmap.org/way/862247008
// https://fgj.sh.gov.cn/ggzlzfgsgg/20240110/c1af4ca9dc024128957f8dcf84ae6106.html
// The development brief describes 27–31 storeys and open ground floors.
// https://www.shcngz.com/pages/news_detail.aspx?newsid=357
// Street photographs show paired loggias, pale stone and dark sill aprons.
// https://static.zhoudaosh.com/files/himages/2021/20211219/d378855a91cf7f549b389dcbf253689b.jpg
// https://n.sinaimg.cn/sinakd20211216s/199/w1080h719/20211216/2bc8-68f559cdf0e38040e210c6154227592b.jpg
// https://m.cnhubei.com/a/10001/202112/0df3af48eebc948bae3eb24a42cc33c1.jpeg
// The aerial places its crown behind the northeast tower of Phase II.
// About 90 m from comparison with SK Tower and the Jingbin slabs.
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214321/439049
const way = 862247008;
const grade = .19, lobby = grade + 3.91, rise = 2.95;
const rows = 30 - 1, roof = lobby + rows * rise;
const half = 19.47, end = 8.12;
const shoulders = rows - 4, setback = lobby + shoulders * rise, head = 17.804;
const sides = [-1, 1];

function finishes({ g, finish }: ReturnType<typeof block>) {
  return {
    stone: new Members(g, exteriorFinish(finish('Honey limestone', 0xdecdb0, .064, .72, .11), 'cladding')),
    buff: new Members(g, exteriorFinish(finish('Pitched stone', 0xc1ae91, .076, .69, .092), 'ashlar')),
    bronze: new Members(g, finish('Bronze and recesses', 0x433e3c, .36, .39, .048)),
    rail: new Members(g, finish('Champagne rails', 0xa89e8c, .48, .37, .115)),
    vent: new Members(g, exteriorFinish(finish('Air grilles', 0x645d52, .31, .56, .069), 'louvre')),
    window: new Members(g, curtain(finish('Casements', 0x596e7c, .23, .23, .008), 'apartment')),
    glass: new Members(g, architecturalGlass(finish('Clear glass', 0x98b4bd, .21, .22, .002))),
    warm: new Members(g, finish('Lamps', 0xf0bd88, .046, .43, .78)),
    cool: new Members(g, finish('Daylight lamps', 0xbcccd4, .041, .38, .48)),
  };
}
type Stonework = ReturnType<typeof finishes>;

// Jambs close the ends of each sill. A thin return at the floor casts a
// continuous shadow into the two loggias on each side of the service duct.
function sill(m: Members, f: Face, l: number, r: number, y: number, h: number, out: number, back: number) {
  pane(m, f, l, r, y, y + h, out);
  m.quad(f(l, y, out), f(l, y, back), f(r, y, back), f(r, y, out));
  m.quad(f(l, y + h, back), f(l, y + h, out), f(r, y + h, out), f(r, y + h, back));
}

function flat(m: Stonework, f: Face, row: number, bay: number, x: number, width: number, depth: number) {
  const y = lobby + row * rise, l = x - width / 2, r = x + width / 2;
  const noise = Math.abs(Math.sin((bay + 311) * 17.163 + row * 1.819) * 76141.374);
  pane(m.window, f, l, r, y, y + rise, depth, width > 2.14 ? 3 : 2, 1, bay * 5, row + 141);
  if (noise % 1 < .223) {
    const light = noise % 11 < 3.41 ? m.cool : m.warm;
    const a = l + width * (.093 + .352 * ((noise * 9) % 1)), b = a + width * .423;
    pane(light, f, a, b, y + .884, y + 2.563, depth + .036);
    if (bay < 222) pane(m.glass, f, a - .051, b + .051, y + .799, y + 2.646, depth + .128);
    pane(light, f, l + .097, r - .122, y + 2.556, y + 2.656, depth + .071);
    if (noise % 5 < 1.8) pane(m.bronze, f, a + .081, b, y + .869, y + 1.072, depth + .087);
  } else if (noise % 7 < 1.34) {
    const a = r - width * (.19 + .39 * ((noise * 4.3) % 1));
    pane(m.rail, f, a, r - .043, y + .68, y + 2.694, depth + .058);
  }
  if (width > 1.8) pane(m.bronze, f, x - .042, x + .042, y + .41, y + 2.863, depth + .155);
}

function street(m: Stonework, f: Face) {
  const h = roof - lobby;
  const pier = (x: number, w: number, face: number, paint: Members) => {
    const height = Math.abs(x) > head ? setback - lobby : h;
    panel(paint, f, [x, lobby + height / 2, (face - 1.74) / 2], [w, height, face + 1.74]);
  };
  pier(0, 1.032, -.18, m.vent);
  for (const side of sides) {
    // Two mirror-image sets of flats. Outside windows use recessed metal
    // aprons instead of the continuous stone at the balcony entries.
    for (const [x, w] of [[.793, .556], [3.969, .799], [6.743, .716], [9.003, .784],
      [12.106, .707], [15.193, .752], [17.456, .695], [19.171, .598]]) {
      pier(x * side, w, x < 3 || x > 18 ? .078 : -.017, m.stone);
    }
    for (const [x, w, depth, bay] of [[2.32, 2.5, -.44, 0], [5.377, 2.024, -.474, 1],
      [7.856, 1.52, -.502, 2], [10.575, 2.36, -1.577, 3], [13.635, 2.364, -1.577, 4],
      [16.341, 1.542, -.504, 5], [18.336, 1.076, -.475, 6]]) {
      const u = x * side, l = u - w / 2, r = u + w / 2;
      for (let row = 0; row < (bay === 6 ? shoulders : rows); row++) {
        const y = lobby + row * rise;
        flat(m, f, row, 206 + bay + (side < 0 ? 0 : 7), u, w, depth);
        if (bay === 3 || bay === 4) {
          sill(m.stone, f, l, r, y - .237, .753, -.038, -1.64);
          for (const b of [.617, .851, 1.088]) {
            pane(m.rail, f, l, r, y + b, y + b + .082, -.114);
          }
          pane(m.bronze, f, u - .042, u + .042, y + .491, y + 1.153, -.19);
          pane(m.glass, f, l, r, y + .487, y + 1.146, -.205);
        } else {
          const paired = (bay < 2 || bay === 6) && (row >= shoulders || (row % 2 && row < shoulders - 1));
          const paint = paired ? m.bronze : m.stone;
          sill(paint, f, l, r, y - .216, bay === 2 || bay === 5 ? 1.029 : .855,
            paired ? -.154 : -.034, -.574);
          if (bay === 0 || bay === 1) {
            pane(m.rail, f, l, r, y + 1.072, y + 1.14, -.07);
            pane(m.glass, f, l, r, y + .628, y + 1.119, -.121);
          }
        }
      }
    }
  }
  for (let row = 0; row < rows; row++) {
    const y = lobby + row * rise;
    pane(m.stone, f, -.516, .516, y - .214, y + .64, -.052);
  }
  for (const row of [3, 16, shoulders]) {
    panel(m.stone, f, [0, lobby + row * rise + .085, .038], [38.98, .199, .243]);
  }
}

// The west elevation looks towards Xuhui. Its unbroken middle panel steps
// back at the attic, between a corner window and a narrow stack of vents.
function flank(m: Stonework, f: Face, sign: number, start: number, stop: number) {
  const h = (stop - start) * rise, mid = lobby + start * rise + h / 2;
  for (const [x, w, d] of [[-7.61, 1.02, -.049], [-4.992, .844, -.147], [-3.179, .637, -.159],
    [1.006, 7.733, -.069], [6.606, 3.027, -.019]]) {
    panel(m.stone, f, [x * sign, mid, (d - 1.5) / 2], [w, h, 1.5 + d]);
  }
  panel(m.bronze, f, [4.981 * sign, mid, -.449], [.298, h, .433]);
  panel(m.vent, f, [-4.032 * sign, mid, -.539], [1.117, h, .458]);
  if (start === 0) {
    for (const x of [-2.761, 4.657]) {
      panel(m.buff, f, [x * sign, mid, -.038], [.31, h, .297]);
    }
  }
  for (let row = start; row < stop; row++) {
    const y = lobby + row * rise, x = -6.258 * sign;
    flat(m, f, row, sign < 0 ? 222 : 223, x, 1.701, -.563);
    const paired = row % 2 && row < shoulders;
    sill(paired ? m.bronze : m.stone, f, x - .851, x + .851, y - .227, .974,
      paired ? -.193 : -.095, -.599);
    const vent = -4.032 * sign;
    pane(m.stone, f, vent - .556, vent + .556, y - .21, y + .65, -.153);
    if (row % 2 === 0 && row < shoulders) {
      const centre = sign * .951;
      sill(m.buff, f, centre - 3.61, centre + 3.61, y + .471, .155, .067, -.075);
    }
  }
}

function courtyard(m: Stonework, f: Face) {
  const h = roof - lobby;
  panel(m.buff, f, [0, lobby + h / 2, -.77], [4.498, h, 1.614]);
  for (const s of sides) {
    for (const [x, w, d] of [[5.182, .789, -.17], [8.815, .691, -.199], [12.194, .772, -.089],
      [15.13, 1.301, .068], [18.766, 1.408, .052]]) {
      const height = x > head ? setback - lobby : h;
      panel(m.stone, f, [s * x, lobby + height / 2, (d - 1.494) / 2], [w, height, d + 1.494]);
    }
    panel(m.stone, f, [s * 16.786, (setback + roof) / 2, -.703], [2.049, roof - setback, 1.504]);
    for (let row = 0; row < rows; row++) {
      const y = lobby + row * rise, stair = 3.51 * s;
      pane(m.window, f, stair - 1.267, stair + 1.267, y, y + rise, -1.09, 3, 1, 1142 + 7 * s, row + 164);
      sill(m.buff, f, stair - 1.267, stair + 1.267, y - .191, 1.049, -.201, -1.15);
      if ((row + s) % 4 === 1) pane(m.cool, f, stair - .657, stair + .617, y + 1.211, y + 2.451, -.987);
      flat(m, f, row, 230 + s, 7.02 * s, 2.909, -.528);
      flat(m, f, row, 234 + s, 10.48 * s, 2.659, -.556);
      if (row < shoulders) flat(m, f, row, 238 + s, 16.923 * s, 2.306, -.511);
      const extent = row < shoulders ? 6.26 : 4.92;
      const span = s * (5.554 + extent);
      sill(m.stone, f, span - extent, span + extent, y - .265, .969, -.071, -.643);
      pane(m.vent, f, s * 13.53 - .972, s * 13.53 + .972, y + .68, y + 2.716, -.355);
    }
  }
}

function entrance(m: Stonework, floor: Face, south: Face, north: Face) {
  panel(m.buff, floor, [0, (grade - .55) / 2, 0], [39.97, grade + .55, 17.38]);
  panel(m.bronze, floor, [0, (lobby + grade) / 2, 0], [15.755, lobby - grade, 12.82]);
  for (const x of [-18.88, 18.88]) {
    for (const z of [-3.076, 3.076]) {
      panel(m.buff, floor, [x, (lobby + grade) / 2, z], [1.177, lobby - grade, 1.638]);
    }
  }
  panel(m.buff, floor, [0, lobby - .269, 0], [39.03, .557, 16.344]);
  for (const f of [south, north]) {
    for (const s of sides) {
      for (const x of [3.401, 8.397, 13.537, 18.97]) {
        panel(m.buff, f, [x * s, (grade + lobby) / 2, -.712], [1, lobby - grade, 2.027]);
        panel(m.stone, f, [x * s, grade + .241, -.71], [1.154, .505, 2.211]);
      }
      for (const x of [5.875, 10.933, 16.121]) {
        const u = x * s;
        if (x < 8) {
          pane(m.glass, f, u - 2.368, u + 2.368, grade, lobby - .511, -.756);
          panel(m.bronze, f, [u, grade + 1.78, -.722], [.108, 3.57, .201]);
          pane(m.window, f, u - 2.219, u + 2.219, grade, lobby - .516, -1.538, 4, 1, 830 + 6 * s, 91);
          panel(m.buff, f, [u, grade + .321, -.457], [4.722, .677, 1.43]);
        }
        panel(m.warm, f, [u, lobby - .585, -.916], [3.938, .116, .154]);
      }
    }
    pane(m.glass, f, -2.98, 2.98, grade, lobby - .519, -1.21);
    for (const x of [-1.33, 0, 1.33]) panel(m.rail, f, [x, grade + 1.67, -1.154], [.13, 3.375, .156]);
    for (const x of [-.179, .179]) panel(m.rail, f, [x, grade + 1.228, -1.03], [.049, .941, .061]);
    const canopy = f === south ? 1.143 : 2.173;
    panel(m.bronze, f, [0, grade + 2.924, canopy - 1.329], [6.989, .292, 2.658]);
    panel(m.warm, f, [0, grade + 2.771, canopy - .181], [6.558, .061, .1]);
    panel(m.buff, f, [0, grade - .261, .937], [6.66, .482, 2.023]);
    panel(m.buff, f, [0, grade - .322, 2.127], [7.049, .349, .452]);
  }
}

// The rooftop has a pair of short offset cores, service runs between them,
// a narrow rim along the street and an open screen above the centre bays.
function crown(m: Stonework, floor: Face) {
  panel(m.rail, floor, [0, roof - .161, 0], [2 * head, .341, 16.196]);
  for (const s of sides) {
    panel(m.stone, floor, [s * 18.617, setback + .044, 0], [1.822, .359, 16.266]);
    panel(m.rail, floor, [s * 19.337, setback + .652, 0], [.12, 1.024, 15.874]);
    panel(m.stone, floor, [0, roof + .487, s * 7.938], [2 * head, 1.218, .442]);
    panel(m.stone, floor, [s * (head - .204), roof + .534, 0], [.422, 1.143, 15.51]);
    panel(m.buff, floor, [s * 8.67, roof + 1.271, -2.32], [7.841, 2.548, 4.57]);
    panel(m.stone, floor, [s * 8.67, roof + 2.611, -2.32], [8.105, .239, 4.844]);
    panel(m.vent, floor, [s * 8.67, roof + .946, .032], [5.974, 1.481, .197]);
    for (const x of [4.38, 11.96]) {
      panel(m.vent, floor, [x * s, roof + .715, 4.233], [3.886, 1.419, 2.526]);
      panel(m.bronze, floor, [x * s, roof + 1.389, 4.233], [3.146, .147, 2.063]);
    }
    panel(m.rail, floor, [0, roof + 3.49, s * 5.99], [30.74, .275, .349]);
    for (let n = -6; n <= 6; n++) {
      panel(m.rail, floor, [n * 2.548, roof + 1.71, s * 5.99], [.168, 3.42, .22]);
    }
    panel(m.bronze, floor, [s * 15.289, roof + 3.416, 0], [.157, .186, 11.961]);
    for (let k = -4; k <= 4; k++) {
      const x = s * 15.289, z = k * 1.192;
      m.rail.strut(floor(x, roof, z), floor(x, roof + 3.418, z), .143);
    }
    const z = -1.58 + .422 * s;
    m.rail.chain([floor(-4.996, roof + 1.536, z), floor(-4.036, roof + 1.536, z),
      floor(-4.036, roof + .451, z), floor(4.069, roof + .451, z),
      floor(4.069, roof + 1.52, z), floor(4.968, roof + 1.52, z)], .192, 6);
  }
}

export const bankX07: ShanghaiSite = {
  key: 'bankX07',
  ways: [way],
  build(lots, material) {
    const site = block('Yaohua Binjiang I Yaoyuan Road centre', [-2586.825, 8805.6], lots, material);
    const [sw, nw, ne, se] = site.outline(way);
    const centre = between(between(sw, ne, .5), between(nw, se, .5), .5);
    const azimuth = Math.atan2(se[1] + ne[1] - sw[1] - nw[1], se[0] + ne[0] - sw[0] - nw[0]);
    const axis = localFace(...centre, azimuth);
    const sx = (length(sw, se) + length(nw, ne)) / (4 * half);
    const sz = (length(sw, nw) + length(se, ne)) / (4 * end);
    const floor: Face = (u, y, d = 0) => axis(sx * u, y, sz * d);
    const south: Face = (u, y, d = 0) => floor(u, y, end + d);
    const north: Face = (u, y, d = 0) => floor(-u, y, -end - d);
    const m = finishes(site);
    panel(m.bronze, floor, [0, (lobby + setback) / 2, 0], [36.883, setback - lobby, 12.91]);
    panel(m.bronze, floor, [0, (setback + roof) / 2, 0], [33.448, roof - setback, 12.91]);
    street(m, south);
    courtyard(m, north);
    for (const [width, start, stop] of [[half, 0, shoulders], [head, shoulders, rows]]) {
      flank(m, (u, y, d = 0) => floor(-width - d, y, u), 1, start, stop);
      flank(m, (u, y, d = 0) => floor(width + d, y, -u), -1, start, stop);
    }
    entrance(m, floor, south, north);
    crown(m, floor);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
