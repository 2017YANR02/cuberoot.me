import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import { board, shelf, splitStone, spray, stock } from './space-shanghai-hami-explore-craft';
import { leather, bagRun } from './space-shanghai-hami-explore-leather';
import { moon, paintedScreen } from './space-shanghai-hami-explore-pine';

// Room 101. Pavement, stone columns, pine installation, mica mirror,
// dark floating eaves, horn and the pale stone centre display.
// https://finance.ifeng.com/c/8cqllep2iGe
// https://imagepphcloud.thepaper.cn/pph/image/331/364/684.jpg
// https://english.shanghai.gov.cn/en-TrendyStores/20261216/e132d369aba84ea5b3ef7141c18f9f72.html

export const pavilionPlatform = { x: -1.328, z: -6.346, w: 4.394, d: 6.372, height: .138 };
const deck = pavilionPlatform.height;
function canopy(k: Studio) {
  const { m } = k;
  const { x, z, w, d } = pavilionPlatform;
  stock(k, m.wenge, x, .033, z, w - .072, .069, d - .072);
  stock(k, m.maple, x, .097, z, w, .08, d);
  for (let i = 0; i < 27; i++) {
    const cx = x + w * ((i + .5) / 27 - .5);
    const split = z + 1.84 * Math.sin(i * 1.358);
    for (const [low, high] of [[z - d / 2, split], [split, z + d / 2]])
      k.tone(.942 + .048 * Math.sin(i * 7.143 + low), () =>
        board(k, m.maple, cx, deck, (low + high) / 2, w / 27 - .0018, high - low - .0019, .41));
  }

  const eaves = (u: number): Point[] => {
    const a = w / 2 + u, b = d / 2 + u;
    return [[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b],[x-a,z-b]];
  };
  const edge = eaves(0), tip = eaves(.421);
  stock(k, m.ruby, x, 3.331, z, w, .292, d, .448);
  // Mitre all four sloping faces at the corners. Only the outer side of
  // each cant and its thin return are visible below the ceiling.
  for (let i = 0; i < 4; ++i) {
    k.strip(m.ruby, 1, (u, up) => {
      const [a, b] = (up ? tip : edge)[i + 1 - u];
      return [a, up ? 3.396 : 3.185, b];
    });
    k.strip(m.ruby, 1, (u, up) => {
      const [a, b] = tip[i + 1 - u];
      return [a, up ? 3.478 : 3.396, b];
    });
  }
  stock(k, m.ruby, x, 3.478, z, w + .842, .027, d + .842);
  for (const px of [-2.957, -.383]) for (const pz of [-3.638,-5.235,-7.298,-9.046]) {
    k.disc(m.bronze, px, 3.18, pz, .044, .013, .044, 1, 10);
    k.disc(m.wick, px, 3.169, pz, .027, .011, .027, 1, 8);
  }
  for (const [i, [cx, cz]] of [[-.707, -5.906], [-3.018, -8.885]].entries()) {
    stock(k, m.grey, cx, 1.677, cz, .404, 3.103, .417, .286);
    for (const s of both) {
      stock(k, m.washed, cx + s * .202, 1.655, cz + .209, .008, 3.024, .009);
      stock(k, m.walnut, cx + s * .207, .192, cz, .014, .106, .424);
    }
    stock(k, m.bronze, cx, 3.148, cz, .428 + i * .003, .069, .441);
  }
}

function portal(k: Studio) {
  const { m } = k;
  stock(k, m.grey, -.603, 1.663, -4.19, 1.63, 3.055, .128, .31);
  stock(k, m.grey, -3.174, 1.663, -4.19, .631, 3.055, .131, .33);
  stock(k, m.grey, -3.419, 1.666, -5.283, .143, 3.064, 2.212, .406);
  stock(k, m.walnut, -1.641, 3.145, -4.141, 3.737, .071, .161);
  stock(k, m.bronze, -1.642, 3.098, -4.09, 3.71, .022, .036);
  for (const x of [-2.856, -1.42]) {
    stock(k, m.walnut, x, 1.629, -4.182, .048, 2.995, .167);
    stock(k, m.gold, x, 1.634, -4.097, .015, 2.989, .009);
  }
  paintedScreen(k);
  // Pine branches trail down the side wall above a quarried block, with
  // its one split edge deliberately left rough.
  stock(k, m.wenge, -4.273, 3.004, -2.973, .312, .173, 1.524);
  for (let i = 0; i < 10; i++) {
    const z = -3.591 + i * .138;
    const x = -4.019 + .207 * Math.sin(3.73 * i), y = 2.11 + .21 * Math.sin(i * .89);
    spray(k, [-4.227,3.035,z], [x,y,z+.178], .19, i * 17.17);
    if (i % 2) spray(k, [x,y,z+.178], [x+.117,y-.437,z+.296], .147, i * 2.13);
  }
  stock(k, m.shell, -3.911, .417, -2.79, .74, .836, .777, .181);
  for (let i = 0; i < 7; i++) {
    const h = .112 + .017 * Math.sin(i);
    splitStone(k, m.shell, -3.561, .112 * i, -2.785, .185, h + .029, .705, 9, i * 71);
  }
  k.turn(m.bronze, -3.926, .835, -2.74, [[.051,0],[.069,.031],[.064,.073],[.029,.086],[.016,.13]], 1, 9);
  k.turn(m.bronze, -3.926, .835, -2.74, [[.016,.13],[.012,.128],[.011,.11]], 1, 9);

  stock(k, m.shell, -.14, deck + .445, -3.68, 1.312, .89, .665, .26);
  stock(k, m.maple, -.14, deck + .019, -3.68, 1.326, .041, .672);
  leather(k, -.062, deck + .89, -3.671, 0, 2, 1.11, -.296, true);
}

function stoneDisplay(k: Studio) {
  const { m, disc, place } = k;
  place(-1.175, deck, -8.537, -.129, () => {
    // Three asymmetric travertine lobes meet at a tapered pedestal.
    for (const s of both) {
      const y = s > 0 ? .558 : .655;
      const x = .785 * s;
      for (const u of [-.451,.458]) disc(m.shell, x + u, y / 2, .071 * s, .131, y - .016, .145, .755, 11);
      disc(m.shell, x, y, .071 * s, .782, .061, .373, 1, 26);
      disc(m.shell, x, y - .034, .071 * s, .738, .018, .344, .99, 22);
      leather(k, x + .063, y + .0305, .069 * s, s > 0 ? 1 : 3,
        s > 0 ? 1 : 0, 1.095, -.835 * s, true);
      stock(k, m.silk, x - s * .391, y + .034, .237, .154, .005, .082);
    }
    k.turn(m.shell, 0, 0, -.037, [[.357,0],[.381,.084],[.333,.266],[.279,.553],[.196,.916],[.224,.971]], 1.07, 23);
    disc(m.shell, 0, .973, -.037, .553, .052, .419, 1, 30);
    disc(m.shell, 0, .937, -.037, .505, .039, .367, 1.08, 23);
    leather(k, -.043, .999, -.049, 0, 2, 1.072, .365, true);
  });
}

function listeningAlcove(k: Studio) {
  const { m, disc, turn } = k;
  // The colour and location of this alcove relative to the main island are
  // inferred. Keep its entire fit-out between the aisle and the back wall.
  stock(k, m.grey, -2.717, 1.69, -12.426, 3.347, 3.401, .181, .48);
  for (const y of [.97, 1.49, 2.01, 2.53]) {
    shelf(k, -2.645, y, -12.223, 2.223, .258);
    if (y === 1.49) for (const x of [-3.248,-2.651,-2.048]) {
      stock(k, m.washed, x, 1.641, -12.191, .213, .287, .046, 0, -.054);
      stock(k, m.walnut, x, 1.707, -12.162, .074, .003, .002);
    }
  }
  splitStone(k, m.smoke, -4.002, .014, -10.941, .644, .406, 2.396, 16, .97);
  stock(k, m.piano, -4.002, .015, -10.941, .437, .032, 1.994);
  stock(k, m.wenge, -2.946, .232, -11.728, .41, .453, .385);
  k.box(m.washed, -2.946, .457, -11.728, .601, .137, .54, .063);
  k.box(m.washed, -2.946, .787, -11.928, .654, .705, .125, .057, -.094);
  const x = -2.656, z = -10.97;
  turn(m.shell, x, 0, z, [[.165,0],[.184,.029],[.221,.255],[.236,.507],[.195,.538]], 1, 21);
  for (let i = 0; i < 9; ++i) {
    k.place(x, 0, z, i * 2 * pi / 9, () =>
      stock(k, m.shell, 0, .277, .185, .056, .526, .084, 0, .118));
  }
  disc(m.shell, x, .554, z, .691, .038, .632, 1, 35);
  disc(m.bronze, x, .535, z, .661, .014, .599, 1, 30);
  leather(k, x - .164, .573, z, 2, 0, 1.09, -.315, true);
  for (const s of both) stock(k, m.silk, x + .214 + s * .084, .576, z + .091, .164, .006, .221, 0, 0, -.034 * s);

  // Mouth-down acoustic horn, hollow up to the smaller brass throat.
  turn(m.bronze, x, 0, z, [[.677,2.298],[.705,2.294],[.717,2.31]], 1, 31);
  turn(m.bronze, x, 0, z, [[.717,2.31],[.661,2.351],[.479,2.497],[.307,2.687],
    [.192,2.889],[.116,3.05],[.093,3.222],[.064,3.238]], 1, 31);
  turn(m.bronze, x, 0, z, [[.064,3.238],[.072,3.038],[.165,2.861],
    [.271,2.664],[.442,2.486],[.663,2.314],[.677,2.298]], 1, 31);
  disc(m.bronze, x, 3.42, z, .021, .405, .021, 1, 9);
  disc(m.bronze, x, 3.597, z, .089, .046, .089, 1, 12);
  disc(m.piano, x, 2.936, z, .134, .047, .134, 1, 19);
  disc(m.glow, x, 2.908, z, .09, .012, .09, 1, 15);
}

export function pavilion(k: Studio) {
  canopy(k);
  portal(k);
  moon(k);
  stoneDisplay(k);
  listeningAlcove(k);
  stock(k, k.m.olive, 4.411, 1.799, -7.55, .097, 3.64, 9.516, .579);
  k.place(4.249, 0, -7.665, pi / 2, () => bagRun(k, 8.428, 7, 4));
  k.place(1.456, 0, -12.45, 0, () => bagRun(k, 4.731, 4, 1));
}
