import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import { amenities } from './space-bund-regent-interiors-amenities';
import { guestFixtures } from './space-bund-regent-interiors-guest';
import { cloth, freesias, trim } from './space-shanghai-mandarin-suite-detail';

function soakingTub(k: Studio) {
  const { m, turn, disc, tube, rod, ring, box } = k;
  disc(m.wenge, 0, .027, 0, .442, .054, .442, 1, 36);
  // Continuous ceramic section through the skirt, rolled lip, hollow
  // interior and waste. The low waterline leaves the inner rim visible.
  turn(m.satin, 0, 0, 0, [[.411, .034], [.477, .049], [.532, .085], [.627, .166],
    [.713, .28], [.777, .431], [.805, .54], [.812, .622], [.807, .638],
    [.765, .638], [.757, .622], [.748, .528], [.718, .401], [.655, .275],
    [.567, .198], [.455, .143], [.361, .128], [.016, .127]], 1, 48);
  disc(m.silver, 0, .134, 0, .041, .015);
  disc(m.tea, 0, .539, 0, .752, .008, .752, 1, 48);
  k.add(m.glass, new THREE.CircleGeometry(.749, 48).rotateX(-pi / 2), 0, .544, 0);
  for (let i = 0; i < 3; ++i)
    ring(m.glass, -.149, .545, .416, .048 + i * .039, .002, .046 + i * .039, false, 20);
  disc(m.bronze, -.138, .024, .898, .089, .048);
  tube(m.silver, [[-.138, .032, .898], [-.138, .63, .898], [-.138, .745, .857],
    [-.138, .755, .59], [-.138, .728, .524]], .024, 18);
  disc(m.bronze, -.138, .577, .898, .04, .108);
  rod(m.silver, [-.138, .611, .898], [-.241, .678, .89], .017);
  box(m.silver, .028, .562, .853, .169, .036, .062, .009);
  rod(m.silver, [.088, .424, .824], [.088, .704, .867], .035);
  tube(m.silver, [[-.129, .515, .905], [-.076, .25, .936], [.094, .179, .93], [.088, .429, .827]], .009, 16);

  // Draped towel follows the circular edge. Its upper surface is aligned
  // to the rim at all angles so it never cuts the inner wall on a diagonal.
  const profile = [[.701, .469], [.736, .553], [.752, .635], [.775, .656],
    [.807, .652], [.827, .633], [.834, .512], [.829, .372], [.819, .277]];
  function towel(u: number, v: number) {
    const p = 8 * v, i = Math.min(7, Math.floor(p));
    const [r, y] = profile[i];
    const [r1, y1] = profile[i + 1];
    const a = 2.96 - .49 * u;
    const d = r + (r1 - r) * (p - i) + .006 * Math.sin(u * 27 + v);
    return [d * Math.cos(a), y + (y1 - y) * (p - i) + .006 * Math.cos(19 * u), d * Math.sin(a)] as [number, number, number];
  }
  cloth(k, m.duvet, 16, 8, towel);
  for (const edge of [.914, .952]) cloth(k, m.linen, 16, 1, (u, v) => {
    const [x, y, z] = towel(u, edge + .011 * v);
    return [x * 1.003, y, z * 1.003];
  });
}

function stoneShelf(k: Studio) {
  const { m, box } = k;
  // The illuminated split-face band below the bathroom screen breaks up
  // the horizontal limestone, with a low ledge for a single flower cup.
  box(m.linen, 0, 1.738, .024, 1.978, 1.85, .118);
  for (let i = 0; i < 7; ++i) trim(k, m.pearl, 0, .963 + .23 * i, .084, 1.978, .003, .003);
  box(m.shell, 0, .266, .137, 1.996, .532, .294);
  trim(k, m.gold, 0, .536, .153, 1.984, .017, .295);
  box(m.glow, 0, .805, .09, 1.938, .027, .036);
  for (let j = 0; j < 4; ++j) {
    for (let i = 0; i < 11; ++i) {
      const n = j * 11 + i;
      const z = .036 + .023 * (.5 + .5 * Math.sin(n * 7));
      trim(k, n % 5 === 1 ? m.pearl : m.shell, .175 * (i - 5), .573 + j * .062,
        z / 2, .172, .058, z);
    }
  }
  box(m.bronze, 0, 1.274, .094, .803, .502, .029);
  trim(k, m.piano, 0, 1.276, .114, .768, .463, .015);
  trim(k, m.gold, 0, 1.04, .118, .081, .007, .006);
  freesias(k, .219, .547, .181, .184, 5);
  box(m.duvet, -.203, .592, .171, .275, .093, .172, .036);
  box(m.silk, -.21, .659, .165, .266, .056, .171, .022);
}

function rainShower(k: Studio) {
  const { m, disc, place, pane, box, tube, rod } = k;
  const { pump } = amenities(k);
  box(m.shell, 7.11, .017, 3.045, 1.261, .034, 1.412);
  trim(k, m.shale, 7.576, .036, 3.045, .073, .006, .958);
  for (let i = 0; i < 3; ++i) trim(k, m.silver, 7.548 + .026 * i, .04, 3.045, .006, .003, .949);
  // Fixed front and short return. The remaining 0.93 m at the rear opens
  // directly into the dry aisle leading to the two basins.
  pane(7.098, 1.344, 2.342, 1.259, 2.631);
  place(6.466, 0, 2.576, pi / 2, () => pane(0, 1.344, 0, .469, 2.631));
  for (const x of [6.462, 7.711]) trim(k, m.silver, x, 1.343, 2.343, .021, 2.636, .026);
  for (const y of [.052, 2.65]) {
    trim(k, m.bronze, 7.092, y, 2.343, 1.273, .019, .024);
    trim(k, m.bronze, 6.465, y, 2.575, .024, .019, .483);
  }
  box(m.shell, 7.127, 1.42, 3.774, 1.226, 2.839, .063);
  trim(k, m.bronze, 6.509, 1.42, 3.774, .021, 2.839, .068);
  disc(m.silver, 6.979, 2.624, 3.023, .017, .578);
  disc(m.silver, 6.979, 2.33, 3.023, .19, .035, .19, 1, 26);
  disc(m.shale, 6.979, 2.308, 3.023, .168, .012, .168, 1, 26);
  for (let i = 0; i < 25; ++i) {
    const r = .031 * Math.sqrt(i);
    disc(m.silver, 6.979 + r * Math.cos(2.4 * i), 2.299, 3.023 + r * Math.sin(2.4 * i), .005, .008, .005, 1, 5);
  }
  rod(m.silver, [7.628, .789, 2.806], [7.628, 2.106, 2.806], .024);
  for (const h of [.891, 1.998]) rod(m.bronze, [7.621, h, 2.806], [7.745, h, 2.806], .033);
  box(m.silver, 7.636, .989, 2.806, .169, .091, .207, .023);
  tube(m.silver, [[7.573, .969, 2.796], [7.509, .383, 2.689],
    [7.388, .287, 2.9], [7.508, .624, 2.978], [7.539, 1.489, 2.808]], .009, 22);
  rod(m.silver, [7.537, 1.477, 2.807], [7.492, 1.726, 2.81], .028);
  k.ball(m.silver, 7.49, 1.763, 2.806, .025, .071, .055, 10, .12, .24);
  trim(k, m.shale, 7.419, .972, 3.627, .55, .036, .238);
  for (let i = 0; i < 3; ++i) pump(7.242 + i * .141, .991, 3.615, .189, i === 1 ? m.bronze : m.wenge);
}

function vanity(k: Studio) {
  const { m, box, tube, disc, turn } = k;
  const { pump } = amenities(k);
  box(m.walnut, 0, .491, .311, 2.016, .504, .581, .017);
  box(m.shale, 0, .773, .326, 2.052, .068, .655, .021);
  trim(k, m.glow, 0, .226, .506, 1.897, .023, .03);
  trim(k, m.bronze, 0, 1.687, .038, 2.007, 1.642, .049);
  for (const s of both) {
    const x = s * .497;
    box(m.wenge, x, .509, .608, .966, .392, .026);
    trim(k, m.gold, x, .655, .638, .31, .015, .042);
    // One plane shared by both basins. Its world normal points toward
    // +X/+Z, the visible half-space of the existing spa mirror extractor.
    trim(k, m.spa, x, 1.696, .068, .933, 1.565, .022);
    trim(k, m.glow, s * .942, 1.706, .092, .041, 1.501, .025);
    turn(m.satin, x, .8, .364, [[.183, 0], [.239, .017], [.294, .084], [.309, .123],
      [.289, .132], [.274, .116], [.243, .072], [.171, .041], [.008, .038]], .705, 26);
    disc(m.silver, x, .842, .364, .032, .012);
    tube(m.silver, [[x, .799, .113], [x, 1.06, .113], [x, 1.111, .166],
      [x, 1.113, .259], [x, 1.086, .289]], .016, 13);
    for (const a of both) disc(m.bronze, x + .116 * a, .847, .117, .026, .082);
    box(m.silk, s * .907, .847, .405, .144, .082, .248, .025);
  }
  trim(k, m.glow, 0, 1.706, .092, .041, 1.501, .025);
  box(m.shell, 0, .826, .353, .26, .04, .286, .013);
  for (const s of both) pump(.064 * s, .846, .345, .177, s < 0 ? m.walnut : m.shale);
}

function towelRail(k: Studio) {
  const { m, box, rod } = k;
  // The double vanity looks back at the dry face of the TV partition.
  // Keep the rail clear of the short glass return at the shower entry.
  box(m.linen, 0, 1.364, .026, 3.24, 2.729, .052);
  trim(k, m.walnut, 0, .343, .059, 3.241, .686, .029);
  trim(k, m.gold, 0, .695, .071, 3.242, .017, .029);
  trim(k, m.walnut, 0, 2.37, .058, 3.244, .715, .027);
  trim(k, m.glow, 0, 2.002, .081, 3.207, .018, .018);
  for (const x of [-1.34, 1.34]) rod(m.silver, [x, 1.513, .051], [x, 1.513, .168], .027);
  rod(m.silver, [-1.37, 1.513, .167], [1.37, 1.513, .167], .025);
  for (const x of [-.898, -.38, .472, .96]) {
    const long = x < 0 ? 1 : .74;
    const fabric = (u: number, v: number) => {
      const a = Math.min(1, v * 6) * pi / 2;
      const y = 1.535 - .031 * (1 - Math.cos(a)) - Math.max(0, v - .1667) * long * .819;
      const pleat = .008 * Math.sin(19 * u + x) + .002 * Math.cos(40 * u);
      return [x + .412 * (u - .5), y + pleat * v, .162 + .029 * Math.sin(a) + pleat] as [number, number, number];
    };
    cloth(k, m.duvet, 12, 8, fabric);
    for (const a of [.906, .948]) cloth(k, m.linen, 12, 1, (u, v) => {
      const [p, y, z] = fabric(u, a + v * .015);
      return [p, y, z + .002];
    });
  }
}

export function bathroom(k: Studio) {
  const { place, m, box } = k;
  place(6.462, 0, 1.331, 0, () => soakingTub(k));
  place(7.736, 0, 1.325, pi / 2, () => stoneShelf(k));
  rainShower(k);
  place(5.206, 0, 3.95, -pi / 2, () => towelRail(k));
  place(7.736, 0, 4.84, pi / 2, () => vanity(k));
  const { toilet } = guestFixtures(k, furniture(k));
  place(7.364, 0, 6.805, pi / 2, toilet);
  box(m.shell, 6.951, 1.392, 5.899, 1.571, 2.785, .061);
  box(m.linen, 6.183, 1.351, 7.352, .042, 2.7, .713);
  trim(k, m.bronze, 6.183, 1.351, 6.993, .048, 2.701, .023);
  trim(k, m.bronze, 7.721, 1.109, 6.805, .048, .155, .277);
  trim(k, m.silver, 7.696, 1.108, 6.805, .011, .098, .216);
}

function wardrobe(k: Studio) {
  const { m, box, rod, place } = k;
  box(m.walnut, 0, 1.362, .009, 1.536, 2.714, .056);
  box(m.wenge, 0, .097, .307, 1.533, .188, .601);
  for (const s of both) trim(k, m.wenge, .739 * s, 1.352, .298, .048, 2.704, .604);
  trim(k, m.wenge, 0, 2.38, .296, 1.458, .059, .591);
  trim(k, m.glow, 0, 2.339, .417, 1.366, .024, .037);
  rod(m.gold, [-.732, 2.163, .295], [.733, 2.163, .295], .023);
  for (const y of [.482, .829, 1.194, 1.548]) trim(k, m.walnut, -.483, y, .318, .469, .036, .567);
  trim(k, m.wenge, -.234, .885, .312, .034, 1.394, .573);
  for (const s of both) {
    box(m.silk, -.479 + .093 * s, .251, .369, .151, .073, .313, .033);
    box(m.duvet, -.479 + .093 * s, .311, .313, .151, .081, .186, .036);
  }
  for (const y of [.541, .618, .897, 1.258]) box(m.duvet, -.472, y, .306, .376, .081, .368, .032);
  place(.208, 0, .293, -.137, () => {
    k.tube(m.gold, [[0, 2.014, 0], [0, 2.124, 0], [0, 2.189, .011], [0, 2.165, .043]], .008, 8);
    for (const s of both) rod(m.walnut, [0, 2.043, 0], [s * .247, 1.934, 0], .023);
    box(m.duvet, 0, 1.684, 0, .439, .552, .169, .069);
    for (const s of both) {
      cloth(k, m.duvet, 18, 8, (u, v) => {
        const x = (u - .5) * (.439 + .119 * v);
        return [s * x, 1.473 - v * (.776 + .015 * Math.cos(23 * u)),
          s * (.069 + (.025 + .019 * Math.sin(34 * u)) * v)];
      });
      box(m.silk, s * .245, 1.722, 0, .127, .515, .162, .059, 0, .148 * s);
      box(m.silk, s * .075, 1.729, .091, .059, .498, .027, .009, 0, -.347 * s);
      box(m.linen, s * .236, 1.488, .017, .124, .049, .157, .017);
    }
    box(m.linen, 0, 1.461, .077, .448, .062, .046, .02);
    box(m.silk, .037, 1.312, .11, .052, .329, .027, .011, 0, .134);
    box(m.silk, -.026, 1.343, .115, .052, .277, .027, .011, 0, -.191);
    k.ball(m.duvet, 0, 1.461, .127, .055, .042, .033, 8);
  });
}

function coffee(k: Studio) {
  const { m, box } = k;
  const { espresso, teaBowl } = guestService(k);
  box(m.walnut, 0, .431, .319, 1.313, .836, .636, .027);
  box(m.shell, 0, .884, .326, 1.349, .069, .679, .017);
  trim(k, m.walnut, 0, 1.643, .025, 1.351, 1.481, .05);
  trim(k, m.wenge, 0, 1.718, .199, 1.351, .041, .392);
  trim(k, m.glow, 0, 1.688, .279, 1.268, .022, .021);
  for (const s of both) {
    trim(k, m.wenge, .666 * s, 1.622, .237, .034, 1.447, .48);
    trim(k, m.bronze, .318 * s, .452, .643, .613, .689, .023);
    trim(k, m.gold, .094 * s, .686, .661, .121, .018, .016);
    for (let j = 0; j < 4; ++j) trim(k, m.wenge, .336 * s, .153 + j * .023, .657, .411, .01, .007);
    teaBowl(.336 + s * .087, .919, .36);
  }
  espresso(-.289, .921, .297);
  for (let i = 0; i < 5; ++i)
    box(i % 2 === 1 ? m.olive : m.ochre, -.418 + i * .202, 1.849, .157, .177, .219, .13);
}

export function entry(k: Studio) {
  const { m, box, place } = k;
  place(.093, 0, 6.896, -pi / 2, () => wardrobe(k));
  place(4.713, 0, 7.708, pi, () => coffee(k));
  box(m.walnut, 2.118, 1.292, 7.409, .094, 2.584, .618);
  box(m.wenge, 3.127, 1.249, 7.661, 1.395, 2.501, .107);
  box(m.walnut, 3.127, 1.209, 7.597, 1.271, 2.406, .039);
  trim(k, m.shale, 3.126, .014, 7.534, 1.276, .03, .103);
  trim(k, m.bronze, 3.605, 1.073, 7.561, .103, .301, .043);
  trim(k, m.gold, 3.549, 1.02, 7.51, .199, .029, .089);
  k.ball(m.gold, 3.137, 1.538, 7.576, .019, .019, .012, 9);
  trim(k, m.bronze, 2.702, 2.313, 7.51, .359, .117, .126);
  k.rod(m.gold, [2.612, 2.313, 7.49], [3.021, 2.433, 7.548], .017);
}
