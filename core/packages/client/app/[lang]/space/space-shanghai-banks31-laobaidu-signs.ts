import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// Narrow open-backed aluminium planks screen the brighter
// mullions. Each plank drops with the letters in the far facade pass,
// so the skyline cannot retain an empty black rectangle.
export function signBacking(m: Members, f: Face, x: number, y: number, z: number,
  width: number, height: number, depth: number) {
  const l = x - width / 2, r = x + width / 2;
  const a = y - height / 2, b = y + height / 2, back = z - depth;
  const strips = Math.ceil(height / .254);
  for (let j = 0; j < strips; j++) {
    const low = a + j * height / strips, high = a + (j + 1) * height / strips;
    sheet(m, f, low, high, l, r, z);
  }
  m.quad(f(l, b, z), f(r, b, z), f(r, b, back), f(l, b, back));
  m.quad(f(l, a, back), f(r, a, back), f(r, a, z), f(l, a, z));
  m.quad(f(l, a, back), f(l, a, z), f(l, b, z), f(l, b, back));
  m.quad(f(r, a, z), f(r, a, back), f(r, b, back), f(r, b, z));
}
