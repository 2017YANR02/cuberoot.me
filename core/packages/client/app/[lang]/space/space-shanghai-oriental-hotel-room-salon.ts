import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { guestService } from './space-bund-regent-interiors-service';
import { furniture } from './space-bund-regent-interiors-furniture';
import { face, loft, radial, surface, trim } from './space-shanghai-oriental-hotel-room-craft';

function table(k: Studio) {
  const { m, turn, disc, place, rod, tube } = k;
  const { teaPot, teaBowl, gull } = guestService(k);
  place(2.463, 0, 1.435, .272, () => {
    turn(m.piano, 0, 0, 0, [[.301, .001], [.301, .018], [.183, .032], [.135, .048],
      [.102, .091], [.073, .516], [.078, .56], [.112, .588], [.157, .679], [.315, .698]], 1, 28);
    disc(m.bronze, 0, .058, 0, .126, .015, .126, .877);
    disc(m.piano, 0, .711, 0, .502, .042, .502, 1, 48);
    disc(m.shell, 0, .737, 0, .476, .029, .476, 1, 48);
    disc(m.bronze, -.146, .759, -.107, .214, .015, .166, 1, 32);
    disc(m.walnut, -.146, .766, -.107, .203, .006, .155, 1, 32);
    teaPot(-.183, .77, -.119, .119);
    teaBowl(-.043, .77, -.039);
    disc(m.shell, .156, .757, -.093, .079, .011);
    teaBowl(.156, .763, -.093);
    // Linen stationery folder, stitched flyleaf, notes and a capped pen.
    place(.081, .752, .167, .15, () => {
      trim(k, m.aqua, 0, .005, 0, .346, .009, .229);
      for (const s of both) {
        trim(k, m.plaster, .083 * s, .013, 0, .16, .012, .215, 0, -.026 * s);
        for (let i = 0; i < 7; i++) trim(k, m.washed, .082 * s, .022, -.043 + .017 * i,
          .119 - (i % 4) * .007, .0009, .0011);
      }
      rod(m.bronze, [.107, .026, -.062], [.125, .026, .063], .009);
      rod(m.gold, [.121, .029, .032], [.127, .029, .07], .011);
      trim(k, m.gold, -.086, .023, -.076, .031, .0012, .007);
    });
    place(.246, .752, -.238, -.537, () => {
      trim(k, m.silk, 0, .067, 0, .099, .135, .005, -.052);
      trim(k, m.bronze, 0, .002, .006, .116, .005, .041);
      gull(0, .093, .005, .031);
      for (let j = -1; j <= 1; j++) trim(k, m.tea, 0, .057 + .012 * j, .006, .058, .004, .002);
    });
  });
  place(2.81, 0, .763, .39, () => {
    for (const s of both) {
      for (const t of both) {
        rod(m.piano, [s * .253, .003, t * .245], [s * .219, .41, t * .177], .032);
        disc(m.bronze, s * .253, .014, t * .245, .018, .028);
      }
      tube(m.piano, [[s * .238, .321, .216], [s * .246, .564, .216],
        [s * .258, .627, .153], [s * .265, .642, -.101], [s * .238, .621, -.227]], .022, 13);
    }
    k.box(m.piano, 0, .401, 0, .477, .049, .459, .019);
    const { cushion } = furniture(k);
    cushion(m.linen, 0, .458, 0, .513, .107, .483, .012, 0, 18);
    cushion(m.linen, 0, .671, -.217, .534, .429, .112, -.21, 0, 18, m.grey);
  });
}

function bar(k: Studio) {
  const { m, disc, place, turn, rod, box } = k;
  const { espresso, water } = guestService(k);
  place(1.039, 0, .408, 0, () => {
    for (const s of both) for (const t of both) rod(m.piano,
      [s * .638, .001, t * .187], [s * .638, .168, t * .187], .039);
    loft(k, m.piano, 0, 0, 0, [[.012, .012, .106], [.68, .233, .106],
      [.738, .258, .133], [.744, .263, .176], [.744, .267, .862]], .427, 56);
    // Fine blue fluting wraps continuously around both semicircular returns.
    // Parameterise the long flats and the two curved ends at similar pitch.
    surface(k, m.aqua, 290, 4, (u, v) => {
      const t = (u - .5) * (1.01 + .254 * pi);
      const a = Math.sign(t) * Math.max(0, Math.abs(t) - .505) / .254;
      const d = .274 + .008 * Math.cos(2 * pi * u * 58);
      return [Math.max(-.505, Math.min(.505, t)) + d * Math.sin(a), .149 + .672 * v, d * Math.cos(a)];
    });
    trim(k, m.bronze, 0, .483, .285, .009, .668, .007);
    loft(k, m.shell, 0, 0, 0, [[.746, .271, .846], [.778, .29, .851], [.781, .292, .892],
      [.758, .281, .901], [.604, .209, .901], [.23, .131, .901], [.01, .01, .901]], .479, 44);
    disc(m.shell, 0, .894, 0, .019, .015);
    for (const s of both) {
      for (const t of [-.209, .134]) rod(m.bronze, [s * .685, .895, t], [s * .685, 1.546, t], .017);
      k.tube(m.bronze, [[s * .586, 1.574, -.179], [s * .662, 1.573, -.103],
        [s * .654, 1.571, .1], [s * .58, 1.57, .167], [s * .48, 1.547, .169]], .009, 12);
      box(m.bronze, s * .675, 1.108, -.223, .013, .013, .339);
    }
    trim(k, m.washed, 0, 1.534, -.018, 1.413, .028, .397);
    trim(k, m.glow, 0, 1.515, .066, 1.166, .009, .068);
    rod(m.bronze, [-.596, 1.58, -.177], [.596, 1.58, -.177], .017);
    espresso(-.446, .902, -.024);
    box(m.walnut, -.094, .958, .029, .331, .113, .204, .011);
    box(m.piano, -.094, 1.114, -.058, .327, .202, .019, .007, -.193);
    for (let i = -2; i <= 2; i++) disc(i % 2 ? m.gold : m.aqua, -.094 + i * .054, 1.018, .051, .023, .017);
    turn(m.gold, .195, .901, .012, [[.046, 0], [.083, .04], [.079, .104], [.052, .142],
      [.043, .146], [.045, .163], [.013, .174]], 1, 16);
    disc(m.piano, .195, 1.081, .012, .019, .018);
    for (const s of both) {
      water(.434 + s * .049, .902, -.039, .258);
      turn(m.satin, -.209 + .097 * s, 1.55, -.061, [[.033, 0], [.044, .043],
        [.046, .097], [.039, .097], [.037, .014]], 1, 14);
    }
    trim(k, m.shell, -.209, 1.558, -.061, .331, .015, .19);
    face(k, m.bronze, -.246, 1.25, -.263, .208, .106, .009, .012);
    for (const s of both) {
      face(k, m.grey, -.246 + .051 * s, 1.25, -.254, .091, .092, .006);
      for (const j of both) trim(k, m.piano, -.246 + .051 * s + j * .013, 1.255, -.252, .006, .017, .002, 0, -.44 * j);
    }
  });
}

function panel(k: Studio) {
  const { m, box, place } = k;
  // Upholstered wall and inset television. A new magnolia motif on the
  // standby display keeps the window as the only view of the real city.
  trim(k, m.walnut, 0, 1.29, .026, 4.21, 2.052, .047);
  for (const [x, w] of [[-1.792, .602], [-.691, 1.583], [.73, 1.242], [1.731, .746]]) {
    box(m.grey, x, 1.29, .071, w, 2.041, .06);
  }
  trim(k, m.glow, 0, 2.323, .037, 4.117, .023, .014);
  trim(k, m.glow, 0, .268, .031, 4.133, .019, .012);
  face(k, m.piano, -.691, 1.298, .135, 1.573, .923, .029, .066);
  trim(k, m.bronze, -.691, 1.298, .168, 1.525, .879, .005);
  trim(k, m.piano, -.691, 1.298, .173, 1.511, .866, .007);
  place(-.691, 1.298, .179, 0, () => {
    k.tone(.34, () => face(k, m.aqua, 0, 0, 0, 1.479, .836, .011));
    k.add(m.gold, new THREE.CircleGeometry(.117, 36), .322, .123, .0015);
    for (let i = 0; i < 11; i++) k.strip(i % 2 ? m.river : m.gold, 26, (u, high) => [
      (u - .5) * 1.475, -.391 + .018 * i + .039 * Math.sin(u * 8.46 + i * .123) +
      .017 * Math.cos(14 * u + .182 * i) + (high ? .005 : 0), .003 + i * .00016]);
    k.tube(m.bronze, [[-.734, -.219, .006], [-.483, -.116, .006], [-.302, .142, .006],
      [-.248, .146, .006], [-.094, .301, .006]], .009, 15);
    for (const [x, y] of [[-.576, -.123], [-.338, .089], [-.113, .267]]) {
      for (let i = 0; i < 5; i++) {
        const a = -.99 + .473 * i;
        k.add(m.silk, new THREE.CircleGeometry(.027, 9).scale(1, 2.55, 1).rotateZ(a),
          x - .055 * Math.sin(a), y + .052 * Math.cos(a), .015 + i * .0003);
      }
    }
  });
  trim(k, m.silver, -.69, .844, .174, .091, .007, .008);
  trim(k, m.bronze, 1.914, 1.509, .107, .19, .106, .014);
  for (let i = -1; i <= 1; i++) trim(k, m.piano, 1.914 + i * .054, 1.509, .117, .045, .079, .009);
  bar(k);
  box(m.satin, 1.973, .334, .288, .293, .667, .28, .061);
  for (let i = -5; i <= 5; i++) trim(k, m.washed, 1.974, .668, .284 + i * .014, .182, .005, .006);
  k.add(m.piano, new THREE.CircleGeometry(.042, 18), 1.973, .526, .43);
  k.add(m.olive, new THREE.CircleGeometry(.025, 14), 1.973, .526, .431);
  trim(k, m.washed, -1.754, .148, .269, .239, .295, .221);
  trim(k, m.piano, -1.754, .297, .269, .221, .004, .193);
  trim(k, m.bronze, -1.751, .301, .269, .013, .008, .218);
}

export function salon(k: Studio) {
  table(k);
  radial(k, 1, () => k.place(-.078, 0, 3.111, pi / 2, () => panel(k)));
}
