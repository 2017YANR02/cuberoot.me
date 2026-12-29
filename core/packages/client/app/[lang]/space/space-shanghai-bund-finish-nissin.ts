import { CylinderGeometry } from 'three';
import { hands, nissinKit, type Nissin } from './space-bund-nissin-kit';
import { block, front, onFace, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The Guangdong Road photograph shows a tiered amber pendant between the
// two stone mullions, with a pair of light coves in each return.
// https://www.smartshanghai.com/venue/7218/5_on_the_Bund
// Scale the visible tiers to the 3.656 m arch. The host uses opaque display
// glass, so model their relief in its 33 mm recess behind the steel bars.
function pendant(k: Nissin, f: Face) {
  const { g, finish, relief } = k;
  const brass = finish('turned brass', 0xb58751, .58, .34, .23);
  const amber = finish('amber glass', 0xe5aa59, .16, .35, .94);
  const opal = finish('opal glass', 0xffdd96, .09, .29, 1.63);
  const rail = (radius: number, y: number, rise: number, height: number) => {
    const arc = (dy: number): Plan => Array.from({ length: 19 }, (_, i) => {
      const a = (i - 9) * Math.PI / 18;
      return [radius * Math.sin(a), y + dy + rise * Math.cos(a)];
    });
    // Turn the broad rims slightly proud of the small ones where they cross.
    const lip = rise > 0 ? .004 : radius * .005;
    relief(f, [...arc(0), ...arc(height).reverse()], -.534 - lip, .032 + 2 * lip, brass);
  };
  // Allow for the half-metre reveal above the sill in the street photo.
  rail(.56, 8.056, .283, .033);
  for (const [radius, bottom, height, count] of [
    [.34, 7.735, .116, 16], [.568, 7.885, .154, 26], [.39, 8.142, .087, 18],
  ]) {
    // Tighter spacing at the ends of each curved glass drum.
    const edge = (j: number) => radius * Math.sin((j / count - .5) * 2.24) / Math.sin(1.12);
    for (let i = 0; i < count; i++) {
      const x = (edge(i) + edge(i + 1)) / 2;
      const drop = .034 * (x / radius) ** 2;
      const flute = new CylinderGeometry(1, .93, height, 6)
        .scale((edge(i + 1) - edge(i)) * .546, 1, .014)
        .translate(x, bottom + height / 2 + drop, -.52);
      onFace(g, f, flute, i % 3 === 1 ? opal : amber);
    }
    rail(radius, bottom + .023, -.034, .022);
    rail(radius, bottom + height + .021, -.034, .025);
  }
  for (const s of hands) {
    // Fit the narrow returns under the curved head, short of the sill.
    for (const [x, top] of [[1.038, 8.241], [1.317, 8.45]]) {
      const light: Plan = [[x, 7.19], [x+.072, 7.19], [x+.21, top], [x+.165, top]];
      relief(f, light.map(([a,b]) => [s*a,b]), -.533, .021, amber);
    }
  }
}

const way = 178408821;
export const nissinFinish: ShanghaiSite = {
  key: 'nissinFinish',
  ways: [],
  requires: [way],
  build(lots, material, font) {
    const site = block('Bund 5 arched lobby lights', [-1209.25, 1882.75], lots, material);
    const p = site.outline(way);
    pendant(nissinKit(site, font), front(p[4], p[1]));
    return site.group();
  },
};
