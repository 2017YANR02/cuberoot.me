import { between, block, length, localFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Crystal Mansion, the slab immediately west of Jianggao Road.
// https://www.openstreetmap.org/way/1332566572 (compound 511241801)
// https://sh.focus.cn/zixun/728bcbf3b7011048.html
// The B and D plans place entrances 2 and 3 here. The four flats share
// two cores, with living room loggias between the projecting bedroom bays.
// https://www.taiwu.com/xiaoqu/E00116405.html
// As-built court photos show a narrow dark strip in each pale end wall,
// ribbed champagne screens and a pair of recessed doors under the canopy.
// Esri World Imagery, 121.474595 E / 31.150058 N, shows two groups of
// plant with an access spine reaching in from the north edge of the roof.
// Floor heights, offsets, interior lighting and roof plant are estimates.
const way = 1332566572;
const grade = .21, first = grade + 3.8, pitch = 3, roof = first + 15 * pitch;
const signs = [-1, 1] as const;

function mansion(lots: Lot, material: MaterialFactory) {
  const [nw, sw, se, ne] = lots.get('way/' + way)!.points;
  const centre = between(between(nw, se, .5), between(sw, ne, .5), .5);
  const { g, finish, outline, group } = block('Crystal Mansion 2 and 3', centre, lots, material);
  const half = (length(sw, se) + length(nw, ne)) / 4;
  const depth = (length(nw, sw) + length(ne, se)) / 4;
  const axis = localFace(0, 0, Math.atan2(se[1] - sw[1], se[0] - sw[0]));
  const south: Face = (x, y, d = 0) => axis(x, y, depth + d);
  const north: Face = (x, y, d = 0) => axis(-x, y, -depth - d);
  const end = (s: number): Face => (x, y, d = 0) => axis(s * (half + d), y, -s * x);
  const m = {
    pearl: new Members(g, exteriorFinish(finish('limestone panels', 0xe2dfd5, .06, .56, .058), 'cladding')),
    slate: new Members(g, finish('slate sill channels', 0x555962, .26, .41, .037)),
    black: new Members(g, finish('graphite aluminium', 0x263038, .39, .35, .023)),
    sand: new Members(g, finish('champagne fins', 0xc5a98b, .32, .39, .06)),
    home: new Members(g, curtain(finish('blue grey apartment windows', 0x496675, .32, .19), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('glazed balustrades', 0x9fbfc7, .21, .13))),
    lamp: new Members(g, finish('warm room light', 0xffcf91, .05, .49, .54)),
    linen: new Members(g, finish('drawn linen curtains', 0xbdb6a6, .04, .76, .152)),
    hedge: new Members(g, finish('clipped privet', 0x48633b, .02, .81, .045)),
  };
  g.extrude({ points: outline(way) }, -.46, grade + .5, m.slate.material);
  return { axis, north, south, end, half, depth, m, group };
}
type Mansion = ReturnType<typeof mansion>;
type Paint = Mansion['m'];

// Some rooms have a physical window reveal, a partly drawn curtain and
// furniture in silhouette. The other windows share the apartment shader.
function room(m: Paint, f: Face, a: number, b: number, low: number, high: number,
  d: number, floor: number, column: number, leaves = 3) {
  const hash = (floor * 79 + column * 53 + floor * column * 17 + 19) % 101;
  const width = b - a;
  if (hash < 24) {
    const back = d - .62;
    reveal(m.slate, f, a, b, low, high, back, d);
    pane(hash < 16 ? m.lamp : m.linen, f, a, b, low, high, back);
    const fold = width * (.13 + .047 * (hash % 6));
    const edge = hash % 2 ? a : b - fold;
    pane(m.linen, f, edge, edge + fold, low, high, d - .17);
    for (let i = 1; i < 4; i++) {
      const pleat = edge + fold * i / 4;
      pane(m.sand, f, pleat - .017, pleat + .017, low, high, d - .14);
    }
    pane(m.slate, f, a + width * .24, b - width * .18, low, low + .24 + hash % 3 * .12, d - .36);
    pane(m.clear, f, a, b, low, high, d);
  } else {
    const u = 415 + column * 5, v = floor + 21;
    m.home.quad(f(b, low, d), f(b, high, d), f(a, high, d), f(a, low, d), u, v, u + leaves, v + 1);
  }
  for (let j = 1; j < leaves; j++) {
    const x = a + width * j / leaves;
    pane(m.black, f, x - .034, x + .034, low, high, d + .03);
  }
}

// One folded rib continues behind all the horizontal slab noses. Its
// shadow side and return remain visible obliquely from the entrance court.
function screen(m: Paint, f: Face, a: number, b: number, low: number, high: number, d: number) {
  const count = Math.round((b - a) / .115);
  pane(m.slate, f, a, b, low, high, d - .13);
  for (let i = 0; i < count; i++) {
    const x = a + (i + .5) * (b - a) / count;
    pane(m.sand, f, x - .024, x + .024, low, high, d);
    for (const s of signs) {
      const edge = x + s * .024;
      const a = s < 0 ? d - .13 : d, b = s < 0 ? d : d - .13;
      m.sand.quad(f(edge, low, a), f(edge, low, b), f(edge, high, b), f(edge, high, a));
    }
  }
}

function gardenFront({ south: f, half, m }: Mansion) {
  const flat = half / 2;
  for (let i = 0; i <= 4; i++)
    box(m.pearl, f, -half + i * flat, (first + roof) / 2, -.65, .31, roof - first, 1.57);
  for (let unit = 0; unit < 4; unit++) {
    // The D end flats have the wider main bedroom on the outside.
    const centre = (unit - 1.5) * flat;
    const x = centre + (unit < 2 ? 1 : -1) * (unit === 0 || unit === 3 ? .22 : .13);
    const left = x - 1.87, right = x + 1.87;
    for (const s of signs) {
      const post = x + s * 2.155;
      box(m.slate, f, post, (first + roof) / 2, -.79, .55, roof - first, 1.4);
      screen(m, f, post - .285, post + .285, first, roof, .064);
    }
    for (let row = 0; row < 15; row++) {
      const y = first + row * pitch;
      for (const s of signs) {
        const a = s < 0 ? centre - flat / 2 + .165 : right + .57;
        const b = s < 0 ? left - .57 : centre + flat / 2 - .165;
        const sill = y + .79, head = y + 2.72;
        pane(m.slate, f, a, b, y + .19, sill, .038);
        reveal(m.pearl, f, a, b, sill, head, -.161, .063);
        room(m, f, a, b, sill, head, -.161, row, unit * 3 + 1 + s);
        pane(m.black, f, a, b, sill - .061, sill, .078);
        pane(m.black, f, a, b, y + 2.08, y + 2.137, -.11);
      }
      const inner = -1.4;
      // The continuous slabs below already form the balcony floor and soffit.
      const low = y + .19, high = y + 2.72;
      m.pearl.quad(f(left, low, inner), f(left, high, inner), f(left, high, .095), f(left, low, .095));
      m.pearl.quad(f(right, low, .095), f(right, high, .095), f(right, high, inner), f(right, low, inner));
      room(m, f, left, right, low + .025, high - .025, inner, row, unit * 3 + 1, 4);
      pane(m.clear, f, left, right, y + .22, y + 1.33, -.012);
      m.black.strut(f(left, y + 1.33, 0), f(right, y + 1.33, 0), .065);
      for (const s of signs) {
        const post = x + s * .75;
        pane(m.black, f, post - .024, post + .024, y + .19, y + 1.33, .025);
      }
      if ((row * 7 + unit * 3) % 11 < 2) {
        const pot = x + (unit % 2 ? .95 : -.95);
        box(m.sand, f, pot, y + .34, -.49, .85, .3, .34);
        box(m.hedge, f, pot, y + .59, -.49, .91, .25, .39);
      }
    }
  }
  for (let i = 0; i <= 15; i++) {
    const y = first + i * pitch;
    box(m.pearl, f, 0, y - .045, -.75, half * 2, .47, 1.8);
    pane(m.slate, f, -half, half, y + .134, y + .19, .163);
  }
}

function courtFront({ north: f, half, m }: Mansion) {
  // The service grilles flank a narrow recessed stair slot on each core.
  const top = roof - .1, height = top - first;
  for (const s of signs) {
    const core = s * half / 2;
    for (const side of signs) {
      const fin = core + side * 3.63;
      screen(m, f, fin - 1.34, fin + 1.34, first, top, -.092);
      const post = core + side * 2.08;
      box(m.pearl, f, post, first + height / 2, -.53, .41, height, 1.3);
      const bedroom = core + side * 8.17;
      const a = bedroom - 2.23, b = bedroom + 2.23;
      for (const jamb of signs)
        box(m.slate, f, bedroom + jamb * 2.566, first + height / 2, -.612, .64, height, 1.05);
      for (let row = 0; row < 15; row++) {
        const y = first + row * pitch, id = (s + 1) * 3 + (side + 1);
        reveal(m.slate, f, a, b, y + .91, y + 2.54, -.34, -.082);
        room(m, f, a, b, y + .91, y + 2.54, -.34, row, 16 + id, 4);
        pane(m.slate, f, a, b, y + .21, y + .91, -.081);
        pane(m.slate, f, a, b, y + 2.54, y + 2.78, -.081);
        pane(m.black, f, a, b, y + .876, y + .931, -.043);
        const x = core + side * 1.07;
        reveal(m.slate, f, x - .61, x + .61, y + .75, y + 2.47, -.236, -.092);
        room(m, f, x - .61, x + .61, y + .75, y + 2.47, -.236, row, 30 + id, 2);
        pane(m.slate, f, x - .803, x + .803, y + .2, y + .75, -.09);
        pane(m.slate, f, x - .803, x + .803, y + 2.47, y + 2.78, -.09);
        pane(m.black, f, x - .61, x + .61, y + 1.34, y + 1.41, -.167);
      }
    }
    for (let row = 0; row < 15; row++) {
      const y = first + row * pitch;
      box(m.pearl, f, core, y - .02, -.46, half - .06, .47, 1.17);
    }
    box(m.slate, f, core, first + height / 2, -1.19, 3.8, height, .51);
    box(m.pearl, f, core, first + height / 2, -.26, .48, height, .68);
  }
  for (const x of [-half + .21, 0, half - .21])
    box(m.pearl, f, x, first + height / 2, -.69, .42, height, 1.61);
}

function ends({ end, depth, m }: Mansion) {
  for (const s of signs) {
    const f = end(s);
    for (const side of signs) {
      const start = side < 0 ? -depth : 1.76, stop = side < 0 ? -1.76 : depth;
      box(m.pearl, f, (start + stop) / 2, (grade + roof + 1) / 2, -.29,
        stop - start, roof + 1 - grade, .675);
      for (const t of [.33, .66]) {
        const x = start + (stop - start) * t;
        pane(m.linen, f, x - .025, x + .025, grade, roof + .97, .059);
      }
    }
    box(m.slate, f, 0, (grade + roof) / 2, -1.181, 3.52, roof - grade, .32);
    pane(m.slate, f, -1.76, 1.76, grade + .24, first + .88, -.303);
    for (let row = 0; row < 15; row++) {
      const y = first + pitch * row;
      for (const side of signs) {
        const x = side * .82;
        room(m, f, x - .48, x + .48, y + .88, y + 2.41, -.34, row, 46 + 2 * s + side, 2);
        pane(m.slate, f, x - .48, x + .48, y + 2.41, y + 3.88, -.302);
        pane(m.black, f, x - .48, x + .48, y + 1.35, y + 1.405, -.27);
      }
      box(m.black, f, 0, y + .63, -.245, 3.52, .092, .41);
    }
    for (const x of [-1.53, 0, 1.53])
      box(m.slate, f, x, (first + roof) / 2 + .44, -.434, x ? .46 : .68, roof - first - .88, .263);
  }
}

function court({ axis, half, depth, m, north: f, south }: Mansion) {
  const lobby = grade + .24;
  box(m.pearl, axis, 0, lobby - .12, 0, half * 2 - .24, .24, depth * 2);
  box(m.black, axis, 0, (first + lobby) / 2, 0, half * 2 - 1.04, first - lobby, depth * 2 - 3.58);
  box(m.slate, axis, 0, first - .17, 0, half * 2, .28, depth * 2);
  box(m.pearl, south, 0, (lobby + first) / 2, -.82, .69, first - lobby, 1.9);
  for (const s of signs) {
    const core = s * half / 2;
    for (const side of signs) {
      const x = core + side * 7.15;
      const post = core + side * 3.36;
      box(m.pearl, f, post, lobby + 1.62, -.79, .91, 3.24, 1.77);
      room(m, f, x - 3.24, x + 3.24, lobby + .19, first - .48, -.55, 18, 66 + 2 * s + side, 5);
      box(m.slate, f, x, lobby + .083, -.68, 6.64, .22, 1.5);
      box(m.slate, f, x, first - .38, -.72, 6.65, .21, 1.5);
      screen(m, f, x - .74, x + .74, lobby, first - .34, -.031);
      box(m.pearl, south, post, lobby + 1.62, -.85, .72, 3.24, 1.86);
      room(m, south, x - 3.4, x + 3.4, lobby, first - .32, -.41, 19, 61 + 2 * s + side, 5);
      // Paired recessed doors, each with a separate access reader.
      const door = core + side * 1.76;
      reveal(m.slate, f, door - 1.12, door + 1.12, lobby, lobby + 2.81, -1.57, .026);
      pane(m.lamp, f, door - 1.12, door + 1.12, lobby, lobby + 2.81, -1.56);
      pane(m.clear, f, door - 1.12, door + 1.12, lobby, lobby + 2.81, -.73);
      box(m.black, f, door, lobby + 1.4, -.692, .087, 2.8, .106);
      box(m.sand, f, door + side * .13, lobby + 1.16, -.593, .05, .74, .061);
      box(m.black, f, post, lobby + 1.49, .151, .195, .35, .126);
      box(m.lamp, f, post, lobby + 1.56, .221, .117, .085, .014);
      const pipe = core + side * 3.73;
      m.sand.chain([f(pipe, lobby + 2.84, .13), f(pipe, lobby + .64, .13),
        f(pipe + side * .57, lobby + .64, .13), f(pipe + side * .57, lobby, .13)], .094, 6);
      box(m.slate, f, x, grade + .12, .91, 5.72, .39, 1.21);
      box(m.hedge, f, x, grade + .45, .91, 5.78, .37, 1.18);
    }
    box(m.pearl, f, core, lobby + 1.54, -.79, 1.27, 3.08, 1.78);
    box(m.pearl, f, core, lobby + 2.965, -.75, 5.94, .31, 1.69);
    box(m.slate, f, core, lobby + 3.11, .74, 9.21, .19, 3.49);
    box(m.black, f, core, lobby + 3.216, .74, 9.49, .071, 3.68);
    box(m.lamp, f, core, lobby + 3.003, 1.92, 7.8, .038, .099);
    for (let i = -13; i <= 13; i++)
      box(m.black, f, core + i * .303, lobby + 2.99, .973, .051, .058, 1.76);
    for (let step = 0; step < 2; step++)
      box(m.pearl, f, core, grade + .12 * step + .04, .94 - step * .09, 7.75, .16, 2.91 - step * .51);
    room(m, south, core - 2.94, core + 2.94, lobby, first - .33, -.96, 19, 76 + s, 5);
  }
}

function rooftop({ axis, half, depth, m, north }: Mansion) {
  box(m.pearl, axis, 0, roof - .09, 0, half * 2, .25, depth * 2);
  box(m.linen, axis, 0, roof + .124, -2.72, half * 1.49, .21, 1.26);
  box(m.slate, axis, 0, roof + .15, -4.67, 1.86, .25, 4.98);
  for (let i = -12; i <= 12; i++) {
    box(m.slate, axis, 1.16 * i, roof + .085, 1.44, .16, .11, .74);
  }
  for (const s of signs) {
    box(m.sand, axis, 0, roof + .2, 1.44 + .18 * s, 27.97, .15, .16);
    box(m.pearl, axis, 0, roof + .49, s * (depth - .113), half * 2, .98, .226);
    box(m.slate, axis, 0, roof + 1, s * (depth - .113), half * 2 + .08, .074, .29);
    box(m.pearl, axis, s * (half - .18), roof + .49, 0, .36, .98, 3.52);
    const core = s * half / 2;
    box(m.slate, axis, core, roof + .25, .71, 2.63, .45, 1.68);
    box(m.pearl, axis, core, roof + .33, 3.34, 1.93, .63, 3.57);
    for (let i = -3; i <= 3; i++)
      box(m.slate, axis, core + i * .24, roof + .693, 3.34, .084, .121, 3.47);
    box(m.pearl, axis, core, roof + 1.1, -2.74, 5.88, 2.2, 5.76);
    box(m.slate, axis, core, roof + 2.25, -2.74, 6.13, .17, 6.02);
    box(m.black, north, core, roof + 1.24, 5.64 - depth, 3.72, 1.17, .061);
    for (let i = 0; i < 8; i++)
      box(m.sand, north, core, roof + .78 + .13 * i, 5.709 - depth, 3.69, .046, .11);
    for (const side of signs) {
      const x = core + side * 4.64;
      box(m.slate, axis, x, roof + .45, -.88, 1.89, .9, 3.04);
      for (const z of [-1.51, -.25]) {
        box(m.black, axis, x, roof + .923, z, 1.43, .065, 1.07);
        for (let i = -2; i <= 2; i++) box(m.linen, axis, x + .258 * i, roof + .985, z, .077, .073, 1.04);
      }
    }
  }
}

export const bankF08: ShanghaiSite = {
  key: 'bankF08',
  ways: [way],
  build(lots, material) {
    const site = mansion(lots, material);
    const { axis, half, depth, m } = site;
    box(m.black, axis, 0, (first + roof) / 2, 0, half * 2 - 2.32, roof - first, depth * 2 - 4.55);
    gardenFront(site);
    courtFront(site);
    ends(site);
    court(site);
    rooftop(site);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
