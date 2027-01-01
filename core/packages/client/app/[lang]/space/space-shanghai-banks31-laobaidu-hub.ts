import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { tangqiaoBus, tangqiaoStationWall } from './space-shanghai-banks31-laobaidu-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { block, localFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The north elevation of N1 has a waiting area for route 1019.
// Coordinates run east and south from the north-west corner of the lot.
const { anchor, bearing, key, way, posts, seats, stops, rails } = tangqiaoBus;
const axis = localFace(0, 0, bearing), grade = .089;
const face = (u: number, v: number, a = 0) => localFace(...planPoint(axis, u, v), bearing + a);
const entry = face(tangqiaoBus.entrance, tangqiaoStationWall, Math.PI);
const sides = [-1, 1] as const;

function kit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const make = (m: Material) => new Members(g, m);
  const surfaces = {
    charcoal: make(finish('Graphite panels', 0x191f22, .318, .368, .043)),
    steel: make(exteriorFinish(finish('Stainless steel', 0x95a0a5, .423, .312, .076), 'aluminium')),
    copper: make(finish('Entrance fins', 0xb28756, .372, .383, .233)),
    light: make(finish('Directional signs', 0xfff9e4, .06, .304, 1.891)),
    blue: make(finish('Bus blue', 0x215b84, .109, .376, .432)),
    clear: make(regentGlass(finish('Shelter glazing', 0x85aeca, .152, .243, .012))),
    pane: make(curtain(finish('Waiting room', 0x526570, .169, .293, .031), 'entrance')),
    pavers: make(exteriorFinish(finish('Paving', 0xc6c4b7, .036, .743, .057), 'cladding')),
    red: make(finish('Route colour', 0xb02d24, .068, .414, .332)),
    green: make(bedding(finish('Planting strip', 0x566837, .012, .891, .013))),
  };
  const plant = courtyardTrees(site, 'Bus lane trees', 0x655389, .016, .581);
  function tree(x: number, z: number, h: number, r: number) {
    plant([...axis(x, -.042, z), h * .439, h * .561, r, r * .916, x * z, 8]);
  }
  function box(m: Members, f: Face, u: number, out: number, y: number, w: number, d: number, h: number) {
    panel(g, f, [w, h, d], [u, y + h / 2, out], m.material);
  }
  function sign(m: Members, f: Face, text: string, x: number, y: number, out: number, w: number, h: number) {
    printSign(g, f, font, text, [x, y, out], w, h, m.material);
  }
  function slab(m: Members, plan: Plan, bottom: number, top: number) {
    g.extrude({ points: plan.map(([x, z]) => planPoint(axis, x, z)) }, bottom, top - bottom, m.material);
  }
  function done() {
    for (const m of Object.values(surfaces)) m.flush();
    return site.group();
  }
  return { ...surfaces, box, sign, slab, tree, done };
}
type Kit = ReturnType<typeof kit>;

function stationName(k: Kit, f: Face, x: number, y: number, depth: number, h: number) {
  const text = '塘桥新路公交枢纽站';
  for (const [i, ch] of [...text].entries()) {
    const u = x + (i - 4) * 1.217 * h;
    if (ch === '塘' || ch === '枢' || ch === '纽') glyph(k.light, f, ch, u, y, depth, h);
    else k.sign(k.light, f, ch, u, y, depth, .963 * h, h);
  }
}

function platform(k: Kit) {
  const { box, slab, steel, charcoal, copper, pavers } = k;
  // The kerb follows the bend of the existing service road, without
  // replacing the street surface or the ramp one level below.
  const lip: Plan = [[2.15, -.443], [11.62, -.879], [25.55, -.422], [30.11, -.052],
    [35.35, .292], [40.62, .571], [53.55, 1.006]];
  slab(pavers, [...lip, [53.55, 2.761], [2.15, 2.761]], -.433, grade);
  // Longitudinal raised ribs through the shelter, transverse ribs at
  // the two breaks in the railing. The walk remains on a single plane.
  for (const v of [.914, .998, 1.082, 1.166])
    box(copper, axis, 17.742, v, grade - .004, 30.541, .031, .013);
  for (const [i, [, end]] of rails.slice(0, -1).entries()) {
    const u = (end + rails[i + 1][0]) / 2;
    for (let i = -7; i <= 7; i++) box(copper, axis, u + i * .089, .338, grade - .002, .036, .726, .013);
  }
  for (let i = 1; i < lip.length; i++) {
    const [a, b] = lip[i - 1], [c, d] = lip[i];
    charcoal.strut(axis(a, .025, b), axis(c, .025, d), .082, 4, .134);
  }
  for (const [a, b, v] of rails) {
    const n = Math.ceil((b - a) / 1.29);
    for (let i = 0; i <= n; i++) {
      const u = a + i * (b - a) / n;
      steel.strut(axis(u, grade, v), axis(u, 1.159, v), .044, 6);
      box(steel, axis, u, v, grade, .111, .111, .04);
    }
    for (const y of [.274, .557, .852, 1.153])
      steel.strut(axis(a - .049, y, v), axis(b + .049, y, v), y > 1 ? .063 : .038, 6);
  }
  for (const [l, r] of seats) {
    for (let j = 0; j < 6; j++) box(copper, axis, (l + r) / 2, 2.079 + j * .084, .512, r - l, .069, .061);
    for (let i = 0; i <= 4; i++) {
      const u = l + .074 + (r - l - .148) * i / 4;
      steel.strut(axis(u, grade, 2.114), axis(u, .522, 2.114), .053, 6);
      steel.strut(axis(u, grade, 2.457), axis(u, .522, 2.457), .053, 6);
      box(charcoal, axis, u, 2.291, .437, .064, .473, .084);
      box(steel, axis, u, 2.454, .541, .039, .066, .318);
      box(steel, axis, u, 2.312, .843, .059, .337, .039);
    }
  }
}

function canopy(k: Kit) {
  const { box, steel, clear, pavers, light, copper, charcoal } = k;
  const u = tangqiaoBus.entrance;
  for (const x of posts) {
    box(steel, axis, x, 2.261, grade, .417, .417, 3.25);
    box(charcoal, axis, x, 2.261, grade, .431, .426, .167);
  }
  box(steel, axis, u, .036, 3.139, 25.012, .221, .371);
  box(steel, axis, u, 1.371, 3.266, 25.023, .116, .197);
  box(steel, axis, u, 2.61, 3.232, 25.032, .311, .279);
  for (let i = 0; i <= 16; i++) {
    const x = u - 12.413 + i * 1.551625;
    box(steel, axis, x, 1.338, 3.238, .139, 2.788, .217);
    if (i < 16) {
      const a = x + .056, b = x + 1.497;
      clear.quad(axis(a, 3.379, .095), axis(a, 3.491, 2.612), axis(b, 3.491, 2.612), axis(b, 3.379, .095));
      for (let j = 0; j < 11; j++) {
        const a = x + .108 + j * .134;
        pavers.quad(axis(a, 3.371, .109), axis(a + .032, 3.371, .109), axis(a + .032, 3.463, 2.54), axis(a, 3.463, 2.54));
      }
    }
  }
  // The golden soffit ends at the two columns framing the waiting room.
  box(charcoal, axis, u, 1.464, 2.966, 6.753, 2.583, .312);
  for (let j = 0; j < 43; j++) box(copper, axis, u + (j - 21) * .155, 1.431, 2.871, .073, 2.471, .103);
  for (const a of [-10.31, -5.379, -1.29, 1.29, 5.379, 10.31]) {
    const top = Math.abs(a) > 3 ? 3.228 : 2.838;
    box(steel, axis, u + a, 1.384, top + .019, .241, 1.592, .076);
    box(light, axis, u + a, 1.384, top, .175, 1.498, .036);
  }
}

function entrance(k: Kit) {
  const { box, sign, charcoal, steel, light, blue, red, pane, clear } = k;
  const f = entry;
  box(charcoal, f, 0, .191, .072, 6.073, .151, 2.873);
  sheet(pane, f, .136, 2.86, -2.969, 2.969, .283, 0, 0, 5, 1);
  sheet(clear, f, .153, 2.745, -2.913, 2.913, .349);
  for (const j of [-2, -1, 0, 1, 2]) box(steel, f, j * 1.463, .313, grade, .073, .109, 2.797);
  for (const s of sides) {
    const u = s * .131;
    steel.strut(f(u, .842, .476), f(u, 1.46, .476), .039, 6);
    for (const h of [.901, 1.399]) steel.strut(f(u, h, .371), f(u, h, .485), .032, 6);
  }
  box(steel, f, 0, .361, .109, 5.981, .191, .067);
  box(red, f, 0, .684, grade + .004, 2.786, .542, .016);
  box(steel, f, 0, .315, 2.663, 5.966, .139, .103);
  stationName(k, f, -2.174, 1.486, .397, .117);
  box(blue, f, -2.174, .37, 1.712, .549, .047, .403);
  sign(light, f, '1019', -2.174, 1.912, .413, .427, .183);
  sign(light, f, '浦东公交', 2.178, 1.671, .396, .961, .181);
  box(blue, f, 2.18, .369, 1.389, 1.04, .046, .047);
  for (let i = 0; i < 12; i++) {
    const v = .956 + .076 * i;
    for (const u of [-2.751, 1.586]) sheet(steel, f, v, v + .016, u - .037, u + .037, .388);
  }
}

// Information panels represent the stop when it opened. No timetables,
// passenger data or current departure times are baked into the model.
function markers(k: Kit) {
  const { box, sign, charcoal, steel, light, blue, red, pavers, copper } = k;
  for (const [i, [u, v]] of stops.entries()) {
    const post = face(u, v, Math.PI);
    box(steel, post, 0, 0, grade, .108, .124, 3.403);
    box(charcoal, post, 0, .04, .905, .526, .081, 1.829);
    box(red, post, 0, .078, 2.663, .504, .045, .111);
    sheet(light, post, 1.009, 2.243, -.221, .221, .1);
    sheet(blue, post, 1.157, 1.322, -.221, .221, .115);
    sheet(copper, post, 1.865, 2.215, -.225, .225, .113);
    for (let j = 0; j < 11; j++) sheet(blue, post, 1.367 + j * .041, 1.378 + j * .041, -.192, .192, .125);
    if (i === 0) {
      sign(light, post, '浦', -.157, 2.441, .104, .128, .139);
      glyph(light, post, '卫', 0, 2.441, .104, .137);
      sign(light, post, '线', .157, 2.441, .104, .127, .137);
    } else sign(light, post, '1019', 0, 2.441, .104, .413, .184);
    box(red, post, 0, -.005, 3.079, .339, .168, .357);
    for (const s of sides) {
      const side = face(u + s * .168, v, s < 0 ? Math.PI / 2 : -Math.PI / 2);
      box(red, side, 0, .006, 3.074, .162, .045, .366);
      sheet(light, side, 3.16, 3.351, -.081, .081, .038);
      sheet(red, side, 3.218, 3.276, -.052, .052, .049);
      box(blue, side, 0, .122, 1.022, .107, .041, 1.374);
    }
    sheet(light, post, 3.164, 3.352, -.147, .147, .1);
    sheet(red, post, 3.194, 3.318, -.096, .096, .12);
    for (const x of [-.056, .056]) sheet(light, post, 3.256, 3.303, x - .036, x + .036, .133);
  }
  const f = face(tangqiaoBus.information, tangqiaoStationWall, Math.PI);
  box(charcoal, f, 0, .197, .893, 4.596, .184, 1.799);
  box(steel, f, 0, .301, 2.664, 4.733, .448, .064);
  box(blue, f, -.705, .306, 1.016, 2.873, .046, 1.064);
  stationName(k, f, -.719, 2.376, .332, .182);
  sign(light, f, '1019', -1.539, 1.781, .36, .894, .291);
  box(light, f, -.703, .358, 1.369, 2.442, .039, .032);
  for (let j = -5; j <= 5; j++) box(j === -5 ? red : light, f, -.704 + j * .235, .388, 1.315, .088, .045, .136);
  for (const u of [1.172, 1.849]) {
    sheet(pavers, f, 1.024, 2.541, u - .276, u + .276, .308);
    sheet(blue, f, 2.332, 2.446, u - .21, u + .21, .319);
    for (let j = 0; j < 14; j++) sheet(steel, f, 1.123 + j * .079, 1.151 + j * .079, u - .207, u + .201, .323);
  }
}

function plantedStrip(k: Kit) {
  const { box, tree, pavers, green, steel, light, charcoal } = k;
  for (const [u, v, w] of [[-.633, -10.486, 9.463], [14.862, -9.454, 17.787],
    [37.6, -8.231, 24.572], [15.823, -22.871, 38.672], [44.706, -19.572, 15.634]]) {
    const f = face(u, v, .056);
    box(pavers, f, 0, 0, -.434, w, 2.676, .598);
    box(green, f, 0, 0, .147, w - .257, 2.422, .174);
    for (let j = 0; j < Math.floor(w / 5.293); j++) {
      const offset = (j + .5) * w / Math.floor(w / 5.293) - w / 2;
      tree(u + offset, v + offset * .056, 7.917 + Math.cos(offset), 2.393 + .359 * Math.sin(u + offset));
    }
  }
  for (const [u, d] of [[-.73, -11.241], [26.954, -8.986], [45.367, -9.697]]) {
    box(charcoal, axis, u, d, -.439, .117, .136, 6.742);
    box(steel, axis, u, d, -.414, .232, .228, .911);
    box(charcoal, axis, u, d + .914, 6.226, .193, 1.944, .139);
    box(light, axis, u, d + 1.449, 6.193, .141, .646, .046);
  }
}

export const tangqiaoHub: ShanghaiSite = {
  key, ways: [], requires: [way],
  build(lots, material, font) {
    const k = kit(block('Tangqiao X Road Bus Terminal', anchor, lots, material), font);
    platform(k);
    canopy(k);
    entrance(k);
    markers(k);
    plantedStrip(k);
    return k.done();
  },
};
