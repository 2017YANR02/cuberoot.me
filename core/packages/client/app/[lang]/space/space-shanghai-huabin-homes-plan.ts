import type { Plan, Point } from './space-shanghai-block';
import { huabinStreetLevel } from './space-shanghai-huabin-street-plan';

// OSM centre lines, with lengths, returns and the three street alignments
// corrected from 3D-GloBFP grid 2435 (Che et al., CC BY 4.0). Floor counts
// are visual estimates. See design/space/references/huabin-homes.md.
export type HuabinHouse = {
  way: number;
  kind: 'tower' | 'twin' | 'point' | 'court' | 'lane' | 'garden';
  x: number;
  z: number;
  angle: number; // degrees north of east
  width: number;
  depth: number;
  floors: number;
  shops?: boolean;
};

export const huabinHouses: HuabinHouse[] = [
  { way: 1302204177, kind: 'point', x: -5094.7, z: 12209.9, angle: 2.2, width: 29.6, depth: 26.2, floors: 17 },
  { way: 1302204176, kind: 'point', x: -5092.4, z: 12278, angle: 3.2, width: 28.6, depth: 25.7, floors: 25 },
  { way: 1302204175, kind: 'tower', x: -5154.9, z: 12318.5, angle: 9.8, width: 59.2, depth: 18.3, floors: 35 },
  { way: 544164099, kind: 'twin', x: -5091.1, z: 12365.1, angle: 16.3, width: 48.7, depth: 18.3, floors: 34 },
  { way: 1302204174, kind: 'tower', x: -5190, z: 12395.6, angle: 1.5, width: 58.6, depth: 18.9, floors: 35 },
  { way: 544164098, kind: 'tower', x: -5072.1, z: 12426.6, angle: 22.7, width: 61.3, depth: 22.5, floors: 32 },
  { way: 1302204173, kind: 'tower', x: -5171.2, z: 12467.3, angle: 2.8, width: 58.4, depth: 22.6, floors: 34 },
  { way: 544164100, kind: 'garden', x: -5051.4, z: 12475.3, angle: 29.2, width: 53.8, depth: 14.4, floors: 14 },
  { way: 1302204172, kind: 'court', x: -5171.2, z: 12518.4, angle: 10.1, width: 47, depth: 17.8, floors: 15 },
  { way: 544164102, kind: 'court', x: -5022.2, z: 12528.6, angle: 19.4, width: 49, depth: 17, floors: 15, shops: true },
  { way: 544164101, kind: 'lane', x: -5096.9, z: 12530.9, angle: 19.2, width: 66.2, depth: 14.1, floors: 13 },
  { way: 1302204167, kind: 'court', x: -5169.4, z: 12569.8, angle: 13.6, width: 49, depth: 17.1, floors: 15, shops: true },
];

// Consecutive spans run west to east, on both sides. Use the same folded
// wall line for the roof, elevations, planting setbacks and walk collision.
export type HuabinSpan = [left: number, right: number, z: number];
export function huabinPlan({ kind, width, depth }: HuabinHouse) {
  const a = width / 2, b = depth / 2;
  const edge = (...stops: [number, number][]): HuabinSpan[] =>
    stops.map(([right, z], i) => [i ? stops[i - 1][0] : -a, right, z]);
  let rear: HuabinSpan[], front: HuabinSpan[];
  switch (kind) {
    case 'point':
      rear = edge([3.6 - a, 1.8], [-3.7, -3.7], [1.9, -6.7], [a, -b]);
      front = edge([a - 5.3, b], [a, -4.2]);
      break;
    case 'lane':
      rear = edge([a, -b]);
      front = edge([-24, 4], [-17.8, b], [-3.1, 4], [3.1, b], [17.8, 4], [24, b], [a, 4]);
      break;
    case 'garden':
      rear = edge([-24, -3.5], [-17, -b], [17, -3.5], [24, -b], [a, -3.5]);
      front = edge([-21.5, 4.6], [-15.4, b], [-13.3, 4.6], [-7.2, b], [7.2, 4.6],
        [13.3, b], [15.4, 4.6], [21.5, b], [a, 4.6]);
      break;
    case 'court':
    case 'twin':
      rear = edge([-15.6, -5.9], [-9, -b], [9, -5.9], [15.6, -b], [a, -5.9]);
      front = edge([-15.4, 3.2], [-7.5, b], [7.5, 3.2], [15.4, b], [a, 3.2]);
      break;
    case 'tower':
      rear = edge([-20.4, -5.5], [-12.4, -b], [13.8, -5.5], [20.6, -b + 1.2], [a, -5.5]);
      front = edge([-21.3, 5.1], [-11.5, b], [5.6, 5.1], [21.3, b], [a, 5.1]);
  }
  const trace = (runs: HuabinSpan[]) => runs.flatMap<Point>(([l, r, z]) => [[l, z], [r, z]]);
  const outline: Plan = [...trace(rear), ...trace(front).reverse()];
  return { rear, front, outline };
}

export function huabinFootprint(house: HuabinHouse, outline=huabinPlan(house).outline): Plan {
  const rad = house.angle * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
  return outline.map(([x, z]) =>
    [house.x + c * x + s * z, house.z - s * x + c * z]);
}

export const huabinFootprints: Record<number, Plan> = Object.fromEntries(
  huabinHouses.map(house => [house.way, huabinFootprint(house)]),
);

// The three stairwells on the long block sit flush with its north wall.
// Keep the door, outside apron and collision proxy on one survey line.
export const huabinLobbyDepth = 1.45;
export const huabinLobbyHalfWidth = (width: number) => Math.min(width * .48, 2.59);
export const huabinCanopy = { back: -.05, front: 2.69, bottom: 2.6575, top: 3.0425, overhang: .16 } as const;
export const huabinSteps = [
  { overhang: .06, start: -.005, end: 2.715, top: huabinStreetLevel, bottom: -.136 },
  { overhang: .16, start: 2.705, end: 3.055, top: .104, bottom: -.07 },
] as const;

export function huabinRear(house: HuabinHouse, plan = huabinPlan(house)): HuabinSpan[] {
  return house.kind === 'lane' ? plan.front.map(([l, r]) => [l, r, plan.rear[0][2]]) : plan.rear;
}

export function huabinCore(house: HuabinHouse, i: number) {
  return house.kind === 'point' ? i === 2 : i % 2 === 1;
}

// Shared by the roof deck, wall heads and overlapping parapet.
export const huabinRoofThickness = .065;

// The open guard and window casing project farther than the glass.
// Share the ground-level positions with the pedestrian outline.
export const huabinReach = { bay:.31, glass:.047, open:.77, closed:.5, rail:.019 };
export function huabinRoomRun(w:number,north:boolean) {
  const n=Math.max(1,Math.round(w/(north ? 2.82 : 3.13)));
  return { n,span:w/n };
}
type Opening = [x:number,width:number];
export const huabinOuterBalcony=(i:number,w:number):Opening=>[(i ? -1 : 1)*(2.126-w/2),4.2];
export function huabinGardenBalconies(i:number):Opening[] {
  if (i===1 || i===7) return [[i===1 ? -1.075 : 1.075,2.81]];
  return i===4 ? [[-3.498,2.708],[3.498,2.708]] : [];
}
