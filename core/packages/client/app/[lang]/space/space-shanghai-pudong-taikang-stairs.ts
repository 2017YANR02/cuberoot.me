import type { Vec3 } from './space-state';
import { halves, hallU, hallV, lobbyDeck, type Kit } from './space-shanghai-pudong-taikang-kit';

const run = 13.44;
const gap = 3.568;
const axis = -18.851;
const half = run/2;
const stepCount = 42;

// The mezzanine is split around a real stair well. The two independent
// tracks share the central balustrade and are traversable in either direction.
export function westStairs(k:Kit) {
  const {m,span,box,quad,bar,wall} = k;
  const near=axis+gap/2, far=axis-gap/2;
  const slab=(x0:number,x1:number,z0:number,z1:number)=>
    span(m.marble,x0,x1,lobbyDeck-.303,lobbyDeck,z0,z1);
  slab(-hallU,hallU,-hallV,far);
  slab(-hallU,hallU,near,0);
  slab(-hallU,-half,far,near);
  slab(half,hallU,far,near);
  const h=lobbyDeck/stepCount, t=run/stepCount;
  for(const side of halves) {
    const z=axis+gap*side/4;
    const lo=z-.709,hi=z+.709;
    for(let n=0;n<stepCount;n++) {
      const a=-half+n*t,b=a+t,y=h*(n+1);
      quad(m.steel,[a,y,lo],[a,y,hi],[b,y,hi],[b,y,lo]);
      quad(m.frame,[a,y-h,lo],[a,y-h,hi],[a,y,hi],[a,y,lo]);
      quad(m.bronze,[a+.004,y+.002,lo],[a+.004,y+.002,hi],[a+.029,y+.002,hi],[a+.029,y+.002,lo]);
      for(const s of halves) {
        quad(m.frame,[a,y-h,z+s*.705],[a,y,z+s*.705],[b,y,z+s*.705],[b,y-h,z+s*.705]);
      }
    }
    for(const s of halves) {
      const y=s<0?0:lobbyDeck;
      box(m.steel,[s*(half+.488),y+.007,z],[.972,.014,1.401]);
      box(m.light,[s*(half+.055),y+.02,z],[.087,.026,1.289]);
    }
    // An enclosed steel soffit rather than exposed step undersides.
    quad(m.frame,[-half,-.185,lo],[half,lobbyDeck-.753,lo],[half,lobbyDeck-.753,hi],[-half,-.185,hi]);
    for(const s of halves) {
      const v=z+.712*s;
      const a:Vec3=[-half,-.185,v],b:Vec3=[half,lobbyDeck-.753,v];
      const c:Vec3=[half,lobbyDeck+.068,v],d:Vec3=[-half,.086,v];
      if(s>0)quad(m.fin,a,b,c,d);else quad(m.fin,d,c,b,a);
    }
  }
  for(const z of [axis-gap/2+.145,axis,axis+gap/2-.145]) {
    const low:Vec3=[-half,.078,z],high:Vec3=[half,lobbyDeck+.078,z];
    const a:Vec3=[-half,.988,z],b:Vec3=[half,lobbyDeck+.988,z];
    quad(m.veil,low,high,b,a);
    bar(m.steel,low,high,.353,.198);
    bar(m.black,a,b,.093,.071);
    bar(m.light,[-half,.213,z],[half,lobbyDeck+.213,z],.173,.034);
    for(const s of halves) {
      const level=s>0?lobbyDeck:0;
      const u=half*s;
      wall(m.veil,[u,z],[u+.663*s,z],level+.052,level+.987);
      bar(m.black,[u,level+.988,z],[u+.653*s,level+.988,z],.093,.079);
      const p=(i:number,outer:number,flank:number):Vec3=>{
        const angle=Math.PI*i/9,r=.315+outer*.039;
        return [u+s*(.653+r*Math.sin(angle)),level+.671+r*Math.cos(angle),z+.043*flank];
      };
      for(let i=0;i<9;i++) {
        for(const d of halves) {
          const a=p(i,d,-1),b=p(i,d,1),c=p(i+1,d,1),e=p(i+1,d,-1);
          if (s*d>0) quad(m.black,a,b,c,e); else quad(m.black,e,c,b,a);
          const f=p(i,-1,d),g=p(i,1,d),q=p(i+1,1,d),t=p(i+1,-1,d);
          if(s*d>0)quad(m.black,t,q,g,f); else quad(m.black,f,g,q,t);
        }
      }
      box(m.steel,[u+.647*s,level+.307,z],[.096,.167,.149]);
      box(m.steel,[u+.411*s,level+.134,z],[.864,.261,.292]);
    }
  }
  // Stone curb and safety screen on the mezzanine. The lower end is
  // guarded across its full width, leaving the top floor exit open.
  for(const s of halves) {
    const z=axis+s*(gap/2+.069);
    box(m.travertine,[-.025,lobbyDeck+.469,z],[run+.201,.949,.156]);
    box(m.steel,[-.025,lobbyDeck+.968,z],[run+.226,.051,.157]);
    box(m.veil,[-.025,lobbyDeck+1.068,z],[run+.184,.15,.027]);
  }
  box(m.travertine,[-half-.104,lobbyDeck+.477,axis],[.206,.961,gap+.125]);
  box(m.steel,[-half-.102,lobbyDeck+.981,axis],[.212,.061,gap+.153]);
  box(m.veil,[-half-.107,lobbyDeck+1.079,axis],[.03,.157,gap+.146]);
}
