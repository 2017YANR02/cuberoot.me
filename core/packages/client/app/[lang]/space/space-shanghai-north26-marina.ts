import { LatheGeometry, Vector2 } from 'three';
import { localFace, type Face, type Point } from './space-shanghai-block';
import { box, pontoon, water, westBasin, type Basin } from './space-shanghai-bund-marina-kit';
import { gates } from './space-shanghai-bund-marina-piers';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// West Basin, Huishan. The near views show a dark guide at deck level,
// light sleeves, split timber rubbing strips and a pale aluminium waler.
// The sections and bolt spacing are estimated from the existing 446 mm pile.
// https://bbs.zol.com.cn/dcbbs/d167_466830.html
// https://www.shhk.gov.cn/xwzx/002008/002008040/20230818/0430416f-af5f-4d19-92ae-be2b2df6e988.html
const sides = [-1, 1];
type Fittings = Pick<Basin['m'], 'frame' | 'steel'> & { sleeve: Members; timber: Members };

// Work from the original gangway endpoints. These are the same four
// rows as bundMarina. Leave the south float and its bank-n03 lights alone.
function row(gate: number, station: number, angle: number): Face {
  const start = localFace(...gates[gate].end, angle);
  return (u, y, d) => start(u-station, y, d);
}

function guide(k: Basin, m: Fittings, at: Face, u: number) {
  const centre = at(u, 0);
  // Both rolled ends tuck into the shaft, below its original cap.
  const turn = (profile: Point[], batch: Members, segments: number) => {
    const shape = profile.map(([r, y]) => new Vector2(r, y));
    k.g.add(new LatheGeometry(shape, segments), batch.material, centre);
  };
  turn([[.205, .867], [.236, .896], [.236, 2.254],
    [.25, 2.306], [.25, 2.373], [.205, 2.401]], m.sleeve, 16);
  turn([[.267, pontoon-.01], [.267, pontoon+.107], [.246, pontoon+.131], [.204, pontoon+.131]], m.frame, 12);
  // The bearing keys sit on the sides so that the toe of the finger
  // remains clear on the three short north floats.
  for (const side of sides) {
    for (const dx of [-.117, .117]) {
      box(m.steel, [.058, .119, .084], [u+dx, pontoon+.057, side*.259], at);
    }
  }
}

// The top lip rolls out from the existing corner angle. It turns back
// into the steel channel above the black flotation blocks. Keep the same
// 4.52 m module pitch as the original transverse joints in the planking.
const profile: Point[] = [
  [.014, .003], [.065, .001], [.092, -.038], [.077, -.078],
  [.062, -.087], [.058, -.136], [.018, -.164],
];
function waler(m: Fittings, f: Face, side: number, radius: number, start: number, end: number,
  joint: 'cut' | 'mitre' | 'nose' = 'cut') {
  // Intersect the rolls on the same diagonal, including the skewed slips.
  // Adjacent sections share their open ends instead of stacking two caps.
  const at = (u: number, [d, h]: Point) => {
    const offset = joint === 'nose' ? Math.sign(u)*d : joint === 'mitre' && u === end ? d : 0;
    return f(u+offset, pontoon+h, side*(radius+d));
  };
  const a = profile.map(p => at(side > 0 ? start : end, p));
  const b = profile.map(p => at(side > 0 ? end : start, p));
  for (let i = 1; i < profile.length; i++) {
    const strip = i < 5 ? m.timber : m.sleeve;
    strip.quad(a[i-1], a[i], b[i], b[i-1]);
    if (i > 1 && joint !== 'nose') {
      if (joint === 'cut' || side > 0) m.frame.triangle(a[0], a[i], a[i-1]);
      if (joint === 'cut' || side < 0) m.frame.triangle(b[0], b[i-1], b[i]);
    }
  }
}

function sideRail(m: Fittings, f: Face, side: number, radius: number, start: number, end: number,
  firstJoint: number, section: 'finger' | 'diagonal' | 'spine') {
  let left = start;
  for (let u = firstJoint; u < end-.23; u += 4.52) {
    if (u < left+.23) continue;
    waler(m, f, side, radius, left, u-.016);
    left = u+.016;
  }
  waler(m, f, side, radius, left, end, section === 'spine' ? 'cut' : 'mitre');
  if (section === 'diagonal') return;
  for (let u = start+.569; u < end-.106; u += 1.13) {
    // Short channels return into the black float at the back and tuck
    // under the steel angle at the top. Leave both hidden faces open.
    const strip = (y: number) => {
      const p = (x: number, d: number) => f(u+side*x, y, side*(radius-d));
      return [p(-.038, .063), p(-.038, .013), p(.038, .013), p(.038, .063)];
    };
    const bottom = strip(water+.021), top = strip(pontoon-.153);
    for (let i = 0; i < 3; i++) m.frame.quad(bottom[i], bottom[i+1], top[i+1], top[i]);
    m.frame.quad(bottom[0], bottom[3], bottom[2], bottom[1]);
  }
}

function comb(k: Basin, m: Fittings, spine: Face, spacing: number, lengths: number[]) {
  lengths.forEach((reach, j) => {
    const finger: Face = (x, y, z = 0) => spine(j*spacing-z, y, x);
    guide(k, m, finger, reach-.315);
    // Start beyond the triangular gussets where the fingers meet the spine.
    for (const side of sides) sideRail(m, finger, side, .655, 3.243, reach, 5.606, 'finger');
    waler(m, (u, y, d = 0) => finger(reach+d, y, -u), 1, 0, -.655, .655, 'nose');
  });
}

function eastReturn(k: Basin, m: Fittings) {
  const spine = row(3, .25, Math.atan2(68.77, -8.93));
  sideRail(m, spine, -1, 1.014, .97, 60.752, 3.63, 'spine');
  sideRail(m, spine, 1, 1.014, 32.48, 60.752, 3.63, 'spine');
  for (const u of [4.45, 16.31, 28.17]) {
    const arm: Face = (x, y, d = 0) => spine(u+.449*x-d, y, 1.026+x);
    const [x, , z] = arm(8.162, 0);
    const [a, , b] = arm(7.162, 0);
    // The actual arm is skewed. Keep the bearing round and the keys square.
    guide(k, m, localFace(x, z, Math.atan2(z-b, x-a)), 0);
    waler(m, (t, y, d = 0) => arm(8.63+d, y, -t), 1, 0, -.628, .628, 'nose');
    for (const side of sides) {
      sideRail(m, arm, side, .628, 2.788, 8.63, 5.15, 'diagonal');
      // Occupied slips already have cleats attached to their mooring lines.
      // Add the paired horns only on these unoccupied diagonal fingers.
      for (const t of [3.742, 7.48]) {
        const d = side*.466;
        box(m.steel, [.28, .032, .09], [t, pontoon+.014, d], arm);
        for (const dx of [-.068, .068]) {
          m.steel.strut(arm(t+dx, pontoon+.025, d), arm(t+dx, pontoon+.13, d), .037);
        }
        box(m.steel, [.353, .042, .054], [t, pontoon+.139, d], arm);
      }
    }
  }
}

export const marina26: ShanghaiSite = {
  key: 'bundMarinaGuides26', ways: [], requires: [],
  build(lots, material, font, _roads, map) {
    const k = westBasin(lots, material, font);
    // addRiverDetails checks requires against buildings only. The survey
    // in westBasin is water way 442978948, so check the full polygon list.
    if (map && !map.some(p => p.kind === 'water' && p.id === 'way/442978948')) return k.g.group;
    const { frame, steel } = k.m;
    const sleeve = new Members(k.g, material(0xd8d5c8, .12, .465, .117));
    const timber = new Members(k.g, material(0xa87951, .085, .56, .102));
    const m = { frame, steel, sleeve, timber };
    frame.material.name = 'West Basin guide bearings';
    steel.material.name = 'West Basin cleats and keepers';
    sleeve.material.name = 'West Basin pale pile sleeves and channels';
    timber.material.name = 'West Basin rolled rubbing strips';
    comb(k, m, row(0, 17.1, -Math.PI/2), 14.46, [15.94, 15.94, 15.94]);
    comb(k, m, row(1, .79, -.095), 15.04, [17.6, 17.6, 17.6]);
    comb(k, m, row(2, 16.03, -.034), 15.64, [10.91, 12.063, 17.1]);
    eastReturn(k, m);
    sleeve.flush();
    timber.flush();
    const group = k.complete();
    group.name = 'North Bund West Basin float hardware';
    return group;
  },
};
