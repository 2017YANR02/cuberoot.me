import { arenaKit, level } from './space-shanghai-expo-arena-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The architect describes the overhead working platform in the Knews tour.
// The venue documents both vertical drops and Y bridles for concert loads.
// https://www.kankanews.com/detail/7my5RD8DGQ9
// https://www.mercedes-benzarena.com/newsinfo/92.html
// The steel grating is also identified in the 2026 maintenance notice.
// https://www.bidcenter.com.cn/newscontent-429819074-1.html
export const southMercedesDetail: ShanghaiSite = {
  key: 'expoArenaCatwalk',
  ways: [],
  requires: [137230485],
  build(lots, material, font) {
    const { g, m, box, beam, quad, complete } = arenaKit(lots, material, font);
    g.group.name = 'Mercedes-Benz Arena stage catwalk';
    m.graphite.name = 'Arena catwalk girders and hoists';
    m.shade.name = 'Arena steel grating';
    m.trim.name = 'Arena guardrails and bridles';

    // Fit one run to the existing concert layout in expo-arena-stage.
    // The two speaker drops end at y=23.496, below the 28.47 m truss
    // chords. Deck height, width and bay spacing are visual estimates.
    const x = 21.45, speaker = 9.78, bay = speaker / 6;
    const h = level.floor + 25.7, edge = .49, end = 10 * bay;
    for (const side of [-1, 1]) {
      const u = x + side * edge;
      box(m.graphite, u, h - .089, 0, .121, .226, end * 2);
      box(m.shade, u, h + .073, 0, .038, .142, end * 2);
      for (const y of [h + .56, h + 1.08]) box(m.trim, u, y, 0, .043, .047, end * 2);
      for (let i = -10; i <= 10; i += 2) {
        box(m.graphite, u, h + .55, i * bay, .058, 1.09, .058);
      }
    }

    // Suspend from adjacent 12 m roof bays. The odd bays miss the
    // existing lighting-bar cables at z=0 and flank both speaker drops.
    for (let i = -9; i <= 9; i += 2) {
      const z = i * bay;
      box(m.graphite, 18, 28.25, z, 12, .23, .14);
      box(m.graphite, x, h - .251, z, 1.133, .14, .147);
      for (const side of [-1, 1]) {
        const u = x + side * edge;
        beam(m.graphite, [u, h - .24, z], [u, 28.21, z], .082);
        beam(m.shade, [u, h + 1.47, z], [u + side * .68, 28.17, z], .062);
      }
    }

    // Open L-section strips stand in for the finer steel mesh when
    // viewed from the upper bowl. Keep the gaps visible from below.
    for (let i = -80; i < 80; i++) {
      const z = (i + .5) * bay / 8 - .0405, l = x - .45, r = x + .45;
      quad(m.shade, [l, h, z], [l, h, z + .081], [r, h, z + .081], [r, h, z]);
      quad(m.shade, [l, h, z], [r, h, z], [r, h - .048, z], [l, h - .048, z]);
    }
    for (const z of [-end, end]) {
      box(m.graphite, x, h - .071, z, .904, .14, .078);
      for (const y of [h + .56, h + 1.08]) box(m.trim, x, y, z, .96, .042, .04);
    }

    // Estimated service access from the closed ceiling above the last
    // bay. The ladder stops short of the stage lighting bars at x=23.
    const ladder = end - bay / 16, ceiling = 30.21;
    box(m.graphite, x, ceiling - .046, ladder - .29, 1.1, .11, 1.07);
    box(m.shade, x, ceiling - .108, ladder - .29, .852, .034, .88);
    box(m.graphite, x, h - .083, ladder, .925, .10, .115);
    for (const u of [x - .30, x + .30]) beam(m.graphite, [u, h - .06, ladder], [u, ceiling - .08, ladder], .056);
    for (let i = 1; i <= 13; i++) box(m.trim, x, h + .31 * i, ladder, .598, .039, .038);

    // Pick up the existing vertical rods without duplicating the arrays.
    for (const z of [-speaker, speaker]) {
      box(m.graphite, x, 23.61, z, .37, .348, .49);
      box(m.trim, x, 23.759, z, .21, .156, .295);
      for (const side of [-1, 1]) {
        beam(m.trim, [x, 23.8, z], [x, h - .276, z + side * bay], .046);
      }
    }
    return complete();
  },
};
