import type { Plan, Point } from './space-shanghai-block';

export const apartmentKey = 'dongjiaduShenjiang';
export const residenceWays = [505646888, 505646887];
export const datum: Point = [-165.831, 3494.516];
export const floors = 18;
export const plinth = 10.366;
export const pitch = 2.932;
export const cornice = plinth + (floors - 3) * pitch;
export const attic = cornice + 4.139;

// The survey goes clockwise on the north house and anticlockwise on
// the south one. Give both the same north-west corner and edge names.
export function housePlan(points: Plan, way: number): Plan {
  const p = points.slice(0, 8);
  return way === residenceWays[0] ? [p[0], ...p.slice(1).reverse()] : p;
}
