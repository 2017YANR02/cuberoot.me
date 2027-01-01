import { localFace, type block, type Face } from './space-shanghai-block';
import { foliage } from './space-shanghai-banks31-jiangnan-foliage';
import { plantMaterial } from './space-shanghai-planting';
import type { Members } from './space-shanghai-tower-members';

export function planter(finish: ReturnType<typeof block>['finish'], name: string) {
  return plantMaterial(finish(name, foliage.hedge, .011, .936, foliage.light));
}

// Keep the colour of small blooms separate from the green leaf atlas.
export function blooms(red: Members, cx: number, cz: number, base: number, radius: number, seed: number) {
  const f = localFace(cx, cz, seed * 1.94);
  for (let j = 0; j < 11; j++) {
    const a = j * 2.39996, circle = Math.sqrt(j / 11);
    const x = Math.cos(a) * circle * radius * .79;
    const z = Math.sin(a) * circle * radius * .625;
    const y = base + .576 - .204 * circle * circle + .049 * Math.cos(4.13 * j);
    const d = .135 + .036 * Math.sin(seed + j * 2.393);
    const cap = f(x, y + .051, z), p = f(x + d, y, z), q = f(x, y, z + d);
    const r = f(x - d, y, z), s = f(x, y, z - d);
    red.triangle(cap, q, p);
    red.triangle(cap, r, q);
    red.triangle(cap, s, r);
    red.triangle(cap, p, s);
  }
}

// Use the photographed branch rectangle shared with the Shanghai tree
// canopy. Both tiers start in the soil so a planter still reads correctly
// from directly above, or edge-on through the uprights at walking height.
export function spray(leaves: Members, f: Face, u: number, y: number, v: number,
  radius: number, height: number, count = 13) {
  const phase = 5.417 * u + 8.23 * v + 11.64 * y;
  for (let j = 0; j < count; j++) {
    const a = phase + j * 2.39996, c = Math.cos(a), s = Math.sin(a);
    const outside = j % 3 !== 1;
    const spread = radius * (outside ? .82 : .36);
    const h = height * ((outside ? .677 : .942) + .103 * Math.sin(j * 4.17 + phase));
    const sketch = (side: number, t: number) => {
      const d = radius * .032 + spread * t, w = radius * .476 * side;
      return f(u + c * d - s * w, y + h * t + t * w * .239, v + s * d + c * w);
    };
    leaves.quad(sketch(-1, 0), sketch(-1, 1), sketch(1, 1), sketch(1, 0), .002, .995, .445, .005);
  }
}
