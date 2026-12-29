import { between, block, length, localFace, panel, planPoint, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// NE slab of the six towers south of Yaoyuan Rd, Yaohua Riverside Phase II.
// https://www.openstreetmap.org/way/862247009
// https://www.pudong.gov.cn/zwgk/qt-qzf/2024/135/326873/5d8e9f02e18044d7a29228ae8aeae118.pdf
// Contractor records six blocks ranging from 27 to 31 floors.
// https://www.quntan.cn/content-51-194-1.html
// CSCEC river elevation, first photograph (2000 px, x 200–294): four
// recessed attic floors under an open metal cage. The rows below repeat
// at 10.6 px intervals. The hidden base gives about 31 storeys in total.
// https://www.shzjy.com/Project/Info/10198
// Cross-check from the southwest, at x 836–908 in a 1,179 px image:
// https://pdskds021.51cbd.com/static/picture/11.jpg
// The design called for an open ground floor with community rooms.
// https://news.sina.com.cn/o/2012-09-25/125925248862.shtml
// Stone facing, projecting two-storey reveals and small recessed loggias:
// https://www.jiemian.com/article/6915326.html
const way = 862247009;
const base = .21, lobby = base + 3.94, pitch = 2.97;
const step = lobby + 26 * pitch, roof = step + 4 * pitch, rim = roof + 1.29;

function building(lots: Lot, material: MaterialFactory) {
  const { g, outline, finish, group } = block('Yaohua Riverside II northeast', [-2524.57, 8938.05], lots, material);
  const [sw, nw, ne, se] = outline(way);
  const [x, z] = between(between(sw, ne, .5), between(se, nw, .5), .5);
  const bearing = Math.atan2(se[1] + ne[1] - sw[1] - nw[1], se[0] + ne[0] - sw[0] - nw[0]);
  const w = (length(sw, se) + length(nw, ne)) / 4;
  const d = (length(sw, nw) + length(se, ne)) / 4;
  const axis = localFace(x, z, bearing);
  const south = localFace(...planPoint(axis, 0, d), bearing);
  const north = localFace(...planPoint(axis, 0, -d), bearing + Math.PI);
  const west = localFace(...planPoint(axis, -w, 0), bearing + Math.PI / 2);
  const east = localFace(...planPoint(axis, w, 0), bearing - Math.PI / 2);
  const m = {
    stone: new Members(g, exteriorFinish(finish('buff ashlar', 0xd8cabb, .05, .65, .087), 'ashlar')),
    edge: new Members(g, finish('pale window edging', 0xe6dacb, .12, .54, .106)),
    bronze: new Members(g, finish('oxidised bronze', 0x4f4946, .43, .37, .033)),
    vent: new Members(g, exteriorFinish(finish('perforated screen', 0x96877a, .49, .46, .047), 'louvre')),
    glass: new Members(g, curtain(finish('recessed glazing', 0x47535e, .28, .216, .013), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('clear glass', 0x83909b, .25, .15, .007))),
    warm: new Members(g, finish('warm reading light', 0xffcf8c, .05, .46, .857)),
    cool: new Members(g, finish('neutral light', 0xf1ebdc, .06, .46, .683)),
    blind: new Members(g, finish('linen shade', 0xab9785, .06, .86, .098)),
  };
  const box = (b: Members, f: Face, u: number, y: number, out: number, width: number, h: number, depth: number) =>
    panel(g, f, [width, h, depth], [u, y, out], b.material);
  function complete() {
    for (const member of Object.values(m)) member.flush();
    return group();
  }
  return { m, w, d, axis, south, north, east, west, box, complete };
}
type Tower = ReturnType<typeof building>;

// One glazed opening. Occupied rooms share a warm or neutral source, with
// separate curtains and a dark sill in front of a recessed illuminated wall.
function room(k: Tower, f: Face, a: number, b: number, lo: number, hi: number,
  out: number, col: number, row: number, split: boolean) {
  const { m } = k;
  const spread = Math.sin(col * 47.936 + row * 113.479 + 6.24) * 65771.391;
  const seed = Math.floor((spread - Math.floor(spread)) * 199);
  const u = 741 + 3 * col, v = row + 58, span = b - a;
  if (seed < 47) {
    const rear = out - .37, light = seed % 4 ? m.warm : m.cool;
    const x = a + span * (.12 + .09 * (seed % 4));
    sheet(m.clear, f, lo, hi, a, b, out);
    sheet(m.blind, f, lo, hi, a, b, rear);
    sheet(light, f, lo + .17, hi - .16, seed % 2 ? x : a + .05, seed % 2 ? b - .05 : b + a - x, rear + .048);
    if (seed % 3) sheet(m.blind, f, hi - .54, hi, a, b, out - .092);
    for (const edge of [a, b]) {
      const start = edge === a ? rear : out, end = edge === a ? out : rear;
      const jamb = edge === b && seed % 4 ? light : m.bronze;
      jamb.quad(f(edge, lo, start), f(edge, hi, start), f(edge, hi, end), f(edge, lo, end));
    }
  } else {
    sheet(m.glass, f, lo, hi, a, b, out, u, v, u + (split ? 2 : 1), v + 1);
    if (seed % 13 === 0) sheet(m.blind, f, lo + .05, hi, a, a + span * .39, out + .035);
  }
  if (split) {
    const line = a + span * (col % 3 ? .53 : .37);
    sheet(m.bronze, f, lo, hi, line - .041, line + .041, out + .058);
  }
}

// Outside of a spandrel between two walls. Its ends terminate inside
// the stone piers and its rear is inside the opaque floor assembly.
function spandrel(m: Members, f: Face, half: number, y: number, h: number, out: number, back: number) {
  sheet(m, f, y, y + h, -half, half, out);
  m.quad(f(-half, y + h, out), f(half, y + h, out), f(half, y + h, back), f(-half, y + h, back));
  m.quad(f(-half, y, back), f(half, y, back), f(half, y, out), f(-half, y, out));
}

// Each half of the long elevation has its own end loggia and five
// apartment bays. The middle pair of narrow windows forms a recessed seam.
function courtWall(k: Tower, attic: boolean) {
  const { m, south: f, w, box } = k;
  const low = attic ? step : lobby, high = attic ? roof : step;
  const half = w - (attic ? 1.18 : 0), setback = attic ? -.84 : 0;
  const stations = [0, 2.11, 5.21, 8.45, 11.87, 15.28, 18.32, half];
  const piers = [.29, .72, .41, .52, .47, .43, .68, 1.09];
  const count = attic ? 4 : 26;
  for (let i = 0; i < stations.length; i++) {
    const width = i === 7 && attic ? .74 : piers[i];
    for (const sign of i ? [-1, 1] : [1]) {
      const u = sign * (stations[i] - (i === 7 ? width / 2 : 0));
      const front = setback + (i === 1 || i === 6 ? .16 : .014);
      box(m.stone, f, u, (low + high) / 2, front - .74, width, high - low, 1.48);
      if (i === 1 || i === 6) box(m.edge, f, u + sign * .238, (low + high) / 2, front + .033, .102, high - low, .07);
    }
  }
  for (let j = 0; j < count; j++) {
    const y = low + j * pitch;
    const pale = !attic && !(j % 2);
    const h = pale ? .79 : .48;
    spandrel(pale ? m.stone : m.bronze, f, half - .45, y, h, setback - (pale ? .057 : .122), setback - 1.509);
    // Pale projecting drip edge below each pair, interrupted at the
    // central stair and by the full-height returns at either corner.
    if (pale) {
      for (const s of [-1, 1]) {
        const e = f(2.417 * s, y + h - .071, -.031);
        const t = f(18.04 * s, y + h - .071, -.031);
        m.edge.strut(e, t, .134, 4, .121);
      }
    }
    for (let i = 0; i < 7; i++) {
      const a = stations[i] + piers[i] / 2;
      const b = stations[i + 1] - (i === 6 ? (attic ? .74 : 1.09) : piers[i + 1] / 2);
      const balcony = !attic && (i === 2 || i === 5);
      const plane = setback - (balcony ? 1.21 : i === 0 ? .601 : i === 3 ? .179 : .274);
      for (const s of [-1, 1]) {
        const l = s < 0 ? -b : a, r = s < 0 ? -a : b;
        room(k, f, l, r, y + h, y + pitch, plane, 17 + s * (i + 1), j + (attic ? 26 : 0), i > 0 && i < 6);
        if (balcony) {
          sheet(m.clear, f, y + h, y + 1.42, l, r, -.135);
          sheet(m.bronze, f, y + 1.404, y + 1.489, l, r, -.105);
          sheet(m.bronze, f, y + h, y + 1.416, s * (a + .71) - .036, s * (a + .71) + .036, -.11);
        }
      }
    }
  }
}

// The west and east walls have paired, nearly full-height stone recesses
// with a narrow window on either side. A projecting cap marks the shoulder.
function ends(k: Tower, f: Face, attic: boolean) {
  const { m, d, box } = k;
  const low = attic ? step : lobby, high = attic ? roof : step;
  const span = d - (attic ? .85 : 0), out = attic ? -1.18 : 0;
  const floorCount = attic ? 4 : 26;
  box(m.stone, f, 0, (low + high) / 2, out - .646, .76, high - low, 1.31);
  for (const s of [-1, 1]) {
    for (const [x, width] of [[3.29, .88], [span - .744, 1.488]]) {
      box(m.stone, f, s * x, (low + high) / 2, out - .646, width, high - low, 1.31);
    }
    box(m.edge, f, s * 2.896, (low + high) / 2, out + .08, .147, high - low, .206);
    if (attic) {
      box(m.stone, f, s * 4.2, (low + high) / 2, out - .61, .937, high - low, 1.253);
    } else {
      box(m.vent, f, s * 3.97, (low + high) / 2, out - .214, .512, high - low, .128);
      box(m.edge, f, s * 4.216, (low + high) / 2, out - .09, .114, high - low, .234);
    }
    // A slender bronze jamb continues across both windows of each pair.
    box(m.bronze, f, s * .405, (low + high) / 2, out - .197, .09, high - low, .174);
  }
  const id = f === k.west ? 42 : 50;
  for (let j = 0; j < floorCount; j++) {
    const y = low + j * pitch, paired = j % 2 === 0;
    const h = paired ? .727 : .42;
    spandrel(paired ? m.edge : m.bronze, f, span - .5, y, h, out - (paired ? .035 : .278), out - .978);
    for (const s of [-1, 1]) {
      const l = s === 1 ? .38 : -2.85, r = s === 1 ? 2.85 : -.38;
      const row = j + (attic ? 26 : 0);
      room(k, f, l, r, y + h, y + pitch, out - .402, id + s, row, true);
      if (f === k.west) {
        sheet(m.bronze, f, y + 1.127, y + 1.218, l, r, out - .298);
        if (paired) {
          m.edge.strut(f(l, y + h, out - .11), f(r, y + h, out - .11), .137, 4, .108);
        }
      }
      if (!attic) {
        room(k, f, s < 0 ? 1.488 - span : 4.2, s < 0 ? -4.2 : span - 1.488,
          y + h, y + pitch, out - .357, id + s * 2, row, false);
      }
    }
  }
}

// Two north-facing stair and lift cores break the long run of kitchen
// windows. Louvres in the recesses conceal the individual split AC units.
function streetWall(k: Tower, attic: boolean) {
  const { m, north: f, w, box } = k;
  const low = attic ? step : lobby, high = attic ? roof : step;
  const half = w - (attic ? 1.18 : 0), out = attic ? -.86 : 0;
  const stations = [0, 3.42, 6.83, 11.34, 14.62, 17.38, half];
  const h = high - low;
  box(m.stone, f, 0, low + h / 2, out - .736, .8, h, 1.52);
  for (const s of [-1, 1]) {
    for (let i = 1; i < stations.length; i++) {
      const end = i === 6;
      box(m.stone, f, s * (stations[i] - (end ? .59 : 0)), low + h / 2,
        out - (i === 2 || i === 3 ? .59 : .73), end ? 1.18 : .66, h, 1.44);
    }
    box(m.vent, f, s * 7.679, low + h / 2, out - .35, 1.079, h, .21);
    box(m.edge, f, s * 8.274, low + h / 2, out - .214, .14, h, .65);
  }
  for (let i = 0; i < (attic ? 4 : 26); i++) {
    const y = low + i * pitch, row = i + (attic ? 26 : 0);
    const offset = !attic && i % 2 === 0 ? -.116 : -.352;
    spandrel(i % 2 ? m.bronze : m.stone, f, half - .5, y, 1.02, out + offset, out - 1.35);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const a = stations[j] + (j === 0 ? .4 : j === 2 ? 1.485 : .33);
        const b = stations[j + 1] - (j === 5 ? 1.18 : .33);
        const l = s < 0 ? -b : a, r = s < 0 ? -a : b;
        const depth = out - (j === 2 ? .967 : j === 4 ? .85 : .555);
        if (j === 2) {
          const landing = Math.sin(row * 5.367 + s * 9.3) > .63 ? m.cool : m.glass;
          sheet(landing, f, y + 1.02, y + pitch, l, r, depth, 884 + s, 70 + row, 885 + s, 71 + row);
          sheet(m.bronze, f, y + 2.21, y + 2.311, l, r, depth + .064);
        } else {
          room(k, f, l, r, y + 1.02, y + pitch, depth, 65 + (j + 1) * s, row, j === 1 || j === 5);
        }
      }
    }
  }
}

function plinth(k: Tower) {
  const { m, axis, w, d, box } = k;
  // Extend the footing under the grade changes along the riverside.
  box(m.stone, axis, 0, base - .358, 0, w * 2 + .785, 1.244, d * 2 + .785);
  // The two glazed lift halls leave a passage between them and sheltered
  // open corners. An inner screen fronts the shared room at each end.
  for (const s of [-1, 1]) {
    box(m.bronze, axis, 9.08 * s, base + 1.88, -.43, 7.04, 3.3, 5.62);
    box(m.vent, axis, 9.08 * s, base + 1.8, 2.438, 5.46, 2.71, .132);
    box(m.warm, axis, 9.08 * s, lobby - .495, 2.694, 4.118, .134, .114);
    for (const z of [-2.41, 2.58]) {
      box(m.stone, axis, s * 3.37, base + 1.993, z, .744, 3.472, .736);
      box(m.warm, axis, s * 2.39, lobby - .46, z, .986, .088, .151);
    }
  }
  box(m.bronze, axis, 0, lobby - .209, 0, w * 2 + .116, .418, d * 2 + .116);
  for (const f of [k.west, k.east, k.north, k.south]) {
    const side = f === k.west || f === k.east, street = f === k.north;
    const n = side ? 4 : 12, stepWidth = 2 * (side ? d : w) / n;
    const half = stepWidth * n / 2;
    for (let i = 0; i <= n; i++) {
      const x = -half + i * stepWidth;
      box(m.stone, f, x, base + 1.98, -.95, .71, 3.51, 1.972);
      if (i === n) continue;
      if (!side && (i <= 1 || i >= n - 2 || i === 5 || i === 6)) continue;
      if (side && (i === 0 || i === n - 1)) continue;
      const door = street && (i === 3 || i === 8);
      const l = x + .355, r = x + stepWidth - .355;
      box(m.bronze, f, x + stepWidth / 2, base + 1.909, -.97, .102, 3.264, .17);
      if (door) {
        const u = x + stepWidth / 2;
        box(m.stone, f, u, base + 3.17, .17, 3.68, .331, 3.46);
        box(m.bronze, f, u, base + 3.054, 1.88, 3.815, .18, .196);
        box(m.warm, f, u, base + 2.98, .89, 2.791, .055, .11);
        box(m.stone, f, u, base - .387, .998, 3.661, 1.146, 1.47);
        box(m.edge, f, u, base + .186, 1.548, 3.701, .053, .397);
        sheet(m.clear, f, base + .263, lobby - .396, l, r, -.979);
        sheet(m.warm, f, base + .263, lobby - .396, l, r, -2.224);
        box(m.blind, f, u - .81, base + 1.75, -1.955, .793, 3.02, .211);
        box(m.bronze, f, u, base + 2.68, -.879, r - l, .113, .137);
        for (const sign of [-1, 1]) box(m.edge, f, u + sign * .185, base + 1.511, -.875, .042, .63, .089);
      } else {
        room(k, f, l, r, base + .269, lobby - .408, -1.042, 84 + i, side ? 7 : street ? 9 : 12, false);
        if (i % 3 === 2) box(m.vent, f, l + .44, base + 1.949, -.408, .861, 3.24, .13);
      }
    }
  }
}

// The rooftop fretwork reads as an open screen in silhouette. Set the
// mechanical volumes back from both long sides so sky remains visible.
function crown(k: Tower) {
  const { m, axis, w, d, box } = k;
  box(m.stone, axis, 0, step + .119, 0, 2 * w + .359, .238, 2 * d + .36);
  box(m.bronze, axis, 0, step + .264, 0, 2 * w + .418, .069, 2 * d + .419);
  box(m.stone, axis, 0, rim - .645, 0, w * 2 - 2.18, 1.29, d * 2 - 1.54);
  box(m.bronze, axis, 0, rim + .045, 0, w * 2 - 2.04, .09, d * 2 - 1.41);
  for (const s of [-1, 1]) {
    const x = 9.16 * s;
    box(m.vent, axis, x, rim + 1.784, -.72, 6.34, 3.568, 4.63);
    box(m.edge, axis, x, rim + 3.61, -.72, 6.46, .123, 4.78);
    box(m.bronze, axis, x, rim + 1.114, 1.611, 1.24, 2.228, .133);
    for (let j = 0; j < 3; j++) {
      box(m.vent, axis, (1.56 + j * 1.24) * s, rim + .78, 1.39, 1.087, 1.56, 1.84);
    }
  }
  const a = w - 2.83, b = d - 2.13, top = rim + 5.34;
  for (const x of [-17.1, -13.34, -5.28, 0, 5.28, 13.34, 17.1]) {
    m.bronze.strut(axis(x, top - .113, -b), axis(x, top - .113, b), .134, 4, .158);
  }
  for (const f of [k.east, k.west, k.south, k.north]) {
    const side = f === k.west || f === k.east;
    const length = side ? b : a, n = side ? 6 : 26;
    const out = side ? -2.83 : -2.13;
    for (let j = 0; j <= n; j++) {
      if (side && (j === 0 || j === n)) continue;
      const u = length * (2 * j / n - 1);
      m.vent.strut(f(u, rim, out), f(u, top, out), j % 3 === 0 ? .21 : .119, 4, .18);
    }
    for (const y of [rim + 1.72, rim + 3.53, top]) {
      box(m.vent, f, 0, y, out, length * 2 + .119, .187, .199);
    }
    // Inner fins sit halfway between the load-bearing posts. The slots
    // stay open when the model is exported without a transparency shader.
    for (let j = 0; j < n; j++) {
      const u = length * ((2 * j + 1) / n - 1);
      m.vent.strut(f(u, rim, out - .177), f(u, top, out - .177), .087, 4, .177);
    }
  }
}

export const bankX06: ShanghaiSite = {
  key: 'bankX06',
  ways: [way],
  build(lots, material) {
    const k = building(lots, material);
    plinth(k);
    for (const attic of [false, true]) {
      courtWall(k, attic);
      ends(k, k.west, attic);
      ends(k, k.east, attic);
      streetWall(k, attic);
    }
    crown(k);
    return k.complete();
  },
};
