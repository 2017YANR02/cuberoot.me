import { atSurvey, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { ground } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { Plan, Point } from './space-shanghai-block';

export const promenadeKey = 'dongjiaduSinoPromenade';
export const frontage: Point = [-438.272, 3757.942];
export const terraceSteps = 5, tread = .427, rise = .151;
export const plaza = ground + terraceSteps * rise;
export const lowerRoof = plaza + 4.984 + 3 * 4.518;
export const mallRoof = lowerRoof + 4.461;
export const towerRoof = lowerRoof + 11 * 3.206;

// Zhonghua Street runs very slightly out of parallel with the eastern
// wall. Leave the alley between buildings 8 and 9 on the same landing.
export function terrace(n: number): Plan {
  const inset = (n - 1) * tread;
  return [
    [-462.338 + inset, 3679.604 + inset], [-413.413 - inset, 3679.111 + inset],
    [-412.705 - inset, 3750.446], [-413.851 - inset, 3841.743 - inset],
    [-462.12 + inset, 3841.282 - inset], [-462.748 + inset, 3752.391],
  ];
}

// The apartment bar occupies the northern end of the roof of building
// 8. Its surveyed east-west length is independent of the retail base.
export const dwelling: Survey = {
  centre: [-437.837, 3698.338], angle: -.011628, w: 32.384, d: 20.76, h: towerRoof,
};
export const upperPlan = bayRect(dwelling);
export const fountain: Point = [-461.573, 3846.697];
export const fountainRadius = 4.039;
export const directory: Survey = {
  centre: [-421.063, 3847.529], angle: -.681, w: 3.306, d: .823, h: 7.541,
};
export const rampBottom = 3743.064, rampTop = 3750.161;
export const rampStart = -468.526, rampEnd = -461.038;

export const canopy = 2.224, entranceDepth = 3.093;
export const shopBase = plaza + 3.393;
export const retailBays = (width: number, north: boolean) =>
  width > 40 ? north ? 9 : 13 : 5;

// The photo from 31.218808 N, 121.494544 E faces 1.006 degrees true.
// The two piers sit about 6.8 m apart, with the ramp on the right.
// https://commons.wikimedia.org/wiki/File:Exit_1_of_Xiaonanmen_Station_in_Shanghai_2025.jpg
export const southBays = [0, .176, .365, .555, .751, 1];
export const stationDepth = 9.441, stationWidth = 5.459;
export const stationRoof = plaza + 3.206, endRail = 4.763;
export const stationCanopy = stationRoof + 1.357;
export const descent = 5.177, stepDepth = .354, steps = 4;
export const handrail = -.879, escalator = .733;
export const bottom = plaza - steps * rise, endTread = descent + steps * stepDepth;
export function platform(b: Survey, x: number, z: number) {
  const dx = x - b.centre[0], dz = z - b.centre[1], sine = Math.sin(b.angle), cosine = Math.cos(b.angle);
  const depth = dx * sine - dz * cosine;
  if (depth < descent || depth > stationDepth || Math.abs(dx * cosine + dz * sine) > stationWidth / 2)
    return plaza;
  return plaza - Math.min(steps, 1 + Math.floor((depth - descent) / stepDepth)) * rise;
}
export function station(points: Plan) {
  const p = ring(points);
  const side = spanFrame(p[2], p[1], stationDepth, stationRoof);
  const offset = side.w * ((southBays[3] + southBays[4]) / 2 - .5);
  const b = { ...side, centre: atSurvey(side, offset, 0), w: stationWidth };
  const r = stationWidth / 2;
  const right = atSurvey(b, r, 0), left = atSurvey(b, -r, 0);
  const shape = [p[0], p[1], right, atSurvey(b, r, -stationDepth),
    atSurvey(b, -r, -stationDepth), left, p[2], p[3]];
  return { b, shape };
}

export const blockWest: Plan = [
  [-472.714, 3628.305], [-429.838, 3639.691], [-411.213, 3642.223],
  [-411.213, 3859.249], [-430.98, 3857.358], [-480.331, 3855.373],
  [-473.628, 3826.27], [-470.663, 3805.514], [-469.852, 3780.389],
  [-469.551, 3720.804], [-472.951, 3645.924],
];
export const rampPlan: Plan = [
  [rampStart, rampBottom], [rampEnd, rampBottom],
  [rampEnd, rampTop], [rampStart, rampTop],
];
export const rampLevel = (x: number) => ground + (plaza - ground) * (x - rampStart) / (rampEnd - rampStart);
export const avenue: Plan = [
  [-468.811, 3650.672], [-466.291, 3661.557], [-466.577, 3671.788], [-465.531, 3682.396],
  [-465.891, 3690.811], [-466.043, 3698.037], [-465.659, 3706.821], [-466.14, 3715.348],
  [-465.351, 3724.226], [-465.516, 3735.894], [-465.641, 3756.772], [-465.451, 3765.458],
  [-465.783, 3774.366], [-465.652, 3783.517], [-465.224, 3792.559], [-465.892, 3802.231],
  [-466.879, 3812.207], [-467.996, 3822.208], [-469.921, 3832.464],
];
export const lamps: Plan = [
  [-468.911, 3665.661], [-467.614, 3686.979], [-467.358, 3702.564], [-467.281, 3719.65],
  [-467.593, 3739.785], [-467.821, 3761.091], [-467.722, 3778.671], [-467.429, 3797.326],
  [-468.983, 3817.663], [-472.684, 3833.825], [-451.803, 3852.665], [-425.673, 3854.949],
];
export const lawns: Plan[] = [
  [
    [-467.111, 3636.382], [-432.042, 3645.839], [-414.558, 3648.219], [-414.479, 3664.869],
    [-432.666, 3665.183], [-444.177, 3656.22], [-461.832, 3656.144],
  ],
  [
    [-462.176, 3659.526], [-444.291, 3659.914], [-434.612, 3668.311], [-414.877, 3668.157],
    [-414.99, 3675.343], [-463.443, 3676.656],
  ],
];
export const groveNorth: Plan = [
  [-461.992, 3642.427], [-452.316, 3645.054], [-444.527, 3648.142], [-434.362, 3651.055],
  [-425.676, 3651.739], [-418.119, 3653.249], [-437.083, 3658.945], [-423.065, 3660.917],
  [-455.191, 3664.723], [-445.913, 3665.136], [-436.913, 3672.211], [-417.055, 3671.736],
  [-449.501, 3673.111], [-426.527, 3671.991],
];

export const metroRamp = { x: -427.586, low: 3847.743, high: 3839.768, w: 3.617 };
export const metroPlan: Plan = [
  [metroRamp.x - metroRamp.w / 2, metroRamp.high], [metroRamp.x + metroRamp.w / 2, metroRamp.high],
  [metroRamp.x + metroRamp.w / 2, metroRamp.low], [metroRamp.x - metroRamp.w / 2, metroRamp.low],
];
export const metroLevel = (z: number) => ground + (plaza - ground) *
  (metroRamp.low - z) / (metroRamp.low - metroRamp.high);
