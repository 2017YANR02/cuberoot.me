import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// The datum is the original aquarium, not the centre of its OSM way.
// +u follows the ticket facade, +v points out through the main entrance.
export const anchor: Point = [-178.2481, 1196.8635];
export const cos = .7730019969690741, sin = .6344035881690956;
export const ground = .224, upper = 5.822, third = 8.54, deep = -8.696;
export function local(u: number, y: number, v: number): Vec3 {
  return [cos*u + sin*v, y, cos*v - sin*u];
}
export function plan(u: number, v: number): Point {
  return [cos*u + sin*v, cos*v - sin*u];
}
export function world(u: number, y: number, v: number): Vec3 {
  return [anchor[0]+cos*u+sin*v,y-.65,anchor[1]+cos*v-sin*u];
}

// Flights are described from lower landing to upper landing. The
// connecting flights through the floor are the same pieces seen from
// the galleries. Only the narrow slots crossing Y = -1 reach cityGround.
export function run(a: Point, b: Point, base: number, top: number, steps: number, half: number) {
  const du=b[0]-a[0], dv=b[1]-a[1], length=Math.hypot(du,dv);
  const c=du/length,s=dv/length,rise=top-base;
  const at=(t:number, side=0):Point=>[a[0]+t*c-side*s,a[1]+t*s+side*c];
  const elev=(t:number)=>base+rise*t/length;
  const along=(y:number)=>length*(y-base)/rise;
  const slot=(height:number,extra=0) => {
    const from = Math.max(-.1,along(height-2.67)-.21);
    const to = Math.min(length+.06,along(height+.68)+.22);
    const width=half+.115+extra;
    return {from,to,width,points:[at(from,-width),at(to,-width),at(to,width),at(from,width)]};
  };
  return {a,b,base,top,length,c,s,steps,half,at,elev,along,slot};
}
export type Flight = ReturnType<typeof run>;
export const entry = run([22.4,24],[11.9,13.5],ground,third,46,1.4);
export const billabong = run([-18.7,-2.1],[-16.5,5.35],upper,third,16,1.28);
export const ocean = run([27.5,5.7],[16.4,-19.8],deep,upper,79,1.37);
export const returnLift = run([18,-6.6],[15,9.3],deep,ground,49,1.36);

export const aquariumOpenings:Plan[] = [ocean,returnLift].map(f =>
  f.slot(-.35,.06).points.map(([u,v]): Point => {
    const [x,,z]=world(u,0,v);
    return [x,z];
  })
);
