import { box, shift } from './space-shanghai-bund-bfc-kit';
import { bedding } from './space-shanghai-garden';
import { landscape, strip } from './space-shanghai-banks31-shiliupu-gucheng-planting';
import { teaAxis, teaKey, teaWay } from './space-shanghai-banks31-shiliupu-gucheng-west-plan';
import { street } from './space-shanghai-banks31-shiliupu-street-kit';

type Park = ReturnType<typeof landscape>;

function beds(k: Park) {
  const { f, bronze } = k;
  const lawn = k.add(bedding(k.finish('Bamboo understory', 0x687c47, .016, .922, .029)));
  k.island([[-12.763, -15.653], [-.481, -17.827], [17.177, -10.438], [22.078, -.67],
    [29.122, 8.194], [26.413, 19.797], [20.124, 24.302], [-5.176, 16.632],
    [-10.621, 6.859]], -.055, lawn);
  k.island([[-8.121, 10.331], [-8.391, 2.362], [-4.537, -3.415], [4.43, -3.414],
    [6.301, 2.723], [3.203, 7.992], [1.249, 11.812]], -.039);
  k.island(strip([[.05, -28.29], [-.462, -22.389], [.021, -10.728],
    [0, -5.343], [0, -2.912]], 2.497), -.022, k.roof);
  k.island(strip([[-9.187, 2.577], [-7.479, 8.522], [17.598, 18.989]], 2.216), .006);
  k.island(strip([[0, 11.823], [0, 5.127], [0, 2.944]], 2.345), -.017, k.roof);
  // Raised square timber beds repeat the low red enclosure under the
  // opening in the roof. They sit outside the cross-park pedestrian line.
  for (const [u, d, h] of [[-5.733, -2.929, 10.731], [6.742, 3.917, 9.717],
    [-4.218, 5.567, 10.058], [3.287, 7.822, 9.283]]) {
    const g = shift(f, u, d, .076 * Math.sin(u + d));
    k.pavingBlock(g, bronze, 0, .241, 0, 2.386, 1.963);
    for (const s of [-1, 1]) {
      box(g, bronze, s * 1.06, .256, 0, .228, .121, 1.926);
      box(g, bronze, 0, .257, s * .848, 1.92, .119, .211);
      for (let j = -2; j <= 2; j++) k.dark.strut(g(j * .419, .298, s * .807), g(j * .419, .576, s * .807), .021, 4);
      k.dark.strut(g(-.841, .546, s * .807), g(.841, .546, s * .807), .024, 4);
    }
    k.treeAt(u, d, h, 3.328, 2);
  }
}

function grove(k: Park) {
  const { f } = k;
  // The high canes form a background to both the tea pavilion and the
  // public south path. Their bases are kept away from the roof opening.
  for (let j = 0; j < 13; j++) {
    const u = j * 1.931 - 9.832, v = .803 * Math.sin(j * 4.504);
    for (let i = 0; i < 2; i++) {
      const d = -7.338 - i * 4.229 + v;
      if (Math.abs(u) < 1.948) continue;
      k.treeAt(u + .516 * Math.cos(4.59 * i + j), d, 7.68 + .833 * i + v, 1.717 + .384 * v, 3);
    }
  }
  for (const start of [10.576, 14.449, 18.212]) {
    for (let j = 0; j < 7; j++) {
      const s = Math.sin((j + start) * 3.429);
      k.treeAt(start + s * .952, -4.267 + j * 2.889, 9.837 + 1.12 * s, 2.124 + .336 * s, 3);
    }
  }
  for (let j = 0; j < 8; j++) {
    const z = -24.451 + j * 1.277;
    const x = -3.311 + Math.sin(j * 2.739) * .728;
    k.treeAt(x, z, 8.383 + .617 * Math.cos(j), 1.806, 3);
    k.treeAt(x - 4.836, z, 9.579 + .926 * Math.sin(j), 2.218, 3);
    if (j >= 3) k.treeAt(5.929 - Math.cos(j) * 1.219, z, 7.458 + .161 * j, 1.712, 3);
  }
  k.island(strip([[-2.922, -24.154], [-3.305, -20.862], [-2.826, -17.96], [-2.732, -14.271]],
    1.226), .394, k.hedge);
  k.island(strip([[2.254, -23.716], [3.644, -19.548], [2.972, -16.851]], 1.192), .326, k.hedge);
  for (const s of [-1, 1]) {
    for (const d of [-18.116, -12.695, -6.015]) {
      const g = shift(f, 1.808 * s, d);
      k.pavingBlock(g, k.dark, 0, .563, 0, .158, .148);
      box(g, k.warm, 0, .577, 0, .152, .074, .141);
      box(g, k.bronze, 0, .658, 0, .163, .104, .157);
    }
  }
  for (const [x, d] of [[9.6, -3.782], [21.731, 4.344], [-10.274, -11.151], [12.825, 11.916],
    [14.056, -.403]]) k.treeAt(x, d, 11.479 + Math.sin(x), 4.719, 8);
  for (const [x, z, turn, n] of [[9.27, 3.603, -1.409, 5], [7.157, 13.149, .368, 4], [-8.022, -5.118, -.169, 4]]) {
    const g = shift(f, x, z, turn);
    for (let i = 0; i < n; i++) {
      const u = (i - n / 2) * 1.29;
      k.bronze.strut(g(u, -.311), g(u, .919), .078, 5);
      if (i) for (const h of [.291, .714]) k.bronze.strut(g(u - 1.33, h), g(u + .051, h), .063, 5);
    }
  }
  k.seat(6.832, 9.342, .373);
  k.seat(10.678, 11.039, .41);
}

export const teaGarden = street(teaKey, 'shiliupuTeaGarden', [teaWay], [-960.5, 2595.65],
  kit => {
    const park = landscape(kit);
    beds(park);
    grove(park);
  }, teaAxis);
