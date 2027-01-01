import { bayPair, type Tower } from './space-shanghai-banks31-dongjiadu-bay-plan';
import { bayKit, baySill, setback, shadeRing, towerSkin, type BayKit } from './space-shanghai-banks31-dongjiadu-bay-skin';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { between, front, length, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The two bow fronts on Lane 566 face one another across a garden. Use
// the actual building edges; the older sales plan bent the northern block
// the other way. Compare the east ends and central court in these views.
// https://img.kinpan.com/Files/design/2015072211045919307810e753936ac/FocusImg2.jpg
// https://img.kinpan.com/Files/design/2015072211045919307810e753936ac/FocusImg4.jpg

function entrance(k: BayKit, f: Face) {
  const { post, trim, white, lamp, lobby, glass } = k;
  box(post, 0, 3.71, 1.792, 8.814, .231, 3.881, f);
  box(trim, 0, 3.841, 1.801, 8.929, .111, 3.956, f);
  panel(lamp, 0, 3.66, 3.748, 8.684, .046, f);
  for (const sign of both) {
    const x = sign * 3.747;
    box(post, x, 1.716, 3.094, .278, 3.805, .297, f);
    box(trim, x, .177, 3.094, .483, .699, .519, f);
    panel(white, x, 1.999, 3.257, .112, 2.852, f);
    box(trim, 3.161 * sign, 1.749, .25, .731, 3.701, .648, f);
    box(lamp, 3.161 * sign, 1.836, .569, .156, 1.579, .079, f);
    jamb(post, f, 2.814 * sign, .13, 3.599, .139, .388);
    for (let j = 0; j < 3; j++) {
      const u = sign * (j + .5) * .87;
      box(trim, u, 3.56, 1.862, .117, .108, 3.447, f);
      top(glass, u - .361, u + .361, .189, 3.614, 3.494, f);
    }
    const leaf = turn(f, sign * .688, .163, 0);
    sheet(lobby, leaf, .174, 2.943, -.664, .664, .084, 0, 0, 1, 1);
    jamb(post, leaf, sign * .659, .168, 2.994, .109, .143);
    box(trim, -sign * .524, 1.544, .167, .068, 1.156, .078, leaf);
  }
  box(post, 0, 2.964, .186, 5.689, .158, .147, f);
  box(trim, 0, 3.174, .226, 5.646, .228, .091, f);
  box(white, 0, -.148, 1.661, 6.339, .477, 3.438, f);
  box(trim, 0, -.167, 3.613, 6.923, .383, .511, f);
}

export function bayBase(k: BayKit, p: Plan, entry: number) {
  k.slab({ xz: p, y: [-.407, .272] }, k.stone);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    const door = i === entry, n = Math.max(2, Math.round(w / 2.66));
    sheet(k.lobby, f, .263, baySill, -w / 2, w / 2, .036, 0, 0, n, 2);
    panel(k.post, 0, 3.734, .086, w, .093, f);
    box(k.trim, 0, baySill - .351, .153, w + .114, .348, .682, f);
    for (let j = 0; j < n; j++) {
      const u = w * ((j + .5) / n - .5);
      if (door && Math.abs(u) < 3.539) continue;
      const strong = j === n - 1 || j % 3 === 0;
      jamb(strong ? k.trim : k.post, f, u, .247, baySill - .451, strong ? .516 : .115, strong ? .429 : .167);
      if (strong) panel(k.post, u, 2.137, .447, .109, 3.696, f);
    }
    if (door) entrance(k, f);
  });
}

export function bayCore(k: BayKit, f: Face, roof: number, h: number, w: number) {
  box(k.post, 0, roof + .188, 0, w, .438, 8.072, f);
  box(k.louvre, 0, roof + h * .366, 0, w - .786, h * .706, 7.056, f);
  box(k.trim, 0, roof + h * .731, 0, w - .317, .272, 7.485, f);
  const n = Math.max(2, Math.floor(w / 2.815));
  for (let j = 0; j < n; j++) {
    const x = (j + .5 - n / 2) * (w - .435) / n;
    box(k.louvre, x, roof + h * .752, -.174, 2.106, .587, 4.336, f);
    for (const z of both)
      top(k.post, x - .849, x + .849, z * .966 - .742, z * .966 + .742, roof + h * .752 + .303, f);
  }
}

function screen(k: BayKit, smooth: Plan, p: Plan, roof: number, h: number, first: boolean) {
  const shade = shadeRing(smooth, first ? 1.306 : 1.171, first ? 2.176 : 1.411, first);
  const top = roof + h;
  const outside = setback(shade, -.153);
  // Three's extrusion expects the void to wind opposite the outer ring.
  k.slab({ xz: shade, hole: setback(shade, .323).reverse(), y: [roof - .043, top] }, k.shade);
  const blades = first ? 12 : 10;
  for (let i = 0; i < shade.length; i++) {
    const j = (i + 1) % shade.length, e = outside[i], f = outside[j], w = length(e, f);
    const face = front(e, f);
    for (let row = 0; row < blades; row++) {
      const y = top - .174 - row * (h - .639) / (blades - 1);
      panel(k.post, 0, y, 0, w, row % 3 ? .141 : .24, face);
    }
    const n = Math.max(1, Math.ceil(w / 2.416));
    for (let q = 0; q < n; q++)
      panel(k.post, w * (q / n - .5), roof + h / 2, .037, .098, h, face);
  }
  const a = between(p[1], p[0], .5), b = between(p[4], p[5], .5);
  const axis = front(a, b), w = length(a, b);
  for (const s of both) {
    const depth = s < 0 ? 1.136 : -.788;
    const wy = w * (s > 0 ? .314 : .268);
    bayCore(k, turn(axis, w * s * .198, depth, s > 0 ? .097 : -.065), roof, h, wy);
  }
}

function building(k: BayKit, b: Tower, p: Plan, first: boolean) {
  bayBase(k, p, b.entrance);
  const smooth = towerSkin(k, p, b.roof, b.rows, first);
  screen(k, smooth, p, b.roof, b.screen, first);
}

export const bayNorth: ShanghaiSite = {
  key: 'dongjiaduBayNorth', ways: bayPair.map(b => b.way),
  build(lots, material) {
    const k = bayKit('Huangpu Bay Lane 566', [44, 3743], lots, material);
    for (const b of bayPair) {
      const p = k.outline(b.way);
      if (p.length !== 8) throw Error('Check Huangpu Bay curves ' + b.way);
      building(k, b, b.order.map(i => p[i]), true);
    }
    return k.complete();
  },
};
