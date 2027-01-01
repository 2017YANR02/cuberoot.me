import type { Plan, Point } from './space-shanghai-block';

type Cover='screen'|'mixed'|'clear'|'opal'|'shed'|'pink'|'sand';
function bank(x:number,z:number,w:number,d:number,height:number,bays:number,cover:Cover,side?:'east'|'west') {
  const points:Plan=[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
  const door=side && { side, x:side==='east'?x+w:x, z:z+d*.387 };
  return {points,x,z,w,d,height,bays,cover,door};
}

// Six separate banks between the western canal and the wetland.
// Heights and the fabric cover are estimates from the aerial, not
// visitor access data. Only the adjoining paths are walkable.
const roofs = [
  bank(-22.53,-86.81,46.21,41.76,5.21,7,'screen','east'),
  bank(-22.61,-41.16,46.35,30.13,5.64,8,'mixed','east'),
  bank(-12.32,-6.02,36.79,26.91,5.29,7,'clear','east'),
  bank(-11.52,26.93,34.88,27.98,5.31,7,'clear','east'),
  bank(-22.97,59.97,45.48,20.61,5.51,5,'opal','east'),
  bank(-20.68,83.36,44.08,21.91,4.36,4,'screen','east'),
  bank(-27.63,23.42,15.62,31.24,4.19,5,'screen'),
  bank(-19.84,-96.28,44.98,7.34,3.69,1,'shed','east'),
  bank(-25.64,-6.17,12.81,6.72,3.44,1,'pink'),
  bank(-20.91,.87,7.94,18.91,3.42,1,'sand'),
  bank(47.23,-18.56,7.69,9.72,3.62,1,'sand','west'),
  bank(32.43,59.52,7.32,14.26,3.47,1,'sand','west'),
];

// A four-metre path traces the eastern boundary. Its southern apron
// meets the north bank at the bend, on the first span of parkPaths[0].
const west:Plan=[
  [22.23,122.01],[23.14,118.09],[24.98,106.11],[25.61,92.96],
  [24.98,72.1],[25.62,43.28],[28.22,14.39],[29.81,-10.74],
  [30.69,-22.58],[30.11,-33.07],[29.38,-42.02],[27.64,-66.23],[27.57,-95.43],
];
const east:Plan=[
  [34.93,-20.73],[33.92,-10.41],[32.37,14.55],
  [29.78,43.91],[29.11,71.86],[29.74,93.01],[29.14,106.87],
  [27.16,119.61],[26.21,123.02],
];
export const westSpur:Plan=[[48.34,-40.94],[51.21,-37.91]];
const walk:Plan=[
  [31.71,-95.43],[31.77,-66.45],[33.54,-42.35],
  [34.19,-33.62],[36.17,-30.83],...westSpur,
  [37.74,-26.43],...east,...west,
];
function verge(edge:Plan,z:number): Point {
  const i=edge.findIndex(p=>p[1]<=z);
  if (i<=0) throw new Error('Nursery path stops short of a door');
  const [x,a]=edge[i-1], [u,b]=edge[i];
  return [x+(u-x)*(z-a)/(b-a),z];
}
const aprons:Plan[]=[];
// Walk both kerbs south to north so each inset follows the curve exactly.
const opposite=east.slice().reverse();
for (const {door} of roofs) {
  if (!door) continue;
  const {x,z,side}=door, edge=side==='east'?west:opposite;
  const lo=Math.max(edge[edge.length-1][1],z-2.032), hi=z+2.032;
  aprons.push([[x,lo],[x,hi],verge(edge,hi),...edge.filter(p=>p[1]<hi && p[1]>lo),verge(edge,lo)]);
}
export const westNursery = {
  key:'huabinBotanyWestNursery',origin:[-5880,11358] as Point,yaw:17*Math.PI/180,
  ways:[],trees:[],stands:[],bodies:roofs,paving:[walk,...aprons],grade:.048,
};
export type NurseryBank = typeof roofs[number];
