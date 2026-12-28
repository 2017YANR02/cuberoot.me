import { CylinderGeometry } from 'three';
import { block, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { spanDeck } from './space-shanghai-walkway';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// West end of https://www.openstreetmap.org/way/870436406.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439101
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439101
// https://mydesignplus.cn/UploadFile/20209/20200907160714461.jpg
// The dense crowns stop short of the fork between the two open river lawns.
// Preserve the north cycle lane, the west pavilion approach, and the path
// to the landing between the planted terraces already present in bankN03.
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Hongkou describes layered front and upward lighting in blue and yellow
// green. Colours, canopy heights, individual trunks and path lamps are
// estimated from the aerial and the existing Huishan garden fixtures.
// Trace the pale footpath, shifting its fork between the existing tree
// tubs. The alignment under the canopy and the end grades are estimates.
const anchor: Point = [759, 205];
const at = (x: number, y: number, z: number): Vec3 => [x - anchor[0], y, z - anchor[1]];
const noise = (seed: number) => Math.abs(Math.sin(seed * 11.426 + 2.34) * 18977) % 1;

// World x, z, height above the lawn, approximate crown radius. Fill the
// gaps north of the flowering tree pits and between the two darker rows.
const grove = [
  [738.48,193.81,9.52,2.88], [749.69,193.36,12.62,3.68], [757.74,192.19,11.91,3.53],
  [765.15,193.39,9.42,2.9], [771.6,191.54,13.56,3.05], [775.99,193.49,10.78,2.79],
  [737.85,201.04,12.03,3.41], [735.99,207.76,9.77,2.79], [749.79,204.91,10.68,3.07],
  [755.29,206.75,13.13,2.99], [762.79,203.34,10.46,2.4], [769.12,204.86,12.44,3.42],
  [774.56,202.53,9.92,2.7], [784.09,204.83,13.5,3.54],
];

export const bankAB02: ShanghaiSite = {
  key: 'bankAB02', ways: [], requires: [1322937146, 1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan west lawn grove', anchor, lots, material);
    const bark = new Members(g, finish('Warm bark', 0x70513d, .032, .89, .122));
    const iron = new Members(g, finish('Dark bronze fittings', 0x3e403c, .45, .45, .083));
    const stone = new Members(g, finish('Sandstone and lamp collars', 0xb4a792, .105, .68, .231));
    const warm = new Members(g, finish('Path lanterns', 0xffdb9b, .06, .37, 3.06));
    const leaf = (label: string, colour: number, glow: number) =>
      new Members(g, bedding(finish(label, colour, .023, .91, glow)));
    const deep = leaf('Shaded leaves', 0x274a39, .14);
    const green = leaf('Canopy tips', 0x527239, .27);
    const jade = leaf('River wash', 0x377e6c, .79);
    const lime = leaf('Lime uplight', 0x839d43, .635);
    const teal = leaf('Cool undersides', 0x346a6b, .48);

    // Two broken rings give each bough its own silhouette. Orient the
    // brighter facets downwards and towards the water (+Z), keeping the
    // upper and rear faces dark even when the front is lit.
    function crown(p: Vec3, r: number, h: number, phase: number, light: Members, n = 6) {
      const [x, y, z] = p;
      const foot: Vec3 = [x + .12 * r * Math.sin(phase), y - .84 * h, z];
      const peak: Vec3 = [x - .13 * r * Math.cos(phase), y + h, z - r * .09];
      const ring = (i: number, high: boolean): Vec3 => {
        const a = phase + 2 * Math.PI * i / n + (high ? .24 : 0);
        const w = r * ((high ? .654 : .87) + .268 * noise(a + phase));
        const rise = (high ? .47 : -.39) + .24 * Math.sin(3 * a);
        return [x + w * Math.cos(a), y + h * rise, z + .934 * w * Math.sin(a)];
      };
      const top = noise(phase) < .43 ? deep : green;
      let a = ring(0, false), b = ring(0, true);
      const bottomStart = a, topStart = b;
      for (let i = 1; i <= n; i++) {
        const c = i === n ? bottomStart : ring(i, false);
        const d = i === n ? topStart : ring(i, true);
        const side = a[2] + c[2] > 2 * z ? light : deep;
        light.triangle(foot, a, c);
        side.triangle(a, b, c);
        (i % 3 ? side : top).triangle(c, b, d);
        top.triangle(b, peak, d);
        a = c;
        b = d;
      }
    }

    function drum(m: Members, x: number, z: number, lo: number, hi: number, bottom: number, top: number) {
      g.add(new CylinderGeometry(top, bottom, hi - lo, bottom < .22 ? 6 : 8), m.material, at(x, (lo + hi) / 2, z));
    }

    // Share an elbow ring so both tapered sections meet around every bend.
    function branch(base: Vec3, elbow: Vec3, tip: Vec3) {
      const edge = (p: Vec3, r: number, i: number): Vec3 => {
        const a = (i % 5) * Math.PI * .4;
        return [p[0] + r * Math.cos(a), p[1], p[2] + r * Math.sin(a)];
      };
      for (let i = 0; i < 5; i++) {
        const u = edge(elbow, .064, i), v = edge(elbow, .064, i + 1);
        bark.quad(edge(base, .094, i), u, v, edge(base, .094, i + 1));
        bark.quad(u, edge(tip, .041, i), edge(tip, .041, i + 1), v);
      }
    }

    // The grass mesh is at -.10 here. Sink roots and sleeves through that
    // surface to the common ground at -.352 in this block's coordinates.
    grove.forEach(([x, z, height, spread], index) => {
      const h = height - .10, split = h * .317;
      const fork = at(x, split, z);
      drum(bark, x, z, -.445, split + .114, h * .021, h * .012);
      for (let i = 0; i < 10; i++) {
        const angle = i * 2.4 + x;
        const reach = spread * (.717 - i * .069);
        const px = x + reach * Math.cos(angle), pz = z + reach * Math.sin(angle);
        const py = h * (.47 + .042 * i + .032 * noise(angle));
        const elbow = at(.53 * x + .47 * px, split + .64 * (py - split), .54 * z + .46 * pz);
        const tip = at(px, py, pz);
        branch(fork, elbow, tip);
        const w = spread * (.438 + .192 * noise(x + i));
        const light = (i + index) % 4 === 1 ? lime : i > 6 ? teal : jade;
        crown(tip, w, w * 1.073, angle, light);
        if (i < 4) {
          const out = at(px + .73 * w * Math.cos(angle), py - .34 * w, pz + .73 * w * Math.sin(angle));
          crown(out, .58 * w, .51 * w, angle - .49, light, 5);
        }
      }
      // A small hooded uplight on the river side of selected trunks.
      if (index % 3 !== 2) {
        drum(iron, x + .36, z + .66, -.398, .137, .216, .183);
        drum(stone, x + .36, z + .66, .128, .179, .185, .16);
        drum(index % 2 ? jade : lime, x + .36, z + .66, .172, .188, .141, .133);
      }
    });

    // Continue the lower wash of bankN01 westwards on the six existing
    // huishanEast trees. The branch bases sit in their actual trunks.
    // No duplicate trunks, beds or light posts at the existing stations.
    const scatter = (n: number) => {
      const t = Math.sin(n * 37.71 + 4.32) * 10357.82;
      return t - Math.floor(t);
    };
    for (let x = 742; x < 789; x += 6.2 + 3.83 * scatter(3 * x)) {
      const z = 210 + 4.21 * Math.sin(x), h = 4.88 + 4.2 * scatter(x);
      const fork = at(x, h * .39, z);
      for (let i = 0; i < 5; i++) {
        const t = .30 + i * .623, reach = 1.7 + .638 * noise(x + i);
        const y = Math.max(3.56, h * (.565 + .124 * noise(t + x)));
        const tip = at(Math.min(787.25, x + reach * Math.cos(t)), y, z + reach * Math.sin(t));
        bark.strut(fork, tip, .134, 5);
        crown(tip, 1.18 + .31 * noise(i - x), 1.041, x + t, i % 3 ? jade : lime);
      }
    }

    // Keep the fork flat and bring the northern end up flush against
    // the kerb of the cycle lane. The western end dies into the lawn.
    const west: Plan = [
      [729.63,216.4], [731.16,216.44], [735.13,216.98], [739,218.1],
      [743.05,217.17], [747.24,216.23], [749.48,216.09], [751.53,217.31],
      [752.31,217.64],
    ];
    const walk: Plan = [
      ...west, [753,217.64], [755.4,217.64], [756.44,217.64],
      [759.6,216.94], [762.41,215.78], [763.86,213.45], [764.43,210.72],
      [764.92,207.55], [765.45,204.2], [766.58,201.46], [768.5,197.25],
      [770.41,195.36], [773.23,194.48], [774.08,192.4], [774.08,189.31], [774.08,187.8],
    ];
    const edge = (d: number) => walk.map((_, i) => {
      const [x, z] = offsetPoint(walk, i, d);
      if (i === walk.length - 1) return at(x, .064, 184.4 + (x - 767.3) * 3.3 / 11.6 + 1.49);
      return at(x, i === 0 ? -.109 : i === walk.length - 2 ? .012 : -.068, z);
    });
    const river = edge(.94);
    spanDeck(g, stone.material, edge(-.94), river, .253);

    // Turn the river spur east to align with the 5.4 m gap between the
    // two raised esplanade planters. Stop at the toe of the existing slope.
    const toe = (x: number) => at(x, .037, 237.47 - (x - 704) * 3.27 / 94.2 - 11.927);
    const l = river[west.length], r = river[west.length + 1];
    const a = toe(756.43), b = toe(758.83);
    const down = ([x, y, z]: Vec3): Vec3 => [x, y - .238, z];
    stone.quad(l, a, b, r);
    stone.quad(l, down(l), down(a), a);
    stone.quad(r, b, down(b), down(r));
    stone.quad(a, down(a), down(b), b);

    for (const [x, z] of [[734.34,214.68], [750.55,214.13], [760.08,215.02],
      [766.11,209.65], [753.21,221.55], [758.44,220.02]]) {
      drum(iron, x, z, -.434, .243, .279, .216);
      iron.strut(at(x, .193, z), at(x, 3.565, z), .141, 7);
      drum(stone, x, z, 3.456, 3.588, .096, .264);
      drum(warm, x, z, 3.576, 4.061, .246, .329);
      drum(iron, x, z, 4.049, 4.147, .427, .19);
      for (let j = 0; j < 4; j++) {
        const a = Math.PI / 2 * j;
        iron.strut(at(x + .242 * Math.cos(a), 3.579, z + .242 * Math.sin(a)),
          at(x + .321 * Math.cos(a), 4.078, z + .321 * Math.sin(a)), .04);
      }
    }
    // Low-level guides face the red cycle path. The paved lane and its
    // kerbs are already modelled in huishanLandings.
    for (const [x, z] of [[737.98,189.68], [746.23,189.13], [754.2,188.89], [762.51,188.65],
      [770.39,188.94], [777.15,191.44], [783.1,194.52], [787.83,196.88]]) {
      drum(iron, x, z, -.426, .625, .184, .156);
      drum(warm, x, z, .613, .827, .147, .161);
      drum(stone, x, z, .816, .917, .198, .169);
    }
    for (const m of [bark, iron, stone, warm, deep, green, jade, lime, teal]) m.flush();
    return group();
  },
};
