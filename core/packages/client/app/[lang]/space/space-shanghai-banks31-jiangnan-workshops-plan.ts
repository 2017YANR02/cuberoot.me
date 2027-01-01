import type { Point } from './space-shanghai-block';

// Former welding shop and its open apron. Keep the axes here so that
// parked vehicles use the same centre points as their walk obstacles.
export const footprintWay=441870728;
export const footprintOrigin: Point=[-1894.8,6328];
export const footprintAngle=Math.atan2(6299.8-footprintOrigin[1],-1764.2-footprintOrigin[0]);
export const footprintCourtKey='jiangnanFootprintCourt';
export const longhuaParking: Point=[-36.412,-147.579];
export const longhuaAngle=Math.atan2(18.8,133.2);
export function longhuaCars(spacing: number) {
  return [6,16,17,21,37,45,47].map(i=>({
    x:0, z:-i*spacing, face:i%4===0 ? 1 : -1, w:1.81+(i%3)*.044,
    d:4.273+(i%3)*.151,h:i%4===0 ? 1.696 : 1.478,
  }));
}

// The surveyed parcel follows the street. The raised screen faces
// diagonally across the south-east forecourt, not along Jumen Road.
export const gridWay=441870720;
export const gridOrigin: Point=[-1755.3,6196.3];
export const gridAngle=Math.atan2(6185.5-gridOrigin[1],-1703.4-gridOrigin[0]);
export const gridFront: Point=[34.445,47.869];
export const screenAngle=Math.atan2(-13.2,17.3);

// Parking rows north of the western stair and just south of the
// former pavilion. The shared car frame runs along positive local z.
export const gridCourtKey='jiangnanGridCourt';
export const gridRows=[
  { x:3.18, z:61.07, count:12, filled:[1,8] },
  { x:3.18, z:75.48, count:12, filled:[0,7] },
  { x:34.36, z:59.31, count:7, filled:[5,6] },
  { x:6.71, z:99.54, count:24, filled:[2,8,9] },
  { x:6.71, z:116.73, count:24, filled:[8,9,22] },
  { x:6.71, z:151.71, count:24, filled:[2,13,21] },
  { x:81.61, z:104.83, count:20, filled:[] },
  { x:81.61, z:121.11, count:20, filled:[] },
];
export function gridCars(pitch:number) {
  return gridRows.flatMap(({x,z,filled},j)=>filled.map(i=>({
    x:z,z:-(x+i*pitch),face:(i+j)%4===0?-1:1,
    w:1.791+.051*(i%3),d:4.346+.142*((i+j)%3),h:i%4===2 ? 1.682 : 1.473,
  })));
}
