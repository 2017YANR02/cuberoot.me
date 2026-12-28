import { bed, bench, drain, lamp, lamps, plate, trees } from './space-shanghai-pudong-century-street-fittings';
import { course, type Street } from './space-shanghai-pudong-century-street-kit';
import { eastRoad } from './space-shanghai-pudong-century-street-ring';

// Opposing carriageways have different widths (15 and 11.5 m).
// The generic two-metre footway crosses the larger one in plan near
// the stock exchange. Use the real kerb line instead of that centre.
export const west=course([[678.9,1498.9],[693.7,1527.2],[727.8,1592.6],[730.5,1597.7],
  [733.4,1603.2],[795.6,1723.3],[799.4,1730.6],[855.5,1839.1]]);
export const east=course([[691.2,1492.5],[705.8,1520.9],[712.1,1532.8],[742.9,1590.9],
  [753.5,1610.8],[763.7,1629.9],[770.7,1643],[809.8,1715.6],[872.8,1832.6]]);

function developmentBank(k: Street) {
  const {pave,frontage,guide}=k;
  // North plaza. The return follows the built forecourt at 500 Pudong
  // South Road, keeping both the curved stair and the ramp unobstructed.
  pave([
    ...frontage(eastRoad,111.54,204.45,5.84,1,[200.039]),
    [671.854,1511.912],[673.422,1511.84],[675.293,1512.432],[676.989,1513.464],
    ...frontage(west,15.74,115.39,7.56,1,[31.936,111.463]),
    west.pos(115.25,12.638),[717.056,1603.55],[701.878,1570.671],
    [681.703,1557.345],[668.284,1553.339],[652.38,1554.89],[629.357,1562.029],
    [616.34,1576.572],[610.344,1575.491],[602.423,1579.57],
  ]);
  const path=course([[601.727,1575.943],[626.2,1558],[662.6,1531.3],[673.8,1527.4],[684.825,1530.487]]);
  const doors=course([[626.2,1558],[655,1552.5],[668.6,1551.7],[682.5,1555.9],[706.9,1570.3]]);
  guide(path,1.044,path.total-2.311,-.861);
  guide(doors,1.873,doors.total-4.326,-.465);
  k.warning(doors.pos(doors.total-4.11,-.465),doors.yaw(doors.total)+Math.PI/2,.499);
  guide(west,35.013,108.421,9.716);
  k.warning(path.pos(.683,-.861),path.yaw(.683)+Math.PI/2,2.165);
  trees(k,eastRoad,[115.49,125.194,134.805,144.57,154.239,163.88,173.577,183.178,192.821],7.542,1.052);
  lamps(k,eastRoad,[120.392,149.423,178.466,202.955],6.801,-1);
  for (const u of [128.67,158.773,183.919]) drain(k,eastRoad,u,6.279);
  for (const u of [120.527,140.274,159.376,178.108,191.337]) {
    bed(k,eastRoad.pos(u,10.204),eastRoad.yaw(u),u===191.337?5.41:11.662,2.361,u>170?1:0);
  }
  trees(k,west,[21.591,42.443,52.023,61.69,71.351,89.897,99.538],11.372,.857,6);
  lamps(k,west,[25.27,56.791,84.392,105.937],8.465,-1);
  plate(k,west.pos(37.053,8.643),west.yaw(37.053),'pudong');
  plate(k,eastRoad.pos(186.923,7.094),eastRoad.yaw(186.923),'east');
  for(const u of [16.713,39.72,66.562,91.47]) drain(k,west,u,8.023);

  // Two distinct paths meet at the CDB corner. The planting stays in
  // the wedge between them, away from the narrow step-free connection.
  const court=course([[642.066,1550.26],[665.005,1542.397],[679.055,1542.992],[692.469,1552.59]]);
  trees(k,court,[1.984,10.14,18.327,26.623,35.379,43.563,51.134],-.681,.87,6);
  for(const u of [8.942,19.052,30.569,44.919]) bed(k,court.pos(u,1.656),court.yaw(u),8.141,2.198,u===30.569?2:0);
  for(const u of [17.417,30.614,45.74]) bench(k,court.pos(u,3.354),court.yaw(u));
  for(const u of [13.013,32.318,58.913]) bench(k,eastRoad.pos(126.251+u,12.368),eastRoad.yaw(126.251+u));
}

function exchange(k: Street) {
  const {pave,kerb,guide,frontage}=k;
  // Way 166602817, at the east face of the actual SSE front terrace.
  // The paved gap narrows to zero at the south-east end. Take the
  // broad existing terrace around it instead of planting on the road.
  pave([ ...west.slice(120.021,239.06,7.56),
    [779.872,1711.239],[729.234,1619.511],[726.092,1621.074],west.pos(120.133,12.368)]);
  kerb(west,121.113,232.456,7.566,1);
  guide(west,121.88,183.092,8.617);
  lamp(k,west.pos(129.473,7.975),west.yaw(129.473),-1);
  lamp(k,west.pos(165.819,8.128),west.yaw(165.819),-1);
  for(const u of [136.668,172.286,203.473]) drain(k,west,u,7.927);
  pave([...frontage(west,249.986,258.961,7.56,1,[252.932]),
    west.pos(258.945,14.635),[780.693,1725.32],[785.865,1722.404]]);
  pave([...frontage(west,263.52,378.873,7.56,1), [847.384,1840],[842.047,1840],
    ...west.slice(263.651,376.644,13.387).reverse()]);
  guide(west,265.368,377.129,11.011);
  k.warning(west.pos(264.795,11.011),west.yaw(264.795)+Math.PI/2);
  trees(k,west,[269.226,278.83,288.427,298.033,307.637,317.246,326.853,336.448,346.057,355.664,365.257,372.849],9.137,.93,6);
  lamps(k,west,[274.094,302.717,331.574,360.443],8.345,-1);
  for(const u of [283.904,322.014,351.127,370.446]) bed(k,west.pos(u,9.077),west.yaw(u),5.216,1.919,1);
}

function hospitalSide(k: Street) {
  // Leave the two small driveways leading to the residential courts open.
  const {frontage,pave,guide}=k;
  pave([[706.718,1510],...frontage(east,23.319,131.487,-5.8,-1,[31.933,111.157]),
    ...east.slice(26.534,131.52,-11.688).reverse(),[713.301,1510]]);
  pave([...frontage(east,136.463,153.154,-5.8,-1),...east.slice(136.548,153.119,-11.688).reverse()]);
  pave([...frontage(east,157.81,325.772,-5.8,-1,[252.669]),
    [850,1777.579],[850,1768.438],...east.slice(157.871,314.719,-11.688).reverse()]);
  for(const [a,b] of [[26.87,130.056],[136.962,152.006],[159.614,316.021]]) {
    guide(east,a,b,-9.828);
    for(const u of [a-.304,b+.304]) k.warning(east.pos(u,-9.828),east.yaw(u)+Math.PI/2,1.755);
  }
  trees(k,east,[39.48,48.826,58.172,67.518,76.864,86.21,95.556,104.902,118.659,128.004,140.205,149.514],-7.681,1.01,6);
  trees(k,east,[162.811,172.528,182.244,191.962,201.679,211.39,221.116,230.832,240.549,
    261.498,271.211,280.933,290.653,300.374,310.094],-7.526,.993);
  lamps(k,east,[26.015,53.496,81.462,107.523,123.315,144.861,167.669,196.831,225.97,258.829,285.822,314.927],-6.618,1);
  plate(k,east.pos(247.893,-7.738),east.yaw(247.893),'pudong');
  for(const u of [44.159,62.842,90.88,166.974,186.989,216.138,235.574,266.136,295.276]) {
    bed(k,east.pos(u,-7.875),east.yaw(u)+Math.PI,5.979,1.825,u<116?0:1);
  }
  for(const u of [37.981,54.712,84.381,106.338,138.823,162.957,191.37,218.039,244.981,276.173,303.612]) {
    drain(k,east,u,-6.189);
  }
}

export function pudongRoad(k: Street) {
  developmentBank(k);
  exchange(k);
  hospitalSide(k);
}
