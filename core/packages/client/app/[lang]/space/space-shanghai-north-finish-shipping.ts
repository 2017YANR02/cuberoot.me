import { localFace } from './space-shanghai-block';
import { box, east, northSite, rear, skin, straight, top, type Site } from './space-shanghai-bund-marina-north-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';

// Huishan B15, Tim Griffith's facade detail in the EE&K project gallery.
// https://www.archdaily.com/577372/huishan-north-bund-ee-and-k
// The side supports are open behind the raked orange frame. The end
// profiles are estimated from the model's 732 x 74 mm aluminium blades.
function shoe({ m }: Site, x: number, y: number, z: number, up: 1 | -1) {
  // Mirror the sill assembly at the head. The packer beds into the
  // terracotta return and the folded lips grip both sides of the blade.
  const heights = (a: number, b: number): [number, number] =>
    up === 1 ? [y + a, y + b] : [y - b, y - a];
  box(m.charcoal, x - .471, x + .471, ...heights(-.008, .019), z - .127, z + .127);
  box(m.silver, x - .452, x + .452, ...heights(.014, .053), z - .112, z + .112);
  box(m.charcoal, x - .398, x + .398, ...heights(.049, .087), z - .076, z + .076);
  for (const side of [-1, 1]) {
    const lip = z + side * .049;
    box(m.pale, x - .379, x + .379, ...heights(.081, .159), lip - .015, lip + .015);
  }
}

// The river-side service apron is a small, open steel landing rather than a
// solid extension of the podium. It gives the low frame a readable loading
// edge in oblique views while preserving the planted quay below.
function serviceLanding(site: Site) {
  const { m } = site;
  const left = east.left + 2.18, right = east.right - 2.18;
  const centre = (left + right) / 2;
  const floor = east.levels[0] - 1.245;
  const edge = rear - 1.36;
  box(m.stone, left, right, floor - .09, floor + .035, rear - 1.42, rear - .04);
  box(m.steel, left, right, floor - .014, floor + .044, rear - 1.445, rear - 1.34, undefined, 'rails');

  // Four paired outriggers carry the grated deck back to the wall.
  for (const x of [left, left + (right - left) / 3, left + 2 * (right - left) / 3, right]) {
    box(m.steel, x - .042, x + .042, floor - .012, floor + .06, edge + .04, rear - .04, undefined, 'posts');
    box(m.charcoal, x - .025, x + .025, floor - .05, floor + 2.96, rear - .085, rear - .025, undefined, 'posts');
    box(m.steel, x - .031, x + .031, floor + 2.88, floor + 2.97, edge + .04, rear - .03, undefined, 'rails');
  }
  box(m.charcoal, left - .04, right + .04, floor + 2.84, floor + 2.92, edge, edge + .065, undefined, 'rails');
  box(m.steel, left - .04, right + .04, floor + .71, floor + .77, edge, edge + .05, undefined, 'rails');
  for (let i = 0; i <= 12; i++) {
    const x = left + (right - left) * i / 12;
    box(m.nickel, x - .018, x + .018, floor + .04, floor + 2.84, edge + .005, edge + .044, undefined, 'posts');
  }

  // Two glazed loading doors and narrow clerestories read as separate bays.
  for (const [x, width] of [[centre - 3.28, 2.28], [centre + 3.28, 2.28]] as const) {
    const f = localFace(x, rear + .012, Math.PI);
    box(m.clear, -width / 2, width / 2, floor + .17, floor + 2.43, -.065, .012, f, 'rails');
    box(m.silver, -width / 2, width / 2, floor + .17, floor + .23, -.083, .029, f, 'rails');
    box(m.silver, -width / 2, width / 2, floor + 2.37, floor + 2.44, -.083, .029, f, 'rails');
    for (const u of [-width / 2, 0, width / 2])
      box(m.silver, u - .027, u + .027, floor + .18, floor + 2.42, -.084, .034, f, 'posts');
    skin(m.fins, f, -width / 2 + .07, width / 2 - .07, floor + 2.53, floor + 2.91, -.071);
  }

  // A low amber strip is inset under the deck and breaks at the posts.
  box(m.glow, left + .12, right - .12, floor + .065, floor + .091, edge + .018, edge + .034, undefined, 'rails');
  box(m.orange, left + .08, right - .08, floor + 2.91, floor + 2.945, edge + .016, edge + .045, undefined, 'rails');
}

export const shippingFinish: ShanghaiSite = {
  key: 'northShippingFrame',
  ways: [],
  build(lots, material, font) {
    const site = northSite(lots, material, font);
    const { g, m } = site;
    g.group.name = 'PIL Building raked frame vane fittings';
    m.silver.material.name = 'PIL vane bearing plates';
    m.charcoal.material.name = 'PIL vane isolation pads';
    m.pale.material.name = 'PIL vane folded lips';
    // A low wash over the office glass. Keep the daytime panes visible
    // and let the original operable sashes and dividers mask the light.
    const wash = outlineLight(m.lamp.material);
    wash.name = 'PIL office window reflections';
    wash.opacity = .174;

    // Follow riverFrame's variable pitch on the taller wing of the
    // west basin building. The first level is below the frame.
    const { levels, face, sash, rake, left, right } = east;
    const bottom = levels[1] - 1.31;
    for (let j = 1; j < levels.length - 1; j++) {
      const y = levels[j];
      const depth = face + rake * (y - bottom) / (top(east) - bottom) - sash;
      const count = Math.max(1, Math.round((depth - .4) / 1.12));
      for (let k = 0; k < count; k++) {
        const z = sash + (depth - .364) * (k + .5) / count;
        for (const x of [left + .58, right - .58]) {
          shoe(site, x, y + .021, z, 1);
          shoe(site, x, levels[j + 1] - 1.185, z, -1);
        }
      }

      // Keep the original 21 tenant lights. Leave the two upper bays
      // below the PIL backing rails in envelope(), clear of the letters.
      const bayWidth = Math.max(.72, (right - left) / 9.2);
      const first = left + .84 + ((j * 5) % 3) * bayWidth * .37;
      const lit = 2 + (j % 3);
      for (let i = 0; i < lit; i++) {
        const x0 = first + i * bayWidth * 1.73;
        if (x0 + bayWidth * .76 > right - .64) break;
        const y0 = y + .58 + ((j + i) % 2) * .19;
        const x1 = x0 + bayWidth * (.58 + ((i + j) % 2) * .12);
        const underSign = j === levels.length - 2 && x1 > left + 5.28 && x0 < left + 10.13;
        const limit = underSign ? top(east) - 2.54 - 1.29 : levels[j + 1] - .58;
        const y1 = Math.min(limit, y0 + 1.77 + ((j + i) % 3) * .21);
        if (y1 <= y0) continue;
        skin(m.lamp, straight, x0, x1, y0, y1, sash - .074, j * 11 + i, j, 1);
      }
    }
    serviceLanding(site);
    return site.complete();
  },
};
