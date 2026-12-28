import type { Point } from './space-shanghai-block';
import { bed, bench, drain, lamp, lamps, plant, plate, stop, trees } from './space-shanghai-pudong-century-street-fittings';
import { course, type Street } from './space-shanghai-pudong-century-street-kit';

// Road centres 40784445, 1192417709 and 666886087, north-up. Furniture
// is set out from their carriageway edges, independent of vertex density.
export const ring=course([[503.2,1630.8],[508.9,1645.6],[512.5,1657],[514.2,1662.6],[519.9,1688.2],
  [528.1,1729.1],[532.6,1753.8],[533.5,1759.7]]);
export const eastRoad=course([[503.2,1630.8],[522.1,1617.5],[568.8,1582.1],[590.3,1564.8],
  [653.6,1515.7],[662,1509.2],[678.9,1498.9]]);
export const merchants=course([[495.2,1611.9],[512.6,1602.5],[516.4,1599.9],[526.2,1593.2],
  [559.8,1570.6],[591.7,1546.1],[654.3,1497.5]]);

const westEntry=course([[530.5,1630.9],[527.5,1639.3],[527.7,1653.6],[541.1,1726.1],[545.7,1750.9]]);
export const ringSeam=[ring.pos(132.65,-5.85),westEntry.pos(westEntry.total,-1.64)];

function insurance(k: Street) {
  const {pave,frontage,guide,warning}=k;
  // Follow 165592611 across the west entrance. The forecourt projects
  // furthest at the two ends of its sign wall, not at the tower outline.
  const side=westEntry;
  const foot=course([[530.5,1630.9],[534.1,1625.2],[598.8,1578.1]]);
  pave([
    ...frontage(ring,9.47,132.65,-5.85,-1,[27.815,126.714]).reverse(),
    [511.81,1635.45],[512.01,1633.61],[512.944,1631.87],[514.44,1630.32],
    ...frontage(eastRoad,12.34,106.521,5.84,1,[23.111]),
    ...foot.slice(0,foot.total-2.28,2.65).reverse(), ...side.slice(0,side.total,-1.64),
  ]);
  guide(side,1.316,120.924,.906);
  guide(foot,1.215,83.07,.66);
  warning(side.pos(1.11,.906),side.yaw(1.11)+Math.PI/2,1.34);
  warning(foot.pos(83.54,.66),foot.yaw(83.54)+Math.PI/2,1.863);
  // No grates, posts or hanging signs on either of the entrance axes.
  trees(k,ring,[15.94,36.5,45.3,54.62,63.94,73.31,82.66,92.03,101.45,110.83,119.89],-7.532,1.015);
  lamps(k,ring,[21.233,50.043,78.08,106.181,131.51],-6.734,1);
  plate(k,ring.pos(33.848,-6.98),ring.yaw(33.848),'ring');
  for(const s of [12,40.89,69.52,97.115,122.444]) drain(k,ring,s,-6.244);
  for (const u of [59.18,87.21,115.42]) bed(k,ring.pos(u,-8.089),ring.yaw(u),5.1,1.84,u===87.21?0:1);
  for (const u of [59.18,87.21]) bench(k,ring.pos(u,-9.59),ring.yaw(u)+Math.PI);
  // Eastern side of the Ring / East Road junction. Keep the outside
  // of the crossing clear for the existing pair of signal heads.
  trees(k,eastRoad,[15.99,32.75,41.87,50.84,60.21,81.01,90.41,99.78],7.45,.985);
  lamps(k,eastRoad,[28.34,55.677,86.28],6.743,-1);
  plate(k,eastRoad.pos(19.45,8.17),eastRoad.yaw(19.45),'east');
  for(const s of [30.52,46.4,78.32,94.63,103.97]) drain(k,eastRoad,s,6.27);
  for(const s of [37.36,55.62,95.11]) bed(k,eastRoad.pos(s,9.42),eastRoad.yaw(s),6.2,1.53,s===55.62?2:1);
  stop(k,eastRoad.pos(70.5,8.935),eastRoad.yaw(70.5));

  // Garden side path 957643176. The bank's front doors and the Standard
  // Chartered service entrance both stay outside this planted edge.
  const link=course([[541.1,1726.1],[552.4,1724],[563.6,1719.2],[608.2,1684.7]]);
  pave(link.band(1.519,link.total-2.076,-3.881,1.48),.133);
  guide(link,2.318,link.total-3.2,0,.133);
  trees(k,link,[8.51,17.6,27.75,37.47,47.08,56.78,66.35],-2.55,.849,6,.133);
  for(const s of [13.101,42.36,70.83]) lamp(k,link.pos(s,-2.84),link.yaw(s),1,.133);
  for(const s of [32.436,51.67]) bed(k,link.pos(s,-2.45),link.yaw(s),5.99,1.736,0,.133);
}

function northBank(k: Street) {
  const {pave,guide,frontage,warning}=k;
  const jin=course([[553.1,1469.6],[578.2,1519.2],[582.2,1527.1],[587.5,1537.5],[591.7,1546.1]]);
  const walk161=course([[500.6,1583.6],[506.8,1587],[514,1587.5],[520.1,1586.3],[526,1583.9],
    [541.4,1573.9],[554.3,1563.9],[573.5,1548.9],[587.5,1537.5],[617.2,1513.3],[646.8,1485.8]]);
  // The north-west return meets the existing dongcheng flags at 965030368.
  // Keep its whole surface and the separate recessed taxi lane at no. 161.
  pave([[499.93,1585.83],[498.76,1583.21],[496.845,1583.951],[497.396,1591.66],[498.465,1594.95],
    [500.417,1596.81],[503.41,1598.01],[506.15,1598.04],
    ...frontage(merchants,17.241,113.584,-5.86,-1,[20.52]),
    [584.3,1538.11],jin.pos(73.121,3.1),jin.pos(67.592,3.1),jin.pos(68.527,6.1),
    ...walk161.slice(1.383,100.055,-4.37).reverse(),[502.48,1584.77]]);
  guide(walk161,3.244,98.739,-.912);
  warning(walk161.pos(2.888,-.912),walk161.yaw(2.888)+Math.PI/2,1.391);
  warning(walk161.pos(99.261,-1.207),walk161.yaw(100.25)+Math.PI/2,2.37);
  // 965047359 crosses the service drive to the second bank entrance.
  const spur=course([[541.4,1573.9],[534.4,1561.8]]);
  pave(spur.band(4.111,11.991,-1.96,1.963),.134);
  guide(spur,4.68,11.03,0,.134);
  warning(spur.pos(11.241),spur.yaw(11.241)+Math.PI/2,2.723,.134);
  trees(k,walk161,[9.17,18.7,28.17,37.73,52.315,61.61,71.21,80.76,90.19],-3.07,.907);
  lamps(k,merchants,[31.744,67.551,97.684],-6.538,1);
  plate(k,merchants.pos(109.741,-7.005),merchants.yaw(109.741),'east');
  for(const u of [27.91,47.12,76.88,104.16]) drain(k,merchants,u,-6.319);
  for(const u of [66.224,85.375]) bed(k,walk161.pos(u,-3.026),walk161.yaw(u)+Math.PI,5.681,1.826,1);
  // Eastern corner facing along Jinzhou Street, clipped on the same north
  // section as its continuation. The west return is split by the garage.
  pave([[570.1485,1510],[566.7078,1510],jin.pos(64.168,6.1),jin.pos(63.223,3.03)]);
  pave([[576.9402,1510],[580.3809,1510],jin.pos(52.618,-6.1),jin.pos(52.945,-3.03)]);
  pave([jin.pos(58.022,-3.03),jin.pos(57.966,-6.1),jin.pos(67.665,-6.16),jin.pos(67.592,-3.11)]);
  // A horizontal section at Z=1510 intersects each offset at a different
  // station. Continue the northern strip 891 mm in from the building edge.
  k.kerb(jin,43.748,63.21,3.03,1);
  k.kerb(jin,67.716,73.068,3.103,1);
  k.kerb(jin,46.917,52.595,-3.03,-1);
  k.kerb(jin,58.036,67.433,-3.03,-1);
  guide(jin,42.726,62.718,5.209);
  guide(jin,48,52.595,-5.209);
  guide(jin,58.036,67.433,-5.209);
  lamp(k,jin.pos(52.14,3.765),jin.yaw(52.14),-1);
  plate(k,jin.pos(59.056,-3.757),jin.yaw(59.056),'jinzhou');
  const back=course([[579.99,1533.231],[582.913,1538.882]]);
  guide(back,.337,5.806,0);
  warning(back.pos(.13),back.yaw(.13)+Math.PI/2,1.876);
  warning(jin.pos(62.945,4.851),jin.yaw(62.945)+Math.PI/2,1.948);
  pave([jin.pos(67.592,-3.11),jin.pos(67.665,-6.16),[594.027,1527.118],[615.981,1510],[628.621,1510],
    ...frontage(merchants,121.863,167.732,-5.86,-1).reverse(),[591.512,1537.60]]);
  guide(walk161,109.31,143.65,-.912);
  warning(walk161.pos(108.512,-.912),walk161.yaw(108.512)+Math.PI/2);
  trees(k,walk161,[115.197,124.759,134.339],-2.356,.84,6);
  lamps(k,merchants,[132.463,158.472],-6.771,1);
  bed(k,merchants.pos(142.392,-7.679),merchants.yaw(142.392)+Math.PI,12.018,2.491,1);
}

function ringVerge(k: Street) {
  // The garden itself, including its inner walk, is already in willow.
  // Only occupy the verge between it and the ring carriageway.
  const west=course([[480.6,1641.7],[484.9,1652.8],[488.3,1662.6],[490.3,1668.4],[497.3,1690.2],
    [505.5,1723],[507.6,1733.2],[510.8,1753.6],[511.6,1759],[515.9,1787.2],[517.5,1797.7]]);
  const newEdge:Point[]=[[483.41,1666.984],[491.89,1702.33],[496.383,1729.242],
    [500.5,1753.426],[501.493,1759.08],[502.773,1760.6],[502.998,1761.92],[502.847,1762.73]];
  k.pave([...k.frontage(west,40.11,125.708,5.87,1,[121.64]),...newEdge.reverse().slice(0,-1)]);
  trees(k,west,[57.76,66.69,76.117,85.25,94.131,102.739,110.351],7.011,.926,6);
  lamps(k,west,[62.331,89.64,115.16],6.601,-1);
  // Low median with staggered trees and two gaps, aligned with 1300193613
  // and 1300193611. The crown stays clear of the split traffic lanes.
  const median=course([[500.97,1665.39],[508.59,1689.14],[516.689,1725.866],[521.559,1754.103]]);
  k.slab(median.band(0,median.total,-2.61,2.61),-.366,.108,k.m.granite);
  k.slab(median.band(.246,median.total-.246,-2.37,2.37),.107,.192,k.m.privet);
  for(const u of [7.04,23.23,39.541,55.817,72.18,85.441]) {
    bed(k,median.pos(u),median.yaw(u),u>80?6.88:10.85,4.117,u>80?1:0,.192);
  }
  for(const u of [15.157,31.403,47.806,64.113,80.335]) {
    lamp(k,median.pos(u),median.yaw(u),1,.192,true);
  }
  for (const u of [7.04,23.23,39.541,55.817,72.18,85.441]) {
    plant(k,median.pos(u),median.yaw(u),.896,6,.422);
  }
}

export function ringRoads(k: Street) {
  insurance(k);
  northBank(k);
  ringVerge(k);
}
