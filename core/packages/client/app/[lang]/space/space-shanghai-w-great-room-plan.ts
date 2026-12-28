import { between, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { shift } from './space-shanghai-magnolia-mall-kit';
import { L2, L3, magnoliaWestGarden, magnoliaWetEdge } from './space-shanghai-magnolia-mall-plan';
import { local, mapped } from './space-shanghai-w-hotel-kit';
import type { Events } from './space-shanghai-w-great-room-kit';

// Cvent 2F/3F plans. Register their escalator banks, then align the angled
// line through the foyer windows to the actual podium edge w[26] -> w[25].
// Local u goes from Great Room 1 to 3. Positive v goes towards the glass.
const bearing = Math.atan2(52.2,22.8)-Math.atan2(39,396);
const axis = mapped(-664.5,322.6,bearing);
export const greatY=L2, megaY=L3;
export const great: Face = (u,y,v) => axis(u,greatY+y,v);
export const mega: Face = (u,y,v) => axis(u,megaY+y,v);
export const greatHead=6.2, megaHead=4.5, wingHead=5.614;
export const greatDoors=[22.334,40.261,58.534];
export const megaDoors=[-35.266,-27.675];
export const left=9.56, right=left+56.5, entry=-14.23, rear=entry-34.8;
// The combined frontage is 1.2 m longer than the three quoted divisions.
// The track centres preserve their ratios on the combined room dimension.
export const lines=[left,left+56.5*17.4/55.3,left+56.5*34.5/55.3,right];
export const west=-16.15, east=west+22.1, north=-45.47, south=north+28.1;
export const split=(south+north)/2;
export const stepCount=36, low=3.51, high=-6.93;
export const lanes=[-16.107,-14.527];
export const voidEdge: Plan=[[high,-16.978],[low+.095,-16.978],[low+.095,-13.656],[high,-13.656]];

function take(points: Plan, span: number) {
  const out=[points[0]];
  for(let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i], w=length(a,b);
    if(w>=span) return [...out,between(a,b,span/w)];
    out.push(b);
    span-=w;
  }
  return out;
}

function toAxis([x,z]: Point): Point {
  const [a,b]=planPoint(axis,0), c=Math.cos(bearing), s=Math.sin(bearing);
  return [(x-a)*c+(z-b)*s,(z-b)*c-(x-a)*s];
}

export function footprint(k: Events) {
  const w=k.outline(1318376930);
  const arc=shift([...magnoliaWetEdge(w).slice(15),w[26]],-.037).reverse();
  const link=shift([w[26],w[27],...magnoliaWestGarden.slice(9,22).map(local)],-.037);
  const pane=take(arc,81.21).map(toAxis);
  const front=take(link,14.21).reverse().map(toAxis);
  front.pop();
  front.push([0,-.041]);
  const jamb=toAxis(take(arc,14.87)[1]);
  const balcony=[...front,jamb];
  const lower=[...balcony,...pane.slice(1)];
  const curtain: Plan=[
    lower[lower.length-1],[72.72,-12.191],[71.54,-21.168],[70.61,-40.77],
    [66.155,-43.53],[66.155,rear-.095],[left-.095,rear-.095],[left-.095,-25.368],
  ];
  // A change in ceiling height follows the recess at the first portal.
  // The tall ceiling never crosses the third-floor slab.
  const seam: Plan=[jamb,[14.793,-8.183],[left-.095,entry],[left-.095,-25.368]];
  const side: Plan=[[-16.629,-13.183],[-20.734,-20.364],[-23.351,-27.684]];
  const core: Plan=[...side,[-19.339,-32.97],[-14.924,-36.338],[-6.817,-36.25],
    [1.709,-33.134],[5.026,-29.863],seam[3]];
  const upper: Plan=[...side,[-25.311,-33.894],[-25.442,-39.846],[-23.438,-45.56],
    [-20.32,-45.56],[west-.095,-43.839],[west+1.439,north-.095],[east-1.401,north-.095],
    [east+.095,north+1.462],[east+.095,-25.368],[left-.337,-25.368],[left-.337,entry+.029],
    [14.716,-8.144],jamb];
  return {
    lower,balcony,jamb,curtain,seam,core,upper,
    deck:[...lower,...curtain.slice(1),...core.slice(0,-1).reverse()],
    vault:[...pane.slice(1),...curtain.slice(1),...seam.slice(0,-1).reverse()],
    soffit:[...balcony,...seam.slice(1),...core.slice(0,-1).reverse()],
    sky:[...balcony,...upper.slice(0,-1).reverse()],
  };
}
export type Halls=ReturnType<typeof footprint>;
