import { heritageFinish } from './space-bund-heritage-finish';
import { axisPitch, bankKit, directions, sideBay, type Kit, type Mat } from './space-bund-yokohama-kit';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 24, river elevation. Dimensions estimated against the original sash
// widths in the 9 March 2025 photograph, including the two fan-shaped
// castings visible either side of each projecting balcony's central boss.
// https://commons.wikimedia.org/wiki/File:上海横滨正金银行旧址2025.3.jpg
function sashBars(k: Kit, x: number, blind: Mat, middle: number, upper: number) {
  const { box, span, pane, m } = k;
  // The two high rows have solid shadow glazing. Keep the head of the
  // roller blind between that pane and the existing central steel rail.
  for (const [low, high, glass, drop] of [[15.226,17.716,-2.119,middle], [19.446,21.861,-2.122,upper]]) {
    pane(x, high - .051 - drop / 2, glass + .015, 1.882, drop, blind);
    for (const s of directions) {
      span(x + s * .766, .025, low + .048, high - .048, glass + .021, glass + .052, m.iron);
      const y = s < 0 ? low + .219 : high - .22;
      box(x, y, glass + .041, 1.888, .027, .034, m.iron);
    }
  }

  // Clear the gallery's actual curtain, glazing seals and door handles.
  // The fanlight has a second, narrower border.
  for (const s of directions) {
    span(x + s * .749, .024, 8.981, 12.923, -2.046, -2.021, m.iron);
    span(x + s * .624, .019, 11.586, 12.766, -2.045, -2.022, m.iron);
  }
  for (const y of [11.588, 12.763]) box(x, y, -2.029, 1.863, .024, .025, m.iron);
  for (const y of [11.71, 12.643]) box(x, y, -2.031, 1.507, .019, .024, m.iron);
}

// The two spandrels are different castings. Keep the original rosettes,
// with leaf tips on the lower pair of scrolls and a short fluted tablet
// around the upper boss. The tablet sits behind its raised circular rim.
function spandrels(k: Kit, x: number) {
  const { m, box, rim, carve } = k;
  const lower = (12.989 + 15.242) / 2, upper = (17.705 + 19.454) / 2;
  const leaf: Plan = [[.277,.136], [.367,.238], [.458,.149], [.626,.175],
    [.775,.014], [.592,.063], [.447,.081], [.365,.154]];
  rim(x, upper, -1.859, 1.61, .845, .197, .086, m.iron);
  for (const s of directions) {
    for (const t of directions)
      carve(leaf.map(([u,v]) => [x + s*u, lower + .01 + t*v]), -1.865, .118, m.edge);
    box(x + s * .47, upper, -1.803, .34, .336, .099, m.iron);
    for (const u of [.382, .467, .552]) box(x + s*u, upper, -1.751, .032, .218, .041, m.edge);
  }
}

function balcony(k: Kit, x: number) {
  const { carve, span, medal, m } = k;
  for (const s of directions) {
    span(x + s * .586, .023, 8.956, 11.794, .621, .647, m.iron);
    const hub = x + s * .368;
    // Each original semicircle carries nine straight ribs. Interleave
    // the eight wider, tapered leaves, attached to the hub and outer rim.
    for (let i = -4; i < 4; ++i) {
      const a = (i + .5) * Math.PI / 9, c = Math.cos(a), t = Math.sin(a);
      const fan = (r: number, w: number): Point => [hub + s * (r*c - w*t), 9.427 + r*t + w*c];
      carve([fan(.081,-.006), fan(.313,-.018), fan(.313,.018), fan(.081,.006)],
        1.258, .042, m.edge);
    }
    medal(hub, 9.427, 1.279, .092, .104, .095, m.iron, 8);
    // The central octagon covers the inboard edge of the fixing plate.
    medal(hub + s * .043, 9.427, 1.279, .032, .041, .133, m.edge, 6);
  }
}

export const yokohama26: ShanghaiSite = {
  key: 'yokohama26', ways: [], requires: [177993356],
  build(lots, material, font) {
    const k = bankKit(lots, material, font);
    const blind = heritageFinish(k.finish('roller blind heads', 0xb4aba0, .12, .42, .39), 'window');
    // Blinds sit at different heights in the 2021 and 2025 front views.
    for (const [x, middle, upper] of [[-axisPitch,.89,.499], [0,1.16,.521], [axisPitch,.807,.468]]) {
      sashBars(k, x, blind, middle, upper);
      spandrels(k, x);
    }
    for (const s of directions) balcony(k, s * sideBay);
    const group = k.group();
    const host = group.name;
    group.name = host + ' river sashes and balcony fans';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
