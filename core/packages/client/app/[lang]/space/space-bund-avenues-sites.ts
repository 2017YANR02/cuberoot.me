// World coordinates in metres. Stations follow the edge of each carriageway
// at a nominal 0.85 m setback. The walks use the same positions for their light pools.
// Slope is dx / dz of the local kerb, measured towards the south.
type Station = { x: number; z: number; slope: number };

// Horizontal distance from the mast to the centre of the emitting panel.
// Both the inclined lamp tray and the road surface use this measurement.
export const bundRoadLampThrow = 2.217;

// Building side. count = tilted projectors on the crossbars, arm = street LED.
// Integrated traffic signal masts are placed separately at the intersections.
type WestStation = Station & ({ arm: true; flange?: true } | { arm: false; flange?: never }) & (
  { count: 2 | 4; stacked?: never } | { count: 6; stacked?: boolean }
);
export const bundWestLamps: readonly WestStation[] = [
  { x: -1270.471, z: 1153, slope: 0.016667, count: 2, arm: true },
  { x: -1273.971, z: 1225, slope: -0.168317, count: 4, arm: true },
  { x: -1278.437, z: 1251.5, slope: -0.170635, count: 2, arm: false },
  // The two columns frame No. 24 when seen from across the avenue.
  // The short one sits between the boarding flag and the hydrant.
  { x: -1284.977, z: 1287.55, slope: -0.199301, count: 2, arm: false },
  { x: -1288.57, z: 1306.3, slope: -0.160194, count: 2, arm: true, flange: true },
  { x: -1291.437, z: 1324.2, slope: -0.160194, count: 6, arm: false },
  { x: -1295.056, z: 1434.2, slope: 0.090225, count: 2, arm: false },
  // Three pairs on each side of No. 17. Only the north mast has a road arm.
  { x: -1291.616, z: 1464, slope: 0.123209, count: 6, arm: true, stacked: true, flange: true },
  // Recess the south mast a further 8 cm behind the crowd barrier.
  { x: -1290.144, z: 1476.6, slope: 0.123209, count: 6, arm: false, stacked: true },
  { x: -1282.895, z: 1540, slope: 0.119898, count: 2, arm: false },
  { x: -1278.797, z: 1574.3, slope: 0.118932, count: 4, arm: true },
  { x: -1271.313, z: 1643.8, slope: 0.108949, count: 4, arm: true },
  { x: -1267.652, z: 1677.4, slope: 0.108949, count: 6, arm: false },
  { x: -1264.224, z: 1703.7, slope: 0.131387, count: 4, arm: true },
  { x: -1242.4, z: 1786, slope: 0.481204, count: 2, arm: false },
  { x: -1226.323, z: 1817.5, slope: 0.521605, count: 2, arm: true },
  { x: -1209.247, z: 1848, slope: 0.577934, count: 4, arm: false },
  { x: -1163.334, z: 1930, slope: 0.48366, count: 2, arm: true },
  { x: -1147.635, z: 1965.8, slope: 0.402985, count: 4, arm: false },
];

// Lower riverside walk. The paired curved arms light the traffic lanes
// and the path. Leave both ramps clear of the parking garage.
export const bundEastLamps: readonly Station[] = [
  { x: -1257.072, z: 1221.6, slope: -0.163934 },
  { x: -1262.58, z: 1255.2, slope: -0.163934 },
  { x: -1268.67, z: 1288.6, slope: -0.192308 },
  { x: -1273.309, z: 1314.5, slope: -0.167131 },
  { x: -1277.755, z: 1341.1, slope: -0.167131 },
  { x: -1281.299, z: 1388, slope: -0.034884 },
  { x: -1277.645, z: 1442.8, slope: 0.128623 },
  { x: -1273.89, z: 1472, slope: 0.128623 },
  { x: -1265.639, z: 1544.1, slope: 0.117363 },
  { x: -1261.672, z: 1577.9, slope: 0.117363 },
  { x: -1257.711, z: 1618, slope: 0.101009 },
  { x: -1254.847, z: 1645.5, slope: 0.104445 },
  { x: -1251.308, z: 1679.3, slope: 0.105058 },
  { x: -1248.461, z: 1701.7, slope: 0.150943 },
  { x: -1236.969, z: 1756, slope: 0.390625 },
  { x: -1227.324, z: 1779.5, slope: 0.428572 },
  { x: -1212.706, z: 1807.1, slope: 0.555858 },
  { x: -1195.167, z: 1837.9, slope: 0.581633 },
  { x: -1145.903, z: 1927, slope: 0.46696 },
  { x: -1132.416, z: 1958.2, slope: 0.411321 },
];
