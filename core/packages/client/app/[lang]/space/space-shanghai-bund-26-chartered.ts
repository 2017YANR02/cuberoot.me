import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, panel, ribbon, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

export { queueCharteredFinish } from './space-bund-chartered-threshold';

// The north return at the Palace Hotel, with iron guards below two lights.
// https://commons.wikimedia.org/wiki/File:Shanghai_Palace_Hotel_20250501.jpg
// Dimensions follow the exported corner and sills. Small profiles estimated.
export const chartered26: ShanghaiSite = {
  key: 'chartered26', ways: [], requires: [1196704498],
  build(lots, material) {
    const { g, group, finish, outline } = block('Bund 18 north return and threshold',
      [-1311.8, 1445.75], lots, material);
    g.group.position.y = 0;
    const p = outline(1196704498);
    const east = front(p[3], p[2]), north = front(p[4], p[3]);
    const span = length(p[4], p[3]), half = span / 2;
    const granite = heritageFinish(finish('cut granite', 0xb6afa1, .036, .81, .049), 'granite');
    const plinth = heritageFinish(finish('plinth', 0x847d71, .023, .89, .048), 'granite');
    const iron = heritageFinish(finish('ironwork', 0x453d31, .415, .49, .052), 'bronze');

    // Turn each of the nine existing rusticated courses around the skew
    // corner. The L-shaped cap encloses the existing 125 mm end pilaster,
    // returning to the original face before the downpipe on the west edge.
    const ashlar = (section: Plan, bottom: number, height: number, mat: typeof granite) => {
      const points = section.map(([u, d]) => {
        const [x, , z] = north(u - half, 0, d);
        return [x, z] as [number, number];
      });
      g.extrude({ points }, bottom, height, mat);
    };
    ashlar([[-.102, -.027], [-.108, .096], [-.076, .132], [span - .717, .132],
      [span - .682, .103], [span - .682, -.017]], -.576, .65, plinth);
    // The skew side wall enters the last 42 cm of the front joints.
    // Keep the mortar behind the granite and 8 mm clear of the wall.
    panel(g, east, [.515, 4.82, .066], [14.758, 2.478, -.005], plinth);
    ashlar([[-.012, -.021], [-.012, .101], [.012, .133], [.714, .133], [.746, .045],
      [span - .688, .045], [span - .688, -.021]], .068, 4.82, plinth);
    for (let i = 0; i < 9; i++) {
      const end = i % 2 ? .823 : 1.136;
      const low = .09 + i * .539;
      ashlar([[-.029, -.018], [-.042, .119], [-.018, .148], [end, .148],
        [end + .012, .131], [end + .012, -.013]], low, .502, granite);
      ashlar([[end + .031, -.012], [end + .031, .057], [span - .683, .057],
        [span - .683, -.012]], low, .502, granite);
    }

    // Leave the existing two pairs of glazed sashes open to the light.
    // The front rail and its returns seat on the extended stone ledge.
    for (const hand of [-1, 1]) {
      const x = hand * (span - 1.133) / 4;
      panel(g, north, [1.943, .126, .388], [x, 5.531, .167], granite);
      panel(g, north, [1.989, .064, .219], [x, 5.616, .291], granite);
      for (const y of [5.749, 6.309, 6.42]) {
        panel(g, north, [1.715, .037, .045], [x, y, .319], iron);
        for (const s of [-1, 1]) {
          panel(g, north, [.034, .033, .344], [x + s * .842, y, .147], iron);
        }
      }
      for (let i = -6; i <= 6; i++) {
        const u = x + i * .14;
        const w = i % 3 ? .022 : .036;
        panel(g, north, [w, .856, w], [u, 6.062, .319], iron);
        if (i % 3 === 0) {
          panel(g, north, [.063, .051, .064], [u, 6.394, .319], iron);
          panel(g, north, [.071, .074, .072], [u, 5.679, .319], iron);
        }
      }
    }

    // A folded transition covers the half-millimetre opening between the
    // final limestone tread and the inner slab. Retain the existing step.
    const sill = (u: number) => [[.247, .011], [.254, .022], [.299, .025], [.309, .018]]
      .map(([d, y]) => east(u, y, d));
    ribbon(g, sill(1.69), sill(-1.69), iron);
    return group();
  },
};
