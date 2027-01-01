import {
  archHeight, archWidth, pergola, posts,
} from './space-shanghai-banks31-dongjiadu-haiqi-garden-plan';
import { gardenFloor } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import type { Members } from './space-shanghai-tower-members';

// The pedestrian strip runs between the two banks of seating.
// https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248316320760_000/1400x1050.jpg?t=1
export function arbour(k: Landscape, wood: Members) {
  const { box, granite, light } = k;
  const h = gardenFloor, top = archHeight;
  const [x, z] = k.project(pergola);
  const r = archWidth / 2;
  for (const s of both) {
    const v = z + s * r;
    box(wood, x, top - .079, v, 20.681, .329, .251);
    box(wood, x, top + .087, v + s * .114, 20.526, .117, .154);
    for (let j = 0; j < posts.length; j++) {
      const u = x + posts[j] - pergola[0];
      box(granite, u, h + .221, v, .464, .531, .454);
      box(wood, u, top - 1.451, v, .3, 2.959, .303);
      box(wood, u, top - .259, v, .453, .106, .461);
      if (j === 0) continue;
      const centre = u - (posts[j] - posts[j - 1]) / 2;
      if (j % 2 === 0) {
        box(wood, centre, h + 1.084, v, 3.74, .106, .143);
        box(wood, centre, h + .245, v, 3.74, .108, .137);
        for (let i = 0; i < 13; i++)
          box(wood, centre + (i - 6) * .27, h + .664, v, .09, .807, .096);
      } else {
        box(granite, centre, h + .214, v - s * .327, 2.527, .464, .46);
        for (const t of [-1, 0, 1])
          box(wood, centre, h + .493, v - s * (.336 + t * .203), 2.981, .134, .176);
        box(light, centre, top - .245, v - s * .042, .486, .064, .154);
      }
    }
  }
  for (let i = -14; i <= 14; i++)
    box(wood, x + i * .692, top + .185, z, .417, .214, archWidth + .727);
}
