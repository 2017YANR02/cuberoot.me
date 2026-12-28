import { DoubleSide } from 'three';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { both, frame, guest, level, pi, riverSetback, waldorfSite } from './space-shanghai-qiantan-waldorf-kit';
import { Members } from './space-shanghai-tower-members';

// The straight runs end before the curved glazing and south-facing sun decks.
// Stations use the numbering of bays() on the west wing. Keep the open north
// corner, third-floor pool, fitted king room and top-floor restaurant intact.
const lastBay = [20, 20, 15, 14, 13, 12, 11, 10, 9];

const deckHeight = .039;

// The deck ends bed into the original partition fins. Only the narrower
// ceiling needs side returns where the fins slope away from the boards.
function boards(oak: Members, bay: Face, soffit: number) {
  const lip = -.25, back = -guest.reveal + .04;
  const w = guest.pitch / 2 - .065;
  const left = bay(-w, deckHeight, lip), right = bay(w, deckHeight, lip);
  oak.quad(left, right, bay(w, deckHeight, back), bay(-w, deckHeight, back));
  oak.quad(bay(-w, 0, lip), bay(w, 0, lip), right, left);
  const half = guest.pitch / 2 - .4, y = soffit - .091;
  const a = bay(-half, y, lip), b = bay(half, y, lip);
  const c = bay(half, y, back), d = bay(-half, y, back);
  const l = bay(-half, soffit, lip), r = bay(half, soffit, lip);
  oak.quad(d, c, b, a);
  oak.quad(a, b, r, l);
  oak.quad(a, l, bay(-half, soffit, back), d);
  oak.quad(b, c, bay(half, soffit, back), r);
}

// Hilton's river-view rooms and the existing king room set the proportions.
// Loft the cushion and reclined back together. The bent straps supporting
// the armrests leave the deck visible between the feet.
function chair(f: Face, linen: Members, bronze: Members) {
  const section = (x: number) => [
    f(x, .295, .301), f(x, .457, .337), f(x, .442, -.184),
    f(x, .846, -.247), f(x, .827, -.376), f(x, .295, -.302),
  ];
  const left = section(-.343), right = section(.343);
  for (let i = 0; i < left.length; i++) {
    const j = (i + 1) % left.length;
    linen.quad(left[i], right[i], right[j], left[j]);
  }
  linen.quad(left[0], left[1], left[2], left[5]);
  linen.quad(left[5], left[2], left[3], left[4]);
  linen.quad(right[5], right[2], right[1], right[0]);
  linen.quad(right[4], right[3], right[2], right[5]);
  for (const s of both) {
    const a = f(s * .32, .574, .212), b = f(s * .355, .534, .168);
    const c = f(s * .32, .665, -.26), d = f(s * .355, .607, -.211);
    bronze.quad(f(s * .303, 0, .312), a, b, f(s * .266, 0, .278));
    bronze.quad(a, c, d, b);
    bronze.quad(c, f(s * .303, 0, -.307), f(s * .266, 0, -.27), d);
  }
}

function sideTable(table: Face, bronze: Members) {
  const h = .469;
  // Crossed supports and the two-sided top keep a readable silhouette
  // through the glass without adding a second disc under every table.
  bronze.quad(table(-.068, 0), table(.068, 0), table(.039, h), table(-.039, h));
  bronze.quad(table(0, 0, -.068), table(0, 0, .068), table(0, h, .039), table(0, h, -.039));
  const ring = Array.from({ length: 8 }, (_, i) => table(.292 * Math.cos(i * pi / 4), h, .292 * Math.sin(i * pi / 4)));
  for (let i = 1; i < ring.length - 1; i++) bronze.triangle(ring[0], ring[i + 1], ring[i]);
}

export const qiantanWaldorfRiverDetails: ShanghaiSite = {
  key: 'qiantanWaldorfRiverDetails',
  ways: [],
  requires: [1064509399],
  build(lots, material, font) {
    const site = waldorfSite(lots, material, font);
    const { g, m, west } = site;
    g.group.name += ' River loggias';
    m.bronze.name = g.group.name + ' Bronze fittings';
    m.linen.name = g.group.name + ' Woven seating';
    m.oak.name = g.group.name + ' Deck and soffit';
    m.bronze.side = DoubleSide;
    const oak = new Members(g, m.oak), linen = new Members(g, m.linen), bronze = new Members(g, m.bronze);
    lastBay.forEach((last, row) => {
      const floor = row + 4, y = level(floor), soffit = level(floor + 1) - y - .54;
      for (let j = 1; j <= last; j++) {
        const x = 1 + guest.pitch * (j + .5);
        if (floor === guest.floor && Math.abs(x - guest.centre) < guest.pitch / 2) continue;
        const bay = frame(west, x, y, -riverSetback);
        boards(oak, bay, soffit);
        for (const t of [-.25, 0, .25]) {
          const u = t * guest.pitch;
          bronze.quad(bay(u - .012, 0, -.193), bay(u + .012, 0, -.167),
            bay(u + .012, 1.08, -.167), bay(u - .012, 1.08, -.193));
        }
        const deck = frame(bay, 0, deckHeight, -guest.reveal);
        const offset = Math.sin(j * 5.37 + floor * 3.91);
        const side = (j + 2 * floor) % 5 < 2 ? -1 : 1;
        for (const s of both) {
          const depth = s === side ? .636 + offset * .058 : .946 - offset * .087;
          chair(frame(deck, s * 2.169, 0, depth, s * (1.127 + offset * .139)), linen, bronze);
        }
        sideTable(frame(deck, side * (2.15 - offset * .115), 0, 1.538), bronze);
      }
    });
    oak.flush();
    linen.flush();
    bronze.flush();
    return site.group();
  },
};
