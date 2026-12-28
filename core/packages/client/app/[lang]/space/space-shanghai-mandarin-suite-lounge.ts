import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import { cloth, freesias, trim } from './space-shanghai-mandarin-suite-detail';

// Brushed metal reading lamp with a jointed cantilever and a pleated shade.
function swingLamp(k: Studio) {
  const { m, rod, disc } = k;
  disc(m.wenge, 0, .026, 0, .167, .052);
  disc(m.silver, 0, .057, 0, .144, .014);
  rod(m.silver, [0, .055, 0], [0, 1.852, 0], .022);
  for (const y of [.283, 1.12, 1.803]) disc(m.bronze, 0, y, 0, .019, .062);
  rod(m.silver, [0, 1.831, 0], [.251, 1.831, .176], .017);
  rod(m.silver, [.251, 1.831, .176], [.122, 1.831, .473], .016);
  for (const [u, v] of [[0, 0], [.251, .176], [.122, .473]]) disc(m.bronze, u, 1.834, v, .024, .041);
  rod(m.bronze, [.122, 1.824, .473], [.122, 1.477, .473], .009);
  k.place(.122, 1.317, .473, 0, () => {
    k.turn(m.glow, 0, 0, 0, [[.193, 0], [.159, .232], [.153, .232], [.188, 0]], 1, 36);
    disc(m.glow, 0, .016, 0, .187, .006, .187, 1, 30);
    disc(m.bronze, 0, .228, 0, .157, .008, .157, 1, 30);
    for (let i = 0; i < 36; ++i) {
      const a = pi * i / 18, x = Math.cos(a), z = Math.sin(a);
      rod(m.linen, [x * .193, .001, z * .193], [x * .159, .231, z * .159], .0034, .0034, false);
    }
    disc(m.gold, 0, .24, 0, .032, .027);
  });
}

function tea(k: Studio) {
  const { m, rod, disc, ring, box } = k;
  const { teaBowl, teaPot } = guestService(k);
  // Crossed legs rise to a black metal ring supporting a thin stone top.
  for (let i = 0; i < 3; ++i) {
    const a = i * pi / 3;
    for (const s of both) {
      const x = Math.cos(a) * s, z = Math.sin(a) * s;
      rod(m.wenge, [.23 * x, .013, .23 * z], [-.287 * x, .579, -.287 * z], .033, .029, false);
      disc(m.gold, .23 * x, .009, .23 * z, .019, .018, .019, 1, 6);
    }
  }
  disc(m.wenge, 0, .573, 0, .349, .041, .349, 1, 36);
  disc(m.shell, 0, .597, 0, .342, .017, .342, 1, 36);
  ring(m.bronze, 0, .6, 0, .345, .006, .345, false, 36);
  box(m.linen, .001, .611, .066, .422, .012, .256, .005);
  for (const s of both) trim(k, m.gold, .203 * s, .626, .066, .008, .022, .246);
  teaPot(-.039, .617, .012, .067);
  teaBowl(-.127, .617, .144);
  teaBowl(.122, .617, .144);
  freesias(k, -.093, .606, -.193, .311, 9);
  disc(m.satin, .146, .62, -.154, .087, .028, .087, 1.15, 16);
  for (const s of both) k.ball(m.cabernet, .146 + .036 * s, .663, -.156, .039, .041, .04, 9);
}

function inkGarden(k: Studio) {
  const { m, box, rod } = k;
  box(m.bronze, 0, 0, 0, .858, 1.181, .034);
  trim(k, m.silk, 0, 0, .021, .833, 1.156, .013);
  trim(k, m.linen, 0, 0, .031, .625, .853, .008);
  // Abstract ink mountains fade into the unprinted silk above them.
  const colours = [m.silk, m.olive, m.tea, m.grey, m.olive];
  for (let j = 0; j < 5; ++j) {
    const ridge = (t: number) => .176 - .093 * j + .113 * Math.cos(6.74 * t + j * 2) +
      .049 * Math.sin(14 * t - j) + .006 * Math.cos(47 * t + j);
    k.tone(1 - .143 * j, () => cloth(k, colours[j], 39, 2, (t, v) =>
      [.616 * (t - .5), ridge(t) * (1 - v) - (.31 + .027 * j) * v, .036 + j * .0014]));
  }
  rod(m.wenge, [-.174, -.259, .046], [-.147, .237, .046], .007, .006, false);
  for (let i = 0; i < 6; ++i) {
    const y = -.065 + i * .049, x = -.162 + .003 * i;
    const end = x + (i % 2 ? -1 : 1) * (.103 - .009 * i);
    rod(m.wenge, [x, y, .046], [end, y + .071, .046], .004, .004, false);
  }
  for (let i = 0; i < 31; ++i) {
    const x = -.151 + .114 * Math.sin(2.42 * i);
    const y = .002 + .226 * Math.cos(1.98 * i);
    k.ball(i % 4 ? m.olive : m.aqua, x, y, .049, .021, .004, .002, 5, 0, i * 2.03);
  }
  trim(k, m.cabernet, .221, .306, .04, .05, .062, .006);
  for (const s of both) trim(k, m.silk, .221 + .009 * s, .308, .044, .003, .039, .002);
}

export function windowSeats(k: Studio) {
  const { m, place, box } = k;
  const { sofa, armchair } = furniture(k);
  // The wide seat faces the tea table, leaving the right-hand end of
  // the window open for a guest to step through to the bath.
  sofa(.666, 1.251, -1.547, 1.563, m.olive, [m.linen, m.grey, m.silk]);
  place(.09, 1.715, 1.202, -pi / 2, () => inkGarden(k));
  place(1.878, 0, .944, 0, () => tea(k));
  place(1.752, 0, .467, 0, () => swingLamp(k));
  armchair(3.429, 1.052, 1.191, m.ochre, 1.062, m.linen);
  k.disc(m.wenge, 3.429, .014, 1.052, .323, .028);
  place(2.992, 0, 1.906, -.191, () => {
    box(m.wenge, 0, .043, 0, .475, .086, .339, .024);
    box(m.ochre, 0, .208, 0, .584, .347, .444, .059);
    box(m.ochre, 0, .367, 0, .581, .097, .439, .039);
    box(m.cabernet, -.014, .418, -.007, .267, .008, .193);
    box(m.silk, -.012, .427, -.007, .263, .012, .187);
    box(m.cabernet, -.014, .435, -.007, .268, .005, .193);
    trim(k, m.gold, .005, .438, -.039, .16, .002, .013);
  });
}

// A small mahjong set occupies the round end of the writing desk in the
// hotel's photography. The tiles have ivory faces, red backs and tiny pips.
function mahjong(k: Studio) {
  const { m, disc } = k;
  for (const s of both) {
    trim(k, m.cabernet, 0, .013, .071 * s, .301, .026, .127);
    trim(k, m.silk, 0, .027, .071 * s, .298, .009, .122);
    for (let j = 0; j < 3; ++j) for (let i = 0; i < 10; ++i) {
      const x = .0296 * (i - 4.5), z = .071 * s + .04 * (j - 1);
      trim(k, m.duvet, x, .036, z, .0288, .01, .039);
      const dots = 1 + (i + j + (s > 0 ? 1 : 0)) % 3;
      for (let a = 0; a < dots; ++a) {
        const d = a - (dots - 1) * .5;
        disc([m.leaf, m.cabernet, m.wenge][(j + i) % 3], x + .005 * d, .0417, z + d * .01, .0035, .0014, .0035, 1, 5);
      }
    }
  }
  for (const s of both) {
    trim(k, m.silk, .182, .012, .014 * s, .023, .023, .023);
    disc(m.cabernet, .182, .024, .014 * s, .0041, .0015, .0041, 1, 6);
  }
}

// The hotel's Cantonese fan has black lacquer guards and gilded ribs.
// Interpret that motif in a small framed study over the writing table.
function gildedFan(k: Studio) {
  const { m, rod } = k;
  trim(k, m.wenge, 0, 0, 0, 1.167, .803, .039);
  trim(k, m.gold, 0, 0, .024, 1.131, .766, .014);
  trim(k, m.linen, 0, 0, .034, 1.121, .756, .013);
  const stations = 20;
  const angle = (u: number) => (u - .5) * 2.56;
  for (const [lo, hi, mat] of [[.23, .26, m.piano], [.26, .47, m.silk],
    [.47, .483, m.gold], [.483, .508, m.piano]] as const) {
    cloth(k, mat, 2 * stations, 1, (u, v) => {
      const a = angle(u), r = hi + (lo - hi) * v;
      return [r * Math.sin(a), r * Math.cos(a) - .231, .055 + .008 * Math.cos(2 * pi * u * stations)];
    });
  }
  for (let i = 0; i <= stations; ++i) {
    const a = angle(i / stations), x = Math.sin(a), y = Math.cos(a);
    const edge = i === 0 || i === stations;
    rod(m.piano, [x * .015, y * .015 - .231, .062],
      [x * (edge ? .512 : .249), y * (edge ? .512 : .249) - .231, .064], edge ? .019 : .011, .008, false);
    rod(m.gold, [x * .051, y * .051 - .231, .07], [x * .473, y * .473 - .231, .07], .0029, .003, false);
    if (!edge) {
      const r = .368 + .044 * Math.sin(i * .76);
      k.ball(i % 3 ? m.olive : m.cabernet, x * r, y * r - .231, .071, .02, .042, .003, 6, 0, -a);
    }
  }
  k.ball(m.gold, 0, -.228, .071, .025, .025, .011, 10);
  k.tube(m.cabernet, [[0, -.226, .081], [.037, -.292, .069], [.091, -.308, .067], [.137, -.285, .064]], .005, 11);
  for (let i = 0; i < 7; ++i) rod(m.cabernet, [.137, -.285, .064], [.226, -.341 + .007 * i, .064], .004, .004, false);
}

export function writingDesk(k: Studio) {
  const { m, place, box, disc, rod } = k;
  const { diningChair, pedestal } = furniture(k);
  place(1.266, 1.728, 5.943, pi, () => gildedFan(k));
  box(m.wenge, .443, .358, 5.657, .545, .716, .601, .026);
  for (let i = 0; i < 3; ++i) {
    trim(k, m.walnut, .443, .161 + .201 * i, 5.347, .528, .192, .025);
    trim(k, m.gold, .443, .212 + .201 * i, 5.329, .123, .01, .018);
  }
  box(m.walnut, 1.082, .73, 5.643, 1.855, .058, .641, .018);
  trim(k, m.wenge, 1.044, .763, 5.643, .733, .008, .415);
  trim(k, m.cabernet, .928, .773, 5.664, .277, .017, .213);
  trim(k, m.gold, .928, .784, 5.653, .111, .005, .045);
  rod(m.gold, [1.147, .774, 5.573], [1.15, .774, 5.728], .009);
  diningChair(1.203, 5.123, .164, m.ochre);
  // A black veined marble return stands on a separate bronze pedestal.
  place(1.934, 0, 5.292, -.238, () => {
    pedestal(0, 0, .356, .816, m.shale, m.bronze);
    place(0, .817, 0, .133, () => mahjong(k));
  });
  disc(m.bronze, .455, .778, 5.76, .125, .038);
  rod(m.silver, [.455, .79, 5.76], [.455, 1.259, 5.76], .021);
  k.turn(m.glow, .455, 1.128, 5.76, [[.173, 0], [.169, .263], [.157, .263], [.161, 0]], 1, 22);
  disc(m.glow, .455, 1.134, 5.76, .16, .007);
  disc(m.bronze, .455, 1.396, 5.76, .17, .012);
  for (let i = 0; i < 21; ++i) {
    const a = 2 * pi * i / 21;
    trim(k, m.linen, .455 + .172 * Math.cos(a), 1.259, 5.76 + .172 * Math.sin(a), .003, .264, .004);
  }
}
