import type { Group } from 'three';
import { BUND_BUILDINGS } from './space-shanghai-bund';
import type { Lot } from './space-shanghai-block';

// Each detailed facade has its own modelling origin. Recreate the light pool
// in that frame from the same surveyed street edge as the original block.
// Only one set of six lights is ever active, regardless of the number of sites.
export function bindBundFrontage(group: Group, lots: Lot, number: number) {
  const address = BUND_BUILDINGS.find(b => b.number === number);
  const plan = address && lots.get(address.id);
  if (!address || !plan) throw Error('Missing Bund street edge for No. ' + number);
  // Survey nodes split the same street face at both No. 24 and No. 26.
  // Custom light rigs may span the whole frontage including a splayed corner.
  const start = number === 26 ? address.edge - 1 : address.edge;
  const end = address.edge + (number === 24 ? 2 : 1);
  let a = plan.points[start], b = plan.points[end];
  if (a[1] > b[1]) [a, b] = [b, a];
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!(width > 2)) throw Error('Invalid Bund frontage for No. ' + number);
  group.userData.bundNumber = number;
  group.userData.frontage = group.userData.facadeLighting?.width ?? width;
  if (group.userData.facadeLighting) return;
  const height = address.top;
  const x = (a[0] + b[0]) / 2 - group.position.x, z = (a[1] + b[1]) / 2 - group.position.z;
  const dx = (b[0] - a[0]) / width, dz = (b[1] - a[1]) / width;
  const point = (u: number, y: number, out: number) =>
    [x + dx * u + dz * out, y - group.position.y, z + dz * u - dx * out];
  const power = Math.min(1230, Math.max(140, width * height * .422));
  const lamps = [-.375, -.125, .125, .375, -.26, .26].map((fraction, i) => {
    const upper = i >= 4, u = fraction * width;
    return {
      position: upper ? point(u, height * .62, 2.73) : point(u, 4.68, 11.38),
      target: upper ? point(u * .79, height * .926, 0) : point(u, height * .554, .22),
      color: upper ? [1, .682, .412] : [1, .737, .509],
      intensity: upper ? power * .238 : power, distance: upper ? Math.max(15, height * .666) : Math.max(33, height * 1.235),
      angle: upper ? .643 : .872, penumbra: .879,
    };
  });
  group.userData.facadeLighting = { width, height, centre: point(0, height * .435, 0), lamps };
}
