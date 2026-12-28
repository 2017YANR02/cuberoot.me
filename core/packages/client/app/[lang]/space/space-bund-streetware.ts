import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import text from './space-shanghai-inscriptions.json';
import { makePlanterKit } from './space-bund-streetware-planter';
import { makeStreetFittings } from './space-bund-streetware-fittings';

const anchor: Point = [-1260,1560];

// Position from the west face of the carriageway. The paved surface is
// at -0.44 m; block() places the site's local origin at -0.65 m.
function pavement(x: number, z: number, angle: number): Face {
  const face = localFace(x-anchor[0],z-anchor[1],angle);
  return (u,h,d) => face(u,h+.21,d);
}

// Surveyed kerb segments from Zhongshan East 1st Road. The street side
// of a fitting is +out, its north end is +u. Offsets are perpendicular
// distances, so a taper in the road cannot move a pot into the blind path.
function kerb([x0,z0]: Point, [x1,z1]: Point) {
  const slope = (x1-x0)/(z1-z0), angle = -Math.PI/2 - Math.atan(slope);
  return (z: number, inset = .98) =>
    pavement(x0+slope*(z-z0)-inset*Math.hypot(1,slope),z,angle);
}

export function bundStreetware(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,finish,group} = block('Bund west footway',anchor,lots,material);
  const kit = makePlanterKit(g,finish,font);
  const { bronze, barrel, bin, postBox, hydrant, oldHydrant, cabinet, cone, vent } = makeStreetFittings(g,finish,font,kit);
  function join(a: Face, b: Face, round = false) {
    const [x,y,z] = a(0,0), [x1,,z1] = b(0,0);
    const mid = localFace((x+x1)/2,(z+z1)/2,Math.atan2(z1-z,x1-x));
    kit.chain((u,h,d) => mid(u,h+y,d),Math.hypot(x1-x,z1-z),round ? .621 : .65,round ? .643 : .602);
  }

  // Beijing Road, Dianchi Road and Jiujiang Road. Keep the intersection
  // ramps open. The seasonal containers at Nanjing Road are not permanent.
  const dianchi = kerb([-1287.14545,1302.78092],[-1293.76949,1344.13097]);
  const jiujiang = kerb([-1291.27449,1459.82185],[-1286.97932,1494.68263]);
  const jiujiangSouth = kerb([-1284.37828,1520.49020],[-1279.67531,1559.71500]);
  // Tangent to the rounded corner beyond the south end of the zebra.
  bin(pavement(-1271.3093,1187.2018,-1.3404));
  bin(dianchi(1335.17,.74));
  bin(jiujiang(1487.63,.76));
  bronze(jiujiangSouth(1525.85,1.27),41);

  // Four tubs precede the north end of the police barriers outside No 17.
  const news = kerb([-1293.78127,1438.86518],[-1291.27449,1459.82185]);
  for (const [i,z] of [1456.2,1457.98,1459.75,1462].entries())
    barrel(z<1459.82 ? news(z,.69) : jiujiang(z,.69),44+i);

  // Nos 23 and 24. The two short runs in front of the banks have different
  // pitches. One basket turns back towards the gates south of No 24.
  const bank = kerb([-1281.44197,1274.16347],[-1287.14545,1302.78092]);
  for (const [i,z] of [1317.94,1321.45,1325.55,1330.59].entries()) bronze(dianchi(z),21+i);
  for (const [i,z] of [1308.1,1304.6,1301.5,1298.52,1294.58].entries())
    bronze(z>1302.781 ? dianchi(z) : bank(z),31+i);
  bronze(dianchi(1305.88,4.12),36);
  join(dianchi(1304.6),bank(1301.5),true);
  bin(bank(1292.62,.64));
  hydrant(bank(1290.24,.56));

  // Fuzhou Road, by No 9. The letterbox and bin sit north of the signal
  // mast at z=1771. The ventilation shaft is behind the tactile strip.
  const north = kerb([-1251.83860,1759.36212],[-1243.92671,1780.86623]);
  const south = kerb([-1243.92671,1780.86623],[-1237.42935,1794.36856]);
  postBox(north(1770.35,.72));
  bin(north(1769.21,.74));
  oldHydrant(north(1776.41,.51));
  hydrant(north(1777.16,.87));
  vent(south(1782.61,4.15));
  kit.white(south(1781.71),51,text.bundPlanterFriendship);
  kit.white(south(1784.6),52,text.bundPlanterFriendship);
  kit.white(south(1787.18),53,text.bundPlanterIntegrity);
  // The projector mast at 1786 interrupts the run before the third pot.
  join(south(1781.71),south(1784.6));
  // Lane 8 turns inland beside the two gate piers of the Merchants building.
  cone(pavement(-1253.59,1796.62,-.31));
  cone(pavement(-1257.03,1797.72,-.31));

  // No 7, Great Northern Telegraph. The drooping chain stops short of
  // the central portico and of the lamppost near the southern corner.
  const telegraph = kerb([-1237.42935,1794.36856],[-1220.46821,1826.88578]);
  kit.white(telegraph(1820.11),61,text.bundPlanterFreedom);
  kit.white(telegraph(1816.30),62,text.bundPlanterEquality);
  kit.white(telegraph(1812.99),63,text.bundPlanterJustice);
  kit.white(telegraph(1807.29),64,text.bundPlanterHarmony);
  kit.white(telegraph(1804.57),65,text.bundPlanterCivility);
  join(telegraph(1816.30),telegraph(1812.99));
  join(telegraph(1807.29),telegraph(1804.57));
  hydrant(telegraph(1818.65,.53));
  oldHydrant(telegraph(1803.4,.54));
  oldHydrant(telegraph(1802.2,.56));
  cabinet(telegraph(1801.43,.87));

  // No 6, from the south end northwards in the May 2025 street view.
  const merchants = kerb([-1220.46821,1826.88578],[-1187.41280,1884.08164]);
  kit.white(merchants(1851.68),71,text.bundPlanterFreedom);
  kit.white(merchants(1849.03),72,text.bundPlanterHarmony);
  kit.white(merchants(1846.57),73,text.bundPlanterCivility);
  kit.white(merchants(1843.51),74,text.bundPlanterDemocracy);
  kit.white(merchants(1840.71),75,text.bundPlanterProsperity);
  kit.white(merchants(1837.93),76,text.bundPlanterFriendship);
  join(merchants(1843.51),merchants(1840.71));
  join(merchants(1840.71),merchants(1837.93));

  // The shorter white run at No 5 leaves the Guangdong crossing clear.
  kit.white(merchants(1876.53),81);
  kit.white(merchants(1873.47),82);
  kit.white(merchants(1870.33),83);
  return group();
}
