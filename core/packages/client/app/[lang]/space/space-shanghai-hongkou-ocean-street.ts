import type { Face } from './space-shanghai-block';
import {
  edgeX, gapX, oceanKit, signs, street, type Ocean,
} from './space-shanghai-bund-ocean-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Ocean Plaza at 378 East Daming Road, west of the former dockyard office.
// The contractor's photograph and the view from Taiping Road establish the
// stone piers and paired glazing. Joint spacing, flashings and fittings are
// estimates fitted to the existing squareCorners and oceanArrival sections.
// https://m.chinahongrun.com/index.php?a=show&c=index&catid=76&id=6114&m=content
// https://m.thepaper.cn/newsDetail_forward_9047068

const courses = [1.55, 2.455, 3.36, 4.265, 5.17, 6.075, 6.98, 7.885];

function pier({ m, part }: Ocean, x: number, half: number, depth: number,
  section: 'full' | 'portal' | 'above' = 'full') {
  // Terminate both returns inside the front strip, past the granite plane.
  const back = section === 'portal' ? .352 : -.107, front = depth + .002;
  // Wrap each horizontal joint around the exposed returns. Keep the
  // address plate between courses. At the entrance, the projecting
  // jamb carries the lower four courses in place of the pier behind it.
  const levels = section === 'portal' ? courses.slice(0, 4)
    : section === 'above' ? courses.slice(4) : courses;
  for (const y of levels) {
    part(m.dark, street, x, y, front, 2 * half + .012, .013, .009);
    for (const s of signs) {
      part(m.dark, street, x + s * (half + .001), y, (back + front) / 2,
        .009, .012, front - back);
    }
  }
}

function sill({ m, part }: Ocean, a: number, b: number, side: number) {
  const x = side * (a + b) / 2, width = b - a;
  // The recessed glass sits 142 mm behind the survey face. Fold a sloping
  // sill over the granite upstand and turn the outer edge down clear of it.
  const slope: Face = (u, y, d = 0) => street(u, y - .13 * (d + .14), d);
  part(m.silver, slope, x, .526, -.039, width, .024, .211);
  part(m.sash, street, x, .473, .063, width + .004, .068, .023);
  part(m.dark, street, x, .553, -.124, width - .012, .04, .043);
}

function canopyFixings({ m, part, g }: Ocean, s: number) {
  // Both stays meet outside the edge of the pier. A short steel arm
  // transfers that joint onto the stone face, clear of the vision glass.
  const arm = s * 4.765, pad = s * (gapX + .426);
  part(m.sash, street, pad, 6.8, .368, .257, .429, .048);
  part(m.silver, street, (pad + arm) / 2, 6.8, .419, Math.abs(arm - pad) + .116, .125, .091);
  m.sash.strut(street(pad, 6.644, .387), street(arm, 6.797, .417), .068);
  for (const y of [6.659, 6.941]) {
    for (const u of [pad - .083, pad + .083]) {
      g.beam(street(u, y, .386), street(u, y, .416), .036, m.silver.material, .036, true);
    }
  }
  for (const d of [1.64, 4.894]) {
    part(m.sash, street, arm, 4.71, d, .108, .235, .17);
    for (const t of signs) {
      part(m.silver, street, arm + t * .06, 4.818, d, .029, .191, .122);
    }
    g.beam(street(arm - .091, 4.816, d), street(arm + .091, 4.816, d),
      .064, m.sash.material, .064, true);
  }
}

export const oceanStreet: ShanghaiSite = {
  key: 'hongkouOceanStreet',
  ways: [],
  requires: [446937832],
  build(lots, material, font) {
    const k = oceanKit(lots, material, font);
    k.g.group.name = 'Ocean Plaza street frontage';
    k.m.dark.material.name = 'Ocean Plaza stone joints and window seals';
    k.m.silver.material.name = 'Ocean Plaza folded sills and stay fittings';
    k.m.sash.material.name = 'Ocean Plaza drip edges and anchors';
    const mid = (edgeX + gapX) / 2;
    for (const s of signs) {
      pier(k, s * 3.943, .4845, .7375, 'portal');
      pier(k, s * gapX, .595, .3515, 'above');
      pier(k, s * mid, .5115, .3515);
      pier(k, s * edgeX, .656, .677);
      // The plinths are wider than the piers down at sill level.
      sill(k, gapX + .688, mid - .6045, s);
      sill(k, mid + .6045, edgeX - .812, s);
      canopyFixings(k, s);
    }
    return k.group();
  },
};
