import { arc, floors, pair, range, rect } from './space-bund-rock-museum-kit';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Library } from './space-shanghai-rock-museum-explore-kit';

// David Chipperfield Architects, RAM plans 1, 2, 5 and 6, section BB.
// The south stair turns around a rectangular eye. Only the roof flights
// double back on themselves, under the shorter roof at the Huqiu end.
// Riser counts and the width below are fitted to the existing slab holes.
const edge = 2.74, turn = 4.735, width = 1.04;
const east = 4.63, west = 2.563, top = 4.523;
const heights = [.216, .409, .603, .797, 1.012];

function rails(k: Library, at: (t:number, h:number)=>Vec3, posts: number[], floor=(_t:number)=>-.012) {
  const {g,m}=k;
  for (const h of heights) {
    const w = h>1 ? .052 : .017;
    g.beam(at(0,h),at(1,h),w,m.black,w,h>1);
  }
  for(const t of posts) {
    const base=floor(t);
    g.beam(at(t,base),at(t,1.009),.029,m.black);
    g.box([.049,.015,.049],at(t,base+.019),m.black);
  }
}

// The white structural stair is one closed saw-tooth profile, with narrow
// dark riser faces and projecting terrazzo nosings. Each landing fills the
// outside corner all the way from one flight to the next.
function flight(k: Library, f: Face, span: number, y: number, n: number, rise: number, rounded=false) {
  const {m,box,g}=k;
  const step=span/n, half=width/2;
  // Explicit side panels avoid triangulating collinear stair noses.
  const w=half-.018, end=y+n*rise;
  k.quad(m.plaster,f(0,y-.195,-w),f(span,end-.195,-w),f(span,end-.195,w),f(0,y-.195,w));
  k.quad(m.plaster,f(span,end-.195,w),f(span,end-.195,-w),f(span,end-.042,-w),f(span,end-.042,w));
  for(let j=n-1;j>=0;j--) {
    const v=y+(j+1)*rise, u=j*step;
    const r=u+step, l0=v-rise-.195, l1=v-.195, h=v-.042;
    for(const sign of pair) {
      const d=sign*w;
      const a=f(u,l0,d), b=f(r,l1,d), c=f(r,h,d), e=f(u,h,d);
      if(sign>0) k.quad(m.plaster,a,b,c,e);
      else k.quad(m.plaster,e,c,b,a);
    }
    const heel=j===0?l0:h-rise;
    k.quad(m.plaster,f(u,heel,-w),f(u,heel,w),f(u,h,w),f(u,h,-w));
    k.quad(m.plaster,f(u,h,w),f(r,h,w),f(r,h,-w),f(u,h,-w));
    if(j===0 && rounded) {
      // Eased starter at the foyer end, seen in the photograph facing south.
      const radius=.133;
      const tread:Plan=[[u-.014,-half],[u+step,-half],[u+step,half],
        ...arc(u+radius-.014,half-radius,radius,Math.PI/2,Math.PI,7)];
      const points:Plan=tread.map(([a,b])=>{ const [x,,z]=f(a,0,b); return [x,z]; });
      g.extrude({points,holes:[]},v-.043,.043,m.floor);
      box(f,u+.001,v-rise/2-.021,-.061,.016,rise-.042,width-.126,m.zinc);
    } else {
      box(f,u+step/2-.007,v-.0215,0,step+.014,.043,width,m.floor);
      box(f,u+.001,v-rise/2-.021,0,.016,rise-.042,width-.014,m.zinc);
    }
    box(f,u+.012,v-.01,rounded && j===0 ? -.061 : 0,.011,.021,rounded && j===0 ? width-.174 : width-.052,m.black);
  }
  rails(k,(t,h)=>f(t*span,y+h+rise*t*n,half-.026),[0,.36,.72,1],
    t=>rise*(Math.min(n,Math.floor(t*n)+1)-t*n)-.012);
}

function landing(k: Library, d0: number, d1: number, y: number) {
  const plan = {points:rect(turn,-d1,turn+width,-d0),holes:[]};
  const core = {points:rect(turn+.018,-d1+.018,turn+width-.018,-d0-.018),holes:[]};
  k.g.extrude(core,y-.196,.156,k.m.plaster);
  k.g.extrude(plan,y-.042,.042,k.m.floor);
}

export function museumStair(k: Library) {
  const {g,m}=k;
  // Keep the west return within the existing brick jambs. The stair
  // receives daylight through the two columns of south-facing windows.
  g.box([3.151,floors[5]-floors[0]-.187,.149],[4.228,(floors[5]+floors[0]-.187)/2,-1.403],m.plaster);
  for (const i of range(5)) {
    const low=floors[i], high=floors[i+1], roof=i===4;
    const [a,b,c]=[[6,8,7],[9,10,9],[7,9,7],[7,8,7],[10,0,10]][i];
    const rise=(high-low)/(a+b+c), y1=low+a*rise, y2=y1+b*rise;
    const end=roof?top:west;
    flight(k,localFace(edge,-east-width/2,0),turn-edge,low,a,rise,!roof);
    if(roof) {
      landing(k,top-width,east+width,y1);
      rails(k,(t,h)=>[turn-.006,y1+h,-east+.026+t*(east-top-.052)],[]);
    } else {
      landing(k,east,east+width,y1);
      flight(k,localFace(turn+width/2,-east,Math.PI/2),east-west,y1,b,rise);
      landing(k,west-width,west,y2);
    }
    flight(k,localFace(turn,-end+width/2,Math.PI),turn-edge,y2,c,rise);
    const last=roof?5.695:east+.026;
    rails(k,(t,h)=>[edge-.009,high+h,-end-.026-t*(last-end-.026)],[.5]);
  }

  // Turn the guard along the east edge of the shortened opening.
  const y=floors[5];
  rails(k,(t,h)=>[edge-.009+t*3.053,y+h,-5.695],[0,.36,.7,1]);
}
