import { bed, bench, drain, lamps, plate, trees } from './space-shanghai-pudong-century-street-fittings';
import { course, type Route, type Street } from './space-shanghai-pudong-century-street-kit';
import { ring, ringSeam } from './space-shanghai-pudong-century-street-ring';

// Service loop 957643171 encloses the existing garden way 965047350.
// Extend both ends by one survey point for the shared miter at its seam.
const loop=course([[681.6,1692.3],[660.7,1646.7],[657,1642.1],[651.8,1639.1],[646.1,1638.8],[640.9,1640],
  [607.9,1660.7],[604.4,1665.8],[603,1672.1],[604.9,1678.4],[608.2,1684.7],[630.8,1719.3],
  [634.3,1723.5],[638.7,1725.8],[644.2,1726.8],[649.6,1725.5],[677.7,1711.1],[682.2,1707.6],
  [683.5,1701.5],[683.4,1696.9],[681.6,1692.3],[660.7,1646.7],[657,1642.1]]);
const eastGate=course([[677.7,1711.1],[743.1,1760.9],[792.7,1734.1]]);
const northGate=course([[726,1606.8],[660.7,1646.7]]);
const stockLane=course([[640.9,1640],[598.8,1578.1],[590.3,1564.8]]);
const spdb=course([[743.1,1760.9],[728.8,1806],[721.1,1828.5]]);
export const avenue=course([[564.4,1775.9],[721.1,1828.5],[871.2,1880.8]]);
const service=course([[533.5,1759.7],[536.1,1767],[539.7,1773.2],[544.5,1778.4],[550.7,1782],
  [558.8,1786.8],[566.8,1790.5],[770.4,1861]]);

function innerWalks(k: Street) {
  const {pave,kerb,guide}=k;
  const start=loop.chain[1], end=loop.chain[loop.chain.length-2];
  // One continuous deck around the existing green parcel, outside of its
  // nearest edge. The deck ends share a cross-section, not a filled cap.
  k.run(loop,start,end,-5.547,-2.071,.137,k.m.flags);
  k.rim(loop.slice(start,end,-5.547),-.371,.137,k.m.granite);
  k.rim(loop.slice(start,end,-2.071).reverse(),-.371,.137,k.m.granite);
  for(const [a,b] of [[1,19.4],[26.63,63.532],[72.898,84.645],[92.121,138.547],
    [141.52,183.992],[193.467,250.626]]) kerb(loop,start+a,start+b,-2.072,-1,.137);
  guide(loop,start+.871,end-.833,-4.551,.137);
  for(const s of [22.924,68.238,88.213,189.584]) {
    k.warning(loop.pos(start+s,-2.715),loop.yaw(start+s),1.846,.137);
  }
  for(const s of [34.646,53.3,79.289,104.657,128.339,153.827,178.899,208.553,236.197]) {
    lamps(k,loop,[start+s],-2.756,1,.137);
  }
  // The outside edge has gateways, drop-offs and entrance terraces. In
  // particular leave the 622 / 1710 to 630 / 1721 taxi mouth unplanted.
  pave(loop.band(start+26.388,start+91.707,2.117,5.373),.132);
  kerb(loop,start+27.161,start+64.402,2.122,1,.132);
  kerb(loop,start+72.09,start+84.381,2.122,1,.132);
  trees(k,loop,[31.417,40.658,49.876,59.181,78.667].map(x=>start+x),3.213,.813,6,.132);
  const insurerSide=course([[603.054,1666.961],[595.27,1666.729]]);
  pave(insurerSide.band(4.343,7.675,-2.424,2.123),.136);
  pave(loop.band(start+92.006,start+132.775,2.123,4.577),.129);
  kerb(loop,start+92.58,start+113.496,2.169,1,.129);
  pave(loop.band(start+185.431,start+194.415,2.123,5.414),.133);
  const sseEntry=course([[683.25,1703.314],[689.479,1702.413]]);
  pave(sseEntry.band(4.286,6.488,-1.675,1.699),.136);
  for (const d of [-1,1]) {
    const lane=(r: Route, a: number,b: number,w: number,y: number) => {
      pave(r.band(a,b,d*2.072,d*w),y);
      kerb(r,a+.031,b-.053,d*2.08,d,y);
    };
    lane(stockLane,2.253,72.442,6.412,.134);
    lane(northGate,1.792,72.547,5.125,.132);
    lane(eastGate,3.845,d>0?77.531:136.055,d>0?6.041:4.606,.135);
  }
  trees(k,stockLane,[9.715,19.144,28.573,38.019,47.425,56.871,66.291],3.396,.898,6,.134);
  trees(k,stockLane,[13.745,23.158,32.586,42.013,51.461,60.895],-3.509,.829,0,.134);
  lamps(k,stockLane,[6.431,35.903,65.224],-2.721,1,.134);
  guide(stockLane,4.146,70.338,5.207,.134);
  for(const u of [17.787,27.206,36.645,46.073,55.527,64.917]) {
    bed(k,stockLane.pos(u,-4.785),stockLane.yaw(u),5.071,1.337,0,.134);
  }
  trees(k,northGate,[8.813,18.242,27.671,37.101,46.549,55.978,65.396],3.229,.917,6,.132);
  lamps(k,northGate,[12.851,42.197,69.444],-2.846,1,.132);
  trees(k,eastGate,[11.99,21.403,30.831,40.259,49.704,59.14,68.56],3.308,.886,0,.135);
  guide(eastGate,6.645,77.205,4.996,.135);
  lamps(k,eastGate,[6.614,36.132,64.113,91.544,120.01],-2.741,1,.135);
  pave(eastGate.band(85.321,135.772,2.083,6.107),.133);
  kerb(eastGate,85.579,135.5,2.09,1,.133);
  trees(k,eastGate,[89.691,99.12,108.569,118.025,127.448],3.447,.936,6,.133);
  // Service path 957643174 becomes the mapped pedestrian spur 965047348
  // just before it reaches the north edge of Century Avenue.
  pave([...spdb.slice(2.428,49.772,2.134),spdb.pos(50.296,-1.275),spdb.pos(69.998,-1.269),
    spdb.pos(70.195,3.579),spdb.pos(47.248,6.119),spdb.pos(2.315,6.131)],.13);
  kerb(spdb,2.461,46.632,2.145,1,.13);
  guide(spdb,4.306,46.836,4.937,.13);
  guide(spdb,50.744,68.826,.211,.13);
  trees(k,spdb,[7.809,17.328,26.864,36.39,44.501],3.36,.815,8,.13);
  lamps(k,spdb,[12.274,40.798],2.691,-1,.13);
}

function centuryAvenue(k: Street) {
  const {pave,frontage,guide}=k;
  // North side of Century Avenue. The angled return is 1300193612.
  // Leave the entire Standard Chartered forecourt on its building side.
  const returnWalk=course([[545.7,1750.9],[564.4,1775.9]]);
  pave([...ringSeam,returnWalk.pos(4.322,-1.119),returnWalk.pos(30.927,-1.119),
    avenue.pos(36,-1.311),avenue.pos(85,-1.301),avenue.pos(165.31,-1.267),[757.886,1840],[719.941,1840],
    ...frontage(service,13.368,207.184,-3.093,-1,[47.394]).reverse(),[540.291,1764.723]]);
  guide(returnWalk,1.607,30.233,.628);
  guide(avenue,1.549,196.746,.638);
  k.warning(avenue.pos(.65,.638),avenue.yaw(.65)+Math.PI/2,1.279);
  // The existing garden strips 965047347 and 965047346 remain intact.
  // Offset the two staggered rows away from the information tower's
  // entry at 645.504 / 1802.204 and the narrow connection to SPDB.
  trees(k,avenue,[9.532,18.691,27.853,37.007,46.167,55.313,64.489,73.636,95.294,104.45,
    113.616,122.771,131.922,141.079,150.246,159.404,173.717,181.837],2.996,.926,8);
  trees(k,avenue,[14.117,23.272,32.429,41.586,50.752,59.919,69.073,78.242,90.719,
    99.875,109.032,118.185,127.349,136.517,145.666,154.821,163.473],8.234,.996,6);
  lamps(k,avenue,[12.762,38.855,66.492,94.128,121.791,149.429],9.367,1);
  plate(k,avenue.pos(2.417,7.574),avenue.yaw(6.708),'century');
  plate(k,returnWalk.pos(3.392,3.991),ring.yaw(ring.total),'ring');
  for(const s of [18.823,46.112,73.716,95.371,122.944,150.33]) {
    bed(k,avenue.pos(s,8.098),avenue.yaw(s)+Math.PI,6.348,2.036,s===73.716?2:1);
  }
  for(const s of [32.327,59.863,109.037,136.453]) bench(k,avenue.pos(s,3.398),avenue.yaw(s));
  for(const s of [16.383,40.794,75.105,104.137,133.768,162.236]) drain(k,service,s,-3.51);
  trees(k,returnWalk,[10.009,19.584,28.759],4.536,.889,6);
  lamps(k,returnWalk,[15.113],6.334,1);
}

export function serviceCourts(k: Street) {
  innerWalks(k);
  centuryAvenue(k);
}
