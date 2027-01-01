import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';

// Use the same mouth and sloping net at both riverside grounds. The
// small frame also supplies the goal footprints at No. 68 Soccer Park.
export const smallGoal = { half: 2.719, h: 2.076, d: 1.478, gauge: .089 };
const fullGoal = { half: 3.66, h: 2.476, d: 2.176, gauge: .126 };

export function footballGoal(white: Members, wire: Members, face: Face, small: boolean) {
  const { half: u, h, d, gauge: w } = small ? smallGoal : fullGoal;
  const at = (i: number, y: number, v: number) => face(i, y, v);
  for (const s of [-1, 1]) {
    white.strut(at(s*u, .014, 0), at(s*u, h, 0), w, 6);
    white.strut(at(s*u, .092, d), at(s*u, h, .662), .074);
    white.strut(at(s*u, h, .662), at(s*u, h, 0), .081);
    white.strut(at(s*u, .081, 0), at(s*u, .081, d), .076);
    wire.quad(at(s*u, .057, 0), at(s*u, h, 0), at(s*u, h, .662), at(s*u, .057, d), 0, 0, d, h);
  }
  white.strut(at(-u, h, 0), at(u, h, 0), w, 6);
  white.strut(at(-u, .091, d), at(u, .091, d), .077);
  wire.quad(at(-u, h, 0), at(-u, h, .662), at(u, h, .662), at(u, h, 0), 0, 0, u * 2, .662);
  wire.quad(at(-u, h, .662), at(-u, .057, d), at(u, .057, d), at(u, h, .662), 0, 0, u * 2, h);
}
