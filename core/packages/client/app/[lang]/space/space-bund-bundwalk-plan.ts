import type { Lot, Plan, Point } from './space-shanghai-block';

// All coordinates are in the Shanghai survey frame, metres, +z south.
// Follow the asphalt, not a fixed buffer around footway 178412507. The latter
// misses several forecourts and enters the projecting corners of the hotels.
export type Corner = [x: number, z: number, radius?: number];
export type Crossing = [x: number, z: number, clearWidth: number];
export type WalkRun = {
  // Walk the exposed kerb with the pavement to the right in the ground plan.
  // Both lists have the same direction. The returns end within the side streets.
  road: Corner[];
  frontage: Plan;
  openings: Crossing[];
  inlets?: Plan;
  bare?: 'start' | 'end' | 'all';
  // After the full-width landing, continue just the kerb to the building
  // line. Some alleys narrow to less than a metre alongside a corner.
  before?: Plan;
  after?: Plan;
  depth?: number;
  // Ends of the guide can fan inwards on the approach to a narrow pavement.
  start?: [depth: number, hold: number, transition: number];
  end?: [depth: number, hold: number, transition: number];
  drive?: 'east' | 'west';
  joinStart?: boolean;
  joinEnd?: boolean;
};

// Keep the two footway wings level with the adjacent Peninsula car apron.
// A 3.6 m taper returns each wing to the flat -0.44 m walk.
export function forecourtHeight(run: WalkRun, [x,z]: Point) {
  if (!run.drive) return .21;
  const distance = Math.abs(x - (run.drive === 'west' ? -1383.8 : -1375.2));
  const along = Math.max(0,Math.min(1,(z-1179)/8.1));
  return .21 - .2 * along * Math.max(0,1-distance/3.6);
}

export function bundPavingPlan(lots: Lot): WalkRun[] {
  const face = (id: number | `relation/${number}`, ...indices: number[]): Plan => {
    const key = typeof id === 'number' ? 'way/' + id : id;
    const points = lots.get(key)?.points;
    if (!points || indices.some(i => !points[i])) throw new Error('Missing Bund frontage ' + key);
    return indices.map(i => points[i]);
  };

  // Beijing Road narrows to approximately 1.2 m along the south wall of
  // the Glen Line Building. Follow its surveyed round corner and the new
  // ground-floor setback. The Peninsula car apron stops at z=1179.
  const glen: Point = [-1281.8,1184.85];
  const north: Point = [-1280,1189.4304];
  const south: Point = [-1280.5,1200.4193];
  const jardine: Point = [-1284.9,1209.5];
  const yifeng: Point = [-1448.2,1197.6532];
  const flank: Point = [-1448.2,1199.534];
  const guangdong: Point = [-1199.252136,1900.612771];
  return [
    // South Suzhou Road, Peninsula arcade and Nos. 29–28. Way 11620131
    // retains the wider 11.5 m carriageway in the city export.
    {
      road: [
        [-1299.4171,1040.2225],[-1291.3149,1056.0317],[-1284.4559,1072.2973],
        [-1280.3998,1083.5],[-1276.3039,1099.3959],[-1273.9581,1110.8318],
        [-1271.3107,1127.4022],[-1269.7459,1145.496],[-1269.4517,1163.1473],
        [-1270.1435,1182.9128],[-1270.5908,1189.79,3.04],north,
      ],
      frontage: [
        [-1310.4,1037.8],[-1300.5,1057.3],[-1295.3,1071.5],
        ...face(177929888,15,14),[-1295,1098.2],[-1295,1115.024],
        ...face(177929888,11,10,9,8),...face(177930859,7,6),...face(177930858,7),glen,
      ],
      openings: [[-1270.1546,1183.0841,5],[-1276.1204,1189.5787,3]],
      joinEnd: true, end: [1.95,0,1.47],
    },
    // Beijing East Road north edge, in two pieces either side of the hotel drive.
    {
      road: [north,[-1280.734,1189.4023],[-1375.2,1187.3073]],
      frontage: [
        glen,[-1281.8178,1185.1897],[-1281.871,1185.5257],[-1281.9591,1185.8543],
        [-1282.081,1186.1719],[-1283.8023,1187.851],[-1284.1228,1187.9649],
        [-1284.4535,1188.0448],[-1284.7907,1188.0896],[-1285.1308,1188.099],
        ...face(177930858,1),[-1349.5766,1179],[-1375.2,1179],
      ],
      openings: [], depth: .905, joinStart: true, start: [1.95,0,3.3],
      end: [2.8674,3.6,5.4], drive: 'east',
    },
    {
      road: [[-1383.8,1187.1701],[-1433,1186.775]],
      frontage: [[-1383.8,1179],[-1399,1179],[-1399,1174.3],...face(177929845,1,0,16,15,14),[-1433,1176.322]],
      openings: [[-1429.5,1186.8031,2.5]], joinEnd: true, drive: 'west',
    },
    // West return at Yifeng and the narrow south edge of Beijing East Road.
    {
      road: [[-1458.6014,1215],[-1456.4926,1203.5763],[-1454.784,1198.7351],[-1454.351,1197.604,.71],yifeng],
      frontage: [...face(177930861,0,16,15,14,13,12,11,10,9,8),flank],
      openings: [], depth: .48, joinEnd: true,
    },
    {
      road: [yifeng,[-1380.183,1198.1995],[-1281.0642,1200.3977],south],
      frontage: [flank,...face(177930861,7,6),...face(177930855,13,12),jardine],
      // Clear the sandstone foot of Yifeng and Jardine's angled plinth.
      openings: [[-1445.5,1197.6751,2.6]], depth: 1.12, joinStart: true, joinEnd: true,
      start: [1.50,5,3], end: [2.24,0,3.8],
    },
    // Nos. 27–23. West edges of ways 1298040464, 1298040482; the
    // mouth of Dianchi Road flares out just before the Bank of China.
    {
      road: [
        south,[-1269.4984,1200.8398,3.35],[-1272.0587,1218.762],[-1277.1508,1249.0152],
        [-1281.442,1274.1635],[-1287.1455,1302.7809],[-1293.55,1342.702,3.55],[-1304.1468,1341.5257],
      ],
      after: [[-1308.9935,1340.9589]],
      frontage: [
        jardine,...face(177930855,10),[-1296.4,1255.4872],[-1297.05,1260.419],
        ...face(177931019,4,3,2),...face(177993356,4,2),...face(177995050,3,2),
      ],
      openings: [[-1277.2716,1200.5427,3],[-1299.7019,1342.0196,2.8]],
      // Paired slots towards the south end of No. 24's bank frontage.
      inlets: [[-1287.274,1303.58],[-1287.425,1304.52]],
      joinStart: true, start: [2.24,0,.875],
    },
    // Peace Hotel to Taiwan Bank. The open Nanjing Road apron abuts
    // the straight chord from the hotel to the south building turret.
    {
      road: [
        [-1305.0532,1349.4743],[-1294.506,1350.646,3.3],[-1295.3849,1358.7706],
        [-1296.3947,1371.5953],[-1297.1028,1390.0046],[-1296.1935,1412.1293],
        [-1293.7813,1438.8652],[-1291.2745,1459.8219],[-1286.9793,1494.6826],
        [-1286.0132,1504.6663,3.28],[-1296.0296,1507.6169],
      ],
      before: [[-1318.1357,1347.9441]], after: [[-1301.1704,1509.0612]],
      frontage: [
        ...face('relation/2376366',8,7,6,5),...face(177998982,23),[-1317,1403.19207],[-1316.1974,1403.0111],
        [-1313.5814,1405.066],[-1312.9812,1407.637],[-1314.0044,1409.6001],...face(177998982,16),
        ...face(1196704498,3,2),...face(1196704497,3,2),...face(1196704496,3,2),
      ],
      openings: [
        [-1300.6963,1349.9584,2.8],[-1296.3915,1371.5541,7.2],[-1296.1714,1412.3744,7.2],
        [-1286.9728,1494.7497,4.5],[-1292.1123,1506.463,2.9],
      ],
    },
    // Jiujiang Road to Hankou Road. Retain the intermediate service building.
    {
      road: [
        [-1294.3704,1513.3831],[-1285.397,1510.7397,3.18],[-1284.3783,1520.4902],
        [-1279.6753,1559.715],[-1274.7792,1600.8824],[-1273.9783,1608.8184,3.31],
        [-1281.7403,1609.7194],[-1284.9063,1610.0747],
      ],
      before: [[-1303.5991,1515.9758]], after: [[-1287.9959,1610.4215]],
      frontage: [...face(178405875,3,2),...face(178405874,7,6),...face(178405872,6,5)],
      openings: [
        [-1291.4981,1512.537,2.9],[-1284.362,1520.6262,4.5],
        [-1274.7697,1600.9762,4.8],[-1280.3038,1609.5526,3],
      ],
    },
    // Custom House and HSBC. The corner wings project further east than
    // the main outline. The new steps sit directly on this forecourt.
    {
      road: [
        [-1284.3724,1616.0525],[-1281.0597,1615.6807],[-1273.4834,1614.8012,3.36],
        [-1272.2815,1627.0603],[-1266.6752,1678.5176],[-1261.2511,1719.8011],
        [-1256.0017,1743.9283],[-1252.9416,1755.273,3.43],[-1261.6515,1757.4148],[-1263.6243,1757.896],
      ],
      before: [[-1292.229,1617.0933],[-1290.7132,1616.7642]], after: [[-1272.2591,1760.002]],
      frontage: [
        ...face(178407333,5,4,3),...face(178407318,8,7),...face(178407330,4,3),
        ...face('relation/2380996',10,9,8),
      ],
      openings: [[-1279.769,1615.5308,3],[-1256.0131,1743.8757,4.8],[-1259.4673,1756.8777,3]],
    },
    // The small unpainted drop in front of Merchants' Steam Navigation
    // is separate from the crossing on Fuzhou Road.
    {
      road: [
        [-1261.2126,1765.5423],[-1259.7485,1765.1852],[-1250.5302,1762.9184,3.3],
        [-1243.9267,1780.8662],[-1238.4112,1792.3281,3.3],[-1245.7418,1795.3425],[-1248.6079,1796.4534],
      ],
      before: [[-1264.4171,1766.3239]], after: [[-1257.2146,1799.7893]],
      frontage: face(178408820,18,17,16,15,14,13,12),
      openings: [[-1257.0529,1764.5223,3],[-1246.6921,1773.35,2.7],[-1243.9426,1794.6027,2.3]],
    },
    {
      road: [[-1244.2582,1799.0575],[-1236.6216,1795.9172,3.25],[-1221.9531,1824.039,3.2],[-1228.3899,1827.0915],[-1230.31,1828.0097]],
      before: [[-1247.259,1800.2206]], after: [[-1233.8736,1829.7141]],
      frontage: face(178408810,4,3),
      openings: [[-1242.1483,1798.1898,2.3],[-1227.3855,1826.6152,2.3]],
    },
    // Yuanfang Lane to Guangdong Road. Keep the two setbacks at No. 6.
    {
      road: [
        [-1229.0008,1834.0345],[-1225.8101,1832.5085],[-1219.0668,1829.3107,3.2],
        [-1187.4128,1884.0816],[-1183.9514,1889.8035,3.15],[-1191.2236,1892.8058],[-1194.1576,1893.9031],
      ],
      before: [[-1236.2528,1837.5029]], after: [[-1204.7829,1897.8768]],
      // The restored Nissin facade has one straight chamfer between 6 and 4.
      frontage: [...face(178408827,10,9,8,7),...face(178408821,7,6,4)],
      openings: [[-1224.4961,1831.8854,2.3],[-1187.5694,1883.8107,4.5],[-1189.5516,1892.1156,2.8]],
      // Nissin's side entrance has a separate apron on Guangdong Road.
      joinEnd: true, bare: 'end',
    },
    // The Guangdong Road doors of No. 3 have a continuous 4.66 to 5.86 m
    // granite apron. Carry the stone courses parallel to this long elevation.
    {
      road: [[-1258.133076,1922.6333],guangdong],
      frontage: face(178408816,0,4),
      openings: [], depth: .48, bare: 'all', joinEnd: true,
    },
    // Nos. 3–1 and the turn into Yan'an East Road.
    {
      road: [
        [-1191.8591,1897.8479],[-1189.5764,1896.9942],[-1181.6616,1893.7266,3.1],
        [-1175.6724,1904.5765],[-1166.1172,1922.2934],[-1158.779,1937.4658],
        [-1150.9264,1955.3577],[-1142.8284,1975.4526],[-1131.4215,2001.6686],
        [-1128.0363,2009.8329],[-1124.4458,2018.6096,3.6],[-1128.9495,2020.2422],
        [-1131.5393,2021.2383],[-1140.8,2024.562],
      ],
      before: [guangdong], after: [[-1143.153,2025.4073],[-1145.448,2026.2217]],
      frontage: [...face(178408816,4,3,2),...face(178410325,5,4),...face(178410323,3,2)],
      openings: [[-1187.2714,1896.0426,2.8],[-1175.6291,1904.6569,4.5],[-1131.4641,2001.5707,5.6],[-1131.478,2021.2147,3.2]],
      // Asia Building continues this exact edge around the south entrance.
      joinStart: true, joinEnd: true, bare: 'start',
    },
  ];
}
