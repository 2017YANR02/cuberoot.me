import { front, length, panel, wordmark, type Point } from './space-shanghai-block';
import { arenaKit, radial } from './space-shanghai-expo-arena-kit';
import { deck } from './space-shanghai-expo-arena-plaza';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// AEG's photo on p. 16 shows the bilingual south marker on the right
// of the glazed entrance. Letter sizes and fixing details are estimated.
// https://aegworldwide.com/sites/default/files/concentration-file/2018-08/2018%20Sustainability%20Report.pdf#page=16
export const expoFinishExpo: ShanghaiSite = {
  key: 'expoArenaSouthMarker',
  ways: [],
  requires: [137230485],
  build(lots, material, font) {
    const { g, m, quad, complete } = arenaKit(lots, material, font);
    g.group.name = 'Mercedes-Benz Arena Shibo Avenue south marker';
    m.trim.name = 'Arena south marker fasteners';
    m.graphite.name = 'Arena south marker brackets and light channel';
    m.white.name = 'Arena south marker raised lettering';

    // Use the actual chord of the outer right-hand teal panel in gate().
    // The display, illuminated strip and entrance opening already exist.
    const edge = (a: number, y: number, offset: number) => radial(a, deck(a) + offset, y);
    const corner = (a: number): Point => {
      const [x, , z] = edge(a, 0, .103);
      return [x, z];
    };
    const right = corner(70), left = corner(72);
    const face = front(right, left), span = length(right, left);
    const style = { weight: 0, curveSegments: 3, depth: .041, spacing: .06 };
    wordmark(g, face, font, '南', [-.617, 4.567, -.004], .508, .508, m.white, style);
    wordmark(g, face, font, 'SOUTH', [.305, 4.567, -.004], 1.127, .257, m.white, style);

    // The glass sits 71 mm proud of the dark transom. Clamp the panel
    // back to that transom without a second sheet over the original.
    for (const side of [-1, 1]) {
      const u = side * (span / 2 - .166);
      panel(g, face, [.068, 1.154, .058], [u, 4.493, -.05], m.graphite);
      for (const y of [3.945, 5.04]) {
        panel(g, face, [.053, .047, .053], [u, y, -.013], m.trim);
      }
    }
    for (const y of [3.997, 4.033]) {
      quad(m.graphite, edge(70, y, .103), edge(72, y, .103),
        edge(72, y, .164), edge(70, y, .164));
    }
    for (const a of [70, 72]) {
      quad(m.graphite, edge(a, 3.997, .103), edge(a, 4.033, .103),
        edge(a, 4.033, .164), edge(a, 3.997, .164));
    }
    return complete();
  },
};
