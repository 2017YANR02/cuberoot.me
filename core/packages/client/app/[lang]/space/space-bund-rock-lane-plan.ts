import type { Plan, Point } from './space-shanghai-block';

// Metres in the Huangpu survey. Longitudinal station is world Z, increasing
// from South Suzhou Road to East Beijing Road. Only vertex data is rebased.
export const anchor: Point = [-1469.4, 1035.9];
export const north = 897.1429, south = 1186.55;
export const axis: Plan = [
  [-1465.1,889.5], [-1474.3,906.3], [-1479.1,923.6], [-1479.6,948.6], [-1479,953.3],
  [-1476.6,973.8], [-1469.4,1035.9], [-1462.2,1087.4], [-1454.3,1128.2], [-1452.6,1140.5],
  [-1448.5,1177], [-1448.6,1180.8], [-1450.2,1184.6], [-1452.6,1187.7], [-1454.8,1192.1],
];

// Keep the stone just under the masonry. The two central brick buildings
// follow their restored elevations, leaving the narrow alley between them.
export const shopfront: Plan = [
  [-1482.44,north], [-1481.02,899.4], [-1481.43,902.8], [-1486.2,918.7],
  [-1488.6,921], [-1489.73,931.9], [-1488.31,949.6], [-1487.81,956.8],
  [-1484.61,987.1], [-1478.71,1036.8], [-1478.41,1039.7], [-1474.91,1063],
  [-1470.91,1092.6], [-1466.49,1101.4], [-1464.14,1119.75],
  [-1463.54,1124.7], [-1458.65,1161.213], [-1462.21,1169.5], [-1463.2,south],
];

// The first two vertices are the western arris of the existing Union
// Church forecourt in the GLB. Leave the church plinth and lawn intact.
export const gardenEdge: Plan = [
  [-1458.9143,north], [-1470.8005,927.8424], [-1471.5,943], [-1471.1,949.5],
  [-1470.4,957.2], [-1467.3,981.8], [-1460.2,1032.6], [-1452.6,1088],
  [-1449.7,1107], [-1445.1,1135.1], [-1443.1,1150.2], [-1441.1,1173.6],
  [-1440.8,1180.8], [-1443.03,south],
];

export function xAt(line: Plan, z: number) {
  const end = line.findIndex(([,v]) => v >= z);
  if (end <= 0) return line[end < 0 ? line.length - 1 : 0][0];
  const [a, start] = line[end - 1], [b, finish] = line[end];
  return a + (b - a) * (z - start) / (finish - start);
}
export const centre = (z: number) => xAt(axis, z);
export const west = (z: number) => xAt(shopfront, z);
export const east = (z: number) => xAt(gardenEdge, z);
export const slope = (f: (z: number) => number, z: number, span = 1) =>
  (f(z + span) - f(z - span)) / (2 * span);
export const bearing = (f: (z: number) => number, z: number) => -Math.PI / 2 - Math.atan(slope(f, z));

// The light footprints and the swan-neck fittings use the same locations.
// A clear gap at the Hong Kong Road junction keeps the cross street open.
export const crook = 1.012;
export const lanterns: Plan = [907.4,939.23,967.2,988.2,1003.2,1030.2,1057.7,1081.8,1104,1129,1179]
  .map((z): Point => [west(z) + (z >= 1100 && z < 1162 ? 1.77 : 2.38), z]);
