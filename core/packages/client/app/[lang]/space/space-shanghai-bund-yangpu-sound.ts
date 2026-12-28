import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { cafe, east, loungeKit, north, south, west, type Mat } from './space-shanghai-bund-yangpu-sound-kit';
import { envelope, stairsAndDeck } from './space-shanghai-bund-yangpu-sound-shell';
import { alternator, pendant } from './space-shanghai-bund-yangpu-sound-generator';
import { coffeeBar, loungeChairs, merchandise } from './space-shanghai-bund-yangpu-sound-cafe';
import { galleryRoom, services } from './space-shanghai-bund-yangpu-sound-gallery';
import { outside } from './space-shanghai-bund-yangpu-sound-quay';
import { signs } from './space-shanghai-bund-yangpu-sound-signs';

/** Sound and Joy, the former generator house at 640 Yangshupu Road.
 * One continuous public route links the quay, café, gallery and roof. */


// Sparse, independently addressed panes keep the river elevation from reading
// as a tiled light box after dusk.  The pane is offset a few millimetres from
// the authored glazing so it remains stable in the reflection pass.
function nightWindows(k: ReturnType<typeof loungeKit>) {
  const { m, pane } = k;
  const lit = (face: (u:number,y:number,out?:number)=>[number,number,number], a:number, b:number,
    lo:number, hi:number, v:number, paint:Mat) => {
    const offset = (u:number, y:number, out=0) => face(u, y, out + .014);
    pane(offset, a, b, lo, hi, v, paint);
  };
  const sparse = (seed:number) => ((seed * 17 + 11) % 29) / 29;
  const addBay = (face: (u:number,y:number,out?:number)=>[number,number,number], a:number, b:number,
    lo:number, hi:number, v:number, seed:number) => {
    const width = b - a;
    const left = a + width * (.16 + sparse(seed) * .16);
    const right = left + width * (.28 + sparse(seed + 3) * .26);
    const bottom = lo + (hi - lo) * (.12 + sparse(seed + 5) * .17);
    const top = bottom + (hi - lo) * (.28 + sparse(seed + 7) * .24);
    lit(face, left, right, bottom, top, v, (seed % 5 === 0 || seed % 7 === 0) ? m.opal : m.warm);
  };

  // Ground floor bays seen from the river and the Yangshupu road.
  addBay(west, -1.722, 2.725, cafe + .074, 3.259, 9.165, 3);
  addBay(west, -1.722, 2.725, cafe + .074, 3.259, 9.165, 13);
  addBay(east, -2.834, .544 - 1.009, cafe + .047, 3.251, 9.109, 19);
  addBay(east, .544 + 1.009, 3.984, cafe + .047, 3.251, 9.109, 23);
  const grid=[-9.04,-4.51,.02,4.58,9.08];
  for (const [i, [a, b]] of [[1, [grid[1] + .19, grid[2] - .19]], [2, [grid[2] + .19, grid[3] - .19]], [3, [grid[3] + .19, grid[4] - .19]]] as const) {
    addBay(south, a, b, cafe + .039, 3.264, 2.979, i * 11 + 5);
    if (i !== 2) addBay(south, a, b, cafe + .039, 3.264, 2.979, i * 11 + 9);
  }

  // The upper gallery keeps a broken rhythm across all four elevations.  A
  // few panes use the cooler opal finish where the documented service rooms
  // are visible through the frame.
  const upperLo = 4.21, upperHi = 6.944;
  for (const [i, [a, b]] of [[0, [-4.127, 4.463]], [1, [-2.728, 4.08]]] as const) {
    addBay(i ? east : west, a, b, upperLo, upperHi, i ? 9.427 : 13.535, 31 + i * 7);
    addBay(i ? east : west, a, b, upperLo, upperHi, i ? 9.427 : 13.535, 39 + i * 7);
  }
  for (const [i, [a, b]] of [[0, [9.15, 13.493]], [1, [2.758, 6.849]], [2, [-3.802, .294]], [3, [-9.232, -5.404]]] as const) {
    if (b - a < .5) continue;
    addBay(north, a, b, 4.191, 6.958, 4.276, 53 + i * 13);
  }
}

export function bundYangpuSound(lots:Lot,material:MaterialFactory,font:Font) {
  const k=loungeKit(lots,material,font);
  envelope(k);
  stairsAndDeck(k);
  outside(k);
  services(k);
  alternator(k);
  pendant(k);
  coffeeBar(k);
  merchandise(k);
  loungeChairs(k);
  galleryRoom(k);
  signs(k);
  nightWindows(k);
  return k.group();
}
