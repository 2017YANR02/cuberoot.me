import { arc, oval, range, rect, wings, yangtzeKit, type House } from './space-bund-yangtze-kit';
import type { Face, Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 26 seen past No. 24. Only this first return bay is clearly visible.
// The gridded casements and their reveals are already in alleyElevation.
// https://commons.wikimedia.org/wiki/File:Former_Yokohama_Specie_Bank_Building_Shanghai.jpg
function lowerArch({ box, slab, m }: House, f: Face) {
  const spring = 8.332, pitch = .437;
  // The arch over the booth is partly blocked in. A narrow light remains
  // on the river side. Keep its glass, frame and sill behind the stonework.
  slab(f, [[-.684, 6.137], ...arc(0, spring, .683, Math.PI / 2, 14),
    [.683, 8.057], [.039, 8.057], [.039, 6.137]], -.162, -.045, m.stone);
  for (const side of wings) {
    const extra = side > 0 ? .693 : 0;
    for (const i of range(6))
      box(f, side * .958 + extra / 2, spring - (i + .5) * pitch, .035, .601 + extra, .412, .139, m.trim);
    box(f, side * .754 + extra / 2, 10.297, .036, 1.006 + extra, .408, .139, m.trim);
  }
  for (const i of range(4)) box(f, 1.613, spring + (i + .5) * pitch, .035, .674, .412, .139, m.trim);
  // Continue the corner's masonry courses into the radiating joints.
  // Terminate each joint on the intrados, leaving the key proud of its neighbours.
  const edge: Plan = [
    ...range(5).map((i): [number, number] => [-1.258, i * pitch]),
    [-.228, 4 * pitch], [.228, 4 * pitch],
    ...range(5).map((i): [number, number] => [1.258, (4 - i) * pitch]),
  ];
  for (const i of range(edge.length - 1)) {
    const [a, b] = edge[i], [c, d] = edge[i + 1], key = i === 5;
    const start = Math.atan2(a, b) + .013, end = Math.atan2(c, d) - .013;
    const points: Plan = range(4).map(j => {
      const t = start + j * (end - start) / 3;
      return [.646 * Math.sin(t), spring + .646 * Math.cos(t)];
    });
    const y = spring + (key ? .422 : 0);
    points.push([c + .022 * (a - c), y + d + .029 * (b - d)],
      [a + .022 * (c - a), y + b + .029 * (d - b)]);
    slab(f, points, -.108, key ? .223 : .124 + .024 * (i % 2), key ? m.trim : m.stone);
  }
}

function stoneWindows({ box, slab, m }: House, f: Face) {
  // The adjacent front windows give the reveal proportions. Register
  // the crosses on the upper horizontal rails of the existing side lights.
  for (const [lo, hi] of [[11.491,14.294], [15.991,18.795], [20.591,22.982], [25.017,27.544]]) {
    const cross = lo + .698 * (hi - lo);
    box(f, 0, (lo + hi) / 2, -.049, .177, hi - lo + .044, .247, m.trim);
    box(f, 0, cross, -.058, 1.443, .183, .244, m.trim);
    box(f, 0, lo - .044, .062, 1.662, .149, .251, m.trim);
    if (lo < 16) {
      box(f, 0, hi + .391, .049, 1.656, .139, .182, m.trim);
      box(f, 0, hi + .928, .025, 1.539, .432, .098, m.stone);
    }
  }
  // Close only the shoulders of the square head, behind the arched frame.
  const spring = 22.26;
  const inner = arc(0, spring, .645, Math.PI / 2, 14);
  slab(f, [[-.879, spring - .044], ...inner, [.879, spring - .044], [.879, 23.562], [-.879, 23.562]],
    -.136, .089, m.stone);
  slab(f, [...arc(0, spring, .627, Math.PI / 2, 14),
    ...arc(0, spring, .808, Math.PI / 2, 14).reverse()], .031, .155, m.trim);
  slab(f, [[-.09,22.845],[.09,22.845],[.165,23.454],[-.165,23.454]], -.015, .212, m.trim);
  for (const s of wings) {
    box(f, s * .772, 21.397, .018, .214, 1.637, .178, m.stone);
    box(f, s * 1.012, spring - .031, .054, .756, .146, .247, m.trim);
    box(f, s * 1.012, spring + .048, .072, .811, .054, .258, m.trim);
    // The shallow festoons return around the fifth-storey corner.
    const swag = (dy: number): Plan => range(7).map(i => {
      const t = i * Math.PI / 6;
      return [s * (.527 - .408 * Math.cos(t)), 23.428 + dy - .221 * Math.sin(t)];
    });
    slab(f, [...swag(-.048), ...swag(.048).reverse()], .042, .169, m.trim);
    box(f, s * .931, 23.041, .071, .142, .844, .188, m.trim);
    box(f, s * .931, 22.634, .092, .216, .116, .206, m.trim);
  }
}

function ironBalcony({ box, slab, rod, m }: House, f: Face) {
  // The parapet sits directly on the baked 24.748 m cornice. The small
  // central ring and paired sloping stays follow the river elevation.
  for (const i of range(6)) box(f, (i - 2.5) * .548, 24.139, .148, .266, .232, .448, m.trim);
  const z = .387;
  for (const y of [24.839, 25.517, 25.666]) box(f, 0, y, z, 1.922, .058, .066, m.iron);
  for (const i of range(13)) box(f, (i - 6) * .129, 25.188, z, .027, .908, .03, m.iron);
  for (const s of wings) {
    const u = s * .911;
    box(f, u, 25.227, z, .07, .998, .076, m.iron);
    box(f, u, 25.729, z, .135, .073, .129, m.iron);
    for (const y of [24.839, 25.666]) box(f, u, y, .174, .055, .053, .401, m.iron);
    rod(f, [0, 25.356, z + .046], [s * .831, 25.524, z + .046], .052, m.iron);
  }
  slab(f, oval(0, 25.091, .281, .269, 12), z + .011, z + .078, m.iron,
    [oval(0, 25.091, .233, .22, 12)]);
}

function dormerReturn({ box, slab, m }: House, f: Face) {
  // Return the south dormer around the corner without covering its east
  // glazing. The sloping zinc behind the sill is only 13 cm back here.
  const x = 1.122, lo = 29.447, hi = 32.356, y = (lo + hi) / 2;
  slab(f, rect(x, 3.147, 28.972, 33.151), -.968, .068, m.stone, [rect(x, 1.812, lo, hi)]);
  box(f, x, y, -.069, 1.894, hi - lo + .061, .058, m.panes[0]);
  for (const u of [-.872, -.298, .298, .872]) box(f, x + u, y, .008, .065, hi - lo + .041, .102, m.iron);
  for (const h of [30.125, 30.861, 31.605, 31.992, 32.329])
    box(f, x, h, .016, 1.855, .058, .111, m.iron);
  for (const s of wings) {
    box(f, x + s * .981, y, .098, .157, 3.109, .187, m.trim);
    const extra = s > 0 ? .299 : 0;
    for (const i of range(7))
      box(f, x + s * 1.316 + extra / 2, 29.424 + i * .465, .072, .492 + extra, .024, .057, m.trim);
  }
  box(f, x, 29.389, .098, 2.281, .137, .306, m.trim);
  box(f, x, 32.464, .087, 2.259, .232, .264, m.trim);
  // Seat the east edge across the hip, down to the existing corner post.
  box(f, 2.832, 31.062, -.411, .341, 4.207, .919, m.stone);
  box(f, x + .142, 32.742, -.292, 3.565, .127, 1.096, m.trim);
  box(f, x + .154, 33.168, -.29, 3.552, .077, .937, m.trim);
}

export const yangtze26: ShanghaiSite = {
  key: 'yangtze26', ways: [], requires: [177931019],
  build(lots, material, font) {
    const h = yangtzeKit(lots, material, font);
    const { face, span } = h.returns[0];
    const f: Face = (x, y, z) => face(span * (.5 - .096) + x, y, z);
    lowerArch(h, f);
    stoneWindows(h, f);
    ironBalcony(h, f);
    dormerReturn(h, f);
    const group = h.group();
    const host = group.name;
    group.name = host + ' south corner windows';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
