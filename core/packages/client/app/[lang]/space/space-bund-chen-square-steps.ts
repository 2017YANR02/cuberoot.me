import type { Material } from 'three';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { SquarePalette } from './space-bund-chen-square';
import { bundChainage, bundChenSteps, bundCrossBands, bundDeckY, bundEastX,
  bundPlazaY, bundTunnelSteps, bundWestX } from './space-bund-promenade-grade';
import { riverStairTreads } from './space-bund-river-stairs-treads';
import { stairRail } from './space-bund-river-stairs-rail';

const curb=.35, clear=6.2, landing=2.3;

// u is distance uphill. The cross section is measured from the inner
// edge of the left kerb. Keep both flights and their rails on one profile.
function stair(g: CityGeometry, m: SquarePalette, f: Face, height: number,
  run: number, lower: number, upper: number, south: boolean) {
  const treads={...m,grate:m.joint,riser:m.wall,edge:m.paving,treads:[m.paving],rub:m.wall,coping:m.wall};
  const first=(run-landing)*lower/(lower+upper), h=height*lower/(lower+upper);
  riverStairTreads(g,treads,f,0,first,0,h,lower,0,clear);
  riverStairTreads(g,treads,f,first+landing,run,h,height,upper,0,clear);
  const slope:Point[]=[[0,0],[first,h],[first+landing,h],[run,height]];
  const rest=(u:number,w:number,mat:Material) => ribbon(g,[f(u,h),f(w,h)],[f(u,h,clear),f(w,h,clear)],mat);
  rest(first,first+.126,m.wall);
  rest(first+.126,first+landing-.126,m.paving);
  rest(first+landing-.126,first+landing,m.wall);
  const centre=slope.map(([u,y])=>f(u,y,clear/2));
  stairRail(g,m,centre,1,'centre',[lower,0,upper]);

  for(const side of [-1,1] as const) {
    const inner=side<0?0:clear, outer=inner+side*curb;
    const gate=south && side===1;
    // At the highest risers the cap still stands proud of the projecting
    // step nose. Return to the 190 mm Jiujiang coping at the upper turn.
    const head=south?.248:.203;
    const top:Point[]=[[0,head],[first,h+head],[first+landing,h+head],[run,height+.19]];
    if(gate)top.push([run+bundChenSteps[1]-bundChenSteps[0],height+.19]);
    const course=(v:number,d:number) => top.map(([u,y])=>f(u,y+d,v));
    const base=top.map(([u])=>f(u,-.069,outer));
    const strip=(a:ReturnType<typeof course>,b:ReturnType<typeof course>,mat:Material)=>
      side>0?ribbon(g,a,b,mat):ribbon(g,b,a,mat);
    if(side===1 || !south) {
      strip(course(outer,-.113),base,m.retaining);
      strip(course(outer,-.094),course(outer,-.113),m.joint);
      strip(course(outer,-.008),course(outer,-.094),m.wall);
    }
    strip(course(outer-side*.008,0),course(outer,-.008),m.paving);
    strip(course(inner+side*.008,0),course(outer-side*.008,0),m.wall);
    strip(course(inner,-.008),course(inner+side*.008,0),m.paving);
    strip(course(inner,-.274),course(inner,-.008),m.wall);
    const end=(u:number,y:number,d:number,a:number,b:number) => ribbon(g,
      [f(u,y,a),f(u,y+d,a)],[f(u,y,b),f(u,y+d,b)],m.wall);
    end(0,0,head,Math.min(inner,outer),Math.max(inner,outer));
    if(!gate)end(run,height,.19,Math.max(inner,outer),Math.min(inner,outer));
    stairRail(g,m,course((inner+outer)/2,0),side,gate?'linkedGuard':south && side<0?'wall':'guard');
  }
}

// The landing opens level onto the upper river walk. Its west kerb turns
// into the return flight to Jiujiang Road, supplied by bundRiverStairs.
function turn(g: CityGeometry, m: SquarePalette, origin: Point) {
  const [a,b]=bundChenSteps;
  const f=(z:number,v:number):[number,number,number]=>[bundWestX(z)-origin[0]-v,bundDeckY(z)-bundPlazaY,z-origin[1]];
  function strip(z0:number,z1:number,v0:number,v1:number,mat:Material) {
    ribbon(g,[f(z0,v0),f(z1,v0)],[f(z0,v1),f(z1,v1)],mat,(along,side)=>{
      const z=along?z1:z0;
      return [bundChainage(z),bundEastX(z)-bundWestX(z)+(side?v1:v0)];
    });
  }
  const rim=curb+clear;
  strip(a,b,rim-.112,rim,m.wall);
  strip(a,b,rim-.149,rim-.112,m.rubber);
  const cuts=[a,...bundCrossBands.flat().filter(z=>a<z && z<b),b];
  for(let i=1;i<cuts.length;i++) {
    const middle=(cuts[i]+cuts[i-1])/2;
    const band=bundCrossBands.some(([left,right])=>left<middle && middle<right);
    strip(cuts[i-1],cuts[i],0,rim-.149,band?m.crossing:m.landing);
  }
}

export function squareSteps(g: CityGeometry, m: SquarePalette, origin: Point) {
  // South: published 8.4 m run, 6.2 m clear, 17 risers and a 2.3 m
  // intermediate rest. North: estimated run from the tunnel forecourt.
  const [end]=bundChenSteps, start=end-8.4;
  const south:Face=(u,y,v=0)=>[bundWestX(start+u)-origin[0]-curb-v,y,start+u-origin[1]];
  stair(g,m,south,bundDeckY(end)-bundPlazaY,8.4,8,9,true);
  turn(g,m,origin);
  const [northEdge,southEdge]=bundTunnelSteps, run=10.8;
  const north:Face=(u,y,v=0)=>{
    const z=northEdge+(southEdge-northEdge)*v/clear;
    // Keep the north kerb on the long wall, clear of the splayed corner.
    const w=bundWestX(Math.max(northEdge,z));
    return [w-origin[0]+u-run,y,z-origin[1]];
  };
  stair(g,m,north,bundDeckY(northEdge)-bundPlazaY,run,12,12,false);
}
