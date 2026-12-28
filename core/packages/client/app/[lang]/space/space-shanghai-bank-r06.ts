import { between, block, length, localFace, panel, planPoint, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua Jingbin, block 10-2. The housing bureau plan labels the middle
// of the three southern slabs 5#, 27F. The OSM height is a 12 m fallback.
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// https://www.openstreetmap.org/way/1269024700
// CSCEC photos 2, 3 and 6: 24 rows inside the offset white frame, one
// exposed transition row, and two storeys behind unequal portal frames.
// https://www.shzjy.com/Project/Info/10198
const way = 1269024700;
const grade = .21, plinth = grade + 6.9, pitch = 3, frame = plinth + pitch;
const deck = frame + 24 * pitch, parapet = deck + 1.45;

function tower(lots: Lot, material: MaterialFactory) {
  const { g, outline, finish, group } = block('Yaohua Jingbin tower 5', [-2657.6, 9358.925], lots, material);
  const [sw, se, ne, nw] = outline(way);
  const [x, z] = between(between(sw, ne, .5), between(se, nw, .5), .5);
  const bearing = Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
  const w = (length(sw, se) + length(nw, ne)) / 4;
  const d = (length(sw, nw) + length(se, ne)) / 4;
  const axis = localFace(x, z, bearing);
  const south = localFace(...planPoint(axis, 0, d), bearing);
  const west = localFace(...planPoint(axis, -w), bearing + Math.PI / 2);
  const north = localFace(...planPoint(axis, 0, -d), bearing + Math.PI);
  const east = localFace(...planPoint(axis, w), bearing - Math.PI / 2);
  const m = {
    white: new Members(g, exteriorFinish(finish('ivory precast frame', 0xe6e5df, .09, .56, .116), 'aluminium')),
    alloy: new Members(g, finish('warm graphite frames', 0x403e3d, .54, .35, .036)),
    vent: new Members(g, exteriorFinish(finish('ventilated screens', 0x454950, .38, .49, .024), 'louvre')),
    grey: new Members(g, finish('grey return panels', 0x969ea4, .34, .48, .058)),
    recess: new Members(g, finish('balcony recess', 0x242c33, .2, .57, .017)),
    window: new Members(g, curtain(finish('apartment glazing', 0x536675, .26, .24, .018), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('balcony glass', 0x8197a2, .19, .15, .012))),
    curtain: new Members(g, finish('linen blinds', 0xbead96, .04, .84, .124)),
    warm: new Members(g, finish('warm room lights', 0xffd29a, .06, .51, .89)),
    cool: new Members(g, finish('cool room lights', 0xd3e6f5, .07, .47, .69)),
  };
  const box = (mat: Members, f: Face, u: number, y: number, out: number, width: number, h: number, depth: number) =>
    panel(g, f, [width, h, depth], [u, y, out], mat.material);
  function complete() {
    for (const batch of Object.values(m)) batch.flush();
    return group();
  }
  return { m, axis, south, north, west, east, w, d, box, complete };
}
type Tower = ReturnType<typeof tower>;

// Local facades read left to right from outside. UVs count panes and
// storeys to keep the apartment shader aligned with the physical floors.
function face(m: Members, f: Face, a: number, b: number, lo: number, hi: number, d: number,
  u = 0, v = 0, count = 1, floors = 1) {
  m.quad(f(b, lo, d), f(b, hi, d), f(a, hi, d), f(a, lo, d), u, v, u + count, v + floors);
}

// Only the exposed faces of a channel. The back meets the glazing plane,
// and the ends terminate against piers rather than overlapping box caps.
function band(m: Members, f: Face, a: number, b: number, y: number, h: number, front: number, back: number) {
  face(m, f, a, b, y, y + h, front);
  m.quad(f(a, y + h, front), f(b, y + h, front), f(b, y + h, back), f(a, y + h, back));
  m.quad(f(a, y, back), f(b, y, back), f(b, y, front), f(a, y, front));
}

function rail(k: Tower, f: Face, a: number, b: number, y: number, out: number, back: number) {
  const { m } = k;
  face(m.clear, f, a, b, y, y + .91, out);
  for (const u of [a, b]) {
    m.clear.quad(f(u, y, out), f(u, y + .91, out), f(u, y + .91, back), f(u, y, back));
  }
  face(m.alloy, f, a, b, y + .875, y + .954, out + .016);
  const panes = Math.max(2, Math.round((b - a) / 1.17));
  for (let i = 0; i <= panes; i++) {
    const u = a + (b - a) * i / panes;
    face(m.alloy, f, u - .023, u + .023, y, y + .888, out + .021);
  }
}

const roomSeed = (unit: number, row: number) =>
  ((unit + 61) * (row + 13) * 31 + row * row * 17 + unit * 139) % 137;

// Individual occupied flats have a second wall behind the clear pane.
// Lamps, blinds and the unlit strip at the sill remain in exported meshes
// even in viewers without the Shanghai apartment shader.
function apartment(k: Tower, f: Face, a: number, b: number, y: number, depth: number, unit: number, row: number) {
  const { m } = k;
  const lo = y + .21, hi = y + pitch - .18;
  const u = 417 + 7 * unit, v = row + 33;
  const seed = roomSeed(unit, row);
  const panes = Math.max(2, Math.round((b - a) / 1.05));
  if (seed < 33) {
    const glow = seed % 5 ? m.warm : m.cool, rear = depth - .48;
    face(m.clear, f, a, b, lo, hi, depth);
    face(m.curtain, f, a, b, lo, hi, rear);
    const blind = (b - a) * (.14 + (seed % 4) * .087);
    const l = seed % 2 ? a + blind : a + .08, r = seed % 2 ? b - .075 : b - blind;
    face(glow, f, l, r, lo + .49, hi - .27, rear + .039);
    face(m.recess, f, l, r, lo + .39, lo + .59, rear + .093);
    if (seed % 3) face(m.curtain, f, l, r, hi - .63, hi - .126, depth - .078);
    for (const edge of [a, b]) {
      const near = edge === a ? rear : depth, far = edge === a ? depth : rear;
      m.alloy.quad(f(edge, lo, near), f(edge, hi, near), f(edge, hi, far), f(edge, lo, far));
    }
  } else {
    face(m.window, f, a, b, lo, hi, depth, u, v, panes);
    if (seed % 9 === 0) face(m.curtain, f, a, a + (b - a) * .43, lo + 1.55, hi, depth + .034);
  }
  for (let p = 1; p < panes; p++) {
    const x = a + (b - a) * p / panes;
    face(m.alloy, f, x - .036, x + .036, lo, hi, depth + .055);
  }
}

// The bronze corner projects past tower 4's silhouette when seen from
// the opposite bank. Separate its loggia, flanking return and narrow
// ventilated window stack instead of carrying the white bands across it.
function easternLoggia(k: Tower, outer: number, row: number, y: number) {
  const { m, south: f, w, box } = k;
  const a = outer + .14, b = w - 1.69;
  band(m.alloy, f, outer, w - .11, y - .175, .71, -.312, -1.232);
  apartment(k, f, a, b, y, -1.124, 17, row);
  const railStart = a + .78;
  rail(k, f, railStart, b - .07, y + .54, -.346, -1.094);
  box(m.grey, f, (railStart + b) / 2, y + 1.492, -.342, b - railStart, .062, .082);
  box(m.alloy, f, railStart, y + 1.48, -.719, .075, .091, .804);
  face(m.vent, f, a, a + .42, y + .54, y + 2.79, -.641);
  face(m.grey, f, a + .39, a + .473, y + .53, y + 2.83, -.61);
  face(m.alloy, f, a + .43, b, y + 2.468, y + 2.574, -1.037);
  // At a grazing angle the room is hidden behind the balcony side.
  // Give the inward-facing cheek the same light as the occupied room.
  const light = roomSeed(17, row);
  const cheek = (mat: Members, u: number, lo: number, hi: number, front: number, back: number) =>
    mat.quad(f(u, lo, front), f(u, hi, front), f(u, hi, back), f(u, lo, back));
  cheek(m.alloy, b, y + .53, y + 2.83, -.327, -1.21);
  if (light < 33) {
    cheek(light % 5 ? m.warm : m.cool, b - .024, y + 1.25, y + 2.53, -.451, -1.18);
    cheek(m.clear, b - .045, y + 1.15, y + 2.63, -.439, -1.19);
  }
  apartment(k, f, w - 1.42, w - .26, y, -.587, 18, row);
  face(m.vent, f, w - 1.42, w - .26, y + .48, y + 1.01, -.41);
  for (let slat = 0; slat < 5; slat++) {
    const h = y + .531 + .103 * slat;
    face(m.grey, f, w - 1.394, w - .288, h, h + .035, -.378);
  }
  face(m.alloy, f, w - 1.42, w - .26, y + 2.433, y + 2.545, -.496);
}

function southFront(k: Tower) {
  const { w, m, south: f, box } = k;
  const outer = -w + 2 * w * .862, left = -w + 1.03, right = outer - 1;
  // Alternating open and enclosed balconies. The two wider glazed groups
  // step up at the sill, a characteristic interruption of the white bands.
  const at = (fraction: number) => left + fraction * (right - left);
  const cuts = [0, .054, .15, .32, .497, .67, .845, 1].map(at);
  const edge = (u: number, span: number) => box(m.white, f, u, (frame + parapet) / 2, -.553,
    span, parapet - frame, 1.21);
  edge(-w + .515, 1.03);
  edge(outer - .5, 1);
  box(m.white, f, (left + right) / 2, deck + .634, -.537, right - left, 1.632, 1.178);
  for (let i = 0; i < 7; i++) {
    const a = cuts[i], b = cuts[i + 1], mid = (a + b) / 2;
    const vent = i > 0 && i % 2 === 0;
    if (vent) {
      box(m.vent, f, mid, (plinth + deck) / 2, -.56, 1.154, deck - plinth, .87);
      for (const s of [-1, 1]) box(m.alloy, f, mid + s * .61, (plinth + deck) / 2, -.57, .106, deck - plinth, .98);
    }
    if (i !== 0) box(m.alloy, f, a, (plinth + deck) / 2, -.605, .145, deck - plinth, .999);
  }

  for (let row = 0; row < 25; row++) {
    const y = plinth + row * pitch;
    band(m.white, f, left, right, y - .177, row === 1 ? 1.165 : .55, -.004, -1.19);
    for (let i = 0; i < 7; i++) {
      const a = cuts[i] + .063, b = cuts[i + 1] - .063;
      if (i > 0 && i % 2 === 0) {
        const mid = (a + b) / 2;
        apartment(k, f, a, mid - .61, y, -.69, i * 2, row);
        apartment(k, f, mid + .61, b, y, -.69, i * 2 + 1, row);
        // A stack of dark condenser grilles separates paired sliding doors.
        for (let slot = 0; slot < 6; slot++) {
          const h = y + .63 + .36 * slot;
          face(m.grey, f, mid - .525, mid + .525, h, h + .056, -.094);
        }
        for (const l of [a, mid + .69]) face(m.alloy, f, l, l + 1.17, y + 1.21, y + 1.288, -.543);
      } else {
        const enclosed = i === 3 || i === 5;
        apartment(k, f, a, b, y, enclosed ? -.8 : -1.044, i * 2, row);
        if (enclosed && row !== 1) {
          band(m.white, f, a - .07, b + .07, y + .371, .431, .009, -.81);
        }
        if (i !== 0) {
          const base = row === 1 ? .988 : enclosed ? .804 : .376;
          rail(k, f, a + .049, b - .049, y + base, -.081, -.769);
        }
      }
    }
    easternLoggia(k, outer, row, y);
  }
  for (const u of [outer + .056, w - 1.54, w - .14]) {
    box(m.alloy, f, u, (deck + plinth) / 2, -.777, .218, deck - plinth, 1.12);
  }
}

function endWall(k: Tower, river: boolean) {
  const { m, d, box } = k;
  const f = river ? k.west : k.east;
  const sign = river ? 1 : -1;
  const high = parapet - .15, low = plinth, mid = (high + low) / 2;
  // The west end carries a pale shear wall with a narrow vertical joint;
  // behind the step is a full stack of recessed, river-facing loggias.
  const split = river ? .54 : .87;
  const recess = river ? -.23 : -.49;
  box(m.white, f, sign * (d + split) / 2, mid, -.197, d - split, high - low, .482);
  box(m.recess, f, sign * (split - .48), mid - .49, -.64, .978, high - low - .98, .38);
  // Keep this backing behind both the window plane and the fitted rooms.
  box(m.grey, f, -sign * 3.55, mid - .13, recess - 1.53, 5.869, high - low - .26, .42);
  for (const v of [split + .13, d - .128]) {
    box(m.grey, f, sign * v, mid, .037, .134, high - low, .085);
  }
  const slot = sign * (split + 1.55);
  box(m.recess, f, slot, mid, .05, river ? .205 : .124, high - low - 1.31, .063);
  box(m.white, f, slot - .118, mid, .061, .071, high - low - 1.3, .078);
  for (let row = 0; row < 25; row++) {
    const y = plinth + pitch * row;
    const a = river ? -5.58 : 1.39, b = river ? -1.39 : 5.58;
    if (row % 2 === 1) face(m.grey, f, river ? split : -d, river ? d : -split, y - .02, y + .026, .048);
    face(m.window, f, -.41, .405, y + .42, y + 2.47, -.422, river ? 614 : 633, row + 4);
    band(m.grey, f, a, b, y - .194, .65, recess + .08, recess - .87);
    apartment(k, f, a + .085, b - .07, y, recess - .69, river ? 21 : 22, row);
    rail(k, f, a + .11, b - .1, y + .47, recess + .017, recess - .65);
    face(m.recess, f, a + .082, b - .072, y + 2.56, y + 2.81, recess - .082);
    face(m.vent, f, sign * -3.45 - .355, sign * -3.45 + .355, y + 1.42, y + 2.63, recess - .58);
  }
  for (const u of [-d + .43, -1.01]) {
    box(m.grey, f, sign * u, mid - .061, recess - .317, .951, high - low - .122, .94);
  }
  for (const u of [-5.54, -1.43]) box(m.alloy, f, sign * u, mid - .51, recess + .064, .144, high - low - 1.02, .367);
  box(m.grey, f, -sign * 3.5, deck + .571, recess - .44, 5.8, 1.069, 1.22);
}

function gardenSide(k: Tower) {
  const { m, north: f, w, box } = k;
  // Plan 10-2 has a recessed northern court between two projecting ends.
  // The white return beside the lift and the kitchen stacks face the garden.
  const notch = 8.61;
  box(m.recess, f, 0, (plinth + deck) / 2, -3.41, w * 2 - 2.66, deck - plinth, .27);
  for (const s of [-1, 1]) {
    box(m.grey, f, s * (notch - .03), (plinth + deck) / 2, -1.44, .42, deck - plinth, 2.88);
    box(m.white, f, s * (w - .57), (plinth + deck) / 2, -.71, 1.129, deck - plinth, 1.55);
    const a = s < 0 ? -w + .99 : notch + .17, b = s < 0 ? -notch - .17 : w - .99;
    for (const u of [.28, .55, .76]) box(m.alloy, f, a + (b - a) * u, (plinth + deck) / 2, -.477, .178, deck - plinth, .854);
    for (let row = 0; row < 25; row++) {
      const y = plinth + row * pitch;
      band(m.grey, f, a, b, y - .163, .895, -.076, -1.06);
      face(m.window, f, a, b, y + .52, y + 2.88, -.784, 724 + s * 26, row + 51, 8);
      const c = a + .28 * (b - a);
      face(m.vent, f, c + .055, c + .861, y + .78, y + 2.867, -.211);
      face(m.alloy, f, a, b, y + 1.471, y + 1.532, -.192);
      const x = s * 4.39;
      face(m.window, f, x - 3.71, x + 3.71, y + .2, y + 2.79, -2.984, 789 + s * 9, row + 22, 6);
      band(m.alloy, f, x - 3.89, x + 3.89, y - .235, .775, -2.434, -3.1);
      const lit = (row * row * 7 + row * (19 + s * 5) + 43) % 97;
      if (lit < 29) {
        const pos = x + (lit % 5 - 2) * 1.23;
        face(lit % 4 ? m.warm : m.cool, f, pos - .68, pos + .68, y + .82, y + 2.46, -2.951);
        face(m.curtain, f, pos - .68, pos - .325, y + .802, y + 2.49, -2.916);
      }
    }
  }
  box(m.white, f, 0, (deck + plinth) / 2, -2.62, 1.18, deck - plinth, .996);
  for (const x of [-6.81, -2.19, 2.19, 6.81]) box(m.grey, f, x, (deck + plinth) / 2, -2.73, .219, deck - plinth, .69);
}

function pedestal(k: Tower) {
  const { w, d, m, axis, north, south, box } = k;
  const floor2 = grade + 3.77;
  box(m.recess, axis, 0, grade - .375, 0, w * 2 + .22, .75, d * 2 + .22);
  box(m.grey, axis, 0, grade - .133, 0, w * 2 + 1.08, .318, d * 2 + 1.18);
  box(m.grey, axis, 0, floor2 - .19, 0, w * 2 - 1.41, .38, d * 2 - 1.36);
  box(m.recess, axis, 0, plinth - .138, 0, w * 2 - .2, .276, d * 2 - .23);
  box(m.alloy, axis, 0, grade + 3.33, 0, w * 2 - 3.74, 6.65, 3.48);
  for (const f of [north, south]) {
    const split = f === south ? -5.11 : 5.11;
    for (const [a, b] of [[-w, split - 1.71], [split + 1.71, w]]) {
      const span = b - a, cx = (a + b) / 2, modules = Math.round(span / 1.51);
      for (const u of [a + .53, b - .53]) box(m.white, f, u, grade + 3.267, -.143, 1.06, 6.534, 1.56);
      box(m.white, f, cx, plinth - .368, -.14, span, .94, 1.584);
      face(m.clear, f, a + .32, b - .32, grade, plinth - .47, -1.041);
      for (let i = 1; i < modules; i++) {
        box(m.alloy, f, a + span * i / modules, grade + 3.21, -1.04, .11, 6.42, .194);
      }
      box(m.vent, f, cx, floor2 - .096, -.796, span - 2.1, .48, .585);
      for (let i = 1; i < modules; i += 3) {
        const u = a + span * (i + .2) / modules;
        box(m.curtain, f, u, grade + 3.34, -3.22, .68, 6.68, .77);
        box(m.warm, f, u, floor2 - .46, -2.44, 1.43, .096, .22);
        if (u < b - 2.14) {
          face(m.warm, f, u + .46, u + 1.94, grade + 1.21, floor2 - .63, -3.29);
          face(m.curtain, f, u + .38, u + .89, grade + 1.09, floor2 - .56, -3.12);
          box(m.alloy, f, u + 1.12, grade + 1.08, -2.7, 2.12, .125, .754);
        }
      }
    }
    face(m.clear, f, split - 1.74, split + 1.74, grade, plinth, -2.33);
    box(m.alloy, f, split, grade + 1.61, -2.27, .104, 3.22, .212);
    box(m.recess, f, split, grade + 3.32, -.5, 3.67, .18, 3.95);
    box(m.warm, f, split, grade + 3.22, .47, 2.62, .071, .125);
    box(m.warm, f, split, grade + 2.27, -3.97, 2.99, 1.62, .12);
    box(m.curtain, f, split - .99, grade + 1.78, -3.79, .347, 3.28, .266);
  }
  for (const f of [k.east, k.west]) {
    face(m.window, f, -d, d, grade, plinth, -1.07, f === k.west ? 892 : 901, 1, 8, 2);
    for (const u of [-d + .45, .26, d - .45]) box(m.grey, f, u, grade + 3.41, -.51, .88, 6.82, 1.066);
    for (const y of [floor2, plinth - .27]) box(m.alloy, f, 0, y, -.62, 2 * d - .96, .37, .985);
    for (let i = 1; i < 8; i++) {
      if (i !== 4) box(m.alloy, f, d * (i / 4 - 1), grade + 3.31, -1.049, .113, 6.58, .216);
    }
    for (const s of [-1, 1]) {
      box(m.recess, f, s * (d - .93), grade + 3.32, -.85, 1.12, 6.6, 1.32);
      box(m.warm, f, s * 3.21, floor2 - .362, -.93, 3.06, .076, .094);
    }
  }
}

function roofline(k: Tower) {
  const { m, axis, w, d, box } = k;
  // The paired projecting rear cores continue above the slab. Their
  // metal screens and the two dark raised plant rooms break the skyline.
  box(m.grey, axis, 0, deck - .168, 1.16, w * 2 - .14, .336, d * 2 - 2.37);
  for (const s of [-1, 1]) {
    box(m.grey, axis, s * 13.57, deck - .213, -d + 1.38, 10.22, .426, 2.85);
    box(m.alloy, axis, s * 13.54, deck + .355, -d + .16, 10.31, .71, .24);
    const x = s < 0 ? -8.8 : 8.28, h = s < 0 ? 3.59 : 3.1;
    box(m.vent, axis, x, deck + h / 2, -.37, 6.98, h, 5.24);
    box(m.alloy, axis, x, deck + h + .05, -.37, 7.22, .13, 5.42);
    for (let i = -2; i <= 2; i++) box(m.grey, axis, x + i * 1.25, deck + h * .51, 2.29, .142, h * .92, .128);
    for (const z of [-2.38, 2.02]) {
      box(m.alloy, axis, s * 14.69, deck + 2.94, z, 4.86, .141, .157);
      for (let i = -3; i <= 3; i++) box(m.alloy, axis, s * 14.69 + i * .79, deck + 1.485, z, .095, 2.97, .115);
    }
    for (const u of [12.29, 17.08]) box(m.alloy, axis, s * u, deck + 2.958, -.18, .127, .139, 4.51);
    for (let i = -3; i <= 3; i++) {
      box(m.vent, axis, s * 17.057, deck + 1.453, i * .606 - .18, .084, 2.909, .072);
    }
    box(m.grey, axis, s * 14.69, deck + .91, 0, 3.81, 1.82, 2.94);
    for (let i = -2; i <= 2; i++) box(m.recess, axis, s * 14.69, deck + 1.86, i * .47, 3.38, .087, .184);
  }
  box(m.grey, axis, 0, deck + .38, -d + 2.77, 17.4, .774, .31);
  box(m.alloy, axis, w - 2.45, deck + .99, d - .54, 4.61, .118, .156);
  for (let i = 0; i <= 4; i++) box(m.alloy, axis, w - .20 - i * 1.125, deck + .49, d - .54, .087, .98, .088);
}

export const bankR06: ShanghaiSite = {
  key: 'bankR06',
  ways: [way],
  build(lots, material) {
    const k = tower(lots, material);
    pedestal(k);
    southFront(k);
    endWall(k, true);
    endWall(k, false);
    gardenSide(k);
    roofline(k);
    return k.complete();
  },
};
