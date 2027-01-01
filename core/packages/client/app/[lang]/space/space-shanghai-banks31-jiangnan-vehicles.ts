import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';

export type ParkedCar = { x: number; z: number; d: number; w: number; h: number; face: number };

export function parkedCars(k: Pick<Landscape, 'box' | 'granite' | 'track'>, white: Members, posts: Members, cars: ParkedCar[], axis: Face) {
  // Representative parked cars. The same bay records set the ground
  // obstacles. Keep the central drive, field and empty bays walkable.
  for (const [i, car] of cars.entries()) {
    const { x, z, d, w, h, face } = car;
    const coat = [white, posts, white, k.granite, k.track][i % 5];
    const at = (u: number, y: number, v: number): Vec3 => axis(x + face * v, y - .029, z - face * u);
    function ring(b: number, r: number, f: number, level: number) {
      const c = .193;
      return [at(-b + c, level, r), at(b - c, level, r), at(b, level, r + c), at(b, level, f - c),
        at(b - c, level, f), at(-b + c, level, f), at(-b, level, f - c), at(-b, level, r + c)];
    }
    const rows = [ring(w/2 - .1, -d/2 + .11, d/2 - .097, .226), ring(w/2, -d/2, d/2, .529),
      ring(w/2 - .033, -d/2 + .074, d/2 - .173, .913), ring(w/2 - .091, -d/2 + .339, d/2 - .996, .976),
      ring(w/2 - .189, -d/2 + (h > 1.6 ? .582 : 1.026), d/2 - 1.732, h - .062)];
    const finishes = [posts, coat, coat, posts];
    for (let j = 0; j < 8; j++) {
      const a = (j + 1) % 8;
      for (let n = 0; n < 4; n++) finishes[n].quad(rows[n][j], rows[n+1][j], rows[n+1][a], rows[n][a]);
      coat.triangle(rows[4][j], at(0, h, -.426), rows[4][a]);
    }
    k.box(posts, x, .214, z, d - .436, .106, w - .212,axis);
    for (const s of signs) {
      coat.strut(at(.814*s, .928, -.389), at(.717*s, h-.031, -.396), .089);
      k.box(white, x + face * (d/2 - .064), .654, z + .553*s, .127, .117, .431,axis);
      k.box(k.track, x - face * (d/2 - .037), .677, z + .537*s, .09, .119, .394,axis);
      k.box(posts, x + face*s*(d/2 - .055), .502, z, .153, .187, .662,axis);
      k.box(k.granite, x + face*s*(d/2 + .029), .488, z, .051, .127, .417,axis);
      for (const t of signs) {
        const atWheel = (r: number) => at(r*s, .329, t*(d/2 - .823));
        const rim = (j: number, radius: number, offset: number) => {
          const a = Math.PI * (2*j/7 - .5);
          return at(offset*s, .329 + radius*Math.sin(a), t*(d/2 - .823) + radius*Math.cos(a));
        };
        for (let j = 0; j < 7; j++) {
          const first = rim(j, .329, .936), next = rim(j + s, .329, .936);
          posts.quad(first, next, rim(j + s, .329, .657), rim(j, .329, .657));
          posts.triangle(atWheel(.94), next, first);
          k.granite.triangle(atWheel(.96), rim(j + s, .202, .955), rim(j, .202, .955));
        }
      }
    }
  }
}
