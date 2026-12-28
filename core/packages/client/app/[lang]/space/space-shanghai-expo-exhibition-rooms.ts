import { bridge, flanks, ground, portalHead, sides, type Pavilion } from './space-shanghai-expo-exhibition-kit';

// The 9 m service strips separate halls from the atrium. The floor
// plans fix the ordering and areas, but do not dimension the jambs.
// https://www.dlg-expo.com/upload/dlg.pdf#page=3 (plans, pp. 3–4)
// https://www.dlg-expo.com/upload/dlg.pdf#page=10 (areas, pp. 10–13)
function reserve(name: string, centre: number, area: number) {
  const half = area/17.2;
  const inward = centre < 0 ? 1 : -1;
  const door = centre+inward*(half-1.95);
  return { name, centre, half, door, inward };
}

export const lounges = [
  reserve('V1',-13.13,75), reserve('V2',13.13,75),
];

export const meetings = [
  reserve('12',-68.58,80), reserve('15',-6.46,100),
  reserve('16',9.47,100), reserve('17',69.35,80),
];
export type EventRoom = ReturnType<typeof reserve>;
export const clearRoomHeight = 3.58;

// Recesses with a full back wall, clear floor and overhead lintel.
// There is no hidden mass or glass across an open leaf.
export function servicePier(kit: Pavilion, a: number, b: number, upper: boolean) {
  const { m, box, label, vertical } = kit;
  const wall = upper ? m.ivory : m.dark;
  const x = upper ? 36 : 0, dir = upper ? 1 : -1;
  const h = upper ? bridge : ground;
  const top = upper ? bridge+clearRoomHeight : portalHead;
  const make = (d0: number, d1: number, z0: number, z1: number, low=h, high=top) => {
    const l = x+dir*d0, r = x+dir*d1;
    box(wall,Math.min(l,r),Math.max(l,r),z0,z1,low,high);
  };
  let cursor = a;
  for (const room of upper ? meetings : lounges) {
    const { centre, half, door, name, inward } = room;
    if (centre<a || centre>b) continue;
    const n = centre-half, s = centre+half;
    make(0,9,cursor,n);
    make(8.8,9,n,s);
    make(0,.2,n,door-1.06);
    make(0,.2,door+1.06,s);
    make(0,.2,door-1.06,door+1.06,h+2.47,top);
    if (!upper) make(.2,8.8,n,s,h+clearRoomHeight);
    cursor = s;
    const f = flanks(-dir,x,door);
    const u = dir*inward*-1.722;
    vertical(m.graphite,f,u-.525,u+.525,h+1.66,h+2.403,.046);
    label(m.ice,f,name,u,h+2.033,.059,.698,.464);
    vertical(m.steel,f,-1.14,1.14,h+2.433,h+2.54,.015);
    for (const sign of sides) {
      vertical(m.steel,f,sign*1.14,sign*1.012,h,h+2.436,.015);
      const j = door+sign*1.016, edge = x+dir*1.17;
      const lo = Math.min(x+dir*.178,edge), hi = Math.max(x+dir*.178,edge);
      box(m.wood,lo,hi,j-.035,j+.035,h+.025,h+2.426);
      const z = j-sign*.082;
      m.steel.strut([edge-dir*.122,h+.893,z],[edge-dir*.122,h+1.384,z],.049,5);
      m.steel.strut([edge-dir*.122,h+1.024,j],[edge-dir*.122,h+1.024,z],.051);
    }
  }
  make(0,9,cursor,b);
}
