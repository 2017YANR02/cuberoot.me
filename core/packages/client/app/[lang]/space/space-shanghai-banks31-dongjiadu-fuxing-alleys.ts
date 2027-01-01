import { heritageFinish } from './space-bund-heritage-finish';
import { gardens } from './space-shanghai-banks31-dongjiadu-fuxing-gardens';
import { wharfLanes } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { marker } from './space-shanghai-banks31-dongjiadu-fuxing-markers';
import {
  alleyKey, dachuzhan, northWing, offices, pavilions,
} from './space-shanghai-banks31-dongjiadu-fuxing-plan';
import { walk } from './space-shanghai-banks31-dongjiadu-paving';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The edge on New Wharf Street meets the southern return of the Cool
// Docks apron. The eastern edge runs below Waima Road and ends at the
// first section of the street leading to the gold exchange.
const block: Plan = [
  [164.7, 3649.6], [230.8, 3637.3], [296.8, 3628.1], [338.7, 3770.5],
  [348.4, 3801.8], [378, 3896.6], [398.2, 3961.6], [411.8, 4009.5],
  [413, 4014.5], [420.9, 4046.2], [347.2, 4047.8], [312.8, 4046.5],
  [307.8, 4046.8], [307, 4042.4], [302.1, 4018.1], [296.5, 4007.9],
  [278.2, 3973.4], [238.7, 3896.9], [218.5, 3846.7], [200.9, 3792.7],
];

// Keep a hard court just north of the warehouse. The full proposal
// for the planned garden is not confirmed by the available imagery.
const lawns: Plan[] = [
  [[174.68, 3655.37], [233.61, 3643.54], [287.48, 3636.14], [302.31, 3668.36],
    [296.11, 3676.15], [277.37, 3680.13], [271.52, 3657.24], [214.56, 3666.75],
    [213.89, 3692.23], [188.17, 3704.72]],
  [[190.74, 3695.37], [215.26, 3691.87], [211.58, 3703.54], [197.73, 3706.59],
    [201.68, 3735.23], [196.43, 3738.42]],
  [[195.71, 3747.19], [208.43, 3744.16], [219.47, 3781.78], [205.74, 3789.24]],
  [[207.31, 3790.12], [251.32, 3778.91], [259.47, 3806.21], [245.62, 3817.51],
    [215.64, 3824.73]],
  [[216.55, 3827.21], [231.91, 3823.51], [241.39, 3859.13], [230.73, 3865.91]],
  [[230.57, 3866.37], [283.23, 3856.36], [290.27, 3889.38], [242.74, 3892.24]],
  [[263.32, 3739.36], [269.11, 3740.29], [274.28, 3763.62], [256.74, 3771.14],
    [248.51, 3740.13]],
  [[286.54, 3811.39], [294.51, 3827.26], [299.94, 3844.86], [281.79, 3851.14],
    [271.79, 3819.02]],
  [[311.33, 3721.51], [318.96, 3722.82], [331.84, 3763.09], [320.65, 3758.99]],
  [[330.29, 3806.46], [343.64, 3807.62], [356.3, 3847.18], [348.24, 3840.81]],
  [[349.67, 3847.53], [356.79, 3849.26], [367.21, 3887.49], [354.99, 3887.55]],
  [[248.37, 3902.81], [269.76, 3903.04], [269.29, 3917.53], [281.28, 3937.46],
    [301.68, 3935.12], [311.91, 3964.19], [281.93, 3963.41]],
  [[284.91, 3965.17], [308.51, 3967.97], [305.67, 3981.77], [316.43, 4001.47],
    [300.37, 4004.13]],
  [[299.28, 4005.75], [324.97, 4002.41], [335.46, 4038.25], [321.71, 4040.24],
    [311.884, 4013.119]],
  [[334.69, 3903.68], [374.92, 3903.93], [386.71, 3946.14], [380.76, 3949.17],
    [369.56, 3916.53], [339.81, 3924.38]],
  [[356.47, 3966.54], [390.31, 3964.64], [397.82, 3977.81], [353.67, 3989.94]],
  [[392.46, 3989.84], [400.06, 3986.66], [410.11, 4037.47], [406.8, 4039.54]],
  // Tapered beds beside the stone lane markers.
  [[314.31, 3720.954], [304.15, 3722.31], [288.73, 3725.4],
    [285.87, 3728.24], [302.42, 3726.11], [316.87, 3725.56]],
  [[324.68, 3755.7], [314.3, 3758.96], [296.54, 3763.78],
    [293.9, 3767.923], [318.44, 3761.14], [326.17, 3762.46]],
  [[325.14, 3750.16], [314.31, 3753.61], [302.33, 3756.88],
    [302.07, 3755.362], [312.65, 3752.56], [324.38, 3745.34]],
  [[339.5, 3806.21], [329.17, 3807.06], [328.87, 3807.96],
    [341.56, 3815.22]],
  [[338.92, 3802.92], [334.04, 3803.29], [332.91, 3800.81],
    [337.17, 3794.1]],
  [[351.45, 3839.01], [339.42, 3841.7], [318.66, 3846.85],
    [317.54, 3849.18], [343.58, 3843.41], [347.1, 3843.29], [351.74, 3846.42]],
  [[350.17, 3834.52], [340.09, 3836.93], [317.68, 3842.38],
    [316.48, 3839.57], [336.18, 3834.17], [347.73, 3826.15]],
];

export const fuxingAlleys: ShanghaiSite = {
  key: alleyKey, ways: [],
  requires: [dachuzhan.way, northWing.way, ...offices.map(([way]) => way), ...pavilions.map(b => b.way)],
  build(lots, material, font, roads) {
    const k = landscape('Fuxing lanes', [288, 3834], 0, lots, material, roads);
    const ink = k.paint('Inlaid letters', 0xf3eedc, .136, .61, .22);
    // Keep the slats free of the riverside timber shader's footlights.
    const wood = k.paint('Oiled boards', 0x845a42, .049, .779, .061);
    heritageFinish(wood.material, 'wood');
    k.pad(k.granite, block.map(k.project), -.083);
    for (const [i, lawn] of lawns.entries())
      k.fill(k.lawn, lawn.map(k.project), -.054 + (i % 4) * .004);
    const lamps: Plan = [];
    for (const lane of wharfLanes) {
      walk(k, lane);
      const position = marker(k, font, ink, wood, lane);
      if (position) lamps.push(position);
    }
    gardens(k, lawns.map(p => p.map(k.project)), lamps);
    return k.build();
  },
};
