import { box, shift } from './space-shanghai-bund-bfc-kit';
import { bedding } from './space-shanghai-garden';
import { landscape, strip } from './space-shanghai-banks31-shiliupu-gucheng-planting';
import { trailBoard } from './space-shanghai-banks31-shiliupu-gucheng-trail-board';
import { kioskAxis, kioskKey, kioskWay } from './space-shanghai-banks31-shiliupu-gucheng-west-plan';
import { street } from './space-shanghai-banks31-shiliupu-street-kit';

type Park = ReturnType<typeof landscape>;

function paths(k: Park) {
  const lawn = k.add(bedding(k.finish('Grove lawn', 0x657944, .021, .884, .034)));
  k.island([[11.691, -8.721], [17.426, 4.223], [14.629, 17.724], [9.924, 27.334],
    [-16.189, 23.749], [-21.833, 19.713], [-27.276, 4.153], [-27.151, -7.894]], -.043, lawn);
  // Keep both junctions at the measured ends of way 162660305. The
  // returns reach the existing angled crosswalk by the tea pavilion.
  k.island(strip([[16.889, 6.478], [14.821, 4.845], [5.818, 1.707],
    [-5.825, 1.707], [-14.079, 10.749], [-20.459, 15.916]], 2.266), .021);
  k.island(strip([[-20.459, 15.916], [-14.445, 19.312], [-3.716, 25.012], [12.16, 29.866]], 2.109),
    .003, k.roof);
  k.pavingBlock(k.f, k.pier, 0, -.012, .417, 11.678, .753);
  for (let i = -6; i <= 6; i++) box(k.f, k.dark, i * .881, .024, .923, .029, .022, .539);
  const p = shift(k.f, -10.762, 11.911, -Math.PI / 4);
  for (let j = 0; j < 3; j++) {
    const g = shift(p, .463 * j, 0);
    k.pavingBlock(g, k.dark, 0, .876, 0, .449, .416);
    box(g, k.frame, 0, .941, 0, .448, .134, .475);
    box(g, k.dark, 0, .931, -.237, .29, .074, .051);
    box(g, k.frame, 0, .555, -.206, .31, .396, .031);
  }
  k.seat(-1.566, 6.27, Math.PI);
  k.seat(2.063, 6.279, Math.PI);
  trailBoard(k);
}

function canes(k: Park) {
  for (const x of [-19.737, -16.382, -12.055]) {
    for (let j = 0; j < 5; j++) {
      const z = -6.713 + 2.612 * j;
      const s = Math.cos(2.129 * j + x);
      k.treeAt(x + s, z, 8.973 + 1.372 * s, 1.596 + .267 * s, 3);
    }
  }
  for (let j = 0; j < 8; j++) {
    const s = Math.sin(3.407 * j);
    k.treeAt(-8.179 + 2.924 * j, -4.213 + s * .618, 7.496 + s * 1.416, 1.734, 3);
  }
  for (const x of [-6.363, -.343, 6.418]) {
    for (let j = 0; j < 5; j++) {
      const z = 10.289 + j * 2.138;
      const s = Math.sin(j * 1.624 + x);
      k.treeAt(x + 1.169 * s, z, 8.537 + 1.364 * Math.cos(j + 4.968), 1.917, 3);
    }
  }
  for (const [u, d] of [[13.13, 18.857], [6.077, 8.281], [-3.546, 10.42], [-21.898, .137],
    [-18.277, 7.913], [7.962, -3.616], [-7.633, -3.156], [-5.131, 17.711]]) {
    k.treeAt(u, d, 10.565 + 1.698 * Math.cos(u), 3.431 + .613 * Math.sin(d), u > 0 ? 8 : 2);
  }
}

export const kioskGarden = street(kioskKey, 'shiliupuKioskGarden', [kioskWay], [-990.15, 2615.1],
  kit => {
    const k = landscape(kit);
    paths(k);
    canes(k);
  }, kioskAxis);
