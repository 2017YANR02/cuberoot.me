import { box } from './space-shanghai-bund-bfc-kit';
import type { Pavilion } from './space-shanghai-banks31-shiliupu-gucheng-kit';
import {
  balconyTop, cafeRoof, cheek, crownWalk, galleryLevel, highDeck, lookout, lookoutWall,
  piers, returnBase, stairSupport, turnsWall,
} from './space-shanghai-banks31-shiliupu-gucheng-levels';
import { foundationBottom } from './space-shanghai-banks31-shiliupu-kit';

// A lower roof covers the café and the open landing. The taller, square
// viewing bay by the pond has its own parapet and four-step connection.
function decks(k: Pavilion) {
  const { f, red, iron, rail, platform } = k;
  platform(highDeck, .606);
  platform(cafeRoof, .692);
  platform(crownWalk, .692);
  platform([24.464, 31.797, 10.175, 14.012, galleryLevel], .677);
  platform([22.417, 24.464, 10.175, 14.012, galleryLevel - .014], .669);

  rail([17.782, -6.31], [24.916, -6.31], lookout);
  rail([17.782, -6.31], [17.782, .381], lookout);
  rail([24.916, -6.31], [24.916, 4.211], lookout);
  rail([17.802, 4.256], [19.626, 4.256], lookout);
  rail([21.316, 4.256], [24.929, 4.256], lookout);
  rail([21.303, 5.615], [22.014, 5.615], galleryLevel);
  rail([25.13, 3.167], [31.012, 3.167], galleryLevel);
  rail([31.017, 3.172], [31.017, 4.446], galleryLevel);
  rail([31.023, 4.443], [31.674, 4.443], galleryLevel);
  rail([31.674, 4.461], [31.674, 13.908], galleryLevel);
  rail([22.479, 13.908], [31.672, 13.908], galleryLevel);
  // Panel seams on the high fascia follow the individual handrail bays.
  for (const u of [19.244, 20.646, 22.048, 23.45]) box(f, iron, u, 7.893, -6.441, .016, .491, .009);
  for (let i = 0; i < 7; i++) {
    const d = 4.514 + i * 1.516;
    box(f, iron, 31.795, 7.152, d, .023, .57, .017);
    box(f, red, 31.427, 6.866, d, .676, .135, .099);
  }
}

function concrete(k: Pavilion) {
  const { f, layer, brick, limestone } = k;
  k.crenels(turnsWall, foundationBottom, 5, .442);
  k.crenels(lookoutWall, lookout - .172, 4, .389);
  k.crenels(cheek, foundationBottom, 4, .302);
  layer(stairSupport, brick, stairSupport[4] - foundationBottom);
  layer(returnBase, brick, returnBase[4] - foundationBottom);
  for (let i = 1; i < 9; i++) {
    const h = .392 + i * .903;
    box(f, limestone, 22.217, h, 14.036, .376, .034, .021);
  }
}

export function pavilionFrame(k: Pavilion) {
  const { f, red, iron, limestone } = k;
  decks(k);
  concrete(k);
  for (const [i, [u, d]] of piers.entries()) {
    const upper = i < 3 ? lookout - .607 : galleryLevel - .693;
    k.pavingBlock(f, limestone, u, .36, d, .623, .623);
    box(f, iron, u, .419, d, .632, .126, .632);
    box(f, red, u, (.446 + upper) / 2, d, .614, upper - .414, .614);
    box(f, iron, u, upper - .046, d, .673, .129, .673);
    if (i < 3) {
      box(f, red, u, upper - .177, d, .326, .347, 1.536);
      box(f, red, u, balconyTop - .527, d, 1.369, .186, .551);
    }
  }
}
