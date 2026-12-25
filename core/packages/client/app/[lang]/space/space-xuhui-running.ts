import type { Plan } from './space-shanghai-block';
import { cubic } from './space-xuhui-survey';

// The ferry landing behind the old control tower is separate from the
// jogging path. The orange hairpin bows out over the water to leave the
// touchdown circle clear, as in the vertical views published by West Bund.
export const riverBend:Plan=[
  ...cubic([209.8,-98.83],[211.51,-90.54],[210.607,-84.96],[221.55,-85.546],14),
  ...cubic([221.55,-85.546],[232.25,-86.12],[235.9,-83.83],[241.89,-77.25],16).slice(1),
  ...cubic([241.89,-77.25],[251.43,-66.77],[255.478,-61.47],[256.642,-54.348],17).slice(1),
  ...cubic([256.642,-54.348],[257.63,-48.303],[257.9,-43.819],[255.363,-36.279],12).slice(1),
  ...cubic([255.363,-36.279],[250.843,-22.847],[247.16,-10.91],[242.53,.309],24).slice(1),
  ...cubic([242.53,.309],[239.61,7.381],[229.59,6.678],[232.4,14.21],14).slice(1),
];
export const runningPath:Plan=[
  [179.194,-219.2],[185.48,-190.95],[195.97,-146.21],[204.699,-110.913],
  ...riverBend,[238.64,46.03],[242.69,67.84],[245.5,80],
];
