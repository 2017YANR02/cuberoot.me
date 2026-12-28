import type { Plan, Point } from './space-shanghai-block';
import { ellipse, grade, pi, type Shop } from './space-shanghai-pudong-lmall-kit';

// Ten shopping decks. A taller first storey meets the office podium level,
// then eight equal pitches land at the documented 51 m cinema floor.
// Leave double height above the cinema before the walkable roof garden.
export const levels = [0,7,12.5,18,23.5,29,34.5,40,45.5,51,61.8];
export const deck = (n: number) => grade + levels[n-1];
export const roof = deck(11), stage = deck(5);
export const south: Point = [5.85,18.6], north: Point = [-1.55,-42.7];
export const oculus = ellipse(...south,14.2,22.4,44);
export const shortBank = {x:-12.75, start:10, end:20.2, spacing:1.87};
export const express = {x:25.32, start:-22.3, end:18.64, spacing:1.87};
export const bankHalf = 1.88;
export function rect(x0: number,z0: number,x1: number,z1: number): Plan {
  return [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
}

// The express pair rises from the fashion hall at 1F to the second ground
// floor at 5F. Its headroom cut travels along the bank on levels 2 to 4.
export function expressCut(floor: number): [number,number] {
  const {start,end}=express, slope=(end-start)/(stage-grade);
  const z=start+levels[floor-1]*slope;
  return [z-7.5, floor===5 ? end : z+2.86];
}
export function atrium(n: number, department: boolean): Plan {
  const [x,z]=department?north:south;
  const a=department?14.62:14.2, b=department?16.2:22.4;
  const count=department?36:40;
  return Array.from({length:count}, (_,i) => {
    const t=i*2*pi/count;
    const wave=department ? 1.61*Math.cos(3*t+n*.88)+.54*Math.sin(2*t+.57*n)
      : .51*Math.sin(3*t-n*.75)+.33*Math.cos(t+.81*n);
    return [x+(a+wave)*Math.cos(t),z+(b+wave)*Math.sin(t)];
  });
}

export function floors(k: Shop) {
  const {m,outline}=k, f=k.frame();
  const thickness=.39;
  for (let n=1;n<=11;n++) {
    const holes: Plan[]=[];
    if (n===11) holes.push(oculus);
    if (n>1&&n<11) {
      if (n!==5) holes.push(atrium(n,false));
      if (n<=4) holes.push(atrium(n,true));
      const {x,start,end}=shortBank;
      holes.push(rect(x-bankHalf,start,x+bankHalf,end));
      if (n<=5) {
        const [a,b]=expressCut(n);
        holes.push(rect(express.x-bankHalf,a,express.x+bankHalf,b));
      }
    }
    f.slab(n===11?m.paving:m.stone,outline,deck(n)-thickness,thickness,holes);
  }
}
