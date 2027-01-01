import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, type Lot, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { foundationBottom, office } from './space-shanghai-banks31-shiliupu-kit';

type Axis = [x: number, z: number, angle: number];
export type Span = [u0: number, u1: number, d0: number, d1: number];
export type Lane = ReturnType<typeof neighbourhood>;

// Work in a common surveyed grid. Every batch retains its own local
// origin for the small iron sections, sash bars and rainwater goods.
export function neighbourhood(name: string, axis: Axis, pin: Point,
  lots: Lot, material: MaterialFactory, font: Font) {
  const [x, z, angle] = axis;
  const k = office(name, pin, lots, material, font, 0xc9bfae, 0x586570);
  const { add, finish } = k;
  const f = localFace(x - pin[0], z - pin[1], angle);
  const lime = add(finish('Weathered lime', 0xd5c8b0, .013, .92, .081));
  const brick = add(exteriorFinish(finish('Grey clay brick', 0xa39683, .018, .926, .067), 'brick'));
  const terra = add(finish('Red machine tile', 0xa25944, .014, .872, .057));
  const slate = add(finish('Fired grey pantile', 0x464546, .027, .91, .054));
  const stain = add(finish('Old dark timber', 0x593f36, .052, .834, .039));
  const red = add(finish('Oxide weatherboards', 0x884e40, .028, .851, .067));
  const shutter = add(finish('Patched masonry', 0xa8a399, .018, .916, .073));
  const iron = add(finish('Aged iron', 0x343438, .27, .704, .041));
  const wood = add(finish('Boarded openings', 0xb47858, .027, .884, .067));
  return { ...k, lime, brick, terra, slate, stain, red, shutter, iron, wood, f };
}

// Set up a local elevation with the long sides facing the lane. Turning
// the row exchanges eaves and gables without changing the plot extents.
export function row(k: Lane, [u0, u1, d0, d1]: Span, turn = false) {
  const w = turn ? d1 - d0 : u1 - u0, d = turn ? u1 - u0 : d1 - d0;
  const centre = shift(k.f, (u1 + u0) / 2, (d1 + d0) / 2, turn ? Math.PI / 2 : 0);
  const face = shift(centre, 0, d / 2), back = shift(centre, 0, -d / 2, Math.PI);
  const right = shift(centre, w / 2, 0, -Math.PI / 2);
  const left = shift(centre, -w / 2, 0, Math.PI / 2);
  function body(top: number, wall = k.lime, base = foundationBottom) {
    box(centre, wall, 0, (base + top) / 2, 0, w, top - base, d);
  }
  return { w, d, centre, face, back, right, left, body };
}
export type Terrace = ReturnType<typeof row>;
