import { length, type Point } from './space-shanghai-block';
import { stations, twins } from './space-xuhui-twins-layout';
import { world } from './space-xuhui-survey';

// Numbering refers to the existing AI Tower W curtain wall. There are 51
// facade courses above the entrance. They are not the hotel's storey labels.
export const guestLights = { course: 45, first: 15, end: 17 };
export const skyLights = { course: 48, first: 10, end: 17 };

export function westMgmOpening(course: number, bay: number) {
  const row = course === guestLights.course ? guestLights : course === skyLights.course ? skyLights : undefined;
  return !!row && bay >= row.first && bay < row.end;
}

export type MgmFrame = {
  origin: Point;
  angle: number;
  y: number;
  width: number;
  depth: number;
  rise: number;
  apron: number;
  bays: number;
};

// X runs to the right along the north elevation, Z into the building. The
// shell's Plot has Y = 0. Block's -0.65 m displacement is set explicitly
// when each interior is placed in the shared lighting coordinate system.
export function westMgmFrame(part: 'guest' | 'sky' | 'arrival'): MgmFrame {
  const tower = twins.find(t => t.key === 'westBundTwinWest')!;
  const ring = stations(tower);
  const station = (i: number) => world(...ring[i].base);
  const [x, z] = station(13), [u, v] = station(18);
  const angle = Math.atan2(v - z, u - x);
  if (!tower.west || !tower.ways.includes(792384131) || tower.courses !== 51 ||
    Math.abs(length(station(15), station(17)) - 5.778) > .002) {
    throw Error('Review MGM setting out against AI Tower W');
  }
  if (part === 'arrival') {
    // Local z=0 is the original 8.059 m outer face behind the door leaves.
    const [a, b] = station(16);
    return { origin: [a + 8.059 * Math.sin(angle), b - 8.059 * Math.cos(angle)],
      angle, y: -.253, width: 16.629, depth: 8.118, rise: 8.26, apron: .027, bays: 0 };
  }
  const guest = part === 'guest';
  const { course, first, end } = guest ? guestLights : skyLights;
  const rise = (tower.height - 8.374 - 8.07) / tower.courses;
  const width = length(station(first), station(end));
  const apron = guest ? .654 : .691;
  return { origin: station(first), angle, width, rise, apron, bays: end - first,
    depth: guest ? 70 / width : 10.64, y: 8.07 + course * rise + apron };
}
