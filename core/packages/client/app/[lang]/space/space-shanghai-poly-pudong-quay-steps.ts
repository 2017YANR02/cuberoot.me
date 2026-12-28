import type { Point } from './space-shanghai-block';
import { balustrade, edge, grade, landing, podium, pt, type QuayKit } from './space-shanghai-poly-pudong-quay-kit';

type Span = [left:number,right:number,z:number];
const side=([l,r,z]:Span,east:boolean):Point => [east?r:l,z];
function cut(a:Span,b:Span,t:number):Span {
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}

// Free-standing folded concrete strings. The visible soffit follows the
// pitch under the stone treads. There is no solid block under either flight.
function segment(k:QuayKit,a:Span,b:Span,lo:number,hi:number,n:number,open:boolean) {
  const {m}=k;
  for(let i=0;i<n;i++) {
    const near=cut(a,b,i/n),far=cut(a,b,(i+1)/n);
    const toe=lo+(hi-lo)*i/n, y=lo+(hi-lo)*(i+1)/n;
    const l=side(near,false),r=side(near,true),L=side(far,false),R=side(far,true);
    const lower=toe-.365,upper=y-.365;
    if(hi!==lo) m.step.quad(pt(l,toe),pt(l,y),pt(r,y),pt(r,toe));
    m.step.quad(pt(l,y),pt(L,y),pt(R,y),pt(r,y));
    if(hi!==lo) {
      const nose=edge(l,r);
      nose.pane(m.trim,.042,nose.span-.042,y-.045,y-.028,.004);
      if(open&&i%3===1) for(const u of [.41,nose.span-.41]) {
        nose.pane(m.lamp,u-.126,u+.126,y-.114,y-.092,.007);
      }
    }
    m.fascia.quad(pt(l,y),pt(l,lower),pt(L,upper),pt(L,y));
    m.fascia.quad(pt(r,y),pt(R,y),pt(R,upper),pt(r,lower));
  }
  m.soffit.quad(pt(side(a,false),lo-.365),pt(side(a,true),lo-.365),
    pt(side(b,true),hi-.365),pt(side(b,false),hi-.365));
  if(open) for(const east of [false,true]) {
    const l=side(a,east),r=side(b,east);
    balustrade(k,l,r,lo+.043,hi+.043);
    m.bronze.strut(pt(l,lo+.038),pt(r,hi+.038),.039,4,.204);
  }
}

export function approach(k:QuayKit,x:number,z:number,w:number) {
  const low:Span=[x-w/2,x+w/2,z-2.274], high:Span=[x-w/2,x+w/2,z];
  segment(k,low,high,grade,podium,6,false);
  for(const t of [x-w/2,x+w/2]) {
    const out=t>x?.097:-.097;
    const a:[number,number]=[t+out,z-2.29], b:[number,number]=[t+out,z];
    k.m.trim.strut(pt(a,grade+.133),pt(b,podium+.081),.195,4,.182);
  }
}

function flight(k:QuayKit,a:Span,b:Span) {
  const {m}=k;
  const l=cut(a,b,.445),r=cut(a,b,.555);
  const mid=(landing+podium)/2;
  segment(k,a,l,podium,mid,15,true);
  segment(k,l,r,mid,mid,1,true);
  segment(k,r,b,mid,landing,15,true);
  const m0=cut(a,b,.49);
  k.box(m.fascia,(m0[0]+m0[1])/2,m0[2],m0[1]-m0[0]-.23,.48,podium-.06,mid-.359);
  k.box(m.trim,(m0[0]+m0[1])/2,m0[2],m0[1]-m0[0]-.198,.53,podium-.02,podium+.123);
}

export function highPlaza(k:QuayKit) {
  const {m,box,disk}=k;
  // Open edge at z=0 shared with the two doors of the E lobby. The lower
  // approach on its east passes under the projecting corner of this landing.
  box(m.step,16.2,-1.5,44.8,3,landing-.37,landing);
  flight(k,[-3.32,.84,-17.22],[-6.2,.62,-3]);
  flight(k,[30.77,35.64,-17.22],[32.61,38.6,-3]);
  balustrade(k,[.62,-2.91],[32.61,-2.91],landing);
  for(const [x,end] of [[-6.146,.067],[38.543,33.474]]) {
    balustrade(k,[x,-2.934],[x,-.051],landing);
    balustrade(k,[x,-.051],[end,-.051],landing);
  }
  const f=edge([.678,-2.944],[32.512,-2.944]);
  f.pane(m.lobby,0,f.span,podium,landing-.362);
  f.band(m.bronze,0,f.span,landing-.572,landing-.35,-.115,.05);
  f.band(m.trim,0,f.span,podium,podium+.185,-.052,.042);
  for(let j=0;j<=20;j++) {
    const u=f.span*j/20;
    f.band(m.silver,u-.042,u+.042,podium+.167,landing-.566,-.123,.04,false);
  }
  for(const x of [1.04,8.85,16.60,24.36,32.134]){
    disk(m.soffit,[x,-2.123],podium-.025,landing-.359,.356,12);
    disk(m.steel,[x,-2.123],podium,podium+.16,.376,12);
  }
  for(const [x0,x1] of [[.68,32.5],[-6.18,.55],[32.74,38.46]]) {
    const n=Math.round((x1-x0)/1.66);
    for(let j=0;j<n;j++) {
      const x=x0+(x1-x0)*(j+.5)/n;
      disk(m.lamp,[x,-1.136],landing-.407,landing-.367,.099,8);
    }
  }
  // The two end screens face the ground-level side walks. Clamp them
  // within the tower seam so there is a clear low route through x=37.2.
  for(const [x,s] of [[.68,-1],[32.50,1]]) {
    const v=edge([x,-2.91],[x,-.021]);
    v.pane(m.lobby,0,v.span,podium+.062,landing-.37);
    v.band(m.silver,1.405,1.488,podium+.023,landing-.366,s*.011-.067,s*.011+.067);
  }
}
