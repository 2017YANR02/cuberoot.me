import type { Plan, Point } from './space-shanghai-block';
import { factoryGrade } from './space-shanghai-gate-m-plan';

// Fitted to the long edges of 863990749/750/751 and cross-checked against
// Atelier Deshaus's post-renovation roof plan and THLA's ground floor plan.
// The retained axes are turned 7.85 degrees relative to the Media Port frame.
const c = Math.cos(.137), s = Math.sin(.137);
export const northPoint = (u: number, v: number): Point => [200 + c*u - s*v, -120 + s*u + c*v];
export const northPlan = (points: Plan): Plan => points.map(([u, v]) => northPoint(u, v));
export function northRect(a: number, b: number, x: number, z: number): Plan {
  return northPlan([[a,b],[x,b],[x,z],[a,z]]);
}

// Closed ground-floor glazing. The upper cantilevers and the links to #3
// and #4 must leave the pedestrian lanes and the river sightline clear.
export const northShops: Plan[] = [
  northRect(-53.08,-6.96,-20.69,3.83),
  northRect(-49.78,10.31,-13.58,30.02),
  northRect(4.86,-22.22,19.59,3.01),
  northPlan([[24.18,-24.92],[46.34,-28.26],[48.72,-12.39],[26.54,-9.03]]),
  northPlan([[5.35,12.66],[21.49,12.66],[21.49,25.19],[15.35,25.19],[15.35,30.15],[5.35,30.15]]),
  northPlan([[26.44,19.84],[35.89,19.84],[35.89,3.08],[52.18,3.08],[52.18,36.53],[26.44,36.53]]),
];

// On the second level the glazed walls retreat from the kerbs, leaving
// room for the stair head and the route through the middle of the site.
export const northUpper: Plan[] = [
  northRect(-53.74,-7.54,-20.12,4.51),
  northRect(-50.48,9.59,-12.89,30.72),
  northRect(5.25,-22.47,18.93,2.61),
  northPlan([[24.43,-25.37],[46.64,-28.77],[49.09,-12.14],[26.73,-8.77]]),
  northRect(28.14,3.51,43.82,10.78),
  northRect(14.04,15.39,45.69,30.29),
];

// Match the existing northern galleries at world Y 5.23. A single polygon
// for each podium leaves a real void in front of the river-facing stair.
export const northGallery = 5.88;
export const northDeck: Plan[] = [
  northPlan([[-53.92,-7.69],[-19.94,-7.69],[-19.94,4.65],[-12.72,4.65],
    [-12.72,30.86],[-50.63,30.86],[-50.63,9.45],[-53.92,9.45]]),
  northPlan([[4,-23.13],[20.39,-23.13],[20.39,-15.62],[24.73,-15.62],
    [23.29,-25.55],[47.04,-29.12],[49.58,-11.68],[25.89,-8.13],[25.89,2.31],
    [52.99,2.31],[52.99,37.28],[25.73,37.28],[25.73,31.01],[4,31.01]]),
  northRect(-12.72,5.11,4,8.94),
  // The two existing buildings have a different structural grid.
  northPlan([[-27.22,-7.69],[-26.92,-35.39],[-23.87,-35.83],[-23.54,-7.69]]),
  northPlan([[16.72,-23.13],[8.76,-49.99],[12.42,-50.58],[20.37,-23.13]]),
];

export const northBeds = northPlan([[-7.52,-19.8],[-6.84,-13.7],[-5.88,-6.8],[-4.54,.44],
  [-6.62,16.8],[-6.05,24.9],[-5.53,33.4],[6.42,38.85],[13.24,38.82],[20.41,38.79],
  [6.08,-29.96],[5.09,-36.4],[25.36,-36.72],[26.13,-43.12],[55.78,-16.34]]);

export const northFlight = { head: 25.89, left: -7.98, right: 2.16, steps: 36, run: .36, landing: 1.32 };
export const northRun = (i: number) => northFlight.run*i + (i > northFlight.steps/2 ? northFlight.landing : 0);
export const northRise = (i: number) => northGallery - (northGallery-factoryGrade)*i/northFlight.steps;
export function northStair(x: number, z: number): number | undefined {
  const { head, left, right, steps, run, landing } = northFlight;
  const v = c*(z+120) - s*(x-200);
  if (v < left || v > right) return;
  const d = c*(x-200) + s*(z+120) - head;
  if (d < 0 || d >= northRun(steps)) return;
  const along = d < run*steps/2 ? d : Math.max(run*steps/2, d-landing);
  return northRise(Math.floor(along/run));
}
