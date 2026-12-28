import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { plate, stock } from './space-shanghai-hami-explore-craft';

// Crescent shoulder bag, bucket, flap satchel and slouch tote. The four
// profiles share neither a rectangular carcass nor a floating strap.
export function leather(k: Studio, x: number, y: number, z: number,
  style: number, colour: number, size = 1, heading = 0, close = false) {
  const { m } = k;
  const face = [m.piano, m.walnut, m.washed, m.ochre, m.ruby, m.olive][colour];
  const [w, h, d, arch] = [
    [.291, .19, .082, .172], [.267, .228, .153, .137],
    [.321, .218, .103, .102], [.365, .245, .139, .116],
  ][style].map(v => v * size);
  const shape = [
    [[.54, .61, 0], [.88, .87, .14], [1, 1, .53], [.976, .752, .831], [.946, .417, 1]],
    [[.78, .79, 0], [.879, .953, .09], [.91, 1, .48], [1, .931, .88], [.957, .84, 1]],
    [[.942, .93, 0], [1, 1, .059], [.901, .847, .79], [.878, .763, .925], [.85, .631, 1]],
    [[.823, .847, 0], [.92, .995, .073], [1, .953, .211], [.914, .78, .7], [.79, .513, 1]],
  ][style];
  k.place(x, y, z, heading, () => {
    const n = close ? 20 : style === 0 ? 16 : 12;
    const verts: number[] = [], ix: number[] = [], uv: number[] = [];
    const sag = (u: number) => [ .615, .103, .022, .303 ][style] * (1 - u * u);
    const side = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), [.8, .582, .33, .514][style]);
    for (const [j, [rx, rz, height]] of shape.entries()) for (let i = 0; i < n; ++i) {
      const a = (i / n + (style ? .008 * Math.sin(pi * j / 4) : 0)) * 2 * pi;
      const u = side(Math.cos(a)), v = side(Math.sin(a));
      const dip = height ** 1.31 * sag(u);
      const crease = style === 2 ? 0 : (style ? .038 : .012) * Math.sin(4 * a + j * .79);
      verts.push(w * .5 * (rx + crease) * u, (height - dip) * h, d * .5 * (rz - crease) * v);
      uv.push(1, 0);
      if (j) {
        const b = j * n + i, c = j * n + (i + 1) % n;
        ix.push(b - n, b, c - n, b, c, c - n);
      }
    }
    // Keep the folded rim separate from the side normals. Pair opposite
    // points across the zip so it follows the dip of the crescent.
    const rim = n * shape.length, base = rim + n;
    verts.push(...verts.slice(-3 * n), ...verts.slice(0, 3 * n), 0, 0, 0);
    for (let i = 0; i <= 2 * n; ++i) uv.push(1, 0);
    for (let i = 0; i < n; ++i) {
      ix.push(base + n, base + i, base + (i + 1) % n);
    }
    for (let i = 0; i < n / 2; ++i) {
      const left = rim + i, right = rim + n - 1 - i;
      if (i) ix.push(left, right + 1, right);
      if (i + 1 < n / 2) ix.push(left, right, left + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    k.add(face, geo);

    const rx = [.396,.339,.233,.281][style] * w;
    const join = h * (1 - sag(Math.min(.98, 2 * rx / w / shape[4][0])) - .081);
    const handles = close && style !== 0 ? both : [1];
    for (const s of handles) {
      const t = s * d * [.046,.302,.204,.219][style];
      const strap: Vec3[] = [[-rx,join,t],[-rx * .931,h + arch * .47,t * 1.12],
        [-rx * .518,h + arch * .935,t * .956],[rx * .123,h + arch,t * .8],
        [rx * .79,h + arch * .691,t],[rx,join,t]];
      k.tube(face, strap, (style === 0 ? .011 : .008) * size, close ? 12 : 7);
      for (const b of both) {
        stock(k, m.gold, b * rx, join + .006, t, .021 * size, .019, .016);
        if (close) stock(k, face, b * rx, join - .014, t, .019 * size, .029, .019 * size);
      }
    }
    if (style === 2) {
      plate(k, face, 0, 0, d * .461, [[-.433 * w, .932 * h], [.433 * w, .932 * h],
        [.387 * w, .601 * h], [0, .485 * h], [-.387 * w, .601 * h]], .017);
      stock(k, m.gold, 0, .529 * h, d * .464 + .012, .044, .019, .011);
    } else if (style === 1 || close) {
      stock(k, m.gold, .011, h * (style === 0 ? .187 : .513), .495 * d, .023, .011, .006);
    }
  });
}

// Recessed peach-coloured display with three floating shelves. The drawers
// are modelled as separate fronts to leave an incised finger joint.
export function bagRun(k: Studio, width: number, count: number, offset: number) {
  const { m } = k;
  stock(k, m.plaster, 0, 1.395, 0, width, 2.815, .184, .39);
  stock(k, m.grey, 0, 1.522, .107, width - .284, 1.804, .059, .32);
  stock(k, m.washed, 0, .328, .259, width - .219, .646, .402, .52);
  const w = (width - .274) / count;
  for (let j = 0; j < count; j++) for (let i = 0; i < 3; ++i)
    stock(k, m.plaster, (j - count / 2 + .5) * w, .158 + .197 * i, .475, w - .006, .19, .037);
  for (const s of both) stock(k, m.plaster, s * (width / 2 - .061), 1.414, .283, .132, 2.809, .482, .45);
  stock(k, m.plaster, 0, 2.644, .256, width - .245, .361, .486, .54);
  for (let i = 0; i < 4; i++) {
    const y = .661 + i * .597;
    stock(k, m.washed, 0, y, .313, width - .243, .035, .382, .433);
    if (i) stock(k, m.wick, 0, y - .0235, .264, width - .319, .014, .024);
    if (i === 3) continue;
    for (let j = 0; j < count; ++j) {
      const x = (j - (count - 1) / 2) * w;
      const b = 3 * j + 7 * i + offset;
      if (b % 8 === 3) continue;
      if (b % 11 === 2) {
        k.turn(m.shell, x, y + .0175, .331, [[.095, 0], [.089, .069], [.114, .177], [.079, .236], [.037, .272], [.042, .313], [.031, .313], [.029, .276]], 1, 12);
      } else {
        leather(k, x, y + .0175, .333, b % 4, (b + j * 2) % 6, .94 + .132 * Math.cos(b * 11.73), .242 * Math.sin(b));
      }
    }
  }
}
