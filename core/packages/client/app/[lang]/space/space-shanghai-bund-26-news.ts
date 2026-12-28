import { BufferGeometry, Float32BufferAttribute, type Material } from 'three';
import { both, newsKit, shift, type NewsKit } from './space-bund-news-kit';
import type { Face, Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The two entrance balconies have large rolled brackets over the arches
// and smaller curved brackets at the ends. The worn centre tablet has two
// pairs of shallow fluted supports. Profile depths inferred from the
// shadow below the balcony and the projection of the existing mouldings.
// https://commons.wikimedia.org/wiki/File:North_China_Daily_News_Building_20250501.jpg

// Share normals up the rolled surface, but keep the arrises between the
// flutes sharp. The city batcher flattens the vertices after this step.
function sweep({ g }: NewsKit, curves: Vec3[][], material: Material) {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  for (let column = 1; column < curves.length; column++) {
    const a = curves[column - 1], b = curves[column];
    for (let i = 0; i < a.length; i++) {
      const j = position.length / 3;
      position.push(...a[i], ...b[i]);
      uv.push(0, i, 1, i);
      if (i) index.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  g.add(geo, material);
}

// Stations are [height, half width, forward extent]. The first and last
// rings are buried in the existing stonework and the return closes behind.
function bracket(k: NewsKit, f: Face, stations: [number, number, number][], roll: boolean) {
  const section: Plan = roll
    ? [[0, -.024], [.08, -.009], [.16, -.013], [.42, .012], [.73, .008],
      [.81, -.013], [.93, .001], [1, -.023]]
    : [[0, 0], [.64, 0], [.74, -.014], [.93, -.006], [1, -.023]];
  const rings = stations.map(([y, radius, depth]) => {
    const face = section.map(([u, dz]) => f(u * radius, y, depth + dz));
    const other = section.slice(1).reverse().map(([u, dz]) => f(-u * radius, y, depth + dz));
    const left = f(-radius, y, -.026);
    return [left, ...other, ...face, f(radius, y, -.026), left];
  });
  sweep(k, rings[0].map((_, i) => rings.map(row => row[i])), k.m.sandstone);
}

function keystone(k: NewsKit, f: Face) {
  const { m, oval } = k;
  bracket(k, f, [
    [8.094, .122, .168], [8.124, .167, .298], [8.182, .194, .358], [8.225, .203, .381],
    [8.358, .219, .414], [8.443, .212, .442], [8.492, .213, .43],
    [8.536, .238, .472], [8.71, .276, .571], [8.816, .332, .619],
    [8.891, .373, .641], [8.982, .381, .658], [9.092, .386, .662], [9.263, .388, .623],
  ], true);
  // Six lobes rise from the foot. Each central ridge stands proud of the
  // two swept edges, with its tip turned back into the scroll.
  for (const side of both) {
    for (let j = 0; j < 3; j++) {
      const path = [
        [.009, .002, .002, -.036], [.021, .045, .014, .039],
        [.058, .076, .026, .059], [.122, .087, .031, .069],
        [.156, .11, .028, .059], [.169, .141, .013, .038], [.151, .159, .004, -.035],
      ];
      const rib = (v: number) => path.map(([x, dy, width, z], i) => {
        const [a, b] = path[Math.max(0, i - 1)], [c, d] = path[Math.min(path.length - 1, i + 1)];
        const t = width * v / Math.hypot(c - a, d - b);
        const y = 8.142 + j * .068 + dy - side * t * (c - a);
        const face = .384 + Math.min(0, y - 8.21) * .85 + Math.max(0, y - 8.21) * .245;
        return f(side * x * (1 + .039 * j) + t * (d - b), y, face + z - Math.abs(v) * .078);
      });
      sweep(k, [rib(-1), rib(0), rib(1)], m.trim);
    }
  }
  // The short line of beads sits in the centre groove of the roll.
  for (const [y, d] of [[8.563, .481], [8.641, .525], [8.72, .568], [8.8, .6],
    [8.887, .627], [8.971, .648], [9.058, .648], [9.143, .637]]) {
    oval(f, 0, y, d, .021, .031, .024, m.trim, 0, 5, 3);
  }
}

function balcony(k: NewsKit, f: Face) {
  const { box, m } = k;
  keystone(k, f);
  for (const side of both) {
    const end = shift(f, side * 1.185);
    bracket(k, end, [
      [8.762, .071, .031], [8.807, .117, .272], [8.837, .123, .509],
      [8.881, .125, .624], [8.93, .125, .638], [9.009, .127, .672],
      [9.088, .127, .729], [9.137, .127, .783], [9.256, .127, .8],
    ], false);
    box(end, 0, 9.192, .809, .178, .107, .091, m.trim);
    box(end, 0, 9.197, .813, .143, .064, .042, m.sandstone);
    // The two semicircles in the baked stone lattice stop 14 mm apart.
    // Bridge the open joints, leaving the X and its cut-outs untouched.
    for (const s of both) {
      box(f, .655 * side + .26 * s, 10.33, .632, .055, .022, .101, m.trim);
    }
  }
}

function centre(k: NewsKit) {
  const { box, m } = k;
  for (const side of both) for (const u of [1.596, 1.982]) {
    const f = shift(k.east, side * u);
    bracket(k, f, [
      [8.69, .081, .095], [8.756, .083, .162], [8.947, .084, .237],
      [9.083, .09, .354], [9.166, .095, .532], [9.218, .096, .665],
    ], false);
    for (const x of [-.062, 0, .062]) {
      box(f, x, 8.71, .179, .033, .074, .081, m.trim);
    }
  }
}

export const news26: ShanghaiSite = {
  key: 'news26', ways: [], requires: [1196704497],
  build(lots, material, font) {
    const k = newsKit(lots, material, font);
    k.g.group.name = 'Bund 17 entrance consoles';
    const axis = (4.012 + k.half) / 2;
    for (const side of both) balcony(k, shift(k.east, side * axis));
    centre(k);
    return k.group();
  },
};
