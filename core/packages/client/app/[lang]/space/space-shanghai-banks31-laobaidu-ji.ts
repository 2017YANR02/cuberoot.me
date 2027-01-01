import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { capitals } from './space-shanghai-banks31-laobaidu-letters';
import { signBacking } from './space-shanghai-banks31-laobaidu-signs';
import {
  block, length, localFace, panel, planPoint, type Face, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// No. 73, Weifang West Road. Six floors, not a second high rise behind
// the hotel. The post office at no. 85 wraps the recessed southeast corner.
// https://m.huazhu.com/Hotel/Detail/2001264
// https://hotels.ctrip.com/hotels/690633.html
const way = 1429697251;
const anchor: [number, number] = [1307.075, 3133.51];
const heading = Math.atan2(-16, 51.9);
const frame = localFace(0, 0, heading);
const at = (u: number, d: number, a = 0) => localFace(...planPoint(frame, u, d), heading + a);
const both = [-1, 1] as const;
const west = -30.146, elbow = 24.187, east = 35.487, rear = 18.144;
const south = 9.539, short = 2.436, back = -12.327, north = -17.644;
const street = at(0, south);
const returnWall = at(elbow, (south + short) / 2, -Math.PI / 2);
const post = at((elbow + east) / 2, short);
const avenue = at(east, (short + north) / 2, -Math.PI / 2);
const end = at(west, (south + back) / 2, Math.PI / 2);
const roof = 26.117;
const screens = [-8.344, -2.629] as const;

function ring(inset = 0): Plan {
  return [
    [west + inset, back + inset], [west + inset, south - inset],
    [elbow - inset, south - inset], [elbow - inset, short - inset],
    [east - inset, short - inset], [east - inset, north + inset],
    [rear + inset, north + inset], [rear + inset, back + inset],
  ];
}

function kit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const materials = {
    stone: add(exteriorFinish(finish('Travertine', 0xcfbda8, .056, .671, .04), 'cladding')),
    pale: add(finish('Stone reveals', 0xaca396, .076, .611, .035)),
    slate: add(exteriorFinish(finish('Charcoal stone', 0x403837, .219, .476, .046), 'cladding')),
    black: add(finish('Dark frames', 0x211f1e, .274, .383, .022)),
    bronze: add(finish('Brown aluminium', 0x634434, .324, .432, .047)),
    gold: add(finish('Brass', 0xcb9148, .318, .413, .683)),
    green: add(finish('Post green', 0x104c3b, .126, .513, .051)),
    pane: add(curtain(finish('Guest rooms', 0x3c4448, .152, .317, .012), 'room')),
    glass: add(curtain(finish('Stair glazing', 0x2f393f, .142, .237, .005), 'crease')),
    clear: add(architecturalGlass(finish('Lobby glass', 0x718582, .134, .236, .006))),
    lamp: add(finish('Warm lobby lights', 0xffda99, .074, .384, 1.41)),
    sign: add(finish('White letters', 0xe5edf3, .083, .402, 1.447)),
  };
  function box(m: Members, face: Face, u: number, d: number, y: number, w: number, depth: number, h: number) {
    panel(g, face, [w, h, depth], [u, y + h / 2, d], m.material);
  }
  function slab(m: Members, outline: Plan, y: number, h: number) {
    g.extrude({ points: outline.map(([x, z]) => planPoint(frame, x, z)) }, y, h, m.material);
  }
  function label(m: Members, f: Face, text: string, x: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [x, y, d], w, h, m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, slab, label, done };
}
type Kit = ReturnType<typeof kit>;

function hotel(k: Kit, f: Face, x: number, y: number,
  d: number, h: number, pitch: number, vertical = false) {
  for (const [i, ch] of [...'全季酒店'].entries()) {
    const a = (i - 1.5) * pitch;
    const u = vertical ? x : x + a, v = vertical ? y - a : y;
    if (ch === '季') {
      glyph(k.black, f, ch, u + .046, v - .051, d - .032, h);
      glyph(k.sign, f, ch, u, v, d, h);
    } else {
      k.label(k.black, f, ch, u + .046, v - .051, d - .032, h * .981, h * .967);
      k.label(k.sign, f, ch, u, v, d, h * .981, h * .967);
    }
  }
}

function roundel(k: Kit, f: Face, x: number, y: number, d: number, r: number) {
  const p = (i: number, s: number, z: number) => f(x + Math.cos(i * Math.PI / 16) * s, y + Math.sin(i * Math.PI / 16) * s, d + z);
  for (let i = 0; i < 32; i++) {
    k.slate.triangle(f(x, y, d), p(i, r, 0), p(i + 1, r, 0));
    k.sign.quad(p(i, r * .939, .017), p(i, r, .017), p(i + 1, r, .017), p(i + 1, r * .939, .017));
  }
  k.label(k.sign, f, 'JI', x, y + .119 * r, d + .043, r * .953, r * .939);
  capitals(k.sign, f, 'HOTEL', x, y - .571 * r, d + .044, r * .183, r * .09);
}

type Span = [number, number];
const line = (start: number, pitch: number, count: number, w: number): Span[] =>
  Array.from({ length: count }, (_, i) => [start + i * pitch - w / 2, start + i * pitch + w / 2]);

function reveal(k: Kit, f: Face, l: number, r: number, a: number, b: number, deep: number) {
  const { pale } = k;
  pale.quad(f(l, a), f(l, a, -deep), f(l, b, -deep), f(l, b));
  pale.quad(f(r, a, -deep), f(r, a), f(r, b), f(r, b, -deep));
  pale.quad(f(l, a), f(r, a), f(r, a, -deep), f(l, a, -deep));
  pale.quad(f(l, b, -deep), f(r, b, -deep), f(r, b), f(l, b));
}

function band(k: Kit, f: Face, l: number, r: number, low: number, high: number, openings: Span[], level: number) {
  const { bronze, black, stone, glass, pane } = k;
  let cursor = l;
  const deep = level === 6 ? .726 : level === 2 ? .259 : .367;
  openings.forEach(([a, b], i) => {
    if (a < cursor || b > r || b <= a) throw Error('Hotel window overlaps a corner');
    sheet(stone, f, low, high, cursor, a, 0);
    const w = b - a;
    const divided = w > 3.237 || level === 6;
    const out = -deep + .039;
    reveal(k, f, a, b, low, high, deep);
    sheet(level === 2 || divided ? glass : pane, f, low, high, a, b, -deep,
      i * 2, level, i * 2 + (divided ? 2 : 1), level + 1);
    for (const y of [low, high - .112]) sheet(black, f, y, y + .111, a, b, out);
    for (const x of [a + .065, b - .065]) sheet(black, f, low, high, x - .063, x + .063, out + .003);
    if (divided) {
      const count = Math.max(2, Math.round(w / 1.171));
      for (let j = 1; j < count; j++) {
        const x = a + j * w / count;
        sheet(black, f, low, high, x - .04, x + .04, out + .025);
      }
    } else {
      const x = a + w * (i % 2 === 0 ? .728 : .271);
      sheet(black, f, low, high, x - .043, x + .043, out + .022);
    }
    sheet(bronze, f, high - .686, high - .607, a + .081, b - .081, out + .038);
    cursor = b;
  });
  sheet(stone, f, low, high, cursor, r, 0);
}

const levels: [number, number][] = [
  [5.537, 8.141], [9.882, 12.216], [13.911, 16.235], [17.958, 20.252], [21.856, 24.56],
];

function elevation(k: Kit, f: Face, l: number, r: number, middle: Span[], top = middle, second = middle) {
  let y = 5.232;
  for (const [i, [a, b]] of levels.entries()) {
    sheet(k.stone, f, y, a, l, r, 0);
    band(k, f, l, r, a, b, i === 0 ? second : i === 4 ? top : middle, i + 2);
    y = b;
  }
  sheet(k.stone, f, y, roof, l, r, 0);
  sheet(k.bronze, f, roof - .093, roof - .046, l, r, .019);
}

function grille(k: Kit, f: Face, l: number, r: number, a: number, b: number, d: number, n: number) {
  sheet(k.slate, f, a, b, l, r, d);
  for (let i = 0; i < n; i++) {
    const y = a + (i + .151) * (b - a) / n;
    sheet(k.bronze, f, y, y + .433 * (b - a) / n, l, r, d + .037);
  }
}
function rooms(k: Kit) {
  const { slab, box, stone, bronze, glass, black } = k;
  slab(k.slate, ring(.923), 5.114, roof - 5.161);
  slab(stone, ring(), 5.127, .129);
  slab(k.pale, ring(), roof - .041, .083);
  // Tall stair slits, 16 single hotel windows and paired top-floor openings.
  const main = line(-24.859, 3.093, 16, 1.747);
  const upper = line(-23.326, 6.186, 8, 4.961);
  elevation(k, street, west, elbow, main, upper, main);
  const x0 = main[0][0], x1 = main[0][1];
  sheet(k.slate, street, 5.179, 21.849, x0, x1, .022);
  for (const [a, b] of levels.slice(0, -1)) {
    sheet(glass, street, a, b, x0, x1, .067, 0, 0, 2, 1);
    sheet(black, street, a, b, (x0 + x1) / 2 - .042, (x0 + x1) / 2 + .042, .096);
  }
  for (let i = 0; i < 4; i++) grille(k, street, x0, x1, levels[i][1], levels[i + 1][0], .043, 16);
  for (let i = 0; i < 15; i++)
    grille(k, street, main[i][1], main[i + 1][0], 5.553, 8.136, .038, 23);
  const w = (south - short) / 2;
  elevation(k, returnWall, -w, w, [[-2.573, -.622]], [[-3.118, 3.139]], [[-3.141, 3.139]]);
  const p = (east - elbow) / 2;
  elevation(k, post, -p, p, [[-5.321, -1.582]], [[-5.336, -1.498]], [[-5.312, -1.588], [-1.027, 4.588]]);
  const a = (short - north) / 2;
  const rooms = line(.242, 2.723, 4, 1.751);
  elevation(k, avenue, -a, screens[0], []);
  elevation(k, avenue, screens[1], a, rooms);
  const [l, r] = screens;
  sheet(glass, avenue, 5.263, 24.991, l, r, -.217, 0, 0, 5, 13);
  reveal(k, avenue, l, r, 5.257, 25.019, .247);
  sheet(stone, avenue, 24.989, roof, l, r, 0);
  for (let i = 0; i <= 5; i++)
    box(bronze, avenue, l + (r - l) * i / 5, -.133, 5.257, .079, .157, 19.742);
  for (let i = 0; i <= 14; i++)
    box(black, avenue, (l + r) / 2, -.146, 5.263 + i * 1.401, r - l, .118, .076);
  const endWidth = (south - back) / 2;
  elevation(k, end, -endWidth, endWidth, [[3.098, 3.921]], [], [[-3.114, 2.859]]);
  box(bronze, end, -.249, .089, 5.229, 6.207, .313, roof - 4.946);
  for (let i = 0; i < 45; i++) box(k.slate, end, -3.318 + i * .138, .349, 5.314, .069, .353, 20.901);
  const backWest = at(0, back, Math.PI), backEast = at(0, north, Math.PI);
  const narrow = at(rear, (back + north) / 2, Math.PI / 2);
  elevation(k, backWest, -rear, -west, line(-16.479, 3.151, 15, 1.878));
  elevation(k, backEast, -east, -rear, line(-33.539, 3.39, 5, 1.854));
  elevation(k, narrow, (north - back) / 2, (back - north) / 2, [[-.91, .91]]);
  hotel(k, street, 11.036, 25.654, .224, 1.955, 2.748);
  hotel(k, avenue, .945, 25.888, .217, 2.094, 4.167);
  for (const [f, x, h] of [[post, 3.272, 1.633], [end, 7.239, 1.818]] as const) {
    hotel(k, f, x, 17.556, .209, h, 2.834, true);
    roundel(k, f, x, 23.961, .182, 1.477);
  }
  for (const [face, u, pitch] of [[street, 11.036, 2.748], [avenue, .945, 4.167]] as const) {
    for (let i = 0; i < 4; i++) {
      const x = u + (i - 1.5) * pitch;
      for (const s of both) {
        bronze.strut(face(x + .523 * s, 25.916, .092), face(x + .523 * s, 26.721, .092), .089);
        bronze.strut(face(x + .523 * s, 26.132, -.898), face(x + .523 * s, 26.721, .084), .073);
      }
    }
  }
}

function doors(k: Kit, f: Face, l: number, r: number, n: number, entry: number) {
  const { box, glass, bronze, black, gold } = k;
  const pitch = (r - l) / n;
  for (let i = 0; i < n; i++) {
    const x = l + pitch * i;
    const low = i === entry ? .112 : .491;
    sheet(glass, f, low, 3.583, x, x + pitch, .084, i, 0, i + 1, 1);
    box(black, f, x, .101, .031, .119, .171, 3.614);
    if (i !== entry) continue;
    const u = x + pitch / 2;
    box(bronze, f, u, .139, low, .092, .189, 3.421);
    for (const s of both) {
      box(gold, f, u + .126 * s, .239, .996, .064, .087, .987);
      box(bronze, f, u + .228 * pitch * s, .144, .26, pitch * .428, .091, .124);
    }
  }
  box(black, f, r, .101, .031, .119, .171, 3.614);
  for (const y of [2.758, 3.542]) box(bronze, f, (l + r) / 2, .091, y, r - l, .169, .1);
}

function postOffice(k: Kit) {
  const { box, label, green, gold, slate, lamp, black } = k;
  const placard = (face: Face, l: number, r: number, text: boolean) => {
    const x = (l + r) / 2, w = r - l;
    signBacking(green, face, x, 4.377, .458, w + .397, 1.821, .493);
    box(black, face, x, .257, 5.247, w + .497, .572, .144);
    sheet(lamp, face, 3.516, 3.572, l + .457, r - .457, .468);
    if (!text) return;
    label(gold, face, '中国邮政', x + .753, 4.616, .496, 3.291, .616);
    capitals(gold, face, 'CHINA POST', x + .745, 4.027, .497, .341, .139);
    for (let i = 0; i < 5; i++) {
      const u = x - 1.879 + .076 * Math.abs(i - 2);
      sheet(gold, face, 4.041 + i * .144, 4.126 + i * .144, u - .701, u + .397, .496);
    }
    for (const u of [-2.071, -1.774]) gold.strut(face(x + u, 4.022, .512), face(x + u + .439, 4.79, .512), .066);
  };
  doors(k, returnWall, -3.43, 3.43, 3, -1);
  doors(k, post, -5.495, 5.487, 5, 2);
  doors(k, avenue, -9.931, -2.213, 3, 0);
  placard(returnWall, -3.547, 3.547, false);
  placard(post, -5.651, 5.651, true);
  placard(avenue, -10.014, -2.167, true);
  for (let i = 0; i < 3; i++) {
    const u = -4.708 + i * 1.039;
    box(green, post, u, .136, -.434, .916, .371, 2.209);
    box(black, post, u, .319, .707, .707, .075, .587);
    box(lamp, post, u, .324, 1.426, .787, .077, .115);
    box(slate, post, u, .356, .832, .569, .057, .351);
    box(k.pale, post, u, .349, .671, .688, .126, .067);
    box(black, post, u, .316, .371, .466, .063, .069);
  }
  box(slate, avenue, -2.035, .056, -.413, .373, .401, 5.594);
  doors(k, avenue, -1.807, 9.884, 6, 3);
  signBacking(green, avenue, 3.947, 4.323, .386, 11.877, 1.697, .404);
  signBacking(k.sign, avenue, 3.947, 4.318, .416, 11.549, 1.314, .086);
  for (const [i, ch] of [...'中国邮政储蓄银行'].entries()) {
    const u = 3.947 + (i - 3.5) * 1.183;
    if (ch === '储' || ch === '蓄') glyph(green, avenue, ch, u, 4.303, .483, .924);
    else label(green, avenue, ch, u, 4.304, .483, .837, .828);
  }
}
const door = -23.041;
function lobby(k: Kit) {
  const { box, slate, stone, bronze, pale, black, lamp, gold, clear } = k;
  const f = street;
  const left = door - 2.511, right = door + 13.654;
  box(stone, f, (left + right) / 2, -2.777, -.439, right - left + .217, 6.246, .567);
  box(pale, f, (left + right) / 2, -2.74, 3.768, right - left, 5.674, .318);
  box(stone, f, (left + right) / 2, -5.798, .047, right - left + .053, .14, 3.768);
  box(stone, f, right, -2.781, .113, .149, 5.757, 3.641);
  box(bronze, f, left, -2.781, .122, .153, 5.757, 3.633);
  for (const x of [left, door + 2.439, right]) {
    box(slate, f, x, -.023, -.427, .583, .662, 4.596);
    for (let i = 0; i < 4; i++) box(black, f, x, .276, .227 + i * .157, .751, .167, .089);
  }
  // The real foyer is visible through the glazed right wall. Keep the
  // solid service core at the back and the kerb in front of the drum.
  const c = door + 7.432;
  box(pale, f, c, -3.811, .114, 7.254, 1.053, .983);
  box(bronze, f, c, -3.824, 1.081, 7.459, 1.201, .098);
  box(lamp, f, c, -3.295, .141, 7.201, .111, .098);
  for (let i = 0; i < 42; i++) box(bronze, f, c - 3.503 + i * .171, -3.287, .239, .043, .096, .851);
  for (const s of both) {
    box(black, f, c + s * 2.197, -3.955, 1.148, .604, .163, .478);
    box(gold, f, c + s * 2.197, -4.014, 1.632, .711, .081, .047);
    box(bronze, f, c + s * 1.177, -2.962, 2.944, .014, .014, .91);
    box(lamp, f, c + s * 1.177, -2.962, 2.571, .371, .369, .421);
    box(lamp, f, c + s * 3.202, -5.571, .667, .427, .143, 2.949);
  }
  for (let i = 0; i < 6; i++) box(lamp, f, left + 1.476 + 2.597 * i, -3.581, 3.684, .091, 3.922, .092);
  for (let i = 0; i < 3; i++) {
    const x = door + 1.221 + i * 1.993;
    box(bronze, f, x, -5.541, .226, 1.641, .26, 3.108);
    box(lamp, f, x, -5.416, .367, 1.532, .079, 2.896);
    for (let j = 0; j < 5; j++) box(pale, f, x, -5.373, .643 + .556 * j, 1.541, .347, .078);
  }
  const a = door + 2.742, b = right - .273;
  sheet(clear, f, .237, 3.813, a, b, .053);
  for (let i = 0; i <= 6; i++) box(black, f, a + (b - a) * i / 6, .073, .214, .078, .164, 3.596);
  for (const y of [.218, 2.934, 3.77]) box(black, f, (a + b) / 2, .088, y, b - a, .17, .096);
  for (const s of both) {
    const x = door + s * 1.856;
    sheet(clear, f, .181, 3.684, x - .451, x + .451, -.019);
    for (const t of both) box(gold, f, x + t * .446, .017, .117, .069, .153, 3.584);
  }
  box(black, f, door, .034, 2.882, 4.626, .227, .207);
  box(gold, f, door, .112, 3.699, 4.626, .181, .122);
  sheet(clear, f, 3.073, 3.716, door - 2.286, door + 2.286, .052);
  const centre = at(door, south - 1.279);
  const p = (i: number, y: number, r = 1.442) =>
    centre(r * Math.cos(i * Math.PI / 12), y, r * Math.sin(i * Math.PI / 12));
  for (let i = 0; i < 24; i++) {
    bronze.quad(p(i, 2.74), p(i, 2.946), p(i + 1, 2.946), p(i + 1, 2.74));
    lamp.triangle(p(i, 2.747), p(i + 1, 2.747), centre(0, 2.747));
    black.triangle(p(i, 2.934), centre(0, 2.934), p(i + 1, 2.934));
    black.triangle(p(i, .146), centre(0, .146), p(i + 1, .146));
    if (Math.abs(Math.cos((i + .5) * Math.PI / 12)) < .537) continue;
    clear.quad(p(i, .152), p(i, 2.741), p(i + 1, 2.741), p(i + 1, .152));
  }
  for (const i of [0, 4, 8, 12, 16, 20]) bronze.strut(p(i, .146), p(i, 2.754), .079, 8);
  for (const i of [1, 9, 17]) {
    const edge = (y: number) => p(i, y, 1.376);
    clear.quad(centre(0, .149), edge(.149), edge(2.736), centre(0, 2.736));
    bronze.strut(edge(.154), edge(2.739), .068, 6);
    gold.strut(centre(0, 1.129), edge(1.129), .05, 6);
  }
  bronze.strut(centre(0, .139), centre(0, 2.741), .237, 12);
  const width = 22.926, x = west + width / 2 - .646;
  box(slate, f, x, 1.109, 3.852, width, 2.811, 1.398);
  box(black, f, x, 1.133, 5.206, width + .174, 2.834, .134);
  box(bronze, f, x, 2.528, 3.817, width + .129, .121, .082);
  for (let i = 0; i < 10; i++) {
    const u = x + (i - 4.5) * 2.439;
    box(lamp, f, u, 1.749, 3.807, .201, .246, .062);
  }
  hotel(k, f, door, 4.783, 2.639, .576, .811);
  capitals(k.sign, f, 'JI HOTEL', door, 4.169, 2.627, .217, .103);
  for (let i = 0; i < 3; i++) {
    const x = west + 2.113, y = .351 + i * .151;
    box(black, f, x, .063, y, 4.376, .196, .071);
  }
  for (const x of [west + .282, door + 2.428]) {
    bronze.strut(f(x, 2.418, .044), f(x, 2.68, .439), .059, 6);
    box(pale, f, x, .45, 2.583, .155, .443, .208);
    box(black, f, x, .672, 2.607, .153, .068, .154);
  }
}

function shopfronts(k: Kit) {
  const { box, slate, lamp, pale, bronze, gold, black } = k;
  const cut = ring(.027);
  cut.splice(2, 0, [door - 2.562, south - .027], [door - 2.562, south - 5.878],
    [door + 13.714, south - 5.878], [door + 13.714, south - .027]);
  k.slab(slate, cut, -.448, 5.62);
  lobby(k);
  postOffice(k);
  for (const [l, r, n] of [[-8.729, .024, 3], [.269, 8.378, 3], [8.531, 15.102, 2], [15.222, 23.892, 3]]) {
    const w = r - l, x = (l + r) / 2;
    doors(k, street, l, r, n, 1);
    box(black, street, x, .164, 3.547, w + .087, .462, 1.658);
    box(bronze, street, x, .207, 5.194, w + .158, .598, .099);
    box(lamp, street, x, .383, 3.547, w - .363, .175, .072);
    if (l < 0) {
      for (let i = 0; i < 34; i++) {
        const u = l + (i + .5) * w / 34;
        box(bronze, street, u, .421, 3.744, .093, .247, 1.341);
      }
      box(slate, street, x, .561, 3.798, 1.441, .127, 1.246);
      k.label(gold, street, '茶', x, 4.407, .679, .923, .939);
    } else if (n === 3) {
      grille(k, street, l + .317, r - .317, 3.743, 5.063, .436, 11);
      for (const u of [l + .188, r - .188]) {
        box(pale, street, u, .071, -.417, .372, .537, 5.61);
        box(black, street, u, .371, 1.812, .254, .241, 1.257);
        box(lamp, street, u, .432, 1.949, .184, .182, .954);
      }
    } else {
      box(slate, street, x, .441, 3.853, 5.169, .099, .991);
      for (let i = 0; i < 5; i++) {
        const u = x + (i - 2) * .927;
        box(black, street, u, .689, 4.682, .288, .659, .184);
        box(lamp, street, u, .941, 4.656, .221, .17, .046);
      }
    }
  }
  doors(k, end, -9.46, -4.761, 2, 1);
  box(bronze, end, -7.105, .317, 3.734, 5.419, 1.034, 1.663);
  box(lamp, end, -7.105, .82, 3.713, 5.166, .109, .077);
  box(black, end, -7.105, .285, 5.371, 5.559, 1.239, .137);
  for (let i = 0; i < 7; i++) {
    const x = -9.256 + i * .72;
    box(gold, end, x, .851, 3.916, .062, .083, 1.214);
  }
  for (const l of [-3.891, 2.061]) {
    grille(k, end, l, l + 3.801, .697, 3.652, .066, 22);
    box(pale, end, l + 1.898, .129, .572, 4.021, .281, .152);
  }
  for (const x of [-18.816, 2.688, 11.376]) {
    const face = at(x, back, Math.PI);
    doors(k, face, -2.145, 2.145, 2, 1);
    box(black, face, 0, .609, 3.694, 4.746, 1.407, .189);
    box(lamp, face, 0, 1.191, 3.651, 3.817, .074, .072);
  }
  for (const x of [-22.146, -14.332, -7.117]) {
    const face = at(x, back, Math.PI);
    grille(k, face, -1.204, 1.204, .632, 3.649, .054, 16);
  }
}
function top(k: Kit) {
  const { box, slab, slate, pale, stone, black, bronze, glass } = k;
  slab(slate, ring(.317), roof + .024, .051);
  const ringPoints = ring(.136);
  ringPoints.forEach(([u, v], i) => {
    const [x, z] = ringPoints[(i + 1) % ringPoints.length];
    const w = Math.hypot(x - u, z - v);
    const f = at((x + u) / 2, (z + v) / 2, Math.atan2(z - v, x - u));
    box(stone, f, 0, 0, roof - .076, w, .206, .364);
    box(pale, f, 0, 0, roof + .276, w + .275, .327, .116);
  });
  for (const [u, v, w, d, h] of [
    [18.461, 3.322, 6.571, 5.438, 1.968], [-23.471, -3.328, 8.229, 10.446, 1.953],
    [25.446, -11.774, 7.144, 5.629, 1.732],
  ]) {
    box(pale, frame, u, v, roof + .053, w, d, h);
    box(slate, frame, u, v, roof + h, w + .239, d + .244, .179);
    box(stone, frame, u, v, roof + h + .155, w + .155, d + .158, .104);
    const f = at(u, v + d / 2);
    box(bronze, f, -w * .294, .082, roof + .136, 1.493, .239, h - .093);
    grille(k, f, -.053, w * .435, roof + .327, roof + h - .227, .023, 8);
    for (const s of both) {
      const side = at(u + s * w / 2, v, -s * Math.PI / 2);
      sheet(glass, side, roof + .291, roof + h - .177, -d * .355, d * .352, .027, 0, 0, 3, 1);
      for (let j = 0; j < 4; j++) box(black, side, d * (j - 1.5) * .237, .051, roof + .27, .067, .107, h - .413);
    }
  }
  for (let i = 0; i < 6; i++) {
    const u = -14.761 + i * 5.007;
    box(pale, frame, u, -7.961, roof + .073, 3.462, 2.597, .808);
    box(black, frame, u, -7.961, roof + .867, 3.308, 2.42, .133);
    for (const s of both) {
      const x = u + s * .82;
      const p = (j: number, r = .688) => frame(x + r * Math.cos(j * Math.PI / 7),
        roof + 1.037, -7.961 + r * Math.sin(j * Math.PI / 7));
      for (let j = 0; j < 14; j++) {
        pale.quad(p(j), p(j, .591), p(j + 1, .591), p(j + 1));
        if (j % 2 === 0) bronze.triangle(p(j, .077), p(j + 1, .514), p(j, .571));
      }
    }
  }
  for (const v of [-6.196, -5.844]) box(pale, frame, -2.449, v, roof + .063, 33.587, .164, .227);
  for (let i = 0; i < 9; i++) {
    const u = -16.733 + i * 3.352;
    box(pale, frame, u, .737, roof + .063, .097, 12.308, .093);
  }
  for (const [x, v, h] of [[22.161, -2.218, 3.341], [25.396, -5.921, 3.638], [-17.134, -9.728, 3.995]]) {
    const p = (y: number) => frame(x, roof + y, v);
    bronze.strut(p(.073), p(h + .134), .114, 8);
    for (const s of both) {
      bronze.strut(frame(x + s * .783, roof + .118, v), p(h * .459), .073);
      box(pale, frame, x + s * .116, v, roof + h - 1.114, .178, .369, 1.127);
    }
  }
}

export const laobaiduJi: ShanghaiSite = {
  key: 'laobaiduJi', ways: [way],
  build(lots, material, font) {
    const site = block('JI Hotel Weifang West', anchor, lots, material);
    const plan = site.outline(way);
    if (plan.length !== 8 || ring().some(([x, z], i) => length(plan[i], planPoint(frame, x, z)) > .116))
      throw Error('Recheck the Weifang West hotel and post office corner');
    const k = kit(site, font);
    rooms(k);
    shopfronts(k);
    top(k);
    return k.done();
  },
};
