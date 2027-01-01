import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Exhibition Conservatory I, Shanghai Botanical Garden. The measured path
// over the two ponds fixes the centre of the projecting southern entrance.
// The 2022 park guide and the 3D-GloBFP roof breaks give the local plan.
export const conservatoryOrigin: Point = [-5357.28, 11634.07];
export const conservatoryYaw = Math.PI / 36;
const c = Math.cos(conservatoryYaw), s = Math.sin(conservatoryYaw);
export function conservatoryPoint(x: number, z: number): Point {
  return [conservatoryOrigin[0] + c * x + s * z, conservatoryOrigin[1] - s * x + c * z];
}

// In these coordinates the bridge is south (+Z). Recess the glazing
// behind the two door jambs to leave the top landing open to visitors.
export const conservatorySide: Plan = [
  [30.6, -66], [30.6, -37.6], [36, -37.6], [36, -28.2], [32.2, -28.2],
  [40.5, -19.9], [30, -9.3], [21, -9.3], [21, 0], [5.9, 0], [5.9, -1.46],
];
export const conservatoryPlan: Plan = [
  ...conservatorySide, ...conservatorySide.slice().reverse().map(([x,z]): Point => [-x,z]),
];
export const conservatoryBridge = { x: 4.19, start: 31.76, end: 51.32, y: .019 };
export const conservatoryPortal = { x: 5.9, z: 1.76, width: .69, height: 11.17 };
export const conservatoryGrade = .027;
export const conservatoryTree = { x: -20.74, z: 22.38, h: 10.25, radius: 6.71 };
export const conservatorySteps = Array.from({ length: 7 }, (_, i) => ({
  x: 10.6 + .104 * i, back: i ? 2.15 + (i - 1) * .378 : -1.46,
  front: 2.15 + i * .378, y: conservatoryGrade + (7 - i) * .145,
}));
const {start, end} = conservatoryBridge;
const approach: Plan = [
  [4.46, end], [5.1, 52.3], [5.1, 104.47], [6.4, 107.04],
  [-6.4, 107.04], [-5.1, 104.47], [-5.1, 52.3], [-4.46, end],
];
const plaza: Plan = [
  [-21, 0], [21, 0], [21, 3.9], [19.46, 5.6], [19.46, start],
  [-12.9, start], [-12.9, 22.6], [-14.4, 19], [-17.4, 16.1], [-21, 14.65],
];
export const conservatoryPaving = [
  { points: plaza, y: conservatoryGrade },
  { points: rectangle(-4.46, 4.46, start, end), y: conservatoryBridge.y },
  { points: approach, y: conservatoryGrade },
];

function rectangle(left: number, right: number, rear: number, front: number): Plan {
  return [[left,rear],[right,rear],[right,front],[left,front]];
}
const world = (plan: Plan) => plan.map(([x,z]) => conservatoryPoint(x, z));

// The smaller greenhouse is north of the main hall. Its east-west
// alignment differs from the first one, as do the two approach paths.
export const flowerOrigin: Point = [-5326.2, 11520.9];
export const flowerYaw = .052;
const cf = Math.cos(flowerYaw), sf = Math.sin(flowerYaw);
export function flowerPoint(x: number, z: number): Point {
  return [flowerOrigin[0]+cf*x+sf*z, flowerOrigin[1]-sf*x+cf*z];
}
const flowers = (plan: Plan) => plan.map(([x,z]) => flowerPoint(x,z));
export const flowerWest = rectangle(-32.4, -21.2, -15.35, 4.1);
export const flowerEast = rectangle(-6.4, 6.4, -19.2, 0);
export const flowerLink = rectangle(-21.2, -6.4, -15.35, -3.85);
export const flowerPorch = rectangle(-1.94, 1.94, 0, 1.84);
export const flowerCentre: Point = [21, 3.09];
export const flowerHexagon: Plan = Array.from({length: 6}, (_,i) => {
  const a = Math.PI + i * Math.PI / 3;
  return [flowerCentre[0]+6.4*Math.cos(a), flowerCentre[1]+6.4*Math.sin(a)];
});
// Terminate the dog-leg corridor exactly on the NW face of the hexagon.
const elbow = 10.85, half = 1.31, joint = half * Math.tan(Math.PI/12);
const endX = flowerCentre[0]-4.8, endZ = flowerCentre[1]-1.6*Math.sqrt(3);
const startZ = endZ-(endX-elbow)/Math.sqrt(3);
export const flowerPassage: Plan = [
  [6.4,startZ-half], [elbow+joint,startZ-half], [endX+half/2,endZ-half*Math.sqrt(.75)],
  [endX-half/2,endZ+half*Math.sqrt(.75)], [elbow-joint,startZ+half], [6.4,startZ+half],
];
// Small, stone-edged ornamental pool in the guide, below the passage.
export const flowerPool: Plan = [
  [9.7,-7.6],[11.5,-8.7],[13.72,-7.2],[13.56,-3.17],[14.2,-.4],
  [13.76,1.74],[14.79,5.19],[16.31,8.36],[15.24,10.71],[12.03,10.22],
  [10.84,7.34],[9.84,5.23],[9.25,1.62],[9.68,-.16],[9.05,-4.71],
];
// Outdoor agave border between the glasshouses.
export const flowerRockery: Plan = [
  [-20.52,-2.53],[-19.19,-3.04],[-13.02,-2.93],[-8.46,-3.16],[-7.15,-2.01],
  [-7.31,2.46],[-8.35,3.49],[-10.61,3.24],[-12.95,2.53],[-15.85,2.64],
  [-18.51,3.44],[-20.06,3.15],[-20.76,1.74],
];
// Continuous stone finish over the centre of way 50900212 and its short
// connections to 98329802. No changes to the underlying walking network.
export const flowerPaving: Plan = [
  [-43.28,16.32], [-42.03,15.06], [-3.07,13.94], [-1.62,12.49],
  [-1.62,4.12], [-2.23,3.32], [-2.23,1.84], [2.23,1.84], [2.23,3.32],
  [1.62,4.12], [1.62,12.43], [3.07,13.76], [13.83,13.45], [14.99,14.63],
  [15.18,35.44], [13.91,41.57], [10.39,41.01], [11.59,35.14],
  [11.43,19.14], [10.08,18.05], [-38.05,19.44], [-39.23,20.67],
  [-38.03,33.81], [-41.61,34.14],
];

export function huabinConservatoryFootprints(keys: ReadonlySet<string>): ShanghaiPolygon[] {
  const parts: ShanghaiPolygon[] = [];
  if (keys.has('huabinConservatoryII')) {
    const hall = (id: string, height: number, plan: Plan) => parts.push({
      id: 'huabinConservatoryII/' + id, kind: 'building', height, points: flowers([...plan,plan[0]]),
    });
    hall('west', 8.24, flowerWest);
    hall('east', 9.12, flowerEast);
    hall('link', 6.2, flowerLink);
    hall('porch', 3.25, flowerPorch);
    hall('passage', 4.12, flowerPassage);
    hall('pavilion', 6.28, flowerHexagon);
    hall('pool-rim', .534, flowerPool);
    hall('rockery', .819, flowerRockery);
  }
  if (!keys.has('huabinConservatory')) return parts;
  const solid = (id: string, height: number, plan: Plan): ShanghaiPolygon => ({
    id: 'huabinConservatory/' + id, kind: 'building', height, points: world([...plan, plan[0]]),
  });
  const tree = conservatoryTree;
  parts.push(
    solid('hall', 32, conservatoryPlan),
    solid('tree', tree.h*.49, rectangle(tree.x-.22, tree.x+.22, tree.z-.22, tree.z+.22)),
    solid('north', 5.17, rectangle(-12.4, 12.4, -70.6, -66)),
  );
  const { x } = conservatoryBridge;
  const p = conservatoryPortal, r = p.width / 2;
  for (const side of [-1, 1]) {
    parts.push(solid('bridge/' + side, 1.1, rectangle(side*x-.18, side*x+.18, start-.18, end+.18)));
    parts.push(solid('pier/' + side, p.height, rectangle(side*p.x-r, side*p.x+r, p.z-r, p.z+r)));
  }
  return parts;
}

// The mapped bridge stays at -0.64 m on its narrow centre strip. A 9 mm
// stone finish above it extends to both rails without sharing that plane.
export function huabinConservatoryPaving(terrain: ShanghaiTerrain, keys: ReadonlySet<string>) {
  if (keys.has('huabinConservatoryII')) terrain.addPaving(flowers(flowerPaving), () => conservatoryGrade - .65);
  if (!keys.has('huabinConservatory')) return;
  const pavement = (points: Plan, y: number) => terrain.addPaving(world(points), () => y - .65);
  for (const {points, y} of conservatoryPaving) pavement(points, y);
  for (const {x, back, front, y} of conservatorySteps) {
    pavement(rectangle(-x, x, Math.max(0, back) - .001, front + .001), y);
  }
  pavement(rectangle(-5.9, 5.9, -1.46, .002), conservatorySteps[0].y);
}
