// Shared by the live pet and the SVG builder. Coordinates are in rig space.
type Joint = [number, number, number, number, number];
export const restingFeet: Record<'L' | 'R' | 'HL' | 'HR', Joint> = {
  L: [-175, -50, 0, 1, 1], R: [-5, -50, 0, 1, 1],
  HL: [-90, -66, 0, .8, .8], HR: [184, -78, 0, .9, 1],
};
export const wristY = 11;
export const pawContour: [number, number][] = [
  [-19,16],[0,14],[19,16],[29,20],[34,29],[39,39],[41,51],[39,61],[32,72],[23,78],
  [10,79],[-5,82],[-18,80],[-30,78],[-40,69],[-44,57],[-43,46],[-38,36],[-33,26],[-28,20],
];
export const rearContour: [number, number][] = [
  [-22,-20],[-14,-34],[0,-37],[16,-34],[24,-18],[27,20],[30,40],[38,62],[34,78],
  [24,86],[0,88],[-24,86],[-36,80],[-38,68],[-27,51],[-26,32],[-26,0],
];

// The underside curves upwards near both corners. A rectangular attachment
// band puts a short paw outside the silhouette when the body stands upright.
export const anchorLimit = (width: number, front: boolean) => width / 2 - (front ? 58 : 46);
export function pawAnchor(width: number, front: boolean, x: number, y: number) {
  const limit = anchorLimit(width, front);
  const ax = Math.max(-limit, Math.min(limit, x));
  const inset = width / 2 - Math.abs(ax);
  const curve = ax > 0 ? Math.max(0, 156 - inset) * .48 : Math.max(0, 78 - inset) * 1.25;
  // Hind paws have a longer cuff beneath the shell so their soles can
  // stay planted while the shell leans over them.
  const bottom = front ? 152 - curve : 155 - .15 * Math.max(0, 126 - inset);
  return [ax, Math.max(100, Math.min(bottom, y))];
}
