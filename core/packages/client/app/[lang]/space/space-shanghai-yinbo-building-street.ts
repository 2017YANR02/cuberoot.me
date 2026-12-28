import { front, length, lettering, planPoint, type Face } from './space-shanghai-block';
import {
  bar, floor, jambs, lip, pair, plane, run, second, shift, strip, type Edge, type Kit,
} from './space-shanghai-yinbo-building-kit';

const threshold = floor + .016, sill = .651, head = 3.387;

// A dark granite plinth turns into the jamb below the lighter stone facing.
// Four shoulders leave a small facet on each corner of the polished panels.
function pier(k: Kit, f: Face, left: number, right: number, start: number, end: number, polished = false) {
  const { m } = k;
  const stone = polished ? m.plinth : m.pale;
  const d = polished ? .137 : .089;
  const facets = [[left, 0], [left, d - .033], [left + .033, d], [right - .033, d],
    [right, d - .033], [right, 0]];
  for (let i = 1; i < facets.length; i++) {
    const [a, p] = facets[i - 1], [b, q] = facets[i];
    const bottom = f(a, start, p), top = f(a, end, p);
    stone.quad(f(b, start, q), f(b, end, q), top, bottom);
    if (a !== b) stone.quad(f(b, end, q), f(b, end, -.025), f(a, end, -.025), top);
  }
}

function baseWindow(k: Kit, e: Edge, i: number) {
  const { m } = k, { face: f, name, width, bays } = e;
  const span = width / bays, mid = span * (i + .5);
  const back = name === 'fude' || name === 'east';
  const pierWidth = back ? .873 : .591;
  const l = mid - (span - pierWidth) * .5, r = mid + (span - pierWidth) * .5;
  const a = i * span, b = (i + 1) * span;
  strip(m.pale, e, a, l, sill, head, 0);
  strip(m.pale, e, r, b, sill, head, 0);
  strip(m.plinth, e, a, b, 0, sill, .018);
  if (i > 0 && !(name === 'wusong' && i === 2)) {
    pier(k, f, a - pierWidth * .4, a + pierWidth * .4, 0, sill, true);
    pier(k, f, a - pierWidth * .334, a + pierWidth * .334, sill, head);
  }
  jambs(m.granite, f, l, r, sill, head, -.295);
  strip(m.granite, e, l, r, head, head, -.295, 0);
  strip(m.granite, e, l, r, sill, sill + .044, .134, -.305);
  lip(m.plinth, e, l, r, sill - .091, sill, .136);
  const count = back ? 3 : 4;
  const w = (r - l) / count, transom = head - .572;
  for (let j = 0; j < count; j++) {
    const a = l + j * w;
    const pane = (i + j) % 5 === 3 ? m.stair : m.pane;
    plane(pane, f, a, a + w, sill + .013, transom, -.291);
    plane(back ? m.blind : m.window, f, a, a + w, transom, head, -.294);
    if ((i * 3 + j) % 7 < 2) {
      const h = 1.849 + .16 * ((i + j) % 4);
      plane(m.shade, f, a + .021, a + w - .021, h, transom, -.276);
      for (const t of run(6)) plane(m.lining, f, a + .025, a + w - .025, h + t * .049, h + t * .049 + .007, -.267);
      bar(m.bright, f, a + .5 * w, h, -.268, w - .081, .026, .034);
    }
  }
  for (const j of run(count + 1)) {
    const u = j === 0 ? l + .04 : j === count ? r - .04 : l + j * w;
    bar(m.frame, f, u, (sill + head) / 2, -.245, .081, head - sill, .128);
    bar(m.alloy, f, u, (sill + head) / 2, -.173, .046, head - sill - .139, .024);
  }
  for (const y of [sill + .086, transom, head - .044]) {
    lip(m.frame, e, l, r, y - .047, y + .047, -.175, -.293);
  }
  strip(m.bright, e, l, r, transom + .016, transom + .034, -.171);
}

function canopy(k: Kit, f: Face, w: number) {
  const { m } = k;
  const out = 2.21;
  // Three folded fascia edges form a shallow tray. The central soffit is
  // set back inside the rim; its lamp discs sit flush with the underside.
  bar(m.frame, f, 0, 3.502, 1.018, w, .21, 2.384);
  bar(m.granite, f, 0, 3.383, 1.014, w - .32, .073, 2.143);
  bar(m.bronze, f, 0, 3.438, out, w + .02, .348, .096);
  bar(m.bright, f, 0, 3.59, out + .054, w + .071, .055, .061);
  bar(m.frame, f, 0, 3.295, out + .042, w - .019, .041, .042);
  bar(m.strip, f, 0, 3.351, out + .053, w - .091, .021, .022);
  for (const s of pair) {
    bar(m.bronze, f, s * (w / 2 - .057), 3.437, 1.069, .112, .346, 2.211);
    bar(m.bright, f, s * (w / 2 - .028), 3.591, 1.089, .09, .052, 2.226);
    bar(m.frame, f, s * (w / 2 - .199), 3.31, 1.093, .138, .094, 2.141);
  }
  for (const i of run(5)) {
    const u = (i - 2) * (w - 1.116) / 4;
    bar(m.bright, f, u, 3.341, .99, .039, .024, 2.106);
    for (const d of [.426, 1.642]) {
      const c = u + (i === 4 ? -.21 : .21);
      bar(m.frame, f, c, 3.338, d, .189, .03, .174);
      bar(m.lamp, f, c, 3.322, d, .123, .012, .114);
    }
  }
}

function doorway(k: Kit, f: Face, width: number) {
  const { g, m, font } = k;
  const w = width - 1.616, edge = w / 2, inset = -1.257, rail = 2.647;
  const bottom = threshold;
  const crown = 3.424;
  const jamb = (edge + width / 2) * .5;
  for (const s of pair) {
    const a = s * jamb - .404, b = s * jamb + .404;
    plane(m.pale, f, a, b, 0, head, 0);
    pier(k, f, a + .029, b - .029, 0, sill, true);
    pier(k, f, a + .067, b - .067, sill, head);
    for (const y of [sill, 1.43, 2.214, 3.003]) {
      bar(m.granite, f, s * jamb, y, .087, .623, .019, .019);
    }
  }
  jambs(m.granite, f, -edge, edge, bottom, crown, inset);
  plane(m.granite, f, -edge, edge, crown, crown, inset, .056);
  bar(m.granite, f, 0, bottom / 2, -.263, w, bottom, 2.152);
  bar(m.bright, f, 0, bottom - .004, .799, w + .016, .027, .055);
  bar(m.frame, f, 0, crown - .104, inset + .069, w + .011, .207, .211);
  for (const x of [-edge, -1.13, 0, 1.13, edge]) {
    bar(m.bronze, f, x, (bottom + rail) * .5, inset + .044, .102, rail - bottom, .136);
    bar(m.bright, f, x, (rail + crown) * .5, inset + .023, .082, crown - rail, .083);
  }
  for (const y of [rail, bottom + .072, crown - .218]) {
    bar(m.bronze, f, 0, y, inset + .039, w, .113, .138);
  }
  for (const s of pair) {
    const wing = (edge + 1.13) * .5, centre = .565 * s;
    const door = shift(f, centre);
    const side = shift(f, s * wing);
    const sideWidth = edge - 1.13;
    plane(m.window, side, -sideWidth / 2, sideWidth / 2, bottom, rail, inset - .006);
    plane(m.stair, door, -.565, .565, bottom, rail, inset);
    plane(m.pane, side, -sideWidth / 2, sideWidth / 2, rail, crown, inset - .011);
    plane(m.pane, door, -.565, .565, rail, crown, inset - .016);
    for (const y of [bottom + .183, rail - .11]) {
      bar(m.bright, door, 0, y, inset + .072, 1.048, .123, .066);
    }
    for (const d of [-.501, .501]) bar(m.bright, door, d, 1.474, inset + .062, .036, 2.053, .05);
    const handle = -s * .372;
    m.bronze.strut(door(handle, .943, inset + .182), door(handle, 1.874, inset + .182), .046, 10);
    for (const y of [1.015, 1.811]) {
      m.bright.strut(door(handle, y, inset), door(handle, y, inset + .19), .035, 8);
    }
    for (const y of [1.038, 1.122]) {
      plane(m.shade, side, -.5 * sideWidth + .039, .5 * sideWidth - .039, y, y + .023, inset + .007);
      plane(m.shade, door, -.469, .469, y, y + .022, inset + .021);
    }
    bar(m.frame, side, 0, bottom + .121, inset + .037, sideWidth - .065, .174, .095);
    for (const x of [-.473, .473]) {
      bar(m.plinth, side, x, crown - .02, -.71, .128, .069, .133);
      bar(m.lamp, side, x, crown - .053, -.71, .098, .021, .091);
    }
  }
  // Only the present name and the documented street address are used.
  // The former hotel's projecting sign and rooftop board have not survived
  // in a verifiable current view.
  bar(m.plinth, f, 0, 3.464, 2.263, 2.741, .356, .069);
  lettering(g, f, font, '银波大厦', [0, 3.461, 2.296], 1.712, .259, m.bright.material, .033);
  bar(m.bright, f, jamb, 1.771, .107, .578, .411, .042);
  bar(m.blue, f, jamb, 1.77, .133, .546, .381, .021);
  lettering(g, f, font, '吴淞路', [jamb, 1.876, .143], .366, .09, m.stone.material, .009);
  lettering(g, f, font, '80', [jamb, 1.716, .142], .298, .165, m.stone.material, .011);
  canopy(k, f, width - .328);
}

function sideSeal(k: Kit, e: Edge) {
  const { m } = k;
  const left = e.name === 'wusong' ? 2 : 0;
  const start = left * e.width / e.bays;
  for (let i = left; i < e.bays; i++) baseWindow(k, e, i);
  strip(m.pale, e, 0, e.width, head, second, 0);
  lip(m.plinth, e, start, e.width, .484, .528, .074, .013);
  lip(m.stone, e, 0, e.width, head, head + .138, .167);
  lip(m.granite, e, 0, e.width, second - .196, second - .081, .201);
  strip(m.lining, e, 0, e.width, second - .081, second - .042, .015);
  if (e.name !== 'east' && e.name !== 'fude') {
    strip(m.strip, e, 0, e.width, second - .21, second - .185, .19);
  }
}

// A shallow new pavement confined to the two street frontages. The open
// ends stop short of the Fude Road carriageway and the eastern plot line.
function pavement(k: Kit, e: Edge) {
  const { m } = k;
  const start = e.name === 'tiantong' ? .251 : 0;
  const end = e.width - (e.name === 'wusong' ? .183 : 0);
  const d = 4.68;
  strip(m.pavement, e, start, end, floor, floor, d, -.053);
  strip(m.granite, e, start, end, 0, floor, d);
  strip(m.plinth, e, start, end, floor + .002, floor + .002, d - .277, d - .423);
  strip(m.granite, e, start, end, floor + .003, floor + .003, .357, .258);
  for (let i = 0; i < (end - start) / 2; i++) {
    const u = start + .19 + i * 2;
    if (u > end - .19) break;
    plane(m.granite, e.face, u, u + .022, floor + .003, floor + .003, d - .278, d - .422);
  }
}

function channel(k: Kit, f: Face) {
  const { m } = k;
  // Access remains level across the flush metal grate in front of the doors.
  const a = planPoint(f, -2.311, .867), b = planPoint(f, 2.311, .867);
  const line = front(b, a), w = length(a, b);
  bar(m.shadow, line, 0, floor - .015, 0, w, .035, .159);
  for (const s of pair) bar(m.bright, line, 0, floor + .002, s * .075, w, .013, .019);
  for (const j of run(59)) {
    bar(m.alloy, line, (j - 29) * .077, floor + .001, 0, .024, .011, .129);
  }
}

export function streets(k: Kit) {
  for (const e of k.edges) sideSeal(k, e);
  for (const e of [k.west, k.bend, k.north]) pavement(k, e);
  const door = shift(k.west.face, k.west.width / k.west.bays);
  doorway(k, door, 2 * k.west.width / k.west.bays);
  channel(k, door);
}
