import type { Object3D } from 'three';
import hotels from './space-shanghai-north-hotels.json';

type Triple = [number, number, number];

// Positions are local to the two hotel wings. Derive them from the actual
// curved wall normals. Placing a row of lights on a common Z coordinate
// would put several inside guest rooms and point the others into the air.
function grazing(wing: 'hotel'|'residence', station: number, roof: boolean, angle: number, intensity: number) {
  const wall = hotels.mandarin.parts.find(p => p.id === wing + '-rooms');
  const normal = wall?.front[station];
  if (!wall?.base[station] || !Array.isArray(normal) ||
      typeof normal[0] !== 'number' || typeof normal[1] !== 'number') {
    throw Error('Missing Mandarin Oriental wall normal for ' + wing + ' at ' + station);
  }
  const [x,z] = wall.base[station], [nx,nz] = normal;
  const setback = roof ? 6.8 : 11.2;
  const height = wall.y[1];
  return {
    position: [x + setback*nx, roof ? height + 5 : 5.6, z + setback*nz] as Triple,
    target: [x, roof ? height - 8 : 28, z] as Triple,
    color: roof ? [1,.80,.61] as Triple : [1,.72,.48] as Triple,
    intensity, angle: Math.PI*angle, penumbra: roof ? .87 : .81,
    distance: roof ? 46 : 88,
  };
}

// Six estimates share the same light pool as the Bund. Four low washes
// face the river. Two shorter roof washes face the arrival court.
export const mandarinLightingRig = {
  width: 134, height: 81.5076, washTop: 81.5076,
  centre: [-16, 33, -2] as Triple,
  interiorBounds: { min: [-64, 0, -35] as Triple, max: [-6, 10.7, 26] as Triple },
  lamps: [
    grazing('hotel', 85, false, .271, 1510),
    grazing('hotel', 112, false, .265, 1460),
    grazing('residence', 106, false, .271, 1360),
    grazing('residence', 89, false, .268, 1440),
    grazing('hotel', 54, true, .225, 680),
    grazing('residence', 31, true, .225, 640),
  ],
} as const;

export function attachMandarinLighting(root: Object3D) {
  root.userData.facadeLighting = mandarinLightingRig;
  root.userData.spaceLightingRevision = 'mandarin-oriental-pudong-night-20261226';
  return root;
}
