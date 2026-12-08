import { CubicInterpolant, MathUtils } from 'three';

// MANO author-space radians: MCP/PIP/DIP flexion, splay, twist, then palm arch.
// Index time is the whole turn, including its tuck. Middle time starts at handoff.
function jointCurve(rows: number[][], park = false) {
  const end = rows[rows.length - 1][0];
  if (park) {
    // Mirror the penultimate sample so the last real key has zero tangent.
    const previous = rows[rows.length - 2], last = rows[rows.length - 1];
    rows.push([2 * last[0] - previous[0], ...previous.slice(1)]);
  }
  const curve = new CubicInterpolant(Float64Array.from(rows, row => row[0]),
    Float64Array.from(rows.flatMap(row => row.slice(1))), 8);
  return (degrees: number): number[] => Array.from(curve.evaluate(Math.min(degrees, end)));
}

// After the 90° handoff the DIP folds first, with only a small additional PIP bend.
const upperIndexCurve = jointCurve([
  [0, 0.7377011, 0.5779006, 0.0300006, -0.1229996, 0, 0.0000004, 0.0000005, 0],
  [5, 0.7467784, 0.5867409, 0.0340722, -0.1186434, -0.0041625, 0.0048726, 0.0015711, -0.0019192],
  [10, 0.7568026, 0.5972095, 0.0341744, -0.1154201, -0.0079609, 0.0078989, 0.0045074, -0.003233],
  [15, 0.769073, 0.6125581, 0.0332108, -0.1139087, -0.0122706, 0.0057272, 0.0079335, -0.0042757],
  [20, 0.7873695, 0.6343523, 0.031612, -0.1144035, -0.0180859, -0.0026966, 0.0138676, -0.0057493],
  [25, 0.8140773, 0.6632694, 0.0305825, -0.1184542, -0.0260718, -0.0180237, 0.0235537, -0.0077603],
  [30, 0.8463196, 0.6953738, 0.0303839, -0.1280236, -0.0366275, -0.0383659, 0.0368693, -0.0102589],
  [35, 0.889806, 0.7344131, 0.0326052, -0.1431782, -0.0509413, -0.0643665, 0.0567894, -0.0136653],
  [40, 0.9398787, 0.7673271, 0.0349102, -0.1636272, -0.0690076, -0.0889688, 0.0821148, -0.017745],
  [45, 0.9971566, 0.7869157, 0.0356338, -0.1856039, -0.0906319, -0.1106975, 0.1128232, -0.0230526],
  [50, 1.059587, 0.7852124, 0.0341711, -0.2038359, -0.1124555, -0.1264126, 0.1471074, -0.0286043],
  [55, 1.1135635, 0.7612711, 0.0303143, -0.210416, -0.1298444, -0.1331526, 0.1798081, -0.033808],
  [60, 1.1398507, 0.7491606, 0.0294359, -0.1958427, -0.1364785, -0.132141, 0.2011885, -0.037932],
  [65, 1.1231905, 0.8104238, 0.0309026, -0.1640935, -0.122939, -0.118625, 0.1869724, -0.0355322],
  [70, 1.1040738, 0.8861589, 0.0301834, -0.1199479, -0.1012692, -0.0955229, 0.1620454, -0.0380505],
  [75, 1.0917403, 0.9436173, 0.0307462, -0.075743, -0.0778707, -0.0653607, 0.1345322, -0.0473806],
  [80, 1.0859864, 0.9751368, 0.0324837, -0.0429405, -0.0548864, -0.0334109, 0.110333, -0.061665],
  [85, 1.0863297, 0.9874397, 0.033908, -0.0307789, -0.0325972, -0.0027149, 0.093869, -0.0791196],
  [90, 1.0727311, 0.9903277, 0.0302333, -0.0455967, -0.0101334, 0.0111605, 0.0868998, -0.0973103],
  [95, 1.0957861, 0.9949107, 0.0879351, -0.0990189, -0.0013533, 0.0114792, 0.1165038, -0.112162],
  [100, 1.1754715, 1.0132334, 0.2421049, -0.1929801, -0.0123239, -0.014513, 0.1884298, -0.1201726],
  [105, 1.2718555, 1.025342, 0.4394087, -0.3162003, -0.0319625, -0.0455602, 0.2800873, -0.1219084],
  [110, 1.3599139, 1.0257907, 0.636391, -0.449217, -0.0526782, -0.0715051, 0.3723288, -0.1228132],
  [115, 1.4165615, 1.0151551, 0.7874971, -0.5727224, -0.0670762, -0.0890566, 0.4488245, -0.129251],
  [120, 1.4375585, 1.0200511, 0.847123, -0.6709803, -0.0662289, -0.1042641, 0.4998748, -0.1484932],
], true);

// Ease the lead finger into its tuck as the middle takes over. Symmetric
// sampling in layer degrees preserves the direction on a reverse drag.
export function upperIndexPose(degrees: number): number[] {
  const pose = upperIndexCurve(degrees);
  const radius = 1.4 * MathUtils.smoothstep(degrees, 78, 86) * (1 - MathUtils.smoothstep(degrees, 119, 127));
  if (radius === 0) return pose;
  const before = upperIndexCurve(degrees - radius), after = upperIndexCurve(degrees + radius);
  return pose.map((v, i) => (2 * v + before[i] + after[i]) / 4);
}

// For an outer U half turn the index can stay in its own flexion plane.
// The wide turn needs a different clearance path around the moving middle row.
// After the pad unloads, flex the distal hinge along with the PIP.
// Increase the distal tuck as the middle finger passes the last corner.
// Angles are local to the middle finger's second quarter turn.
export const OUTER_MIDDLE_CONTACT = { nail: 50, release: 60 } as const;
export const MIDDLE_RELAY_NAIL_DEGREES = 40;
export const MIDDLE_RELAY_RELEASE_DEGREES = 80;
const foldedOuterIndex = [1.126283, 1.130297, 0.486079, -0.049387, -0.073716, 0.185169, 0.092352, -0.253004];
// The first clearance arc holds the palm closer together until the incoming
// middle nail reaches the parked finger. Reserve full clearance for that pass.
const nearOuterIndex = [1.185203, 1.119717, 0.568193, 0.345619, -0.289054, 0.336679, 0.121131, 0.039682];
const parkedOuterIndex = [1.189964, 1.138997, 0.555809, 0.329917, -0.179079, 0.392274, 0.154697, -0.000445];

// Sideways clearance peaks as the middle nail passes the resting index.
export function outerIndexMiddlePass(degrees: number): number {
  const approach = MathUtils.smootherstep(degrees, 136, 144) * (1 - MathUtils.smootherstep(degrees, 145, 151));
  const webAngle = degrees + 2 * approach;
  return MathUtils.smoothstep(webAngle, 128, 163) * (1 - MathUtils.smootherstep(webAngle, 141, 171));
}

export function outerIndexTuck(degrees: number): number {
  return MathUtils.smoothstep(degrees, 90, 105);
}

export function outerIndexClosing(degrees: number): number {
  return .2 * MathUtils.smootherstep(degrees, 90 + OUTER_MIDDLE_CONTACT.release, 180);
}

export function outerUpperIndexPose(degrees: number): number[] {
  const pose = upperIndexPose(Math.min(degrees, 90));
  // Account for the distal bone's slight dorsal bind angle before the pad unloads.
  const seat = MathUtils.smoothstep(degrees, 68, 85);
  pose[1] -= .026 * seat;
  pose[2] += .052 * seat;
  const tuck = outerIndexTuck(degrees);
  // Open the web for the loaded middle finger, then close it as the nail
  // withdraws. Holding the wide pose would stretch the web on the way home.
  // Reach the turning point of the low arc slightly earlier and ease into
  // it. Restore the original clearance before the middle nail passes.
  const clearance = outerIndexMiddlePass(degrees);
  const release = 90 + OUTER_MIDDLE_CONTACT.release;
  const pass = MathUtils.smoothstep(degrees, release, 169);
  // As the middle withdraws, continue closing the web along the same low arc.
  // Both fingertips move toward home before the layer stops.
  const closing = outerIndexClosing(degrees);
  return pose.map((value, i) => MathUtils.lerp(
    MathUtils.lerp(value, foldedOuterIndex[i], tuck), MathUtils.lerp(nearOuterIndex[i], parkedOuterIndex[i], pass), clearance - closing,
  ));
}

// Normalized return time -> position on the collision-checked clearance arc.
// Spacing follows the rendered nail edge so unwinding a bent joint does not
// concentrate the fingertip's travel into the first part of the return.
const outerIndexReturn = new CubicInterpolant(
  Float64Array.of(
    0, .015, .03, .05, .075, .1, .15, .2, .25, .3,
    .315, .33, .34, .35, .36, .37, .38, .39, .4, .45,
    .5, .55, .6, .65, .7, .75, .8, .85, .9, .925,
    .95, .975, .99, 1,
  ),
  Float64Array.of(
    0, .0107, .0282, .0524, .0753, .0934, .1233, .1494, .1743, .2004,
    .2089, .2181, .2247, .2318, .2399, .2493, .2616, .2755, .2889, .3504,
    .406, .4557, .4991, .5399, .5817, .6283, .6876, .7644, .8399, .8774,
    .9188, .9672, .9913, 1,
  ),
  1,
);

export function outerIndexReturnProgress(time: number): number {
  return outerIndexReturn.evaluate(time)[0];
}

// Base relay along the resting flexion plane. The outer U adjusts pad seating and release.
// The -5° guide supplies the derivative shared by the approach and the first loaded frame.
const upperMiddleKeys = [
  [-5, 0.1939984, 0.2307989, 1.7341487, 0.1978068, 0.0019123, 0.3096088, 0.1496748, 0.1042288],
  [0, 0.3061802, 0.2793017, 1.6152951, 0.1239626, -0.0035374, 0.2507228, 0.1955149, 0.0637615],
  [5, 0.4200613, 0.3259796, 1.4886195, 0.0550071, -0.0131386, 0.1892027, 0.2358783, 0.0233771],
  [10, 0.5356417, 0.3708325, 1.3541221, -0.0090596, -0.0268914, 0.1250486, 0.2707652, -0.0169243],
  [15, 0.6488024, 0.3973987, 1.1911199, -0.0622228, -0.0452836, 0.070839, 0.28842, -0.0583513],
  [20, 0.7617079, 0.4181744, 1.018971, -0.1007365, -0.0646614, 0.0206263, 0.2905974, -0.1000192],
  [25, 0.8692077, 0.4348708, 0.8468531, -0.1238176, -0.0819144, -0.0233244, 0.2818454, -0.1406659],
  [30, 0.9708263, 0.4529378, 0.6849262, -0.1344094, -0.0957605, -0.0607294, 0.2663596, -0.1778242],
  [35, 1.06658, 0.475973, 0.540284, -0.1371123, -0.1054005, -0.0901816, 0.2458669, -0.2087201],
  [40, 1.1489668, 0.5010437, 0.4138437, -0.133427, -0.1117686, -0.1099391, 0.2255223, -0.2347187],
  [45, 1.2118413, 0.5266135, 0.3098606, -0.1312123, -0.1148775, -0.1190784, 0.205662, -0.2550311],
  [50, 1.2567968, 0.5500264, 0.2219751, -0.1317886, -0.1195986, -0.1205471, 0.1934863, -0.2809217],
  [55, 1.2866189, 0.5703184, 0.1492407, -0.1387032, -0.1282801, -0.1160565, 0.190283, -0.3165613],
  [60, 1.3054521, 0.5879993, 0.0931934, -0.1508774, -0.1401902, -0.1074322, 0.1938201, -0.3585198],
  [65, 1.3102242, 0.5986144, 0.0538444, -0.1655831, -0.1521419, -0.0935466, 0.2012667, -0.3995252],
  [70, 1.306429, 0.6042494, 0.0316663, -0.1803861, -0.1630693, -0.0761878, 0.2108601, -0.4350331],
  [75, 1.2983614, 0.6066481, 0.0228081, -0.1949394, -0.1732148, -0.0565023, 0.2204157, -0.4624669],
  [80, 1.2912549, 0.6081125, 0.021181, -0.2091365, -0.1822486, -0.0350093, 0.2293939, -0.4823774],
  [85, 1.2819713, 0.6058767, 0.0225442, -0.2215795, -0.1898247, -0.0111669, 0.2400985, -0.4999591],
  [90, 1.2670406, 0.5985907, 0.0245531, -0.232447, -0.1960282, 0.0143451, 0.252915, -0.5182496],
];
export const upperMiddlePose = jointCurve(upperMiddleKeys);
export const upperMiddleSeatTangent = upperMiddleKeys[2].slice(1).map((v, i) =>
  (v - upperMiddleKeys[0][i + 1]) / (upperMiddleKeys[2][0] - upperMiddleKeys[0][0]));

// Offsets to the shared approach and loaded stroke, keyed in whole-turn degrees.
// Spread the deep distal hook across the MCP and PIP while the same pad
// seats on the incoming sticker. The offsets fade out before nail contact.
const middleSeatAdjustment = jointCurve([
  [40, 0, 0, 0, 0, 0, 0, 0, 0],
  [45, 0.000185, -0.000278, 0.000400, 0.000254, -0.000177, 0.000472, 0.000091, -0.000352],
  [50, 0.001030, 0.005188, -0.008896, -0.001154, -0.000703, 0.000161, 0.001028, -0.000048],
  [55, 0.003758, 0.018866, -0.031920, -0.004212, -0.001548, -0.001181, 0.003157, 0.000694],
  [60, 0.009766, 0.037591, -0.064207, -0.009161, -0.002500, -0.004226, 0.006667, 0.002041],
  [65, 0.020378, 0.058278, -0.100773, -0.015165, -0.003044, -0.009856, 0.011064, 0.003591],
  [70, 0.036466, 0.077436, -0.136625, -0.021098, -0.002398, -0.018753, 0.015203, 0.004295],
  [75, 0.057228, 0.092856, -0.166270, -0.025916, -0.001550, -0.029839, 0.019137, 0.003705],
  [80, 0.067245, 0.100632, -0.181738, -0.022943, 0.000852, -0.039673, 0.015324, 0.001566],
  [85, 0.074641, 0.103359, -0.179237, -0.015560, 0.003985, -0.051369, 0.009058, -0.006488],
  [90, 0.073895, 0.103522, -0.179771, -0.007904, 0.006658, -0.051785, 0.007579, 0.001174],
  [95, 0.046209, 0.109730, -0.170689, 0.005399, -0.013874, -0.044333, 0.007172, 0.010738],
  [100, 0.028721, 0.096371, -0.152168, 0.002014, -0.000102, -0.033657, 0.003893, -0.008050],
  [105, 0.028396, 0.068983, -0.112172, 0.005220, 0.003649, -0.023377, -0.002028, -0.003115],
  [110, 0.010715, 0.036602, -0.061766, 0.002869, -0.000302, -0.007861, -0.001566, -0.002465],
  [115, 0.003658, 0.010275, -0.017684, 0.000347, -0.000358, -0.002100, -0.000236, -0.000283],
  [120, 0, 0, 0, 0, 0, 0, 0, 0],
], true);

export function softenOuterMiddleSeat(pose: number[], degrees: number) {
  if (degrees <= 40 || degrees >= 120) return;
  const adjustment = middleSeatAdjustment(degrees);
  for (let i = 0; i < pose.length; i++) pose[i] += adjustment[i];
}

// Once the driving wrist is seated at home, share the distal hook
// with the proximal joints while the pad approaches its moving sticker.
const homeMiddleSeat = jointCurve([
  [50, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000],
  [60, -0.007144, 0.013923, -0.014106, 0.007830, -0.021401, 0.001083, 0.004231, 0.024316],
  [70, -0.015482, 0.084384, -0.123237, -0.002087, -0.050584, -0.000341, 0.018077, 0.055857],
  [80, -0.019464, 0.127678, -0.162779, 0.018848, -0.086200, -0.011149, 0.004492, 0.073522],
  [90, 0.087598, 0.010172, -0.126229, 0.005872, -0.054883, -0.043504, 0.001920, 0.043059],
  [100, -0.035430, 0.129354, -0.141368, 0.024497, -0.031521, -0.002955, -0.001252, 0.032446],
  [110, -0.003451, 0.024168, -0.023958, 0.018011, -0.011361, -0.000363, -0.006583, 0.012105],
  [120, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000, 0.000000],
]);

export function easeHomeMiddleBend(pose: number[], degrees: number) {
  if (degrees <= 50 || degrees >= 101) return;
  const weight = MathUtils.smootherstep(degrees, 50, 60) * (1 - MathUtils.smootherstep(degrees, 80, 101));
  const offset = homeMiddleSeat(degrees);
  for (let i = 0; i < pose.length; i++) pose[i] += weight * offset[i];
}
