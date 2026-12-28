// Metres in the same frame as the Bund carriageways. The normals come from
// the local kerb (slope = dx / dz towards the south). The signal mast and
// the pool on the pavement must move together if a crossing is adjusted.
export type SignalSite = { x: number; z: number; slope: number };
type Mast = SignalSite & {
  count: 0 | 2 | 4 | 6;
  arms: 1 | 2;
  walk?: number;
  street?: 'Beijing' | 'Hankou' | 'Zhongshan';
  guide?: 'Peace' | 'Pedestrian' | 'No5';
  restriction?: 'Jiujiang' | 'No3' | 'Riverside';
};

// Southbound drivers see the west masts beyond the intersection. Northbound
// drivers see the east masts. At Yan'an only the north approach is in scope.
export const bundSignalLamps: { west: Mast[]; east: Mast[] } = {
  west: [
    { x: -1271.308, z: 1207.5, slope: -.142857, count: 2, arms: 1, street: 'Beijing' },
    { x: -1296.658, z: 1364.1, slope: -.078740, count: 4, arms: 1, guide: 'Peace' },
    { x: -1297.610, z: 1380.4, slope: -.038462, count: 4, arms: 1, guide: 'Pedestrian' },
    { x: -1296.535, z: 1417.8, slope: .090225, count: 4, arms: 1, walk: 226657312 },
    { x: -1284.730, z: 1524.7, slope: .119898, count: 0, arms: 1, walk: 745201528,
      restriction: 'Jiujiang' },
    { x: -1273.877, z: 1619.5, slope: .098039, count: 2, arms: 1, street: 'Hankou' },
    { x: -1248.249, z: 1771, slope: .367925, count: 0, arms: 1, street: 'Zhongshan' },
    { x: -1186.549, z: 1887.161, slope: .605264, count: 0, arms: 1, guide: 'No5' },
    { x: -1174.522, z: 1908.5, slope: .539326, count: 2, arms: 1, walk: 745201534,
      restriction: 'No3' },
  ],
  east: [
    { x: -1249.850, z: 1179.3, slope: -.060870, count: 0, arms: 2, walk: 178412508 },
    { x: -1280.370, z: 1366.6, slope: -.066176, count: 0, arms: 2, walk: 178412509 },
    { x: -1271.754, z: 1488.6, slope: .128623, count: 0, arms: 2, walk: 745201529 },
    { x: -1259.958, z: 1595, slope: .097297, count: 0, arms: 2, walk: 745201530 },
    { x: -1242.158, z: 1737.2, slope: .198312, count: 0, arms: 1, walk: 745201536 },
    { x: -1174.929, z: 1872.5, slope: .619718, count: 0, arms: 2, walk: 745201535,
      restriction: 'Riverside' },
    { x: -1117.946, z: 1991.9, slope: .434211, count: 0, arms: 2, walk: 745201531 },
  ],
};

// A smaller head at the opposite end of each marked walk. At Hankou,
// Fuzhou and Beijing the vehicle mast at the south edge has no zebra.
type Walk = SignalSite & { walk: number };
export const bundWalkSignals: { west: Walk[]; east: Walk[] } = {
  west: [
    { x: -1270.861, z: 1179.1, slope: -.035, walk: 178412508 },
    { x: -1296.830, z: 1366.3, slope: -.078740, walk: 178412509 },
    { x: -1288.289, z: 1491, slope: .123209, walk: 745201529 },
    { x: -1276.097, z: 1597, slope: .118932, walk: 745201530 },
    { x: -1257.726, z: 1740, slope: .217573, walk: 745201536 },
    { x: -1190.696, z: 1880.1, slope: .577934, walk: 745201535 },
    { x: -1134.206, z: 1997.4, slope: .435115, walk: 745201531 },
  ],
  east: [
    { x: -1280.287, z: 1416.1, slope: .090909, walk: 226657312 },
    { x: -1268.268, z: 1521.7, slope: .117363, walk: 745201528 },
    { x: -1159.175, z: 1900.6, slope: .528796, walk: 745201534 },
  ],
};
