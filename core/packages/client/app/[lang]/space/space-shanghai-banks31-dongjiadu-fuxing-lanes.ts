import type { Plan } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export type WharfLane = { width: number; y: number; line: Plan; name?: string; taper?: number[] };
// The first four paths take their names from the markers in the new
// development. They do not move or rename any old city streets.
// https://www.meipian.cn/3xvf1tzw
export const wharfLanes: WharfLane[] = [
  { width: 4.357, y: -.027, name: '联勤码头街', line: [
    [194.974, 3745.892], [208.453, 3742.188], [232.231, 3736.051],
    [263.546, 3728.231], [299.569, 3721.13], [317.113, 3718.063],
  ] },
  { width: 4.586, y: -.024, name: '木行码头街', line: [
    [206.327, 3787.491], [223.467, 3783.238], [251.53, 3774.28],
    [274.38, 3767.59], [315.112, 3756.18], [327.46, 3752.311],
  ] },
  { width: 3.39, y: -.021, name: '竹行码头街', line: [
    [216.916, 3826.79], [241.812, 3819.628], [271.963, 3810.852],
    [298.213, 3809.649], [321.287, 3806.045], [343.068, 3804.139],
  ] },
  { width: 4.438, y: -.018, name: '盐码头街', line: [
    [232.54, 3867.124], [246.3, 3864.94], [272.4, 3856.2],
    [304.423, 3847.78], [339.85, 3839.315], [353.3, 3836.245],
  ] },
  { width: 4.405, y: -.023, line: [
    [258.441, 3918.149], [267.2, 3928], [275.78, 3938],
    [300.603, 3931.48], [341.776, 3919.324], [369.39, 3912.231],
    [376.08, 3910.266],
  ] },
  { width: 3.545, y: -.02, line: [
    [270.91, 3944.793], [285.6, 3950], [291.94, 3962],
    [322.4, 3968.22], [350.9, 3964.81], [385.45, 3963],
    [392.061, 3962.176],
  ] },
  { width: 4.326, y: -.017, line: [
    [297.44, 3998.44], [315.784, 4005.09], [341.46, 3996.1],
    [367.84, 3989.66], [389.963, 3983.337], [397.7, 3981.768],
  ] },
  { width: 2.421, y: -.007, line: [
    [230.441, 3736.917], [253.883, 3738.484], [265.552, 3769.103],
    [251.114, 3776.94], [258.468, 3802.12], [275.22, 3812.4],
    [282.46, 3834], [280.453, 3855.72], [286.27, 3887],
  ] },
  { width: 4.284, y: .011, line: [
    [186.86, 3697.622], [207.334, 3791.263], [219.059, 3827.821],
    [232.723, 3862.131], [244.54, 3890.833],
  ] },
  { width: 3.959, y: .013, line: [
    [253.46, 3902.186], [280.84, 3958.41], [293.76, 3981.71],
    [313.893, 4012.331], [322.777, 4041.038],
  ] },
  { width: 3.932, y: .009, taper: [3.776, 2.677, 1.221, 2.434, 3.386], line: [
    [302.42, 3669.314], [308.617, 3685.434], [311.62, 3691.993],
    [315.27, 3707.86], [317.678, 3717.338], [331.199, 3769.16],
    [339.794, 3799.6], [368.975, 3890.58],
  ] },
  { width: 4.276, y: .008, line: [
    [372.873, 3902.69], [390.876, 3961.669], [403.913, 4009.52],
    [411.976, 4041.581],
  ] },
  { width: 3.618, y: .026, line: [
    [250.41, 3891.51], [301.82, 3891.56], [352.54, 3890.97],
    [367.23, 3890.69],
  ] },
  { width: 3.641, y: .029, line: [
    [251.73, 3902.246], [295.74, 3902.105], [343.98, 3901.973],
    [371.926, 3901.881],
  ] },
  { width: 3.19, y: .033, taper: [3.07, 2.498, 1.413], line: [
    [322.36, 4041.4], [357.98, 4043.638], [396.08, 4043.791],
    [411.976, 4041.581],
  ] },
  { width: 4.117, y: -.024, line: [
    [186.86, 3697.622], [248.84, 3686.489], [301.51, 3678.331],
  ] },
  { width: 3.258, y: -.006, line: [
    [186.86, 3697.622], [173.44, 3653.959], [235.217, 3642.047],
    [289.16, 3634.223], [302.42, 3669.314],
  ] },
  { width: 3.419, y: -.008, line: [
    [244.97, 3687.41], [233.68, 3700.25], [240.032, 3731.08],
  ] },
  { width: 3.162, y: -.022, line: [
    [174.715, 3659.732], [196.716, 3668.332], [226.862, 3660.179],
    [249.202, 3656.38], [275.216, 3661.38], [302.105, 3668.884],
  ] },
];

// The narrowest corner between the warehouse and the road is just
// under two metres across. Use the same tapered sides for the rendering
// and the walking surface, including the southern service-street end.
export function margin({ line, taper, width }: WharfLane, side: number, inset = 0): Plan {
  return line.map((_, i) => offsetPoint(line, i, side * ((taper?.[i] ?? width) / 2 - inset)));
}

export function outline(lane: WharfLane) {
  return [...margin(lane, -1), ...margin(lane, 1).reverse()];
}

export function bindLanes(terrain: ShanghaiTerrain, lanes: WharfLane[]) {
  for (const lane of lanes) terrain.addPaving(outline(lane), () => lane.y - .65);
}

export function bindWharfLanes(terrain: ShanghaiTerrain) {
  bindLanes(terrain, wharfLanes);
}
