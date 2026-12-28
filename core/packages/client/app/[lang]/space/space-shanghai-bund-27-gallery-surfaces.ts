import type { Face, Plan } from './space-shanghai-block';
import { back, corridor, end, flank, front, ground, lid, limit, main, middle,
  pitch, signs, type Kit } from './space-shanghai-bund-27-gallery-kit';

// Bound the herringbone to the mitred frame in each room. Horizontal and
// vertical 5:1 pairs tile on the (-1,1), (5,5) lattice, rotated 45 degrees.
function parquet(k:Kit,x0:number,x1:number) {
  const {m,tri,rect}=k,w=x1-x0,h=back-front;
  const wall=(x0+x1)/2;
  for(const [a,b,mat] of [[0,.069,m.timber],[.069,.086,m.shadow],[.086,.151,m.polish],[.151,.177,m.walnut]] as const){
    for(const s of signs) {
      rect(ground,wall+s*(w-a-b)/2,-middle,0,b-a,h-2*a,mat,.57);
      rect(ground,wall,-middle+s*(h-a-b)/2,0,w-2*b,b-a,mat,.57);
    }
  }
  const v=.178,l=x0+v,r=x1-v,t=front+v,b=back-v;
  const scale=.116/Math.SQRT2;
  function plank(a:number,c:number,du:number,dv:number,i:number,j:number) {
    const e=.0065,u=a+du-e,q=c+dv-e;
    let pts:Plan=[[a+e,c+e],[a+e,q],[u,q],[u,c+e]];
    pts=pts.map(([x,y])=>[wall+(x-y)*scale,middle+(x+y)*scale]);
    for(const [axis,dir,boundary] of [[0,1,l],[0,-1,r],[1,1,t],[1,-1,b]]) {
      const dst:Plan=[];
      for(let i=0;i<pts.length;i++) {
        const p=pts[i],q=pts[(i+1)%pts.length],d=p[axis]-boundary,f=q[axis]-boundary;
        if(d*dir>=0)dst.push(p);
        if(d*f<0)dst.push([p[0]+d/(d-f)*(q[0]-p[0]),p[1]+d/(d-f)*(q[1]-p[1])]);
      }
      if(dst.length<3)return;
      pts=dst;
    }
    const variation=Math.abs(i*331+j*41+i*j*19+du*7)%11;
    const mat=variation<3?m.polish:variation<7?m.oak:m.grain;
    const p=pts[0];
    for(let j=2;j<pts.length;j++){
      const u=pts[j-1],v=pts[j];
      const area=(u[1]-p[1])*(v[0]-p[0])-(u[0]-p[0])*(v[1]-p[1]);
      if(area>1e-7)tri(mat,[p[0],0,p[1]],[u[0],0,u[1]],[v[0],0,v[1]]);
    }
  }
  const n=Math.ceil(w/(4*scale))+3,k0=Math.ceil(h/(20*scale))+1;
  for(let i=-n;i<=n;i++)for(let j=-k0;j<=k0;j++) {
    const x=5*j-i,y=5*j+i;
    plank(x,y,5,1,i,j);
    plank(x+5,y,1,5,i,j);
  }
}

// In the former directors' corridor the surviving floor has two tones.
// A pair of square spirals runs round the perimeter between narrow fillets.
function mosaic(k:Kit){
  const {m,rect,quad}=k;
  const a=-end+.271,b=end-.271,h=-corridor-.283,d=-limit+.283;
  rect(ground,0,-(corridor+limit)/2,0,end*2,limit-corridor,m.floor,.373);
  const key=(f:Face,w:number)=>{
    const n=Math.round(w/.353),p=w/n,v=.0257;
    rect(f,w/2,0,.002,w,.287,m.marble,.304);
    for(const s of signs) {
      rect(f,w/2,s*.147,.004,w,.017,m.noir);
      rect(f,w/2,s*.113,.004,w,.011,m.noir);
    }
    for(let i=0;i<n;i++)for(const [x,y,u,t] of [[0,0,10,1],[9,1,1,6],[3,6,6,1],[3,3,1,3],
      [4,3,3,1],[0,2,1,5],[1,2,1,1],[6,4,1,1],[11,0,1,7]])
      rect(f,p*(i+(x+u/2)/13),v*(y+t/2-3.5),.004,p*u/13,t*v,m.noir);
  };
  for(const s of signs){
    const c=s===1?h:d;
    key((u,v,y=0)=>ground(a+.157+u,c+v,y),b-a-.314);
    key((u,v,y=0)=>ground(s*b-v,d+.157+u,y),h-d-.314);
    for(const x of [a,b]){
      rect(ground,x,c,.002,.312,.312,m.noir);
      rect(ground,x,c,.003,.255,.255,m.marble);
      const pt=(u:number,v:number)=>ground(x+u,c+v,.004);
      quad(m.noir,pt(-.112,0),pt(0,-.112),pt(.112,0),pt(0,.112));
      rect(ground,x,c,.005,.084,.084,m.marble);
    }
  }
}

function plaster(k:Kit,x:number,w:number,h:number,d:number,carved:boolean) {
  const {m,frame,rect,tri}=k;
  rect(lid,x,d,0,w,h,m.plaster,.531);
  for(const [v,t,z,finish] of [[.03,.137,.122,m.coving],[.14,.086,.074,m.plaster],
      [.221,.043,.052,m.coving],[.264,.029,.033,m.plaster],[.389,.024,.031,m.coving],
      [.407,.071,.044,m.plaster],[.475,.022,.035,m.coving]] as const)
    frame(lid,x,d,-.003,w-2*v,h-2*v,z,t,finish);
  if(!carved)return;
  for(const [v,t,z,finish] of [[.807,.042,.027,m.coving],[.849,.095,.064,m.plaster],[.944,.039,.042,m.coving],
      [.986,.061,.036,m.plaster],[1.044,.019,.024,m.coving]] as const)
    frame(lid,x,d,-.007,w-2*v,h-2*v,z,t,finish);
  // Paired facets on the inner plaster bead have a scalloped silhouette.
  for(const s of signs)for(const run of [false,true]) {
    const span=(run?w:h)-1.934;
    const point=(a:number,b:number,z:number)=>run?lid(x+a,d+s*(h/2-.889+b),z):lid(x+s*(w/2-.889+b),d-a,z);
    const n=Math.round(span/.116),p=span/n;
    for(let j=0;j<n;j++) {
      const a=-span/2+(j+.5)*p,peak=point(a,0,.091);
      const q=[point(a-.043*s,0,.054),point(a,-.039,.055),point(a+.043*s,0,.054),point(a,.039,.055)];
      for(let i=0;i<4;i++)tri(m.coving,q[i],q[(i+1)%4],peak);
    }
  }
}

export function surfaces(k:Kit){
  k.rect(ground,0,-(front+limit)/2,-.004,end*2,limit-front,k.m.shadow,.507);
  for(const [a,b] of [[-end,-flank],[-main,main],[flank,end]]){
    parquet(k,a,b);
    plaster(k,(a+b)/2,b-a,back-front,middle,a===-main);
  }
  mosaic(k);
  plaster(k,0,end*2,limit-corridor,(corridor+limit)/2,false);
  for(const x of [-2*pitch,0,2*pitch]){
    const w=x===0?2.232:1.614;
    k.rect(ground,x,-(back+corridor)/2,.001,w,corridor-back,k.m.marble);
    for(const s of signs)
      k.rect(ground,x,-(back+corridor)/2+s*.071,.005,w,.016,k.m.gold);
  }
}
