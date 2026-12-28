import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import labels from './space-shanghai-inscriptions.json';
import { half, sides, pi, type Hall, type Frame } from './space-shanghai-bund-26-hall-kit';
import { field } from './space-shanghai-bund-26-hall-structure';
import { inkLandscape, leaves, upholstered } from './space-shanghai-bund-26-hall-furnishings';

function stationery(h: Hall, f: Frame) {
  const { m } = h;
  f.box(m.china, 0, .007, 0, .279, .014, .18);
  f.sheet(m.green, 0, .015, -.064, .241, .012, -pi / 2);
  for (let i = 0; i < 4; i++) f.sheet(m.blue, 0, .0151, -.032 + .028 * i, .212 - .014 * (i % 3), .0028, -pi / 2);
  f.disc(m.dark, .212, .021, -.034, .061, .042);
  f.disc(m.brass, .212, .043, -.034, .032, .012, 10, .021);
  f.rod(m.iron, [.212, .046, -.034], [.251, .21, .006], .014, true);
  f.rod(m.brass, [.248, .189, .002], [.257, .225, .01], .016, true);
}

// Only the public-facing appliance is represented. Its presence at this
// address is listed as item 103 of the city commerce commission's 2023 list.
function cashTerminal(h: Hall, f: Frame) {
  const { m } = h;
  f.box(m.dark, 0, 1.36, 0, 1.941, 2.723, .268);
  for (const s of sides) {
    f.box(m.walnut, .829 * s, 1.292, .156, .236, 2.595, .324);
    f.box(m.brass, .731 * s, 1.285, .319, .021, 2.583, .024);
  }
  f.box(m.green, 0, 2.391, .183, 1.586, .364, .301);
  f.text(m.china, 'ATM', 0, 2.379, .341, .514, .174);
  f.box(m.ivory, 0, 2.192, .26, 1.473, .063, .304);
  f.box(m.light, 0, 2.16, .318, 1.174, .017, .099);
  f.glow(0, 2.039, .361, .127);
  f.add(m.nickel, new RoundedBoxGeometry(.991, 1.847, .491, 1, .04), 0, .963, .274);
  f.box(m.iron, 0, .091, .313, 1.098, .182, .456);
  f.box(m.iron, 0, 1.386, .502, .913, .824, .069);
  f.box(m.screen, -.082, 1.443, .542, .584, .379, .019);
  f.box(m.green, -.083, 1.559, .553, .58, .037, .004);
  for (let j = 0; j < 3; j++) for (const s of sides) {
    f.sheet(m.green, -.081 + s * .133, 1.484 - .076 * j, .556, .198, .053);
    f.sheet(m.ivory, -.081 + s * .133, 1.484 - .076 * j, .559, .101, .01);
  }
  f.add(m.nickel, new RoundedBoxGeometry(.914, .076, .24, 1, .026), 0, 1.062, .595);
  f.box(m.cast, -.072, 1.102, .574, .21, .022, .159);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
    f.box(j === 2 && i === 3 ? m.green : m.nickel, -.13 + .058 * j, 1.121, .517 + .038 * i, .045, .014, .028);
  for (const s of sides)
    f.box(m.iron, s * .247, 1.11, .539, .067, .022, .012);
  f.box(m.green, .331, 1.364, .553, .151, .044, .05);
  f.box(m.iron, .331, 1.365, .581, .122, .012, .009);
  f.box(m.cast, -.003, .893, .518, .606, .165, .056);
  f.box(m.iron, -.003, .9, .55, .552, .106, .021);
  f.box(m.green, -.004, .866, .56, .509, .011, .009);
}

function counterBay(h: Hall, f: Frame, id: number) {
  const { m } = h;
  const low = id === 3;
  const ht = low ? .765 : .959;
  f.box(m.walnut, 0, ht / 2, 0, 2.52, ht, .733);
  f.box(m.dark, 0, .088, .363, 2.501, .162, .078);
  f.box(m.brass, 0, .174, .403, 2.49, .026, .022);
  for (const s of sides) field(h, f.at(.607 * s, ht / 2 + .059, .378), 1.133, ht - .296);
  f.add(m.stone, new RoundedBoxGeometry(2.521, .097, 1.105, 1, .021), 0, ht, .059);
  f.box(m.brass, 0, ht - .038, .598, 2.484, .022, .025);
  f.box(m.onyx, 0, ht + .057, .248, .734, .018, .344);
  f.box(m.iron, -.138, ht + .072, .343, .206, .014, .11);
  f.box(m.nickel, -.138, ht + .079, .343, .176, .008, .083);
  if (!low) {
    f.sheet(m.glass, 0, 1.91, .037, 2.454, 1.452);
    f.box(m.cast, 0, 1.189, .041, 2.491, .051, .064);
    f.box(m.cast, 0, 1.27, .039, .281, .153, .071);
    for (let j = -3; j <= 3; j++) f.box(m.iron, j * .031, 1.291, .079, .009, .053, .011);
  }
  f.box(m.dark, 0, 2.832, .073, 2.513, .456, .23);
  f.box(m.green, 0, 2.835, .189, 2.421, .367, .032);
  f.text(m.ivory, String(id).padStart(2, '0'), 0, 2.843, .212, .24, .194);
  f.box(m.light, 0, 2.581, .129, 2.29, .032, .065);
  f.glow(0, 2.472, .153, .141);
  // Small writing ledge, form stack, and the adjustable visitor screen.
  stationery(h, f.at(-.762, ht + .049, .384, -.081));
  const terminal = f.at(.74, ht + .051, .359, -.231);
  terminal.disc(m.iron, 0, .018, 0, .115, .037, 12);
  terminal.rod(m.cast, [0, .027, 0], [0, .159, -.019], .048);
  terminal.add(m.iron, new RoundedBoxGeometry(.375, .244, .035, 1, .014).rotateX(-.283), 0, .196, 0);
  terminal.sheet(m.screen, 0, .203, .022, .329, .181, -.283);
  terminal.sheet(m.green, 0, .24, .018, .3, .021, -.283);
  f.box(m.iron, .226, 1.341, -.449, .576, .363, .048);
  f.box(m.nickel, .226, 1.086, -.447, .083, .228, .066);
  f.box(m.stone, .226, .945, -.592, .672, .059, .476);
  f.box(m.walnut, .226, .462, -.494, .619, .922, .314);
  f.box(m.dark, .226, .898, -.701, .593, .062, .193);
  if (low) upholstered(h, f.at(-.264, 0, 1.11, pi - .093), m.teal, false);
}

function counter(h: Hall) {
  const { m } = h;
  const f = h.room.at(-1.868, 0, -10.646);
  f.box(m.plaster, 0, 2.536, -2.325, 11.645, 5.312, .151);
  f.box(m.walnut, 0, 2.344, -2.231, 9.031, 4.73, .112);
  for (let i = -5; i <= 5; i++) f.box(m.dark, i * .799, 2.403, -2.184, .032, 4.612, .059);
  f.box(m.stone, 0, 3.819, -2.119, 7.581, 1.279, .18);
  for (const s of sides) f.box(m.brass, 0, 3.811 + .585 * s, -2.021, 7.481, .022, .026);
  f.text(m.green, '中国农业银行', 0, 3.983, -2.011, 3.678, .388);
  f.text(m.cast, 'AGRICULTURAL BANK OF CHINA', 0, 3.542, -2.006, 4.091, .179);
  for (const s of sides) {
    const a = f.at(4.789 * s, 0, 0);
    a.box(m.onyx, 0, 2.33, -.019, 2, 4.784, .361);
    a.box(m.dark, 0, .092, .159, 2.041, .186, .135);
    for (let i = 0; i < 3; i++) field(h, a.at(0, .779 + i * 1.256, .167), 1.443, 1.128);
    a.box(m.brass, 0, 4.138, .175, 1.655, .043, .063);
  }
  for (let i = 0; i < 3; i++) counterBay(h, f.at((i - 1) * 2.524, 0, 0), i + 1);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 2.524;
    f.box(m.cast, x, 1.945, .036, .089, 2.315, .158);
    f.box(m.brass, x, 1.942, .119, .018, 2.266, .015);
  }
  f.box(m.dark, 0, 3.107, .044, 7.853, .149, .411);
  f.box(m.brass, 0, 3.06, .258, 7.819, .046, .039);
}

function writingDesk(h: Hall, f: Frame) {
  const { m } = h;
  for (const s of sides) {
    f.box(m.walnut, .856 * s, .45, 0, .204, .896, .702);
    f.box(m.dark, .853 * s, .059, 0, .246, .118, .742);
    f.box(m.brass, .855 * s, .128, 0, .214, .023, .719);
  }
  f.box(m.walnut, 0, .591, -.249, 1.697, .584, .087);
  f.add(m.stone, new RoundedBoxGeometry(2.131, .091, .862, 1, .023), 0, .904, 0);
  f.box(m.green, 0, 1.218, -.333, 1.966, .579, .108);
  f.box(m.cast, 0, 1.518, -.326, 2.025, .044, .147);
  f.text(m.china, labels.bundBranch, 0, 1.354, -.266, .533, .102);
  for (const s of sides) {
    stationery(h, f.at(s * .475, .951, .149, .064 * s));
    for (let i = 0; i < 3; i++) {
      const u = s * .451 + .223 * (i - 1);
      f.box(m.china, u, 1.114, -.229, .192, .252, .037);
      f.box(i % 2 ? m.onyx : m.green, u, 1.191, -.209, .183, .058, .012);
      f.box(m.brass, u, 1.038, -.192, .208, .068, .033);
    }
  }
  f.box(m.dark, 0, .99, -.219, 1.704, .078, .118);
}

export function banking(h: Hall) {
  const { room: f, m } = h;
  counter(h);
  cashTerminal(h, f.at(-7.408, 0, -5.842, -pi / 2));
  writingDesk(h, f.at(1.825, 0, -4.154, pi - .073));
  inkLandscape(h, f.at(half - .054, 2.346, -4.238, pi / 2), 3.556, 1.713, -1.41);
  inkLandscape(h, f.at(-half + .051, 2.231, -2.246, -pi / 2), 2.061, 1.487, .82);
  for (const x of [-2.132, -1.009, .114, 1.237])
    upholstered(h, f.at(x, 0, -1.786, pi), m.teal, false);
  for (const x of [-2.758, -1.613, -.468])
    upholstered(h, f.at(x, 0, -5.815, pi), m.teal, false);
  for (const x of [-2.89, -.982, .924]) {
    f.disc(m.nickel, x, .038, -7.592, .167, .076, 16, .082);
    f.disc(m.cast, x, .514, -7.592, .032, .905, 10);
    f.disc(m.brass, x, .962, -7.592, .059, .106, 10);
  }
  for (let i = 0; i < 2; i++) {
    const x = -1.936 + 1.907 * i;
    f.box(m.green, x, .933, -7.591, 1.877, .061, .016);
  }
  leaves(h, f.at(-4.972, 0, -1.601), 1.385);
  leaves(h, f.at(3.091, 0, -1.539), 1.427);
  leaves(h, f.at(3.229, 0, -9.638), 1.87);
  leaves(h, f.at(-6.659, 0, -9.409), 1.708);
}
