import { FrontSide } from 'three';
import { block, counterclockwise, front, length, localFace, type Face, type Plan } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// North Bund AIA Financial Center, office tower only. Arcplus identifies
// the metal sunshades, glass facade, southwest garden and refuge floors.
// https://www.thepaper.cn/newsDetail_forward_23674638
// https://www.nbbj.cn/work/north-bund-aia/
// Follow the actual bankM03 grid. The folded sections, glazing offset and
// internal details of the existing fan collars are visual estimates.
const tower = 1352843193;
const pitch = 4.5, lobby = 12, office = 21, deck = office + 33 * pitch;
const vents = [10, 20, 30];
type Skin = { alloy: Members; shadow: Members; glass: Members };

function faceAt(plan: Plan, i: number, ground: number): Face {
  const f = front(plan[i], plan[(i + 1) % plan.length]);
  return (x, y, d) => f(x, y + ground, d);
}

// The outer fins in the baked tower have open ends. The slab above or
// below already closes some of them. Cover only the projecting remainder.
function fins(f: Face, w: number, bays: number, { alloy, shadow }: Skin) {
  const [u, , v] = f(0, 0), [x, , z] = f(0, 0, 1);
  const distance = u * (x - u) + v * (z - v);
  function blade(at: number, width: number, depth: number, low: number, high: number, fold = false) {
    const a = at - width / 2, b = at + width / 2;
    const foot = distance * (low < lobby ? .009 : .012), head = distance * .014;
    if (foot < depth) shadow.quad(f(a, low, foot), f(b, low, foot), f(b, low, depth), f(a, low, depth));
    if (head < depth) alloy.quad(f(a, high, depth), f(b, high, depth), f(b, high, head), f(a, high, head));
    if (!fold) return;
    const tip = (y: number) => [
      f(at - width * .42, y, depth), f(at - width * .29, y, depth + .058),
      f(at + width * .29, y, depth + .058), f(at + width * .42, y, depth),
    ];
    const l = tip(low), h = tip(high);
    for (let i = 0; i < 3; i++) {
      (i === 1 ? alloy : shadow).quad(l[i], l[i + 1], h[i + 1], h[i]);
    }
    shadow.quad(l[3], l[2], l[1], l[0]);
    alloy.quad(h[0], h[1], h[2], h[3]);
  }
  for (let j = 1; j < bays; j++) {
    const major = j === 2 || j === bays / 2 || j === bays - 2;
    blade(w * (j / bays - .5), major ? .325 : .111, major ? .722 : .39, office - .057, deck + .071, major);
  }
  blade(-.435, .167, .645, office, deck, true);
  for (const s of [-1, 1]) {
    const edge = s * (w / 2 - .223);
    blade(edge, .33, .511, lobby - .14, deck + .23, true);
    blade(edge - s * .367, .209, .331, office, deck);
  }
}

// Fold back from the exposed nose of each existing single-sided vent.
// Retain the gaps on the roof terrace and both sides of the AIA badge.
function returns(f: Face, w: number, i: number, bays: number, { alloy, shadow }: Skin) {
  const half = w / 2;
  const lip = (a: number, b: number, y: number, depth: number) => {
    const front = y - .056;
    alloy.quad(f(a, y, depth), f(a, front, depth), f(b, front, depth), f(b, y, depth));
    shadow.quad(f(a, front, depth), f(a, y + .091, .003), f(b, y + .091, .003), f(b, front, depth));
  };
  for (const level of vents) {
    const floor = office + (level - 5) * pitch;
    for (let j = 0; j < 6; j++) lip(-half, half, floor + .418 + j * .651, .167);
  }
  if (i === 6 || i === 7) return;
  const rail = deck + 1.321, cap = 180 - (w > 20 ? .174 : 1.724);
  for (let j = 0; j < 9; j++) {
    const y = rail + .276 + (cap - rail - .644) * j / 8;
    if (i === 5) {
      lip(-half + 7 * w / bays, -6.764, y, .128);
      lip(6.764, half, y, .128);
    } else lip(-half, half, y, .128);
  }
}

function outerGlass(f: Face, w: number, { glass }: Skin) {
  const l = -w / 2 + .093, r = w / 2 - .093;
  for (let level = 5; level <= 37; level++) {
    if (vents.includes(level)) continue;
    const y = office + (level - 5) * pitch;
    const lo = y + .309, hi = y + pitch - (level === 37 ? .279 : .008);
    glass.quad(f(l, lo, .093), f(r, lo, .093), f(r, hi, .093), f(l, hi, .093));
  }
}

// Eight existing pairs of concentric intake and hub cylinders. Keep all
// hardware inside their 2.324 m seats, just above the 8.521 m dark grille.
function intakes(f: Face, { alloy, shadow }: Skin) {
  for (let i = 0; i < 4; i++) for (const z of [-9.429, -3.225]) {
    const x = -9.055 + i * 8.111;
    const at = (angle: number, r: number, y: number) =>
      f(x + Math.cos(angle) * r, deck + y, z + Math.sin(angle) * r);
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8, b = (j + 1) * Math.PI / 8;
      alloy.quad(at(a, 2.171, 8.598), at(b, 2.171, 8.598), at(b, 2.261, 8.598), at(a, 2.261, 8.598));
      shadow.quad(at(b, 2.261, 8.598), at(b, 2.261, 8.521), at(a, 2.261, 8.521), at(a, 2.261, 8.598));
    }
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4;
      const swept = (t: number, r: number, u: number, y: number): [Vec3, Vec3] =>
        [at(a + t, r, y), at(a + t + u, r, y + .027)];
      const [p, q] = swept(.072, .631, .392, 8.552);
      const [r, s] = swept(-.121, 1.322, .324, 8.558);
      const [t, u] = swept(-.161, 2.086, .206, 8.554);
      shadow.quad(p, q, s, r);
      shadow.quad(r, s, u, t);
    }
  }
}

export const aia26: ShanghaiSite = {
  key: 'aiaOfficeFrame26',
  ways: [],
  requires: [tower],
  build(lots, material) {
    const { g, finish, group, outline } = block('North Bund AIA office frame', [161, -88], lots, material);
    const plan = counterclockwise(outline(tower));
    if (plan.length !== 12 || length(plan[5], [12, 33.5]) > .01 || length(plan[6], [-32.2, 14.4]) > .01 ||
        length(plan[2], [35.9, -7]) > .01) throw Error('Review AIA office louvres and southwest terrace');
    const ground = -1.002 - g.group.position.y;
    const skin = {
      alloy: new Members(g, finish('Anodised lip', 0x9cafb9, .52, .32, .065)),
      shadow: new Members(g, finish('Return folds', 0x405361, .31, .41, .026)),
      glass: new Members(g, architecturalGlass(finish('Vision pane', 0x82a3b5, .26, .21, .001))),
    };
    skin.glass.material.side = FrontSide;
    plan.forEach((a, i) => {
      const w = length(a, plan[(i + 1) % plan.length]), f = faceAt(plan, i, ground);
      const bays = w > 44 ? 32 : 26;
      if (w > 20) fins(f, w, bays, skin);
      returns(f, w, i, bays, skin);
      outerGlass(f, w, skin);
    });
    const heading = Math.atan2(plan[5][1] - plan[6][1], plan[5][0] - plan[6][0]);
    const roof = localFace(0, 0, heading);
    intakes((x, y, d) => roof(x, ground + y, d), skin);
    for (const m of Object.values(skin)) m.flush();
    return group();
  },
};
