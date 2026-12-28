import type { Material } from 'three';
import { between, type Face, type Plan } from './space-shanghai-block';
import { along } from './space-shanghai-w-great-room-envelope';
import { repeat, tau, type Events } from './space-shanghai-w-great-room-kit';
import { great, greatDoors } from './space-shanghai-w-great-room-plan';

// The entrance artwork by Studio Ongarato is an agamograph, not a
// conventional printed wall. Clip each motif to alternating metal folds
// so the two compositions separate naturally as one walks past.
function clip(path: Plan,x: number,side: number): Plan {
  const out: Plan=[];
  for(let i=0;i<path.length;i++) {
    const a=path[i], b=path[(i+1)%path.length];
    const da=side*(a[0]-x), db=side*(b[0]-x);
    if(da>=0)out.push(a);
    if(da*db<0)out.push(between(a,b,da/(da-db)));
  }
  return out;
}

function relief(k: Events,f: Face) {
  const {m,batch,box}=k;
  const w=9.619, count=38, pitch=w/count;
  const x0=-w/2, low=.472, h=4.36;
  const profile=(index: number,side: number,u: number,y: number,z=0)=>{
    const t=(u-x0-index*pitch)/pitch;
    const x=x0+pitch*(index+.5*(t+side));
    const depth=.262+.323*(1-(x/(w/2))**2)+.134*(side?1-t:t);
    return f(x,low+y,depth+z);
  };
  for(let side=0;side<2;side++)for(let i=0;i<count;i++) {
    const a=x0+i*pitch,b=a+pitch;
    const p=(u: number,y: number)=>profile(i,side,u,y);
    batch(side?m.brass:m.mirror).quad(p(a,0),p(b,0),p(b,h),p(a,h));
    for(const y of [0,h]) {
      const line=batch(y?m.pearl:m.gold);
      line.strut(p(a,y),p(b,y),.034);
    }
  }
  for(const s of [-1,1])box(f,[.107,h+.117,.219],[s*(w+.059)/2,low+h/2,.244],m.gold);
  for(const y of [low-.093,low+h+.093]) box(f,[w+.157,.122,.604],[0,y,.447],m.brass);

  function motif(path: Plan,paint: Material,side: number,z: number) {
    const xs=path.map(p=>p[0]), i0=Math.floor((Math.min(...xs)-x0)/pitch);
    const i1=Math.floor((Math.max(...xs)-x0)/pitch);
    for(let i=Math.max(0,i0);i<=Math.min(count-1,i1);i++) {
      const a=x0+i*pitch, b=a+pitch;
      const poly=clip(clip(path,a,1),b,-1);
      if(poly.length<3)continue;
      const p=poly.map(([x,y])=>profile(i,side,x,y,z));
      for(let j=2;j<p.length;j++) {
        const [[ax,ay],[bx,by],[cx,cy]]=[poly[0],poly[j-1],poly[j]];
        const d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
        if(Math.abs(d)<1e-6)continue;
        batch(paint).triangle(p[0],p[d>0?j-1:j],p[d>0?j:j-1]);
      }
    }
  }
  function ellipse(x: number,y: number,a: number,b: number,t: number,paint: Material,side: number,z: number,n=10) {
    const c=Math.cos(t),s=Math.sin(t);
    motif(repeat(n,i=>{
      const u=a*Math.cos(i*tau/n),v=b*Math.sin(i*tau/n);
      return [x+c*u-s*v,y+s*u+c*v];
    }),paint,side,z);
  }
  // A sweep of large qipao flowers faces guests arriving from the lifts.
  for(const [i,[u,y,r]] of [[-3.47,1.139,.93],[-1.686,2.93,1.19],[.146,1.483,1.24],[2.691,2.77,1.23],[3.791,.87,.72]].entries()) {
    for(let j=0;j<7;j++) {
      const t=j*tau/7+.223*i;
      const paint=[m.garnet,m.lilac,m.sienna][(i+j%2)%3];
      ellipse(u+r*.569*Math.cos(t),y+r*.569*Math.sin(t),r*.481,r*.251,t,paint,0,.0056+.003*(j%3));
    }
    ellipse(u,y,.276*r,.276*r,0,m.gold,0,.016);
    ellipse(u,y,.095*r,.095*r,0,m.plum,0,.02);
  }
  // The opposite facets carry a stylised period portrait and fan rays.
  for(const side of [-1,1])for(let j=0;j<5;j++) {
    const x=side*(2.076+.546*j);
    motif([[side*.898,.359],[x-.166,3.984],[x+.166,3.984]],j%2?m.sienna:m.gold,1,.004);
  }
  motif([[-2.397,.042],[-1.068,1.31],[.516,1.55],[1.983,.042]],m.plum,1,.008);
  ellipse(-.31,2.664,1.082,1.371,.106,m.black,1,.012,18);
  ellipse(.212,2.538,.657,.937,.151,m.cream,1,.017,14);
  motif([[.687,2.944],[1.09,2.404],[.716,2.357]],m.cream,1,.018);
  ellipse(-.165,3.303,1.095,.499,.393,m.black,1,.021);
  ellipse(.474,2.812,.192,.033,.086,m.black,1,.025);
  ellipse(.775,2.064,.127,.052,-.176,m.garnet,1,.028);
  for(let i=0;i<7;i++)ellipse(-.487,2.369-i*.137,.055,.066,0,m.china,1,.031,6);
  motif([[-.791,1.703],[.488,1.713],[.758,1.231],[-.902,1.128]],m.garnet,1,.035);
}

export function entranceMirror(k: Events) {
  relief(k,along(great,[greatDoors[0]+3.925,-8.57],[greatDoors[1]-3.914,-8.123]));
}
