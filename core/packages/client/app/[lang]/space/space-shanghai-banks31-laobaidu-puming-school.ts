import { school } from './space-shanghai-banks31-laobaidu-puming-school-plan';
import { schoolYard } from './space-shanghai-banks31-laobaidu-puming-yard';
import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { block, length, localFace, panel, planPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The eastern elevation gives three full levels of windows. The long
// classroom range and the single-storey rooms beside the track share one
// mapped lot. Do not extrude all twelve vertices to the 30.1 m estimate.
// https://www.teacherhorizons.com/static/mediav2/schools/3615/images/519758_main.jpg
// https://www.shangnaxue.net/a/1320907450297114625
const west = -45.542, joint = -27.834, east = 11.574;
const north = -2.997, south = 10.421;
const rear = -.145, front = 12.305;
const annexX = 4.314, annexEnd = 41.803, annexNorth = -14.196, annexSouth = -7.974;
const pitch = 3.721, roof = 11.517, lowRoof = 3.726;
const right = -Math.PI / 2;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const frame = localFace(0, 0, school.heading);
  const at = (u: number, v: number, a = 0) => localFace(...planPoint(frame, u, v), school.heading + a);
  function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, deep: number) {
    panel(g, f, [w, h, deep], [x, y + h / 2, d], m.material);
  }
  function coat(...p: Parameters<typeof finish>) {
    return new Members(g, finish(...p));
  }
  const materials = {
    paint: coat('Classroom render', 0xd4c19d, .053, .738, .041),
    ivory: coat('White piers', 0xe6dfcf, .097, .609, .057),
    honey: coat('Ochre bands', 0xc69238, .128, .552, .052),
    charcoal: coat('Charcoal roof', 0x34383e, .166, .714, .028),
    aluminium: coat('Oxide green', 0x305257, .195, .473, .025),
    pane: new Members(g, curtain(finish('Windows', 0x55767b, .183, .267, .007), 'entrance')),
    track: new Members(g, exteriorFinish(finish('Running surface', 0xaf523f, .049, .891, .034), 'tarmac')),
    pitch: new Members(g, exteriorFinish(finish('Artificial grass', 0x426c58, .013, .949, .027), 'tarmac')),
    lamp: coat('Door lamps', 0xffdb96, .088, .414, 1.326),
    name: coat('Cast brass', 0xd49b39, .247, .394, .471),
  };
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, site, at, box, done };
}
export type SchoolKit = ReturnType<typeof kit>;

// The edge facing the playground has one central dark sash per floor
// between full-height ochre strips. The first and last strips turn the
// two outside corners by a short distance.
function end(k: SchoolKit) {
  const { at, box, aluminium, honey, ivory, paint } = k;
  const w = south - north, f = at(east, (north + south) / 2, right);
  for (let j = 0; j < 3; j++) {
    windowBay(k, f, 0, .896 + j * pitch, 1.847, 2.117, 2, 22 + j, aluminium, true);
  }
  for (const s of [-1, 1]) {
    let a = 1.102;
    for (const b of [1.867, 2.568, 3.421, 4.553, 5.253, 6.102, w / 2]) {
      const y = .075, m = a === 1.102 || a === 2.568 || a === 4.553 || a === 6.102 ? honey : paint;
      box(m, f, (a + b) * s / 2, y, .044, b - a, roof - y + .421, .147);
      sheet(ivory, f, y, roof + .424, a * s - .012, a * s + .012, .129);
      a = b;
    }
    const side = at(east, s < 0 ? south : north, s < 0 ? 0 : Math.PI);
    box(honey, side, s * .486, .068, .052, 1.217, roof + .427, .164);
  }
  box(honey, f, 0, .087, .037, 2.214, .655, .068);
  for (let j = 1; j <= 3; j++) box(honey, f, 0, j * pitch - .452, .034, 2.214, .842, .069);
}

function door(k: SchoolKit, f: Face, w: number, phase: number) {
  const { box, charcoal, ivory, aluminium, pane, lamp } = k;
  box(charcoal, f, 0, .048, .124, w + .138, 2.936, .272);
  const pitch = w / 4;
  for (let i = 0; i < 4; i++) {
    const a = -w / 2 + i * pitch;
    sheet(pane, f, .154, 2.858, a + .044, a + pitch - .043, .28, phase + i, 0, phase + i + 1, 1);
    for (const h of [.261, 1.017, 2.345]) sheet(aluminium, f, h, h + .094, a, a + pitch, .304);
  }
  for (const s of [-1, 1]) {
    box(ivory, f, .124 * s, .797, .371, .047, .776, .036);
    for (const h of [.815, 1.527]) box(ivory, f, .124 * s, h, .318, .047, .044, .131);
    box(ivory, f, s * (w / 2 + .193), .017, .336, .296, 3.178, .784);
    box(lamp, f, s * w * .328, 3.037, .833, .546, .079, .164);
    for (let i = 0; i < 3; i++)
      box(aluminium, f, s * (.492 + .547 * i), 3.112, .995, .054, .111, 1.883);
  }
  box(ivory, f, 0, 3.086, .994, w + 1.014, .247, 2.006);
  box(aluminium, f, 0, 3.146, 1.973, w + 1.079, .216, .143);
  box(charcoal, f, 0, -.366, .408, w + .829, .497, .926);
}

function schoolrooms(k: SchoolKit, l: number, r: number, z: number, count: number, back: boolean, entry = -1) {
  const { at, ivory, aluminium, box, charcoal } = k;
  const middle = (l + r) / 2;
  const f = at(middle, z, back ? Math.PI : 0), span = r - l, step = span / count;
  const start = -span / 2;
  box(charcoal, f, 0, -.36, .021, span, .628, .106);
  for (let i = 0; i <= count; i++) {
    const x = start + i * step;
    const w = i === 0 || i === count ? .208 : .359;
    const delta = i === 0 ? .097 : i === count ? -.097 : 0;
    box(ivory, f, x + delta, .196, .123, w, roof + (l === west ? -.165 : .044), .286);
    if (i === count) break;
    const u = x + step / 2;
    if (i === entry) door(k, at(middle + (back ? -u : u), z, back ? Math.PI : 0), step - .866, 27 + i);
    for (let j = 0; j < 3; j++) {
      if (i === entry && !j) continue;
      const y = j * pitch;
      const w = Math.min(step - .907, 3.174);
      windowBay(k, f, u, y + .913, w, 2.029, 3, i * 3 + j * 7 + (back ? 30 : 2), aluminium, true);
      if (j && (i + j) % 3 !== 1) cooler(k, f, u + .42, y - .136, i + 2 * j, 1.014);
      if (!j && !back) {
        for (const h of [1.221, 1.641]) box(aluminium, f, u, h, .307, step - .219, .048, .048);
        for (const s of [-1, 1]) box(aluminium, f, u + s * w * .441, 1.156, .297, .04, .578, .041);
      }
    }
  }
}

function wing(k: SchoolKit) {
  const { box, ivory, at, aluminium, paint } = k;
  // Front of the auxiliary range, two smaller paired doors near its
  // return and then longer runs of individual windows.
  const wall = at(east, annexSouth);
  for (const x of [1.647, 5.259, 10.173, 13.528, 17.642, 22.673, 26.585, 28.69])
    windowBay(k, wall, x, .801, 1.318, 1.729, 2, 3 * x, aluminium, true);
  for (const x of [3.399, 7.316, 19.746]) {
    box(paint, wall, x, .105, .146, 1.412, 2.672, .365);
    windowBay(k, at(east + x, annexSouth + .32), 0, .153, 1.202, 2.375, 1, x + 17, aluminium, true);
    box(ivory, wall, x, 2.783, .516, 1.862, .133, 1.095);
  }
  for (const x of [.271, 8.784, 15.313, 24.511, 30.066])
    box(paint, wall, x, .026, .115, .267, lowRoof + .238, .258);
  const north = at(annexX, annexNorth, Math.PI);
  for (let i = 0; i < 12; i++) windowBay(k, north, -(i + .5) * 3.114, 1.131, 2.12, 1.307,
    2, i + 67, aluminium, true);
  const endFace = at(annexEnd, annexSouth, right);
  for (const x of [1.752, 4.484]) windowBay(k, endFace, x, 1.044, 1.541, 1.506, 2, x + 8, aluminium);
  const westFace = at(annexX, annexNorth, -right);
  for (const x of [1.978, 4.613, 7.084, 9.803]) windowBay(k, westFace, x, 1.044, 1.588, 1.694, 2, x + 11, aluminium);
  const roofline = at(east, annexSouth - 1.083);
  for (const [j, x] of [5.19, 6.613, 12.33, 13.784, 20.986, 22.355, 23.666].entries()) {
    box(aluminium, roofline, x, lowRoof, .317, 1.153, .345, .667);
    cooler(k, roofline, x, lowRoof + .338, j, 1.035);
  }
}

function mass(k: SchoolKit, l: number, r: number, b: number, t: number, h: number) {
  const { box, frame, paint, charcoal, ivory, aluminium } = k;
  const w = r - l, d = t - b, x = (r + l) / 2, z = (b + t) / 2;
  box(paint, frame, x, -.377, z, w, h + .346, d);
  box(charcoal, frame, x, h - .046, z, w + .044, .081, d + .038);
  const roofline = h + (h > 10 ? .523 : .341);
  for (const v of [b + .081, t - .081]) {
    box(ivory, frame, x, h - .089, v, w, roofline - h + .089, .196);
    box(aluminium, frame, x, roofline - .059, v, w + .074, .076, .236);
  }
  for (const u of [l + .099, r - .099]) {
    box(ivory, frame, u, h - .079, z, .204, roofline - h + .078, d - .349);
    box(aluminium, frame, u, roofline - .053, z, .239, .076, d - .366);
  }
  // Flat charcoal membrane. Long seams and a ridge at its shallow fall
  // are visible on approach above the taller residential blocks.
  const n = Math.max(2, Math.round(w / 2.318));
  for (let i = 1; i < n; i++) box(charcoal, frame, l + i * w / n, h + .031, z, .062, .035, d - .289);
  box(aluminium, frame, x, h + .033, z, w - .318, .054, .123);
}

export const laobaiduPumingSchool: ShanghaiSite = {
  key: school.key,
  ways: [school.way],
  build(lots, material) {
    const site = block('Puming Primary Riverside', school.anchor, lots, material);
    const k = kit(site);
    const outline = site.outline(school.way);
    const anchors = [
      [west, rear], [west, front], [joint, front], [joint, south], [east, south],
      [east, annexSouth], [annexEnd, annexSouth], [annexEnd, annexNorth], [annexX, annexNorth],
      [annexX, north], [joint, north], [joint, rear],
    ];
    if (outline.length !== anchors.length || anchors.some(([x, z], i) =>
      length(outline[i], planPoint(k.frame, x, z)) > .092))
      throw Error('Recheck the Riverside teaching block and its return wing');
    mass(k, west, joint, rear, front, roof - .182);
    mass(k, joint, east, north, south, roof);
    mass(k, annexX, annexEnd, annexNorth, annexSouth, lowRoof);
    mass(k, annexX, east, annexSouth, north, lowRoof + .173);
    schoolrooms(k, west, joint, front, 5, false, 3);
    schoolrooms(k, west, joint, rear, 5, true);
    schoolrooms(k, joint, east - 1.122, south, 11, false, 9);
    schoolrooms(k, joint, annexX, north, 9, true, 4);
    const f = k.at(east - 1.129, north, Math.PI);
    for (let i = 0; i < 2; i++) for (let j = 1; j < 3; j++)
      windowBay(k, f, 1.471 + 3.145 * i, .904 + j * pitch, 2.233, 2.028, 3, 38 + 3 * i + j, k.aluminium);
    const endWall = k.at(west, (rear + front) / 2, -right);
    for (let j = 0; j < 3; j++) for (const x of [-3.875, 0, 3.875]) {
      windowBay(k, endWall, x, .894 + j * pitch, 1.927, 2.041, 2, x + j + 35, k.aluminium, true);
      if (x && j) cooler(k, endWall, x, j * pitch - .207, j);
    }
    end(k);
    wing(k);
    schoolYard(k);
    return k.done();
  },
};
