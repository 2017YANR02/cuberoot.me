import type { ShanghaiView } from './space-shanghai';
import type { Vec3 } from './space-state';
import { sideStreets, type Crossing } from './space-bund-roadway-plan';
import { bundEastX, bundWestX } from './space-bund-promenade-grade';
import { financePoint } from './space-bund-river-stairs-grade';

// Stops describe a walking centreline in the XZ plane.
// BundWalk determines every step from the same visible triangles as free walk.
type Point = [number, number];
type Stop = [point: Point, speed: number, gaze?: Vec3];
// A connected interior extends manual walking beyond the guided centreline.
type Path = { sites: string[]; stops: Stop[]; interiorCorner?: Point };
type Tour = { key: ShanghaiView; zh: string; en: string };
export const bundPathGroups = [
  {title:{zh:'外滩源与苏州河',en:'Waitanyuan and Suzhou Creek'}, tours:[
    {key:'bundBridgeGarden', zh:'外白渡桥西侧下到滨河花园', en:'West footway to the riverside garden'},
    {key:'bundGardenGate', zh:'沿苏州河去新天安堂', en:'Suzhou Creek to Union Church'},
    {key:'bundRockLane', zh:'从教堂走进圆明园路', en:'Union Church to Yuanmingyuan Road'},
    {key:'bundRockSouth', zh:'沿圆明园路走到益丰洋行', en:'Yuanmingyuan Road to Yifeng'},
  ]},
  {title:{zh:'沿街历史建筑',en:'Historic buildings along the Bund'}, tours:[
    {key:'bundBeijingFront', zh:'沿北京东路走到外滩29号', en:'East Beijing Road to No. 29'},
    {key:'bundJardineFront', zh:'从外滩29号到和平饭店', en:'No. 29 to the Peace Hotel'},
    {key:'bundNanjingArc', zh:'南京东路两侧的和平饭店', en:'Both sides of the Peace Hotel'},
    {key:'bundNewsFront', zh:'从外滩19号经18号到交通银行大楼', en:'No. 19 past Bund 18 to the Bank of Communications'},
    {key:'bundCustomsFront', zh:'从江海关走到轮船招商局', en:'Customs House to China Merchants'},
    {key:'bundAsiaFront', zh:'从大北电报公司走到外滩1号', en:'Great Northern Telegraph to No. 1'},
  ]},
  {title:{zh:'黄浦公园与江堤',en:'Huangpu Park and the waterfront'}, tours:[
    {key:'bundParkCross', zh:'从外滩29号穿过黄浦公园南门', en:'No. 29 to the south gate of Huangpu Park'},
    {key:'bundMemorialSteps', zh:'绕过纪念塔走上沿江步道', en:'Past the memorial to the waterfront'},
    {key:'bundWaterfront', zh:'从黄浦公园眺望陆家嘴', en:'Pudong views from Huangpu Park'},
    {key:'bundChenRise', zh:'从南京东路登陈毅广场台阶', en:'East Nanjing Road to Chen Yi Square'},
    {key:'bundJiujiangRamp', zh:'下九江路台阶再沿缓坡看江景', en:'Jiujiang steps and riverside ramp'},
    {key:'bundBullTerrace', zh:'从滨江露台走到外滩金融牛', en:'Riverside terrace to the Bund Bull'},
    {key:'bundShiliupuPortBoard', zh:'从十六铺登龙船到二层宴会厅', en:'Board the dragon boat and visit the upper dining room'},
    {key:'bundSignalRamp', zh:'从金融广场沿坡道去信号台', en:'Financial Square to the signal tower'},
  ]},
] as const satisfies readonly {title:{zh:string;en:string}; tours:readonly Tour[]}[];
export const bundPathTours = bundPathGroups.map(group=>group.tours).flat();

export type BundPathKey = typeof bundPathTours[number]['key'];
export function isBundPath(view: string): view is BundPathKey {
  return Object.hasOwn(bundPaths,view);
}

// Across Zhongshan Road and its side streets, only the curb-to-curb
// passage is walkable. Both the tour and free walk share the ramp toes.
function sideStreet(id:number) {
  const street = sideStreets.find(item=>item.id===id);
  if (!street) throw Error('Missing Bund crossing '+id);
  return street;
}
const beijingRoad=sideStreet(226657313), dianchi=sideStreet(11624193);
const jiujiang=sideStreet(448931479), hankou=sideStreet(900279894);
const fuzhou=sideStreet(900279890), laneEight=sideStreet(1205503008);
const yuanfang=sideStreet(116783814), guangdong=sideStreet(178441747);
// Intersections of mapped footways 178412508, 226657312 and 745201531
// with the main carriageway. These three spans cross Zhongshan Road.
const beijingNorth:Crossing={a:[-1270.1546,1183.0841],b:[-1250.9437,1183.272],width:5};
const nanjingSouth:Crossing={a:[-1296.1714,1412.3744],b:[-1281.608,1410.8621],width:7.2};
const yananNorth:Crossing={a:[-1131.4641,2001.5707],b:[-1117.0426,1996.097],width:5.6};
const crossings=[beijingRoad,dianchi,jiujiang,hankou,fuzhou,laneEight,yuanfang,guangdong,
  beijingNorth,nanjingSouth,yananNorth];
export function atBundCrossing(x:number,z:number) {
  return crossings.some(({a:[a,b],b:[c,d],width}) => {
    const u=c-a, v=d-b;
    const t=Math.min(1, Math.max(0, ((x-a)*u+(z-b)*v)/(u*u+v*v)));
    return (x-a-u*t)**2+(z-b-v*t)**2 <= (width/2-.25)**2;
  });
}

// Positive z is south. Keep the flat landings at both ends of each flight.
const deck = (z:number):Point => [bundEastX(z)-5.8,z];
const wall = (z:number,offset:number):Point => [bundWestX(z)-offset,z];
const bank:Vec3=[-391,120,1499], clock:Vec3=[-1288.8,67,1643.9];
const hotel:Vec3=[-1312,9.2,1367], screen:Vec3=[-1171.016,6.62,1022.957];
const bull:Vec3=[-1218.083,.94,1771.95];
const avenue=['bundSidewalk','bundRoadway','bundStreetware','bundTrees','bundAvenueLights','bundStreetSigns'];
const upper=['bundPromenade','esplanadeSeats','esplanadeLights'];
const stairs=[...upper,'bundRiverStairs','bundTrees'];
const press:Point=[-1301.2,1412.90];
const westGate:Point=[-1300.75,1371.39];
const beijing:Point=[-1375,1199.32];
const corner:Point=[-1274.28,1143];
const church:Point=[-1453.083,901.614];
const assembly:Point=[-1465.56,1063];
const garden:Point=[-1333.52,913.66];
const bankJunction:Point=[-1279.44,1602.48];
const wire:Point=[-1246.94,1788.12];
const asia:Point=[-1136.37,2003.43];

export const bundPaths: Record<BundPathKey,Path> = {
  bundBridgeGarden: {
    sites:['waibaiduDetails','creekMouth'],
    stops:[
      [[-1270.594,867.306],1.76], [[-1274.557,881.796],1.69,[-1348,7.9,888.1]],
      [[-1279.306,899.157],1.7,[-1385.45,3.29,886.72]], [[-1284.054,916.517],1.82],
      [[-1288.271,931.933],1.8], [[-1291.969,945.451],1.62],
      [[-1292.893,948.83],1.52], [[-1293.287,950.265],1.38],
      [[-1294.3,952.88],1.25,[-1298,6.54,954.8]], [[-1295,954.69],1.14],
      [[-1297.1,954.81],1.17], [[-1299.43,954.714],1.11],
      [[-1301.27,954.714],1.02,[-1305.4,5.18,951.4]],
      [[-1305.15,951.77],1.04,[-1309.92,3.63,948.11]],
      [[-1310.04,948],1.08,[-1314.36,1.51,944.87]],
      [[-1314.45,944.71],1.1], [[-1316.4,943.3],1.28],
      [[-1315.58,939.7],1.35], [[-1313.2,936.67],1.4,[-1289.6,7.15,906]],
      [[-1320.84,925.04],1.55], [[-1328.65,916.47],1.48],
      [garden,1.16,[-1294.38,4.17,862.684]],
    ],
  },
  bundGardenGate: {
    sites:['creekMouth','unionChurch'],
    stops:[
      [[-1342.19,908.06],1.63], [[-1362.24,899.88],1.68,[-1294,21,789]],
      [[-1378.3,893.66],1.66], [[-1399.14,884.376],1.77,[-1454,23,912]],
      [[-1409.1,882.66],1.71], [[-1421.04,878.29],1.77], [[-1435.46,873.46],1.56],
      [[-1442.25,871.12],1.28], [[-1444.13,871.55],1.04,[-1445,.66,874.02]],
      [[-1444.91,873.2],1.03], [[-1448.09,880.28],1.57,[-1454,12.9,909.5]],
      [[-1452.02,890.52],1.74], [[-1454.67,899.55],1.59], [church,1.08,[-1456.39,4.72,910.09]],
    ],
  },
  bundRockLane: {
    sites:['unionChurch','rockLane'],
    stops:[
      [[-1456.12,901.53],1.36], [[-1459.13,900.97],1.45], [[-1460.33,900.8],1.46],
      [[-1466.66,900.87],1.51], [[-1470.42,902.44],1.58], [[-1473.65,906.6],1.61],
      [[-1478.82,923.6],1.68,[-1466.9,8.4,932]], [[-1479.3,948.6],1.61],
      [[-1476.4,973.8],1.66,[-1485.9,7.9,990]], [[-1472.87,1004.3],1.78],
      [[-1469.25,1035.9],1.69,[-1476.4,6.6,1049]], [assembly,1.31,[-1471.7,8.51,1081]],
    ],
  },
  bundRockSouth: {
    sites:['rockLane','bundSidewalk'],
    stops:[
      [[-1461.68,1075.8],1.62], [[-1457.75,1087.4],1.64,[-1469,6.68,1102.8]],
      [[-1453.74,1108.4],1.64], [[-1449.85,1128.2],1.63,[-1461.15,9,1140.09]],
      [[-1448.15,1140.5],1.66], [[-1445.41,1165.5],1.74,[-1454.6,5.72,1170.8]],
      [[-1444.05,1177],1.61], [[-1444.41,1182.3],1.55],
      [[-1445.5,1184.4],1.61], [[-1445.5,1186.55],1.72],
      [[-1445.5,1197.675],1.75], [[-1444.65,1198.47],1.37],
      [[-1442.3,1198.75],1.49,[-1431.61,3.32,1201.14]],
      [[-1416.8,1198.97],1.67], [[-1396.16,1199.14],1.65,[-1390.35,2.64,1202.36]],
      [beijing,1.47],
    ],
  },
  bundBeijingFront: {
    sites:avenue,
    stops:[
      [[-1351.26,1199.69],1.67], [[-1334.14,1199.96],1.68,[-1322.18,4.13,1201.75]],
      [[-1311.67,1200.49],1.69], [[-1292.7,1201.24],1.57,[-1288.65,3.68,1205.04]],
      [[-1282.67,1201.67],1.55], [[-1278.19,1201.69],1.41],
      [beijingRoad.b,1.58], [beijingRoad.a,1.74], [[-1275.87,1187.16],1.58],
      [[-1274.77,1179.21],1.53,[-1281.8,5.58,1176.98]], [[-1274.36,1164.3],1.65],
      [corner,1.13,[-1281.7,6.1,1145.8]],
    ],
  },
  bundJardineFront: {
    sites:avenue,
    stops:[
      [[-1273.92,1153],1.58,[-1281.7,5.2,1153.9]],
      [[-1274.24,1171],1.65,[-1281.8,5.62,1177.45]], [[-1274.77,1179.21],1.58],
      [[-1275.87,1187.16],1.53], [beijingRoad.a,1.78], [beijingRoad.b,1.78],
      [[-1276.92,1202.95],1.62], [[-1277.61,1215],1.63,[-1286.61,6.7,1223.19]],
      [[-1279.17,1232.95],1.52,[-1287.7,7.94,1232.95]], [[-1281.34,1249.01],1.73],
      [[-1284.58,1267.55],1.56,[-1293.65,6.57,1267.55]],
      [[-1289.78,1294.5],1.59,[-1300.9,6.5,1294.5]], [[-1293.94,1306],1.75],
      [[-1295.19,1325.1],1.57,[-1306.5,8.36,1326.25]], [[-1298.1,1335],1.61],
      [[-1299.39,1339.6],1.63], [dianchi.a,1.73],
      [dianchi.b,1.78], [[-1301.03,1352.37],1.57],
      [[-1300.76,1361.2],1.46,hotel], [westGate,1.18,[-1313.1,6.91,1377.1]],
    ],
  },
  bundNanjingArc: {
    sites:['bundSidewalk','nanjingPromenade','bundStreetware','bundTrees','bundAvenueLights','bundStreetSigns',
      'peaceArcade','peaceAtrium','peaceJazz','sassoonDetails'],
    interiorCorner:[-1411,1347], // West gallery and north wall of the Jazz Bar.
    stops:[
      [[-1303,1372.1],1.38,hotel], [[-1305.83,1382.14],1.65],
      [[-1306.23,1385.75],1.6], [[-1314.07,1387.36],1.69,[-1316.8,5.61,1380.3]],
      [[-1331.7,1390.99],1.63], [[-1357.16,1396.24],1.6,[-1367.7,6.86,1393.8]],
      [[-1375.31,1399.97],1.51], [[-1382.52,1401.46],1.37,[-1385.49,4.01,1397.48]],
      [[-1384.59,1401.89],1.24], [[-1384.31,1405.8],1.29,[-1379.3,2.46,1414.6]],
      [[-1381.91,1411.52],1.43,[-1372.3,3.98,1415]], [[-1355.14,1406.03],1.62,[-1354.14,4.36,1410.93]],
      [[-1350,1404.97],1.63], [[-1329.888,1399.768],1.69], [[-1312.258,1396.136],1.58,[-1308.9,4.69,1406.25]],
      [[-1304.21,1395.54],1.55], [[-1303.2,1407.4],1.48],
      [press,1.24,[-1313.85,6.43,1415.6]],
    ],
  },
  bundNewsFront: {
    sites:[...avenue,'charteredBuilding','charteredHall'],
    interiorCorner:[-1342,1446], // Far end of the Bund 18 tea salon.
    stops:[
      [[-1300.42,1421],1.57,[-1313.85,5.21,1418.6]], [[-1298.63,1433],1.67],
      [[-1297.38,1445.75],1.59,[-1311.8,8.54,1445.75]], [[-1294.97,1465.37],1.64,[-1306.7,6.11,1474.35]],
      [[-1293.13,1480],1.65], [[-1291.99,1493.95],1.55,[-1303.1,5.67,1496.45]],
      [[-1292.37,1504.02],1.67], [jiujiang.a,1.74],
      [jiujiang.b,1.75], [[-1291.76,1514.955],1.59],
      [[-1287.12,1534.4],1.48,[-1299.6,6.29,1534.4]], [[-1284.92,1548.3],1.66],
      [[-1283.1,1568.25],1.54,[-1294.15,5.83,1568.25]], [[-1282.07,1580.31],1.62],
      [[-1280.39,1593.55],1.47,[-1289.5,6.28,1593.55]], [bankJunction,1.24,[-1288,5.2,1602]],
    ],
  },
  bundCustomsFront: {
    sites:avenue,
    stops:[
      [[-1280.48,1607.11],1.55], [hankou.a,1.76],
      [hankou.b,1.73], [[-1279.55,1617.89],1.58],
      [[-1276.85,1624.8],1.62,[-1288.8,13,1643.9]], [[-1274.65,1644],1.43,[-1288.8,7.8,1643.9]],
      [[-1272.19,1667.2],1.68], [[-1269.77,1688],1.57,[-1279.12,9.81,1697.3]],
      [[-1266.22,1715],1.46,[-1277.3,9.28,1716.3]], [[-1262.18,1738.32],1.68],
      [[-1260.19,1754.62],1.57], [fuzhou.a,1.72],
      [fuzhou.b,1.75], [[-1256.32,1766.85],1.59],
      [[-1250.9,1780.3],1.51,[-1259.5,6.83,1780.3]], [wire,1.24,[-1257.88,6.03,1789.2]],
    ],
  },
  bundAsiaFront: {
    sites:avenue,
    stops:[
      [[-1245.02,1792.45],1.54], [laneEight.a,1.71],
      [laneEight.b,1.71], [[-1241.06,1800.34],1.63],
      [[-1232.04,1814],1.54,[-1240.35,6.31,1813.85]], [[-1228.54,1824.51],1.61],
      [yuanfang.a,1.72], [yuanfang.b,1.75],
      [[-1223.32,1834.02],1.66], [[-1210.34,1853.15],1.55,[-1228.35,8.37,1853.15]],
      [[-1201.67,1868],1.65], [[-1194.16,1881],1.53,[-1209.25,7.63,1882.75]],
      [[-1190.75,1890.04],1.61], [guangdong.a,1.72],
      [guangdong.b,1.73], [[-1186.08,1898.11],1.59],
      [[-1173.86,1917],1.51,[-1183.95,7.83,1919.85]], [[-1167.17,1930],1.67],
      [[-1156.66,1953.4],1.54,[-1168.25,6.64,1953.4]], [[-1149.26,1971],1.71],
      [[-1140.32,1992],1.53,[-1155.8,8.21,1991.95]], [asia,1.15,[-1149.6,6.12,2001.4]],
    ],
  },
  bundParkCross: {
    sites:[...avenue,'huangpuPark',...upper],
    stops:[
      [[-1273.92,1153],1.61,[-1281.7,5.2,1153.9]],
      [[-1274.24,1171],1.64,[-1281.8,5.62,1177.45]],
      [[-1274.6,1179.6],1.48], [[-1272.55,1183.04],1.53],
      [beijingNorth.a,1.71], [beijingNorth.b,1.78],
      [[-1248.7,1183.3],1.53], [[-1240,1189.7],1.56,[-1217,7.11,1155.1]],
      [[-1226.6,1193.1],1.56], [[-1215.75,1182.62],1.28],
      [[-1212.756,1183.069],1.04,[-1207.25,2.81,1185.9]],
      [[-1204.353,1187.43],1.11,[-1198.6,4.91,1190.4]],
      [[-1201.55,1188.61],1.33], [deck(1187.5),1.18,bank],
    ],
  },
  bundMemorialSteps: {
    sites:['creekMouth','heroes','huangpuPark','bundPromenade'],
    stops:[
      [[-1204,982.8],1.6], [[-1193.35,987.1],1.64,[-1157.9,21,1016.1]],
      [[-1195.94,999.88],1.67], [[-1198.23,1011.91],1.64,screen],
      [[-1198.81,1019.43],1.58], [[-1197.36,1025.45],1.47,screen],
      [[-1191.58,1033.71],1.52], [[-1186.99,1044.85],1.62,[-1157.9,23,1016.1]],
      [[-1177.82,1052.47],1.71], [[-1172.36,1057.51],1.59],
      [[-1165.24,1067.89],1.22], [[-1164.78,1068.78],1.09,[-1163.7,3.83,1074.81]],
      [[-1163.16,1075.575],1.07,[-1161.91,1.18,1082.91]],
      [[-1161.54,1082.37],1.12], [[-1161.54,1085.2],1.39],
      [deck(1091),1.58], [deck(1106),1.67,bank], [deck(1128),1.76],
      [deck(1142.8),1.74,[-1037.3,10.11,1174.6]], [deck(1163),1.68],
      [deck(1170.7),1.63,bank], [deck(1187.5),1.31,bank],
    ],
  },
  bundWaterfront: {
    sites:upper,
    stops:[
      [deck(1191.9),1.59], [deck(1217),1.77,bank], [deck(1238),1.82],
      [deck(1254.6),1.72,[-1287.7,17,1232.95]], [deck(1277),1.78],
      [deck(1301.7),1.74,[-1306.5,26,1326.25]], [deck(1316.2),1.75],
      [deck(1334),1.67,hotel], [deck(1354.5),1.7,[-1311.7,26,1366.5]],
      [deck(1388.5),1.82], [deck(1408.6),1.75,[-41,131,1596]],
      [deck(1438),1.73], [deck(1452),1.29,clock],
    ],
  },
  bundChenRise: {
    sites:[...avenue,'nanjingPromenade','chenSquare','bundPromenade','esplanadeSeats'],
    stops:[
      [[-1298.47,1412.61],1.48], [nanjingSouth.a,1.75],
      [nanjingSouth.b,1.8], [[-1278.65,1410.56],1.61],
      [[-1264,1409.2],1.64,[-1250.12,4.17,1377.21]],
      [[-1258.5,1408.94],1.55,[-1250.12,4.17,1377.21]], [[-1247,1408.5],1.56], [[-1244.4,1415.17],1.53],
      [wall(1428,4.95),1.59], [wall(1435,4.95),1.21],
      [wall(1436.6,4.95),1.01,[-1243.7,3.36,1444.9]],
      [wall(1440.8,4.95),1.04,[-1243.7,4.9,1448.1]],
      [wall(1445,4.95),1.11], [wall(1450,4.95),1.32],
      [wall(1452,3.48),1.36], [wall(1452,-1.5),1.48],
      [wall(1452,-6.3),1.51,bank], [deck(1452),1.09,bank],
    ],
  },
  bundJiujiangRamp: {
    sites:[...stairs,'chenSquare'],
    stops:[
      [wall(1452,-6.3),1.57,[-1311.8,14,1445.75]], [wall(1452,-1.5),1.51],
      [wall(1452,3.1),1.43], [wall(1454,4.95),1.27],
      [wall(1459.73,4.95),1.05,[-1243.71,2.66,1465.13]],
      [wall(1464.94,4.95),1.06], [wall(1467.24,4.95),1.02,[-1243.33,.74,1474.01]],
      [wall(1472.18,4.95),1.11], [wall(1475.17,4.95),1.36],
      [wall(1490,4.95),1.62,[-1303.1,10.48,1496.45]], [wall(1514,4.72),1.67],
      [wall(1527,2.9),1.53], [wall(1531,2.85),1.54],
      [wall(1552.9,2.85),1.61,[-1294.15,8.74,1568.25]],
      [wall(1587.2,2.85),1.57], [wall(1609.5,2.85),1.63,[-1288.8,53.33,1643.9]],
      [wall(1614.48,2.85),1.41], [wall(1616,1.31),1.31],
      [wall(1616,-1.5),1.39], [wall(1616,-6.3),1.51,bank], [deck(1616),1.14,bank],
    ],
  },
  bundBullTerrace: {
    sites:[...stairs,'bundFinance'],
    stops:[
      [wall(1616,-6.3),1.59,[-1288.8,57.31,1643.9]], [wall(1616,-1.5),1.57], [wall(1616,4.8),1.41],
      [wall(1618.3,5.65),1.29], [wall(1622.5,5.65),1.06,[-1230.3,2.01,1629.71]],
      [wall(1628.9,5.65),1.1], [wall(1632.3,5.65),1.39,[-1288.8,37.5,1643.9]],
      [wall(1659,5.65),1.64], [wall(1668,5.65),1.62],
      [financePoint(5,-66),1.62,[-1277.3,14,1716.3]], [financePoint(4,-45),1.65],
      [financePoint(4,-36),1.41], [financePoint(.3,-36),1.08],
      [financePoint(-3.7,-36),1.13], [financePoint(-6,-36),1.29],
      [financePoint(-14.8,-29),1.53], [financePoint(-14.8,-15),1.64],
      [financePoint(-14.8,-7),1.65], [financePoint(-14.8,11),1.58,bull],
      [financePoint(-8,15),1.41,bull], [financePoint(-6.5,21),1.22,bull],
      [financePoint(-6.5,29),1.26], [financePoint(-8,36),1.43],
      [financePoint(-3.7,36),1.1], [financePoint(.3,36),1.13],
      [financePoint(4,36),1.44], [financePoint(6,55),1.61],
      [wall(1813.7,6.7),1.6], [wall(1819.62,5.65),1.21],
      [wall(1821.6,5.65),1.07], [wall(1828,5.65),1.16], [wall(1834.2,5.44),1.36],
      [wall(1836,3.5),1.41], [wall(1836,-1.5),1.45],
      [wall(1836,-6.3),1.44], [deck(1836),1.12,bank],
    ],
  },
  bundShiliupuPortBoard: {
    sites:['bundShiliupuPort','bundRiversideSouth'], interiorCorner:[-86.5,2848.5],
    stops:[
      [[-142.9121,2901.2685],1.63,[-113.8411,6.11,2876.7965]],
      [[-137.9394,2897.0825],1.63,[-129.9411,5.86,2857.6709]],
      [[-132.9667,2892.8965],1.54,[-128.4202,3.77,2889.0692]],
      [[-129.3711,2889.8697],1.31,[-119.2116,2.47,2881.3174]],
      [[-126.617,2887.5513],1.28,[-119.2116,2.47,2881.3174]],
      [[-123.1744,2884.6533],1.25],
      [[-120.8411,2882.6891],1.14],
      [[-118.6531,2880.8473],1.16],
      [[-116.4728,2879.0119],1.07,[-111.7339,2.87,2879.2997]],
      [[-114.7061,2877.5547],0.87,[-110.2991,3.55,2881.0042]],
      [[-113.7924,2877.2954],0.76,[-109.7762,4.725,2881.6254]],
      [[-113.0619,2877.7222],0.855,[-109.99,4.25,2881.3714]],
      [[-112.3786,2878.5339],0.86,[-109.99,4.25,2881.3714]],
      [[-111.278,2879.8413],0.895,[-108.3452,5.536,2883.3253]],
      [[-109.7517,2881.6544],0.869,[-108.3452,5.536,2883.3253]],
      [[-108.8244,2882.7561],0.785],
      [[-108.5368,2883.416],0.63],
      [[-108.8919,2884.0625],0.58],
      [[-109.4934,2884.2578],0.66],
      [[-110.258,2883.7145],0.785],
      [[-111.5828,2882.1501],1.13],
      [[-113.0768,2880.3752],1.035],
      [[-114.0532,2879.2155],0.858],
      [[-114.317,2878.1644],0.91,[-117.3509,5.34,2872.6271]],
      [[-114.2963,2876.7092],1.05,[-119.5862,5.647,2869.9717]],
      [[-115.2695,2875.0997],1.16,[-119.9295,5.417,2869.564]],
      [[-117.879,2871.9998],1.24,[-119.8367,4.96,2866.8637]],
      [[-120.5065,2868.8785],1.24,[-129.9411,5.86,2857.6709]],
      [[-123.456,2865.3747],1.14,[-129.9411,5.86,2857.6709]],
      [[-125.6392,2862.7813],0.77,[-129.9411,5.86,2857.6709]],
    ],
  },
  bundSignalRamp: {
    sites:[...new Set([...stairs,...avenue,'signalTower'])],
    stops:[
      [wall(1836,-6.3),1.59], [wall(1836,-1.5),1.58],
      [wall(1836,1.9),1.38], [wall(1838.5,2.85),1.4],
      [wall(1845,2.85),1.56], [wall(1851.8,2.85),1.57,[-1228.35,13,1853.15]],
      [wall(1878.9,2.85),1.69], [wall(1910.9,2.85),1.73,[-1183.95,16,1919.85]],
      [wall(1945,2.85),1.67], [wall(1968,2.85),1.56,[-1080.87,22.8,2025.16]],
      [[-1091.33,1973.31],1.64], [[-1090.13,1982.43],1.59,[-1080.87,25.76,2025.16]],
      [[-1091.53,1987.42],1.31,[-1080.87,16.33,2025.16]],
      [[-1097,1989.1],1.47], [[-1102.4,1991.38],1.57],
      [[-1110.46,1994.42],1.62,[-1155.8,12.17,1991.95]],
      [[-1114.46,1995.12],1.63], [yananNorth.b,1.74],
      [yananNorth.a,1.78], [asia,1.13,[-1155.8,8.61,1991.95]],
    ],
  },
};
