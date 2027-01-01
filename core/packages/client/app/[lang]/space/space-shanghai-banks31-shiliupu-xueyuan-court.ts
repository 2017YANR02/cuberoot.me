import { shift } from './space-shanghai-bund-bfc-kit';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { basket } from './space-shanghai-banks31-shiliupu-shiba-court';
import {
  courtCentres, courtSurface, fences, halfLength, middle,
} from './space-shanghai-banks31-shiliupu-xueyuan-school-plan';

function ballStop(k: Lane) {
  for (const { u, d, w, depth } of fences) {
    const face = shift(k.f, u, d, depth > w ? -Math.PI / 2 : 0);
    const width = Math.max(w, depth);
    const half = width / 2;
    const count = Math.ceil(width / 2.639);
    k.pavingBlock(face, k.brick, 0, .619, 0, width, .161);
    k.frame.strut(face(-half, .63), face(half, .63), .208, 4, .062);
    for (let i = 0; i <= count; i++) {
      const x = width * (i / count - .5);
      k.dark.strut(face(x, .437), face(x, 3.778), .089, 6);
    }
    for (const h of [.871, 1.643, 2.539, 3.707])
      k.dark.strut(face(-half, h), face(half, h), .057, 4);
    for (let i = 1; i < count * 11; i++) {
      if (i % 11 === 0) continue;
      const x = width * (i / count / 11 - .5);
      k.dark.strut(face(x, .626), face(x, 3.719), .018);
    }
    for (let i = 1; i < 14; i++) {
      const h = .688 + i * .214;
      k.dark.strut(face(-half, h, .015), face(half, h, .015), .018);
    }
  }
}

export function schoolCourt(k: Lane) {
  const f = k.f, y = courtSurface;
  const green = k.add(k.finish('School green', 0x397961, .021, .802, .041));
  const line = k.add(k.finish('Faded markings', 0xd2d1bb, .013, .881, .06));
  const blue = k.add(k.finish('Post pads', 0x395870, .043, .764, .05));
  ballStop(k);
  // The two short parallel courts have four red circles close to
  // the building. Regulation courts would extend into both lanes.
  k.pavingBlock(f, green, 25.338, y, middle, 27.766, 15.356);
  k.pavingBlock(f, k.roof, 38.632, .073, 8.343, 5.844, 15.751);
  k.pavingBlock(f, k.roof, 32.336, .071, 14.706, 6.73, 2.911);
  for (const u of courtCentres) {
    const centre = shift(f, u, middle);
    const r = 4.374;
    function rule(x: number, z: number, w: number, d: number) {
      const a = x - w / 2, b = x + w / 2, l = z - d / 2, t = z + d / 2;
      const at = (i: number, j: number) => centre(i, y + .018, j);
      line.quad(at(a, t), at(b, t), at(b, l), at(a, l));
    }
    rule(0, 0, r * 2, .049);
    for (const s of [-1, 1]) {
      const end = shift(centre, 0, s * halfLength, s < 0 ? Math.PI : 0);
      basket(k, end, line, blue, k.red, y);
      const mark = s * (halfLength - 2.497);
      const circle = (i: number, rad: number, h: number) => {
        const a = i * Math.PI / 16;
        return centre(rad * Math.cos(a), y + h, mark + rad * Math.sin(a));
      };
      for (let i = 0; i < 32; i++) {
        k.red.triangle(centre(0, y + .009, mark), circle(i + 1, 2.358, .009), circle(i, 2.358, .009));
        line.quad(circle(i, 2.339, .016), circle(i + 1, 2.339, .016),
          circle(i + 1, 2.377, .016), circle(i, 2.377, .016));
      }
      rule(s * r, 0, .052, halfLength * 2);
      rule(0, s * halfLength, r * 2, .051);
    }
  }
}
