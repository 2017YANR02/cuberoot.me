import { front, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { crescent } from './space-shanghai-w-hotel';
import { ground, hotelKit, perimeter, point, type Hotel } from './space-shanghai-w-hotel-kit';
import type { Vec3 } from './space-state';

// W Shanghai, Lüshun Road. The arrival photograph shows a pale panelled
// head and narrow folded-metal screens between the fixed glass lights.
// https://newtoto.ru/wa-data/public/site/catalogs/projects_06.pdf#page=7
// https://cache.marriott.com/marriottassets/marriott/SHAWH/shawh-entrance-0633-hor-feat.jpg
const underside = 3.82;

function transom({ m, batch }: Hotel, ring: Plan) {
  // The fascia sits above both door heads and below the existing curved
  // canopy. Miter against the complete surveyed arc, including both ends.
  const rows = [
    [-.012, underside], [.138, underside], [.231, underside + .067],
    [.231, 4.771], [.184, 4.82], [-.012, 4.82],
  ].map(([d, y]) => perimeter(ring, d).slice(34, 47).map(p => point(p, y)));
  const silver = batch(m.silver), bronze = batch(m.bronze), gold = batch(m.gold);
  const skin = [bronze, gold, silver, gold, bronze];
  for (let j = 0; j < skin.length; j++) {
    const a = rows[j], b = rows[j + 1];
    for (let i = 0; i < a.length - 1; i++) {
      skin[j].quad(a[i], b[i], b[i + 1], a[i + 1]);
    }
  }
  for (const i of [0, rows[0].length - 1]) {
    const [a, b, c, d, e, f] = rows.map(row => row[i]);
    if (i !== 0) {
      bronze.quad(a, b, c, d);
      bronze.quad(a, d, e, f);
    } else {
      bronze.quad(d, c, b, a);
      bronze.quad(f, e, d, a);
    }
  }
  for (let i = 1; i < rows[0].length - 1; i++) {
    bronze.strut(rows[2][i], rows[3][i], .018);
  }
}

function screens({ m, box, batch }: Hotel, f: Face) {
  // Twin banks of open chevrons. Each polished crest folds back into the
  // uprights. They run only across fixed glazing, clear of both doorways.
  const gold = batch(m.gold), bronze = batch(m.bronze);
  const low = ground - .004, high = underside - .017;
  // The west apron recedes 32 mm from the glass. Keep even the rear
  // corners of these shoes on the existing raised stone.
  for (const x of [-.31, 0, .31]) {
    box(f, [.043, high - low, .094], [x, (high + low) / 2, .086], m.bronze);
  }
  for (let i = 0; i < 9; i++) {
    const y = ground + .142 + .381 * i;
    const fin = (u: number) => {
      const h = y + Math.abs(u) * .613;
      return [f(u, h, .049), f(u, h + .03, .124), f(u, h + .068, .124), f(u, h + .098, .049)];
    };
    for (const a of [-.31, 0]) {
      const l = fin(a), r = fin(a + .31);
      bronze.quad(l[0], r[0], r[1], l[1]);
      gold.quad(l[1], r[1], r[2], l[2]);
      bronze.quad(l[2], r[2], r[3], l[3]);
      bronze.quad(l[3], r[3], r[0], l[0]);
    }
  }
  // Two small lenses clear the centre rib. Fold their bezels into the
  // underside of the header and keep both light faces pointing down.
  box(f, [.635, .028, .106], [0, underside - .006, .075], m.gold);
  for (const x of [-.16, .16]) {
    const rim = (w: number, d: number, h: number) => [
      f(x - w, underside - h, .075 - d), f(x + w, underside - h, .075 - d),
      f(x + w, underside - h, .075 + d), f(x - w, underside - h, .075 + d),
    ] as const;
    const a = rim(.123, .041, .017), b = rim(.112, .03, .026);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      gold.quad(a[i], a[j], b[j], b[i]);
    }
    batch(m.led).quad(...b);
  }
}

// A second mat belongs to the revolving entrance. Its woven mark faces
// the arriving guest. The original mat and ground lamps flank the slider.
// https://princeoftravel.com/reviews/w-shanghai-the-bund/
// https://hk.trip.com/moments/detail/shanghai-2-120542416/
function doorMat({ m, box, batch }: Hotel, f: Face, slider: Face) {
  // One of the two existing planters beside the slider sits directly on
  // the approach to the drum. Set the mat out from its widest rim.
  const [x, , z] = f(0, 0), [a, , b] = f(1, 0);
  const [px, , pz] = slider(6.15, ground, 1.37);
  const left = -1.54, right = (px - x) * (a - x) + (pz - z) * (b - z) - .49;
  const centre = (left + right) / 2;
  box(f, [right - left, .011, 1.6], [centre, ground + .004, 2.47], m.charcoal);
  const mark = batch(m.silver);
  for (const sign of [-1, 1]) {
    const p = (u: number, d: number) => f(centre + sign * u * .84, ground + .012, 2.47 + d * .84);
    const tri = (l: Vec3, mid: Vec3, r: Vec3) => {
      if (sign < 0) mark.triangle(l, mid, r);
      else mark.triangle(r, mid, l);
    };
    const peak = p(0, -.49), heel = p(.302, .085), inset = p(0, -.153);
    const toe = p(.337, .525), outer = p(.792, -.467);
    tri(peak, heel, inset);
    tri(heel, p(.275, .525), inset);
    tri(heel, toe, p(.275, .525));
    tri(heel, p(.527, -.467), outer);
    tri(heel, outer, toe);
  }
}

export const wHotel26: ShanghaiSite = {
  key: 'north26W', ways: [], requires: [442978944],
  build(lots, material, font) {
    const hotel = hotelKit(lots, material, font);
    const ring = crescent(hotel.outline(442978944));
    // The tower's aluminium finish draws a repeating cladding joint. Here
    // the actual panel seams are modelled and the woven mark is continuous.
    hotel.m.silver = material(0xccc8bc, .275, .454, .108);
    hotel.m.silver.name = 'W entry | satin facing';
    hotel.m.bronze.name = 'W entry | bronze channels';
    hotel.m.gold.name = 'W entry | folded brass fins';
    hotel.m.led.name = 'W entry | downlights';
    hotel.m.charcoal.name = 'W entry | woven mat';
    transom(hotel, ring);
    for (const i of [35, 37, 40, 43, 45]) screens(hotel, front(ring[i], ring[i + 1]));
    doorMat(hotel, front(ring[38], ring[40]), front(ring[41], ring[43]));
    const group = hotel.done();
    group.name = 'W Shanghai | Lüshun Road entrance fittings';
    return group;
  },
};
