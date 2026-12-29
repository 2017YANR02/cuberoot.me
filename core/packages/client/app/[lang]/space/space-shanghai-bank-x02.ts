import { IcosahedronGeometry } from 'three';
import { between, block, front, length, localFace, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Binjiang phase II. Southern row, middle slab on Yaohua Road.
// https://www.openstreetmap.org/way/862247013
// https://www.shanghai.gov.cn/gwk/search/content/37a7720948944fd0a14568dffd1a80c0
// https://www.quntan.cn/content-51-194-1.html (six blocks, 27 to 31 floors)
// https://m.thepaper.cn/newsDetail_forward_20726287 (aerial, rear of frame)
// https://www.shzjy.com/Project/Info/10198 (similar end elevations behind the waterfront slabs)
// https://news.sina.com.cn/o/2012-09-25/125925248862.shtml (open ground level)
// https://static.zhoudaosh.com/files/himages/2021/20211219/d378855a91cf7f549b389dcbf253689b.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214325/439050
// The aerial resolves about thirty window rows above the open base.
// Heights, loggia depths, equipment screens and occupancy are estimates.
const way = 862247013;
const first = 4.27, pitch = 2.94, floors = 30;
const roof = first + floors * pitch;
const shoulder = roof - pitch * 4;
const both = [-1, 1];
type Site = ReturnType<typeof block>;

function palette({ g, finish }: Site) {
  const wall = new Members(g, exteriorFinish(finish('Honed limestone', 0xdacaaf, .06, .725, .107), 'ashlar'));
  const screen = new Members(g, exteriorFinish(finish('Bronze screens', 0x887b69, .33, .536, .049), 'louvre'));
  const glass = new Members(g, curtain(finish('Residential glazing', 0x536573, .364, .246, .009), 'apartment'));
  const guard = new Members(g, architecturalGlass(finish('Balcony shields', 0x92adaf, .29, .274, .019)));
  const trim = new Members(g, finish('Sandstone edges', 0xc1ad91, .054, .671, .081));
  const dark = new Members(g, finish('Brown metalwork', 0x413d3b, .392, .424, .046));
  const amber = new Members(g, finish('Room curtains', 0xf3b975, .04, .61, .872));
  const opal = new Members(g, finish('Window light', 0xb4c5d0, .061, .512, .751));
  const leaf = new Members(g, finish('Ligustrum hedge', 0x446241, .031, .881, .052));
  return { wall, screen, glass, guard, trim, dark, amber, opal, leaf };
}
type Palette = ReturnType<typeof palette>;

function facade(site: Site, f: Face, m: Palette, salt: number) {
  const box = (b: Members, size: Vec3, p: Vec3) => panel(site.g, f, size, p, b.material);
  function pier(b: Members, l: number, r: number, out: number, base = first, top = roof + .885) {
    box(b, [r - l, top - base, out + .085], [(l + r) / 2, (base + top) / 2, (out - .085) / 2]);
  }
  function band(b: Members, l: number, r: number, lo: number, hi: number, d: number) {
    sheet(b, f, lo, hi, l, r, d);
    b.quad(f(l, hi, -.06), f(l, hi, d), f(r, hi, d), f(r, hi, -.06));
    b.quad(f(r, lo, -.06), f(r, lo, d), f(l, lo, d), f(l, lo, -.06));
  }
  function stack(l: number, r: number, d: number, index: number, balcony = false) {
    const u = salt + index * 5, v = 4 + Math.floor(salt / 7);
    const centre = (l + r) / 2;
    sheet(m.glass, f, first, roof, l, r, d, u, v, u + 1, v + floors);
    if (r - l > 1.84) {
      sheet(m.dark, f, first, roof, centre - .033, centre + .033, d + .131);
    }
    for (let k = 0; k < floors; k++) {
      const y = first + k * pitch;
      // Sparse illuminated flats use a fixed per-stack phase. The shared
      // apartment shader provides the other windows and their reflections.
      const seed = (u * 37 + k * 71 + k * k * 3 + index * k * 15) % 127;
      // The narrow end sashes have one uninterrupted blind. Larger
      // living-room openings can have just one side closed.
      const single = r - l < 1.4;
      if (seed < (single ? 26 : 19)) {
        const off = single ? 2 : (k + index) % 3;
        const a = off === 0 ? centre + .032 : l + .055;
        const b = off === 1 ? centre - .032 : r - .055;
        const lower = y + .809 + .063 * (seed % 6);
        const upper = y + 2.66 - .148 * (seed % 4);
        sheet(seed % 4 === 0 ? m.opal : m.amber, f, lower, upper, a, b, d + .026);
        sheet(m.guard, f, lower - .021, upper + .016, a - .019, b + .019, d + .116);
        if (seed % 3 === 1) {
          sheet(m.trim, f, upper, y + 2.73, a, b, d + .036);
        } else if (seed % 3 === 2) {
          sheet(m.dark, f, lower, lower + .263, a, a + (b - a) * .66, d + .048);
        }
      }
      if (!balcony) continue;
      const rail = 1.367;
      sheet(m.guard, f, y + .194, y + 1.077, l, r, rail - .027);
      for (const rise of [.26, .48, .714, .937]) {
        sheet(m.dark, f, y + rise, y + rise + .051, l, r, rail);
      }
      m.dark.strut(f(l, y + 1.126, rail), f(r, y + 1.126, rail), .081, 4, .058);
      sheet(m.dark, f, y + .182, y + 1.125, centre - .034, centre + .034, rail + .009);
      sheet(m.trim, f, y + 2.466, y + 2.76, l, r, d + .068);
    }
  }
  return { box, pier, band, stack, f };
}
type Elevation = ReturnType<typeof facade>;

// Two mirrored banks of paired open balconies. Narrow punched bays and
// taller glazed bays sit on either side of each pair, as at the entrance.
function southWall(e: Elevation, m: Palette, half: number) {
  const { box, pier, band, stack, f } = e;
  pier(m.wall, -.771, .771, 1.344);
  for (const s of both) {
    const pair = (a: number, b: number): [number, number] => s === 1 ? [a, b] : [-b, -a];
    const windows: [number, number, number, boolean?][] = [
      [.771, 3.417, .58], [3.913, 5.625, .741], [6.187, 7.353, .51],
      [7.897, 10.588, .871], [11.133, 12.729, .866],
      [13.267, 16.398, .151, true], [16.884, 20.015, .151, true],
      [20.552, 22.132, .866], [22.664, 25.748, .871],
    ];
    windows.forEach(([a, b, d, balcony], i) => {
      const [l, r] = pair(a, b);
      const next = windows[i + 1]?.[0] ?? half;
      const out = i === 8 ? 1.378 : i === 4 || i === 6 ? 1.436 : 1.225;
      pier(m.wall, ...pair(b, next), out);
      if (i === 2) {
        sheet(m.screen, f, first, roof, l, r, d);
        for (let j = 1; j < 4; j++) {
          const u = l + (r - l) * j / 4;
          sheet(m.dark, f, first, roof, u - .03, u + .03, d + .032);
        }
      } else stack(l, r, d, i + (s > 0 ? 12 : 0), balcony);
    });
    for (let k = 0; k < floors; k++) {
      const y = first + k * pitch;
      band(m.wall, ...pair(.001, 13.173), y - .198, y + .603, 1.148);
      band(m.trim, ...pair(13.171, 20.138), y - .202, y + .203, 1.389);
      band(m.wall, ...pair(20.132, half), y - .198, y + .603, 1.148);
      for (const [a, b] of [[.77, 3.417], [7.896, 10.588], [22.664, 25.748]]) {
        sheet(m.dark, f, y + .628, y + .964, ...pair(a, b), .958);
      }
    }
    // A projecting surround and an open slot below the taller twin hoods.
    const u = 16.641 * s;
    box(m.wall, [8.011, 1.405, 1.325], [u, roof + .37, .643]);
    for (const j of both) box(m.wall, [.582, 2.378, 1.426], [u + j * 3.683, roof + 1.999, .647]);
    box(m.wall, [8.102, .685, 1.573], [u, roof + 3.102, .698]);
    box(m.trim, [8.213, .143, 1.644], [u, roof + 3.458, .711]);
    sheet(m.screen, f, roof + 1.071, roof + 2.767, u - 3.439, u + 3.439, .402);
  }
  for (const k of [0, 6, 18, floors - 4]) {
    const y = first + k * pitch;
    box(m.wall, [half * 2 + .516, .244, 1.655], [0, y - .107, .669]);
    box(m.trim, [half * 2 + .564, .094, 1.722], [0, y + .037, .696]);
  }
  band(m.wall, -half, half, roof - .215, roof + .951, 1.175);
  band(m.trim, -half, half, roof + .897, roof + 1.057, 1.387);
}

function courtWall(e: Elevation, m: Palette, half: number) {
  const { pier, stack, box, band, f } = e;
  pier(m.wall, -.747, .747, 1.054);
  for (const s of both) {
    // Stair and lift enclosures project past the rear line. A darker
    // louvred strip closes the joint between the two access cores.
    const range = (a: number, b: number): [number, number] => s < 0 ? [-b, -a] : [a, b];
    const bays = [[.747, 3.457], [4.11, 6.881], [7.543, 9.874],
      [10.806, 12.377], [13.134, 14.764], [16.27, 18.92], [19.59, 22.388], [23.02, 25.92]];
    bays.forEach(([l, r], i) => {
      const core = i === 3 || i === 4;
      pier(core ? m.trim : m.wall, ...range(r, bays[i + 1]?.[0] ?? half), core ? 2.075 : 1.037);
      stack(...range(l, r), core ? 1.57 : .51, i + (s > 0 ? 18 : 0));
    });
    pier(m.trim, ...range(9.905, 10.783), 2.078, first, roof + 2.775);
    sheet(m.screen, f, first, roof, ...range(15.92, 16.25), 2.098);
    for (let k = 0; k < floors; k++) {
      const y = first + k * pitch;
      band(m.trim, ...range(10.654, 15.138), y - .23, y + .763, 1.937);
    }
    box(m.wall, [6.714, 2.249, 2.064], [s * 13.14, roof + 1.793, 1.017]);
  }
  for (let k = 0; k <= floors; k++) {
    const y = first + k * pitch;
    band(m.wall, -half, half, y - .26, y + .768, .903);
  }
}

function gable(e: Elevation, m: Palette, half: number) {
  const { box, stack, pier, f, band } = e;
  // From the opposite bank the view runs almost parallel to the long
  // elevation. The paired central windows, vent slots and shallow step
  // under the top four storeys carry the silhouette from that direction.
  for (const s of both) {
    const range = (a: number, b: number): [number, number] => s < 0 ? [-b, -a] : [a, b];
    pier(m.wall, ...range(4.294, half + 1.136), .998, first, shoulder);
    pier(m.trim, ...range(half + .766, half + .952), 1.15, first, shoulder);
    pier(m.wall, ...range(3.105, half + 1.133), .163, shoulder);
    pier(m.wall, ...range(2.691, 3.426), .796, first, shoulder);
    pier(m.wall, ...range(2.691, 3.237), .521, shoulder);
    sheet(m.screen, f, first, shoulder, ...range(3.426, 4.294), .431);
    stack(...range(1.829, 2.691), .239, s + 7);
    pier(m.wall, ...range(1.596, 1.829), .507);
    stack(...range(.244, 1.596), .205, s + 4);
  }
  pier(m.wall, -.244, .244, .567);
  for (let k = 0; k < floors; k++) {
    const y = first + k * pitch;
    const paired = k % 2 === 1;
    band(paired ? m.screen : m.wall, -2.912, 2.912, y - .225, y + .711, paired ? .327 : .482);
    band(m.dark, -2.747, 2.747, y + 2.534, y + 2.617, .375);
    for (const s of both) {
      const u = s * .92;
      sheet(m.trim, f, y + .716, y + .867, u - .676, u + .676, .314);
      sheet(m.dark, f, y + 1.216, y + 1.302, u - .676, u + .676, .353);
      const v = s * 3.86;
      if (k < floors - 4) sheet(m.wall, f, y - .352, y + .856, v - .441, v + .441, .655);
    }
  }
  for (const k of [0, 6, 18, floors - 4]) {
    const y = first + k * pitch;
    box(m.wall, [2 * half + 2.409, .302, 1.293], [0, y - .083, .584]);
    box(m.trim, [2 * half + 2.472, .102, 1.455], [0, y + .077, .593]);
  }
  box(m.wall, [2 * half + 2.422, .991, .785], [0, roof + .467, .301]);
  box(m.trim, [2 * half + 2.519, .133, .925], [0, roof + .971, .364]);
  box(m.dark, [5.875, .224, 1.351], [0, 3.799, -2.126]);
  for (const s of both) {
    box(m.opal, [1.128, .079, .185], [s * 1.676, 3.667, -1.736]);
    box(m.trim, [.905, 3.791, .813], [s * 2.645, 2.035, -2.235]);
  }
}

function fittings(site: Site, e: Elevation, m: Palette, half: number) {
  const { box, f } = e;
  // Open piloti over a continuous plinth. Recessed glazed access lobbies
  // align vertically with the two separate roof enclosures.
  box(m.wall, [half * 2 + .54, .419, 13.26], [0, first - .171, .023]);
  for (const s of both) {
    const x = s * 13.092;
    box(m.trim, [9.551, 3.879, 7.805], [x, 2.101, -.367]);
    box(m.dark, [7.543, 3.279, .146], [x, 1.829, 3.583]);
    box(m.wall, [7.932, .345, 3.126], [x, 3.792, 5.111]);
    for (const t of both) {
      box(m.amber, [2.442, 2.34, .153], [x + t * 2.29, 1.739, 3.683]);
      box(m.guard, [2.457, 2.46, .065], [x + t * 2.29, 1.758, 3.815]);
      box(m.dark, [.192, 3.469, .206], [x + t * 1.018, 1.938, 3.926]);
      box(m.opal, [1.541, .089, .236], [x + t * 1.825, 3.583, 5.368]);
      box(m.dark, [.064, .971, .107], [x + t * .095, 1.753, 3.907]);
    }
    box(m.guard, [1.896, 3.276, .088], [x, 1.846, 3.827]);
    box(m.wall, [7.861, .602, 4.891], [x, -.115, 7.781]);
    box(m.trim, [8.13, .51, .467], [x, -.18, 10.465]);
    for (const u of [1.306, 6.341, 19.385, 25.831]) for (const j of both) {
      box(m.wall, [.877, 3.998, .832], [u * s, 2.104, j * 4.788]);
      box(m.trim, [1.074, .61, 1.077], [u * s, .48, j * 4.788]);
    }
    // Each lift overrun has a separate rooftop screen. Clear gaps above
    // the plant and between the two cages remain visible from the river.
    const low = roof - .017, high = roof + 5.892;
    for (const j of both) {
      const xEnd = x + j * 6.877;
      const zEnd = -.368 + j * 4.031;
      for (let row = 0; row <= 5; row++) {
        const y = roof + 1.108 + row * .936;
        const thickness = row % 5 ? .131 : .211;
        m.screen.strut(f(xEnd, y, -4.399), f(xEnd, y, 3.663), .174, 4, thickness);
        m.screen.strut(f(x - 6.877, y, zEnd), f(x + 6.877, y, zEnd), .163, 4, thickness);
      }
      for (let i = 1; i < 8; i++) {
        const z = -4.399 + i * 8.062 / 8;
        m.screen.strut(f(xEnd, low, z), f(xEnd, high, z), .154);
      }
      for (let i = -6; i <= 6; i++) {
        const u = x + i * 6.877 / 6;
        m.screen.strut(f(u, low, zEnd), f(u, high, zEnd), i % 3 ? .141 : .234);
      }
    }
    box(m.trim, [11.749, 2.812, 6.255], [x, roof + 1.391, -.368]);
    box(m.wall, [12.052, .244, 6.51], [x, roof + 2.859, -.368]);
    box(m.screen, [7.168, 1.762, .132], [x, roof + 1.34, 2.783]);
    box(m.screen, [4.472, 1.534, .14], [x, roof + 1.37, -3.49]);
    for (let i = 0; i < 4; i++) {
      const u = s * (9.021 + 2.044 * i);
      box(m.dark, [1.831, .752, 1.024], [u, roof + .373, 4.029]);
      box(m.wall, [1.952, .117, 1.102], [u, roof + .785, 4.029]);
      box(m.trim, [.108, .273, 1.326], [u, roof + .172, 3.815]);
    }
    box(m.trim, [10.698, .732, 1.265], [s * 21.645, -.048, 7.539]);
    for (let i = 0; i < 12; i++) {
      const u = s * (16.93 + .867 * i), y = .705 + .08 * Math.sin(i * 13.841);
      const bush = new IcosahedronGeometry(.822, 0).scale(1, .767, .917).rotateY(i * 1.33);
      site.g.add(bush, m.leaf.material, f(u, y, 7.55));
    }
  }
}

export const bankX02: ShanghaiSite = {
  key: 'bankX02', ways: [way],
  build(lots, material) {
    const lot = lots.get('way/' + way)!;
    const site = block('Yaohua Binjiang II south centre', between(lot.points[0], lot.points[2], .5), lots, material);
    const { g, outline } = site, m = palette(site);
    const plan = outline(way);
    const [se, sw, nw, ne] = plan;
    const south = front(se, sw), north = front(nw, ne);
    const axis = localFace(0, 0, Math.atan2(se[1] - sw[1], se[0] - sw[0]));
    g.extrude({ points: plan }, -.431, .626, m.trim.material);
    g.extrude({ points: plan }, first - .118, roof - first + .148, m.dark.material);
    southWall(facade(site, south, m, 116), m, length(se, sw) / 2);
    courtWall(facade(site, north, m, 313), m, length(nw, ne) / 2);
    gable(facade(site, front(sw, nw), m, 482), m, length(sw, nw) / 2);
    gable(facade(site, front(ne, se), m, 537), m, length(ne, se) / 2);
    fittings(site, facade(site, axis, m, 0), m, length(se, sw) / 2);
    for (const b of Object.values(m)) b.flush();
    return site.group();
  },
};
