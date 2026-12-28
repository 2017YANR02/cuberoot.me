import type { Material } from 'three';
import { block, length, localFace, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { exteriorFinish } from './space-shanghai-finishes';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { wireNet } from './space-shanghai-tennis';
import type { Vec3 } from './space-state';

// Two separate survey axes. The dock to the east has been cut short at
// Tianzhang Road. All heights in the working frames use the dock sill as 0.
const origin: Point = [1654, 151];
export const apron = .27;
export const signs = [-1, 1] as const;
export const easternLimit = (z: number) => 1721.36 - .042*z;
export const local = ([x,z]: Point): Point => [x-origin[0],z-origin[1]];
export const street: Face = (x,y,z=0) => [x-origin[0],y+apron,z-origin[1]];

function basin(cx: number, cz: number, slope: number, r: number, n: number, s: number, depth: number) {
  const map=localFace(cx,cz,Math.atan(slope));
  const at: Face=(x,y,z=0)=>{
    const [u,,v]=map(x,y,z);
    return street(u,y,v);
  };
  const plan=(gap=0): Plan => [
    planPoint(map,-r-gap,n-gap),planPoint(map,r+gap,n-gap),
    planPoint(map,r+gap,s+gap),planPoint(map,-r-gap,s+gap),
  ];
  return { at,map,r,n,s,depth,plan };
}

// The 2024 municipal plan puts the western centre line 6.5 m west of
// the approximate OSM shed. Centre the building between the sheet piles.
export const first=basin(1631.65,164.6,.0483,18,-107.4,77.6,10.4);
export const second=basin(easternLimit(151.18)-22.82*Math.hypot(1,.042),151.18,.042,22,-95.47,94.86,10.9);
export type Basin = typeof first;
export const bundYangpuDockOpenings: Plan[] = [first.plan(),second.plan()];

// Outward faces of the long walls. The depth argument increases away
// from the centreline. A positive horizontal axis always reads left to right.
export function flank(f: Face, side: number, x: number): Face {
  return (u,y,d=0) => f(side*(x+d),y,-side*u);
}
export function back(f: Face, z: number): Face {
  return (u,y,d=0) => f(-u,y,z-d);
}

// Rectangular sections given by their limits. Runs embedded in an
// adjacent section omit the two hidden caps on that axis.
export function section(m: Members, f: Face, l: number, r: number, b: number, t: number,
  n: number, s: number, joint?: 'x'|'y'|'z') {
  const A=f(l,b,n), B=f(r,b,n), C=f(r,b,s), D=f(l,b,s);
  const a=f(l,t,n), c=f(r,t,s), d=f(l,t,s), e=f(r,t,n);
  if (joint!=='x') {
    m.quad(D,d,a,A,s,b,n,t);
    m.quad(B,e,c,C,n,b,s,t);
  }
  if (joint!=='z') {
    m.quad(C,c,d,D,r,b,l,t);
    m.quad(A,a,e,B,l,b,r,t);
  }
  if (joint!=='y') {
    m.quad(a,d,c,e,l,n,r,s);
    m.quad(A,B,C,D,n,l,s,r);
  }
}

export function rod(m: Members,f: Face,a: Vec3,b: Vec3,w: number,h=w) {
  m.strut(f(...a),f(...b),w,4,h);
}

export function deck(m: Members,f: Face,l: number,r: number,y: number,n: number,s: number) {
  m.quad(f(l,y,n),f(l,y,s),f(r,y,s),f(r,y,n),l,n,r,s);
}

// Dark vertical pickets appear on the station bridge and the working
// platform. The old docks have much longer sections of pipe fence.
export function rail(m: Members,f: Face,l: number,r: number,y: number,z: number,solid=false,high=1.12) {
  const spans=Math.ceil((r-l)/(solid ? 1.82 : 3.12));
  const pitch=(r-l)/spans;
  for (let i=0;i<=spans;i++) {
    const x=l+i*pitch;
    rod(m,f,[x,y-.008,z],[x,y+high,z],solid?.049:.064);
    if (solid && i<spans) {
      const count=Math.ceil(pitch/.135);
      for (let j=1;j<count;j++) {
        const u=x+pitch*j/count;
        rod(m,f,[u,y+.092,z],[u,y+high-.027,z],.019,.028);
      }
    }
  }
  for (const h of solid?[.1,high]:[.375,.744,high]) {
    const w=h===high?.056:.031;
    rod(m,f,[l-.02,y+h,z],[r+.02,y+h,z],w,w*.85);
  }
}

export type Yard = ReturnType<typeof makeYard>;
export function makeYard(lots: Lot, material: MaterialFactory) {
  const { g,outline,finish,group }=block('Yangpu dry docks',origin,lots,material);
  const shell=outline(1370141325);
  if (shell.length!==4 || Math.abs(length(shell[0],shell[1])-32)>1 ||
      Math.abs(length(shell[0],shell[3])-71)>1 || Math.abs(shell[0][0]+30.2)>.9) {
    throw Error('Check Dock 1 shed against the Yangpu site plan');
  }
  const batch=(mat: Material)=>new Members(g,mat);
  const m={
    concrete:batch(exteriorFinish(finish('Wharf deck',0xada79b,.026,.92,.026),'tarmac')),
    edge:batch(exteriorFinish(finish('Concrete cap',0x948e82,.036,.92,.015),'dash')),
    floor:batch(finish('Dock floor',0x81786c,.059,.83,.012)),
    piles:batch(finish('Old steel',0x74675e,.32,.84,.014)),
    blue:batch(finish('Faded pile paint',0x74828b,.31,.79,.012)),
    rust:batch(finish('Oxide',0x894e33,.197,.876,.011)),
    gate:batch(finish('Caisson steel',0x46505b,.34,.69,.019)),
    iron:batch(finish('Ironwork',0x35383b,.436,.518,.034)),
    black:batch(finish('Dark rails',0x1f252c,.269,.635,.028)),
    steel:batch(finish('Galvanised steel',0xb2b7b7,.553,.338,.113)),
    pearl:batch(finish('Folded white sheet',0xe1e3e2,.273,.453,.123)),
    white:batch(finish('Workroom lining',0xe4e4dc,.071,.695,.147)),
    panels:batch(exteriorFinish(finish('Metal lining',0x756663,.33,.62,.023),'aluminium')),
    enamel:batch(finish('Ivory enamel',0xe1c99e,.288,.474,.104)),
    enamelRed:batch(finish('Fire pipes',0xb83320,.31,.412,.092)),
    yellow:batch(finish('Ochre crane',0xe5a52d,.214,.579,.106)),
    slab:batch(finish('Pale platform',0xc0bfb9,.137,.567,.084)),
    silt:batch(finish('Sediment',0x74604b,.017,.918,.018)),
    umber:batch(finish('Wet silt',0x514338,.058,.66,.023)),
    darkGlass:batch(finish('Smoked lites',0x2c414c,.375,.206,.067)),
    clear:batch(regentGlass(finish('Observation glass',0x86aeb9,.211,.112,.008))),
    mesh:batch(wireNet(finish('Screening',0xe7e9e7,.351,.441,.132))),
    water:batch(reflectivePool(finish('Dock 2 rainwater',0x535d55,.26,.267,.006))),
    light:batch(finish('Task lamps',0xfff4df,.061,.356,1.44)),
  };
  const build=()=>{
    for (const part of Object.values(m)) part.flush();
    return group();
  };
  return { g,m,build };
}
