import type { Material } from 'three';
import type { Plan } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// The site origin is at -0.65 m. West of the mapped lawns the backing
// plane drops to -1 m, so keep the skirt 20 mm below it on all edges.
export const botanyBase=-.37;
export function botanySlab(g:CityGeometry,points:Plan,top:number,surface:Material) {
  g.extrude({points},botanyBase,top-botanyBase,surface);
}
