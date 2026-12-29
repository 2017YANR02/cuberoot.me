import { ShapeGeometry } from 'three';
import { block, front, length, panel, type Face } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Zhonghuang Plaza, Lane 218 Wuzhou Road. This is the stepped west wing
// inside the first-phase residential boundary, OSM way/1029955508.
// https://www.openstreetmap.org/way/612135831  height=87, building:levels=29
// https://kaigai.starts.co.jp/docs/8/build/Registered/31147_40913.jpg
// https://www.sinyi.com.cn/neighborhood/detail?id=543
// https://imgwcs2.soufunimg.com/viewimage/house/2019_07/27/a51e9850-22ab-4f35-a7ca-daa6f0fa8287/730x440.jpg
// The listings disagree about floor counts across the estate. Use the
// individual footprint tags. Window stacks, projections, the entrance,
// equipment and the height split below the roof are photo-based estimates.
const west = 612135831;
const lobby = 3.9, pitch = 2.9, top = 85.1;
const plinth = lobby + pitch * 2;

type Opening = 'balcony' | 'bow' | 'bedroom' | 'stair' | 'kitchen';
type Stack = [left: number, right: number, opening: Opening];

// Metres along the original survey edges. The sawtooth points south.
// Each of its three steps has its own projecting white window fronts.
// The west stair and the utility recesses face Wuzhou and Jintian roads.
const windows: Stack[][] = [
  [[1.11, 2.72, 'stair']],
  [[.93, 3.04, 'kitchen'], [4.72, 7.21, 'bedroom'], [8.78, 11.63, 'bedroom']],
  [[1.04, 3.87, 'bedroom'], [5.04, 6.37, 'stair']],
  [[1.71, 4.56, 'kitchen']],
  [[.93, 2.5, 'stair']],
  [[.91, 3.27, 'kitchen'], [4.87, 6.74, 'stair'], [7.51, 9.86, 'bedroom']],
  [[1.04, 3.63, 'bedroom'], [5.83, 7.46, 'kitchen']],
  [[.87, 3.82, 'bedroom'], [5.13, 7.73, 'kitchen'], [9.36, 11.32, 'stair'], [13.26, 16.67, 'bedroom']],
  [[.97, 2.56, 'stair'], [7.36, 10.63, 'bow']],
  [[.83, 4.18, 'bow'], [4.64, 9.09, 'balcony'], [9.62, 11.04, 'bedroom']],
  [[1.21, 4.08, 'bedroom'], [7.58, 9.1, 'stair'], [10.66, 13.74, 'bow']],
  [[.68, 5.05, 'balcony'], [5.59, 9.69, 'bow']],
  [[1.4, 3.9, 'kitchen'], [5.48, 8.51, 'bedroom']],
  [[.83, 4.18, 'bow'], [4.67, 9.51, 'balcony'], [10.31, 14.22, 'bow'], [14.79, 19.68, 'balcony']],
];

function colourSeed(floor: number, run: number, bay: number) {
  const t = Math.sin(floor * 13.47 + run * 65.61 + bay * 2.733) * 1537.931;
  return t - Math.floor(t);
}

// All offsets are measured from the mapped wall toward the outside.
function sheet(m: Members, f: Face, x: number, end: number, y: number, hi: number, d: number) {
  m.quad(f(x, y, d), f(end, y, d), f(end, hi, d), f(x, hi, d));
}

function pier(m: Members, f: Face, a: number, b: number, y: number, hi: number, depth: number) {
  m.quad(f(a, y, -.012), f(a, y, depth), f(a, hi, depth), f(a, hi, -.012));
  sheet(m, f, a, b, y, hi, depth);
  m.quad(f(b, y, depth), f(b, y, -.012), f(b, hi, -.012), f(b, hi, depth));
}

// The jambs close the ends of each downstand. Return the underside and
// exposed horizontal cap to the inner edge of the window.
function ledge(m: Members, f: Face, a: number, b: number, y: number, hi: number, depth: number) {
  sheet(m, f, a, b, y, hi, depth);
  m.quad(f(a, y, -.009), f(b, y, -.009), f(b, y, depth), f(a, y, depth));
  m.quad(f(a, hi, depth), f(b, hi, depth), f(b, hi, -.009), f(a, hi, -.009));
}

export const bankK03: ShanghaiSite = {
  key: 'bankK03',
  ways: [west],
  build(lots, material) {
    const { g, outline, finish, group } = block('Zhonghuang Plaza stepped west wing', [-921, -403], lots, material);
    const ring = outline(west);
    if (ring.length !== 15 || Math.abs(length(ring[14], ring[0]) - 11.91) > .025 ||
      Math.abs(length(ring[13], ring[14]) - 20.67) > .025 || lots.get('way/' + west)?.height !== 87)
      throw Error('Review the west wing survey and shared wall of Zhonghuang Plaza');
    const colour = (name: string, hex: number, metal: number, rough: number, light = 0) =>
      new Members(g, finish(name, hex, metal, rough, light));
    const m = {
      brick: colour('ochre end walls', 0xb7845d, .036, .81),
      sand: colour('apricot render', 0xd6a776, .044, .78),
      white: colour('pale bay fronts', 0xd8d4c6, .066, .59),
      base: colour('pink grey stone', 0x856f6b, .067, .71),
      metal: colour('painted aluminium', 0x48494c, .41, .417),
      shadow: colour('dark recesses', 0x364451, .37, .231, .025),
      sky: colour('blue grey glazing', 0x788b94, .37, .239, .086),
      amber: colour('occupied living rooms', 0xeac18a, .154, .336, 1.47),
      linen: colour('drawn curtains', 0xa88969, .115, .49, .563),
      cool: colour('cool interior lamps', 0xb2c9d2, .131, .337, .914),
    };
    // Edge 14 supplies the only party wall with 612134071. The other
    // elevations are open between piers so distant glass never competes
    // for depth with a second dark face a few centimetres behind it.
    const side = (i: number) => front(ring[(i + 1) % ring.length], ring[i]);
    const joint = length(ring[14], ring[0]) / 2;
    sheet(m.brick, side(14), -joint, joint, -.421, top, 0);
    g.add(new ShapeGeometry(shanghaiShape({ points: ring })).rotateX(-Math.PI / 2), m.base.material, [0, top, 0]);
    g.add(new ShapeGeometry(shanghaiShape({ points: ring.map(([x, z]) => [x, -z]) })).rotateX(Math.PI / 2),
      m.shadow.material, [0, -.421, 0]);

    function rooms(i: number, j: number, a: number, b: number, kind: Opening) {
      const f = side(i), width = b - a, middle = (a + b) / 2;
      const balcony = kind === 'balcony', bow = kind === 'bow';
      const stepped = balcony || bow, slim = kind === 'stair', utility = kind === 'kitchen';
      const depth = balcony ? 1.063 : bow ? .733 : slim ? .122 : .218;
      const recess = balcony ? .189 : bow ? .596 : .041;
      // Split the white window groups with narrow, unlit vertical joints.
      // The end cheeks are continuous from the base to the last sill.
      if (stepped) {
        for (const x of [a, b]) pier(m.white, f, x - .086, x + .086, lobby - .08, top + .047, depth + .009);
        for (const sign of [-1, 1]) {
          const x = middle + sign * width * .253;
          pier(m.metal, f, x - .032, x + .032, lobby - .019, top - .061, recess + .063);
        }
      }
      if (!slim) pier(m.metal, f, middle - .05, middle + .05, lobby - .018, top - .022, recess + .079);
      for (let floor = 2; floor <= 29; floor++) {
        const y = lobby + pitch * (floor - 2), h = y + pitch;
        const seed = colourSeed(floor, i, j);
        const light = slim ? ((floor + i) % 4 === 1 ? m.cool : m.shadow)
          : seed < .142 ? m.amber : seed < .246 ? m.linen : seed < .341 ? m.cool : seed < .612 ? m.sky : m.shadow;
        const sill = balcony ? .621 : bow ? .797 : slim ? 1.266 : .939;
        const frame = stepped ? m.white : floor <= 3 ? m.base : slim || utility ? m.brick : m.sand;
        const y0 = y - .244, y1 = y + sill;
        ledge(frame, f, a - .028, b + .028, y0, y1, depth);
        // Split closed blinds from the glass in plane, including partially
        // covered corner bays. Their silhouette remains stable across the river.
        if (stepped && (seed < .24 || seed > .81)) {
          const cut = h - .525 - seed * .793;
          const first = seed < .5, left = first ? a - .017 : middle, right = first ? middle : b + .017;
          sheet(light, f, first ? middle : a - .017, first ? b + .017 : middle, y1 - .039, h - .185, recess);
          sheet(light, f, left, right, y1 - .039, cut, recess);
          sheet(light === m.amber ? m.linen : m.sky, f, left, right, cut, h - .185, recess);
        } else sheet(light, f, a - .017, b + .017, y1 - .039, h - .185, recess);
        if (stepped) sheet(m.metal, f, a + .044, b - .044, h - .792, h - .702, recess + .051);
        if (balcony) {
          // Recessed glazing and the deep shadow below the sill separate
          // the open galleries from the shallower enclosed projections.
          sheet(m.shadow, f, a + .033, b - .033, y + .606, y + 1.054, depth - .116);
          sheet(m.white, f, a + .022, b - .022, y + 1.013, y + 1.129, depth - .048);
          for (const cut of [.333, .667]) {
            const x = a + width * cut;
            sheet(m.metal, f, x - .044, x + .044, y + .593, y + 1.085, depth - .08);
          }
        } else if (utility && floor % 3 !== 0) {
          const x = seed < .53 ? a + .097 : b - .965;
          // Seat the condenser cases in the spandrel with a raised grille.
          panel(g, f, [.86, .565, .318], [x + .43, y + .369, depth + .125], m.white.material);
          panel(g, f, [.481, .433, .044], [x + .324, y + .37, depth + .289], m.metal.material);
        }
      }
    }

    for (const [i, stacks] of windows.entries()) {
      const f = side(i), w = length(ring[i], ring[i + 1]), left = -w / 2, right = w / 2;
      // On the north face, keep the coping clear of the neighbour's
      // oblique wall even where the two outlines turn back on each other.
      const start = left + (i === 0 ? .308 : .027), end = right - (i === 13 ? .147 : .029);
      const base = (i === 9 || i === 11 || i === 13) ? m.sand : m.brick;
      sheet(m.brick, f, left, start, -.421, top, 0);
      sheet(m.brick, f, end, right, -.421, top, 0);
      // Hide the ground cut and give the public entrance a darker granite
      // backing. The base cornice aligns with the adjoining east tower.
      panel(g, f, [end - start, 4.234, .261], [(start + end) / 2, 1.706, .103], m.base.material);
      panel(g, f, [end - start - .028, .244, .433], [(start + end) / 2, 3.786, .19], m.white.material);
      let last = start;
      for (let j = 0; j <= stacks.length; j++) {
        const stop = j === stacks.length ? end : left + stacks[j][0];
        pier(m.base, f, last, stop, lobby - .077, plinth + .113, .304);
        const accent = i === 8 || i === 10 || i === 12 || (j === 0 && i <= 7);
        pier(accent ? m.brick : base, f, last, stop, plinth - .033, top + .01, .291);
        if (j === stacks.length) break;
        const [a, b, kind] = stacks[j];
        rooms(i, j, left + a, left + b, kind);
        if (i !== 11) {
          panel(g, f, [b - a, 2.014, .123], [left + (a + b) / 2, 2.027, .231],
            j % 2 === 0 ? m.sky.material : m.shadow.material);
          panel(g, f, [.096, 2.073, .091], [left + (a + b) / 2, 2.043, .31], m.metal.material);
        }
        last = left + b;
      }
      const capWidth = end - start - .052, u = (start + end) / 2;
      panel(g, f, [capWidth, .242, .431], [u, plinth + .054, .215], m.white.material);
      const overhang = i === 9 || i === 11 || i === 13 ? 1.164 : (i === 8 || i === 10 ? .839 : .397);
      panel(g, f, [capWidth, .574, overhang + .041], [u, top - .073, overhang / 2 - .013], m.white.material);
      panel(g, f, [capWidth - .029, .66, .284], [u, top + .452, .124], base.material);
      panel(g, f, [capWidth - .012, .103, .366], [u, top + .787, .164], m.white.material);
    }

    // The central re-entrant corner faces the inner court and keeps the
    // entry clear of the widened Wuzhou Road carriageway.
    const door = side(11);
    panel(g, door, [6.89, .511, 3.46], [0, -.168, 1.687], m.base.material);
    panel(g, door, [5.16, 3.11, .406], [0, 1.568, .346], m.metal.material);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.235;
      panel(g, door, [1.126, 2.838, .093], [x, 1.607, .542], i === 0 || i === 3 ? m.sky.material : m.linen.material);
    }
    panel(g, door, [6.782, .295, 2.93], [0, 3.225, 1.412], m.white.material);
    panel(g, door, [6.764, .081, 2.927], [0, 3.085, 1.399], m.metal.material);
    for (const s of [-1, 1]) {
      panel(g, door, [.556, 3.14, .604], [s * 3.01, 1.611, 2.473], m.base.material);
      panel(g, door, [.139, 3.107, .107], [s * 3.01, 1.619, 2.805], m.white.material);
      panel(g, door, [.067, .714, .167], [s * .147, 1.174, .63], m.white.material);
    }

    // Three separate roof runs fit the staggered plan. Services stay
    // below the 87 m OSM roof datum and clear of the party wall.
    for (const [x, z, w, d, y] of [[-14.07, -14.54, 9.78, 5.22, 86.42], [-4, -.88, 8.78, 6.2, 87],
      [8.11, 13.08, 9.77, 5.92, 86.77]]) {
      g.box([w, y - top - .068, d], [x, (y + top) / 2 - .051, z], m.base.material);
      g.box([w + .358, .124, d + .328], [x, y - .062, z], m.white.material);
      for (const s of [-1, 1]) {
        g.box([w - 1.65, .68, .094], [x, y - .648, z + s * d / 2], m.metal.material);
        for (let k = 0; k < 3; k++) g.box([w - 1.717, .061, .121], [x, y - .863 + .221 * k, z + s * (d / 2 + .065)], m.white.material);
      }
    }
    for (const part of Object.values(m)) part.flush();
    return group();
  },
};
