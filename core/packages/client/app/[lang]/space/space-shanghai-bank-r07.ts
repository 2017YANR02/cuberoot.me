import { between, block, counterclockwise, length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { pane, panel } from './space-shanghai-bund-marina-twins-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jingbin, plot 10-2, southeast corner at Deheng and Jiming roads.
// The estate plan labels this block 6#, 24F. Its OSM height is a fallback.
// https://www.openstreetmap.org/way/1269024701
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// The architect's south elevation shows 21 rows inside the white frame,
// two recessed strips below and a tall entrance floor at the street.
// https://www.shzjy.com/Project/Info/10198
// https://www.shzjy.com/UploadFiles/2024-09-09/uh9wakupprfpfrgg.jpg
// https://www.shzjy.com/UploadFiles/2024-09-09/arkrngyb5xgsuzpy.jpg
const way = 1269024701;
const grade = .18, upper = grade + 4.45, pitch = 2.96;
const residences = 24 - 1, transfer = 2;
const framed = upper + transfer * pitch, roof = upper + residences * pitch;
const half = 18.85, end = 6.45;

function palette({ g, finish }: ReturnType<typeof block>) {
  return {
    shell: new Members(g, exteriorFinish(finish('Pale precast bands', 0xe6e5df, .1, .54, .091), 'cladding')),
    glazing: new Members(g, curtain(finish('Apartment windows', 0x536675, .26, .2, .001), 'apartment')),
    iron: new Members(g, finish('Bronze frames', 0x403e3d, .43, .39, .083)),
    soot: new Members(g, finish('Shadow lines', 0x202b37, .21, .56, .036)),
    louvre: new Members(g, exteriorFinish(finish('Ventilation blades', 0x373c41, .38, .52, .067), 'louvre')),
    glass: new Members(g, architecturalGlass(finish('Glass balustrades', 0x82a4b6, .17, .18, .001))),
    fabric: new Members(g, finish('Sand curtains', 0xb1a392, .031, .79, .17)),
    warm: new Members(g, finish('Amber rooms', 0xdbad7c, .078, .41, .79)),
    cool: new Members(g, finish('Cool rooms', 0xa6b6c2, .079, .39, .49)),
    hedge: new Members(g, bedding(finish('Privet', 0x516933, .018, .86, .046))),
  };
}
type Finishes = ReturnType<typeof palette>;

// Each room shares one light and one blind position. Separate offsets on
// the four elevations keep the apartment shader's five-pane suites in phase.
function room(m: Finishes, f: Face, l: number, r: number, level: number, out: number, suite: number) {
  const y = upper + level * pitch;
  const sample = Math.abs(Math.sin(suite * 31.13 + level * 17.89) * 15439.17);
  pane(m.glazing, f, l, r, y, y + pitch, out, 5, 1, 5 * suite, level + 81);
  const w = r - l;
  if (sample % 1 < .246) {
    const light = sample % 7 < 2.12 ? m.cool : m.warm;
    const x = l + .14 * w + .32 * w * (sample * 7 % 1);
    pane(light, f, x, x + .29 * w, y + .8, y + 2.63, out + .075);
    pane(m.soot, f, x + .122 * w, x + .122 * w + .086, y + .79, y + 2.65, out + .09);
    pane(light, f, l + .08 * w, r - .097 * w, y + 2.57, y + 2.69, out + .126);
    pane(m.glass, f, x - .06, x + .29 * w + .06, y + .73, y + 2.68, out + .178);
    if (sample % 11 < 6) {
      pane(m.iron, f, x + .046, x + .29 * w - .047, y + .845, y + 1.044, out + .153);
    }
  } else if (sample % 5 > 3.4) {
    const width = w * (.13 + .39 * ((sample * 11) % 1));
    pane(m.fabric, f, r - width, r - .011, y + .6, y + 2.72, out + .067);
  }
}

function balcony(m: Finishes, f: Face, l: number, r: number, bottom: number, tip: number, back: number) {
  const top = bottom + .995;
  pane(m.glass, f, l, r, bottom, top, tip);
  for (const x of [l, r]) {
    m.glass.quad(f(x, bottom, back), f(x, top, back), f(x, top, tip), f(x, bottom, tip));
    pane(m.iron, f, x - .04, x + .04, bottom, top, tip + .014);
    m.iron.strut(f(x, top, back), f(x, top, tip), .067);
  }
  m.iron.strut(f(l, top, tip), f(r, top, tip), .067);
  pane(m.iron, f, (l + r) / 2 - .029, (l + r) / 2 + .029, bottom, top, tip + .014);
}

// Deheng Road. Raised sill panels alternate with deep service bays.
// The white rectangle stops short of the brown east stack and its return.
function southFront(m: Finishes, f: Face) {
  const left = -17.63, right = 12.91, width = (right - left) / 6;
  const centre = (framed + roof) / 2;
  for (const x of [left - .61, right + .61]) {
    panel(m.shell, f, [x, centre, -.721], [1.22, roof - framed + .056, 1.75]);
  }
  panel(m.shell, f, [(left + right) / 2, roof + .272, -.712], [right - left + 2.44, 1.321, 1.787]);
  panel(m.iron, f, [16.48, roof + .065, -.875], [4.73, .707, 1.506]);
  for (let k = 0; k < 6; k++) {
    const x = left + (k + .5) * width;
    if (k % 2) {
      panel(m.louvre, f, [x, (upper + roof) / 2, -.972], [1.067, roof - upper, .637]);
      for (const side of [-1, 1]) {
        panel(m.iron, f, [x + side * .623, (upper + roof) / 2, -.976], [.186, roof - upper, .864]);
      }
    } else {
      panel(m.iron, f, [x, (upper + roof) / 2, -1.26], [.113, roof - upper, .21]);
    }
    if (k) panel(m.soot, f, [x - width / 2, (upper + roof) / 2, -.987], [.167, roof - upper, .958]);
  }
  for (const x of [-18.766, 14.094, 17.118, 18.759]) {
    panel(m.iron, f, [x, (upper + roof) / 2, -.875], [.176, roof - upper, 1.428]);
  }
  // The two unframed residential floors have a dark fascia, including
  // the small space directly below each of the tall white jambs.
  for (const x of [left - .61, right + .61]) {
    panel(m.soot, f, [x, upper + pitch, -.966], [1.219, pitch * 2, 1.128]);
  }
  for (let row = 0; row < residences; row++) {
    const y = upper + pitch * row;
    const face = row < transfer ? m.iron : m.shell;
    panel(face, f, [(left + right) / 2, y + .219, -.749], [right - left, .676, 1.764]);
    for (let k = 0; k < 6; k++) {
      const l = left + k * width, r = l + width, x = (l + r) / 2;
      room(m, f, l, r, row, -1.314, 118 + k);
      const wide = !(k % 2);
      const raised = row < transfer || (wide && (row < 10 || k !== 0)) || (row < 10 && k === 5);
      if (raised) panel(face, f, [x, y + .71, -.633], [width - .018, .356, 1.587]);
      if (wide) {
        balcony(m, f, l + .46, r - .29, y + (raised ? .858 : .542), -.129, -1.322);
        pane(m.iron, f, l + .015, r - .015, y + 2.379, y + 2.488, -1.186);
        for (const u of [x - 1.138, x + 1.138]) {
          pane(m.soot, f, u - .043, u + .043, y + .548, y + 2.86, -1.091);
        }
      } else {
        // Dark louvres separate pairs of narrower casements.
        for (let j = 0; j < 6; j++) {
          const h = y + 1.06 + .315 * j;
          m.iron.quad(f(x - .541, h, -.532), f(x + .541, h, -.532),
            f(x + .541, h + .108, -.673), f(x - .541, h + .108, -.673));
        }
        for (const side of [-1, 1]) {
          const u = x + side * 1.548;
          pane(m.iron, f, u - .82, u + .82, y + 1.231, y + 1.331, -.921);
          pane(m.iron, f, u - .037, u + .037, y + .549, y + 2.89, -1.201);
        }
      }
    }
    panel(m.iron, f, [16.484, y + .229, -.927], [4.71, .638, 1.611]);
    room(m, f, 14.126, 17.121, row, -1.398, 124);
    balcony(m, f, 14.31, 16.862, y + .527, -.232, -1.415);
    room(m, f, 17.121, half, row, -.72, 125);
    pane(m.louvre, f, 17.147, half - .083, y + .48, y + 1.116, -.291);
  }
}

// The narrow river end reads almost head-on from Xuhui. The pale wall
// splits into two piers beside the inset stair, with a single shaded slit.
function endWall(m: Finishes, f: Face, west: boolean) {
  const low = upper, high = roof + .68, h = high - low;
  const band = (l: number, r: number, depth: number, paint: Members) => {
    panel(paint, f, [(l + r) / 2, low + h / 2, (depth - 1.25) / 2], [r - l, h, depth + 1.25]);
  };
  const side = west ? 1 : -1;
  const pier = (l: number, r: number, depth: number, paint: Members) =>
    side > 0 ? band(l, r, depth, paint) : band(-r, -l, depth, paint);
  pier(-end, -5.98, -.037, m.iron);
  pier(-2.57, -1.97, -.024, m.iron);
  pier(-1.97, -1.28, -.678, m.soot);
  pier(-1.28, 1.04, .051, m.shell);
  pier(1.04, 1.46, -.227, m.louvre);
  pier(1.46, 5.47, .051, m.shell);
  if (west) pier(5.47, end, -.025, m.shell);
  else panel(m.iron, f, [-5.96, low + h / 2, -.103], [.98, h, .225]);
  for (let row = 0; row < residences; row++) {
    const y = low + pitch * row;
    const x = side * -4.275;
    room(m, f, x - 1.705, x + 1.705, row, -1.061, west ? 130 : 141);
    panel(m.iron, f, [x, y + .21, -.524], [3.41, .619, 1.28]);
    balcony(m, f, x - 1.334, x + 1.334, y + .497, -.049, -1.068);
    panel(m.iron, f, [x, y + 2.647, -.793], [3.419, .121, .552]);
    pane(m.soot, f, x - .063, x + .063, y + .48, y + 2.68, -.842);
    pane(m.iron, f, -1.846 * side - .074, -1.846 * side + .074, y, y + pitch, -.449);
    if (row % 3 === 1) {
      pane(m.louvre, f, x - 1.513, x + 1.513, y + 2.636, y + 2.837, -.546);
    }
  }
  panel(m.iron, f, [-4.275 * side, roof + .246, -.516], [3.46, .884, 1.255]);
}

// The north service core is set behind both end flats. Its divisions are
// inferred from the notches in the plot plan and the aerial photograph.
function court(m: Finishes, f: Face) {
  const height = roof - upper;
  for (const sign of [-1, 1]) {
    panel(m.shell, f, [sign * 18.192, upper + height / 2, -.43], [1.312, height, .926]);
    panel(m.iron, f, [sign * 6.3, upper + height / 2, -.752], [.677, height, 1.402]);
    panel(m.shell, f, [sign * 3.732, upper + height / 2, -1.024], [4.48, height, 1.788]);
    for (const u of [8.49, 10.87, 13.27, 15.65]) {
      panel(m.iron, f, [sign * u, upper + height / 2, -.798], [.19, height, .692]);
    }
  }
  for (let row = 0; row < residences; row++) {
    const y = upper + row * pitch;
    for (const sign of [-1, 1]) {
      const x = sign * 12.07;
      const suite = sign < 0 ? 162 : 166;
      room(m, f, x - 5.494, x, row, -1.038, suite);
      room(m, f, x, x + 5.494, row, -1.038, suite + 1);
      panel(m.iron, f, [x, y + .242, -.69], [10.959, .72, 1.185]);
      panel(m.shell, f, [x, y + .304, -.061], [10.979, .438, .19]);
      pane(m.louvre, f, x - .71, x + .71, y + .6, y + 2.842, -.592);
    }
    pane(m.glazing, f, -1.61, 1.61, y, y + pitch, -1.443, 3, 1, 809, 92 + row);
    panel(m.soot, f, [0, y + .41, -.984], [3.12, .885, 1.082]);
    if (row % 4 === 2) pane(m.cool, f, -.66, .48, y + 1.08, y + 2.41, -1.182);
  }
  panel(m.shell, f, [0, roof + .17, -.677], [37.68, .929, 1.41]);
}

function lobby(m: Finishes, f: Face, ground: Face) {
  const h = upper - grade;
  panel(m.iron, ground, [0, upper - .227, 0], [37.72, .472, 12.96]);
  panel(m.soot, ground, [0, grade + h / 2, -.41], [35.24, h, 9.94]);
  for (const x of [-18.26, -7.83, -4.29, 18.26]) {
    panel(m.shell, f, [x, grade + h / 2, -.57], [1.165, h, 2.31]);
  }
  for (const [l, r] of [[-17.68, -8.41], [-3.71, 17.68]]) {
    const span = r - l, bays = Math.round(span / 1.91);
    panel(m.shell, f, [(r + l) / 2, upper - .316, -.513], [span, .883, 2.213]);
    pane(m.glass, f, l, r, grade, upper - .626, -.452);
    panel(m.warm, f, [(r + l) / 2, upper - .809, -.79], [span - .8, .09, .218]);
    for (let i = 0; i < bays; i++) {
      const x = l + (i + .5) * span / bays;
      panel(m.iron, f, [l + i * span / bays, grade + 1.86, -.397], [.116, 3.742, .193]);
      if (i % 3 !== 1) pane(i % 2 ? m.fabric : m.cool, f, x - .671, x + .671, grade + .56, grade + 3.23, -1.516);
    }
    panel(m.iron, f, [(l + r) / 2, grade + 2.709, -.391], [span, .138, .191]);
    panel(m.shell, f, [(l + r) / 2, grade + .179, .741], [span - 1, .431, 1.54]);
    panel(m.hedge, f, [(l + r) / 2, grade + .531, .734], [span - 1.331, .379, 1.262]);
  }
  const door = -6.06;
  pane(m.glass, f, door - 1.21, door + 1.21, grade, upper, -1.147);
  for (const x of [-1.16, 0, 1.16]) {
    panel(m.iron, f, [door + x, grade + h / 2, -1.178], [.081, h, .236]);
  }
  for (const x of [-.164, .164]) panel(m.fabric, f, [door + x, grade + 1.38, -1.037], [.047, .851, .075]);
  panel(m.iron, f, [door, grade + 3.131, -.164], [2.54, .254, 3.282]);
  panel(m.warm, f, [door, grade + 2.984, .906], [2.276, .088, .145]);
  for (const sign of [-1, 1]) {
    panel(m.iron, ground, [sign * 12.21, grade + h / 2, -5.893], [11.091, h, .73]);
  }
  panel(m.glass, ground, [0, grade + 1.954, -6.024], [13.34, 3.976, .042]);
  panel(m.warm, ground, [0, grade + 3.677, -5.891], [12.82, .227, .16]);
}

// The southeast photograph shows the dark shopfront rounding the corner
// behind an offset canopy. Clip the two ends rather than extending a slab
// across the full Jiming Road frontage.
function streetCorner({ g }: ReturnType<typeof block>, m: Finishes, east: Face, west: Face) {
  const h = upper - grade;
  const plan: Plan = [[-6.34, -1.12], [-6.34, .71], [-4.94, 2.12],
    [3.48, 2.12], [5.09, 1.27], [5.09, -1.12]];
  const edges = (widen: number) => plan.map(([x, d]) => planPoint(east, x, d + (d > 0 ? widen : 0)));
  g.extrude({ points: edges(.33) }, -.473, .473 + grade - .041, m.shell.material);
  g.extrude({ points: edges(0) }, upper - .996, .227, m.iron.material);
  for (const u of [-6.04, -2.45, 1.19, 4.89]) {
    panel(m.shell, east, [u, grade + h / 2, -.195], [.487, h, 1.293]);
    panel(m.soot, east, [u, grade + .173, -.203], [.521, .376, 1.329]);
  }
  pane(m.glass, east, -5.93, 5.09, grade, upper - .99, -.321);
  panel(m.shell, east, [5.633, grade + h / 2, -.498], [1.297, h, 1.085]);
  panel(m.louvre, east, [-.378, upper - .495, -.132], [11.71, .748, .311]);
  for (let k = 0; k < 9; k++) {
    const x = -5.767 + k * 1.181;
    panel(m.iron, east, [x, grade + 1.754, -.296], [.075, 3.489, .166]);
    pane(k % 3 === 0 ? m.warm : m.fabric, east, x + .127, x + 1.049, grade + .6, grade + 2.691, -.828);
    if (!(k % 2)) {
      panel(m.soot, east, [x + .433, upper - 1.03, .327], [.143, .097, 1.63]);
      panel(m.warm, east, [x + .433, upper - 1.078, .687], [.104, .045, .63]);
    }
  }
  for (const u of [-4.72, 3.33]) {
    panel(m.iron, east, [u, grade + 1.69, 1.768], [.147, 3.566, .192]);
    panel(m.soot, east, [u, grade + .108, 1.768], [.278, .36, .284]);
  }
  for (let i = 1; i < plan.length - 2; i++) {
    const [a, ad] = plan[i], [b, bd] = plan[i + 1];
    m.fabric.strut(east(a, upper - .871, ad + .036), east(b, upper - .871, bd + .036), .082);
    m.warm.strut(east(a, upper - 1.003, ad - .143), east(b, upper - 1.003, bd - .143), .057);
  }
  panel(m.shell, west, [1.821, grade + h / 2, -.416], [8.831, h, .949]);
  panel(m.shell, west, [-6.058, grade + h / 2, -.414], [.789, h, .953]);
  pane(m.glass, west, -5.774, -2.362, grade, upper - .428, -.408);
  panel(m.louvre, west, [-4.15, upper - .703, -.22], [3.156, .669, .376]);
  panel(m.warm, west, [-4.151, upper - 1.044, -.281], [2.966, .096, .22]);
  for (const x of [-5.543, -4.116, -2.689]) panel(m.iron, west, [x, grade + 1.76, -.36], [.079, 3.551, .19]);
}

// Two low, unequal groups on the skyline. Leave the upper storey of the
// Jiming Road return behind a dark open screen, as in the southeast shot.
function skyline(m: Finishes, f: Face) {
  panel(m.iron, f, [0, roof - .127, 0], [37.69, .313, 12.896]);
  for (const [x, z, w, d, h] of [[-6.97, -.751, 9.46, 5.03, 2.514], [8.96, -.82, 6.16, 4.68, 2.038]]) {
    panel(m.louvre, f, [x, roof + h / 2, z], [w, h, d]);
    panel(m.iron, f, [x, roof + h, z], [w + .294, .159, d + .241]);
    for (let i = 0; i < 7; i++) {
      pane(m.soot, f, x - .453 * w, x + .453 * w, roof + .52 + i * .192, roof + .573 + i * .192, z + d / 2 + .042);
    }
  }
  for (const z of [-4.62, 2.85]) {
    panel(m.iron, f, [11.84, roof + 2.27, z], [10.88, .164, .211]);
    for (let i = 0; i <= 9; i++) {
      panel(m.iron, f, [6.48 + i * 1.19, roof + 1.147, z], [.115, 2.28, .167]);
    }
  }
  for (const x of [6.48, 17.19]) panel(m.iron, f, [x, roof + 2.27, -.886], [.162, .154, 7.478]);
  for (let i = 0; i < 8; i++) {
    panel(m.louvre, f, [11.86, roof + 2.313, -4.146 + .928 * i], [10.67, .088, .346]);
  }
  for (const sign of [-1, 1]) {
    const z = -.86 + sign * .631;
    m.iron.chain([f(-2.49, roof + 1.66, z), f(-1.51, roof + 1.66, z),
      f(-1.51, roof + .508, z), f(-.52, roof + .508, z)], .224, 8);
    m.iron.chain([f(3.487, roof + .41, z), f(4.687, roof + .41, z),
      f(4.687, roof + 1.37, z), f(6.094, roof + 1.37, z)], .209, 8);
  }
  for (const x of [-14.78, .439, 3.082]) {
    panel(m.louvre, f, [x, roof + .48, -.87], [2.218, .968, 3.77]);
    for (const z of [-1.638, -.086]) {
      const at = (i: number) => f(x + .726 * Math.cos(i * Math.PI / 6), roof + .991, z + .726 * Math.sin(i * Math.PI / 6));
      for (let i = 0; i < 12; i++) {
        m.soot.triangle(f(x, roof + .991, z), at(i + 1), at(i));
        m.iron.strut(at(i), at(i + 1), .073);
      }
    }
  }
}

export const bankR07: ShanghaiSite = {
  key: 'bankR07',
  ways: [way],
  build(lots, material) {
    const site = block('Yaohua Jingbin Apartments No. 6', [-2604.3, 9344.4], lots, material);
    const ring = counterclockwise(site.outline(way));
    const i = ring.findIndex(([x], n) => x - ring[(n + 1) % ring.length][0] > 30);
    const a = ring[i], b = ring[(i + 1) % 4], c = ring[(i + 2) % 4];
    const axis = localFace(...between(a, c, .5), Math.atan2(a[1] - b[1], a[0] - b[0]));
    const sx = length(a, b) / (2 * half), sz = length(b, c) / (2 * end);
    const ground: Face = (u, y, d = 0) => axis(u * sx, y, d * sz);
    const south: Face = (u, y, d = 0) => ground(u, y, end + d);
    const west: Face = (u, y, d = 0) => ground(-half - d, y, u);
    const east: Face = (u, y, d = 0) => ground(half + d, y, -u);
    const m = palette(site);
    panel(m.shell, ground, [0, (grade - .56) / 2, .807], [38.79, grade + .56, 15.638]);
    panel(m.soot, ground, [0, (upper + roof) / 2, 0], [35.18, roof - upper, 9.62]);
    southFront(m, south);
    endWall(m, west, true);
    endWall(m, east, false);
    court(m, (u, y, d = 0) => ground(-u, y, -end - d));
    lobby(m, south, ground);
    streetCorner(site, m, east, west);
    skyline(m, ground);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
