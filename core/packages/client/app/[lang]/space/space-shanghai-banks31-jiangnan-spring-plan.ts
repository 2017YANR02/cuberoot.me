import type { Plan, Point } from './space-shanghai-block';

// +X runs along the water towards the former ferry landing. The street
// side of the garden fans out towards Bansongyuan Road. Keep the two
// mapped cross paths and the connection to the existing pier unobstructed.
// https://www.openstreetmap.org/way/835404106
// https://www.openstreetmap.org/node/7293815586
export const springOrigin: Point = [-714.4,6139.8];
export const springAngle = Math.atan2(-156.5,125);
export const springWall: Plan = [[-90.31,-8.11],[0,0],[200.29,0]];
export const springPath: Plan = [[186.09,-76.58],[181.9,-65.17],[174.3,-53.21],[161.59,-36.92],
  [152.26,-27.93],[144.68,-21.88],[137.6,-17.12],[112.59,-5.33]];
export const springRun: Plan = [[-74.22,-34.92],[-48.87,-39.268],[-32.237,-38.192],
  [-19.714,-33.616],[-5.02,-25.573],[11.73,-15.494],[28.338,-9.396],[51.31,-7.215],
  [91.81,-6.917],[132.18,-7.286],[166.782,-6.453],[198.999,-6.257]];

// From the leafless canopy the shorter ends of the planting rows
// follow the arc of the evergreen screen. Longitudinal and transverse
// paths stay separate from the graded promenade and cycleway.
const ends: Plan = [[-9,-42.152],[10,-34.483],[33,-30.117],[59,-26.481],
  [78,-25.446],[102,-27.625],[122,-33.297],[141,-42.327],[154.5,-52.118],[164,-62.174]];
export function springEdge(x: number) {
  const i = ends.findIndex(([u]) => x<=u);
  if (i<1) return i===0 ? ends[0][1] : ends[ends.length-1][1];
  const [u,a] = ends[i-1], [v,b] = ends[i];
  return a+(b-a)*(x-u)/(v-u);
}
export const springRows = Array.from({length:18},(_,i)=>{
  const x = -3.98+i*9.454;
  const back = -48.406-.106*x;
  const front = springEdge(x);
  return {x,back,front,width:6.481,span:front-back};
});
