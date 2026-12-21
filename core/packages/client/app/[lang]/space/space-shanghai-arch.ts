import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { length, panel, type Lot, type Plan, type Point } from './space-shanghai-block';
import { apartmentPool, outside, sheet } from './space-shanghai-residential';
import { archSection } from './space-shanghai-arch-section';
import { archHouses } from './space-shanghai-arch-houses';
import { up } from './space-shanghai-tower-layout';
import layout from './space-shanghai-arch-towers.json';

function towers(key:string,section:keyof typeof layout){
  const b=layout[section];
  return {key,ways:[b.way],build(lots:Lot,material:MaterialFactory){
    const k=archSection('Shanghai Arch '+section,b.anchor,lots,material);
    const {g,slab,guard,sand,travertine,bronze}=k;
    const north=section==='north';
    function gateAt(q:{edge:number[][];n:number[]}){
      const [a,c]=q.edge as Plan;
      return b.gates.find(({portal})=>{
        const p=portal[0] as Point;
        return Math.abs((p[0]-a[0])*q.n[0]+(p[1]-a[1])*q.n[1])<.1
          &&length(p,a)+length(p,c)<length(a,c)+.05;
      });
    }
    for(const unit of b.towers){
      const rear='rear'in unit?unit.rear:undefined;
      const top=unit.grid.at(-1)!;
      slab({xz:unit.plan,y:[0,unit.grid[0]]},sand);
      for(const q of unit.faces){
        const gate=gateAt(q);
        k.surface(q,rear?.i===q.i?[unit.grid[0],rear.bottom]:unit.grid,north?'north':'main',gate);
      }
      slab({xz:unit.plan,y:[top-.08,top+.034]},k.concrete);
      guard(unit.guard,top+.034,unit.h[1],true,false);
      slab(unit.core,k.shade);
      for(const p of unit.frame)slab(p,k.stone);
      k.lamp.chain(unit.light as Vec3[],.048);
      for(const rail of unit.balconies){
        const prow=rail.prow as Plan;
        for(let i=rail.start-1;i<rail.end;i++){
          const y=unit.grid[i];
          slab({xz:rail.deck,y:[y-rail.depth,y]},k.concrete);
          // Keep a white stone nosing over the curved edge. The glass
          // returns to the window line at both ends, including the short sides.
          const [a,b]=rail.lip;
          (north?k.white:travertine).chain(prow.map(p=>up(p,y+(a+b)*.5)),.157,4,false,b-a);
          bronze.chain(prow.map(p=>up(p,y+a-.027)),.11,4,false,.048);
          guard(rail.rail,y,y+rail.h);
        }
      }
      if(rear){
        const palette=[sand,k.shade,k.alloy,k.cladding,k.dark,k.rose];
        rear.face.forEach((p,i)=>slab(p,palette[i%palette.length]));
        for(const p of rear.stone)slab(p,k.stone);
        for(const p of rear.fins)slab(p,k.dark);
        for(const p of rear.slats)slab(p,k.alloy);
      }
    }
    // These mapped parts connect consecutive towers. Shared longitudinal
    // faces are suppressed below the lower roof only.
    for(const q of b.links){
      const h=q.grid.at(-1)!;
      slab({xz:q.plan,y:[0,q.grid[0]]},k.concrete);
      slab({xz:q.plan,y:[h-.113,h+.04]},k.dark);
      for(const side of q.faces)k.surface(side,q.grid,'link',gateAt(side));
      for(const edge of q.end){
        const [p,r]=edge.edge as Plan;
        const n=[(p[0]+r[0])/2-edge.centre[0],(p[1]+r[1])/2-edge.centre[1]];
        const w=length(p,r),[lo,hi]=edge.y;
        sheet(travertine,outside(p,r,n),lo,hi,-w/2,w/2,0,0,lo,w,hi);
      }
    }
    for(const gate of b.gates){
      k.entrance(gate);
      slab({xz:gate.cover.xz,y:[0,gate.rise[0]-.012]},sand);
      for(const p of gate.piers)slab(p,k.stone);
      const [a,d]=gate.portal as Plan,w=length(a,d);
      for(const [i,p] of gate.axes.entries()){
        const n=[p[0]-a[0],p[1]-a[1]];
        const r=(d[0]-a[0])/2,s=(d[1]-a[1])/2;
        const f=outside([p[0]-r,p[1]-s],[p[0]+r,p[1]+s],n);
        panel(g,f,[w+1.43,gate.rise[i],.349],[0,gate.rise[i]/2,0],k.stone);
      }
    }
    if('court'in b){
      const court=b.court;
      for(const p of court.frame)slab(p,sand);
      slab(court.glass,k.foyer);
      for(const p of court.bars)bronze.strut(up(p,court.glass.y[0]),up(p,court.glass.y[1]),.092);
      bronze.chain(court.bars.map(p=>up(p,court.barY)),.104);
      for(const p of court.screen)slab(p,k.dark);
      for(const p of court.basin)slab(p,sand);
      slab(court.pool,apartmentPool(k));
      for(const [a,b] of court.jets as Vec3[][])k.glass.strut(a,b,.082,6);
    }
    return k.finishSection();
  }};
}

export const archSites=[
  towers('archNorth','north'),towers('archMiddle','middle'),towers('archSouth','south'),
  {key:'archHouses',ways:[1429697369,1429697370,1429697371,1429697372,1429697354,1429697373],build:archHouses},
];
