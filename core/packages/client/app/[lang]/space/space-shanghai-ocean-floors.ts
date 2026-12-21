import * as THREE from 'three';
import { between, corners, counterclockwise, front, length, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { up } from './space-shanghai-tower-layout';
import { edgeStrip, sheet, type Apartments } from './space-shanghai-residential';
import type ocean from './space-shanghai-ocean.json';

type Tier=typeof ocean.west.tiers[number];
type Balcony=Tier['balconies'][number];

export function loggia(k:Apartments,b:Balcony,floor:number[],index:number,phase:number) {
  const [low,y,window,head,next,lo,hi]=floor;
  const {g,post,trim,glass,white}=k;
  const frontLine=b.front as Plan,rail=b.axis as Plan;
  const top=rail.map(p=>up(p,hi));
  trim.chain(top,.079,4,false,.059);
  post.chain(rail.map(p=>up(p,lo)),.073);
  for(const p of b.posts)post.strut(up(p,lo),up(p,hi),.056);
  for(let i=1;i<rail.length;i++){
    const a=rail[i-1],c=rail[i];
    glass.quad(up(a,lo),up(a,hi),up(c,hi),up(c,lo));
  }
  post.chain(b.drain.map(p=>up(p,y+.009)),.051,4,false,.025);
  const ends=b.sides as Plan[];
  for(const [a,c] of ends){
    const w=length(a,c);
    if(w>1) {
      trim.strut(up(a,hi),up(c,hi),.073);
      post.strut(up(c,y+.036),up(c,hi+.017),.084);
    }
  }
  const cop=frontLine.map(p=>up(p,y+.018));
  white.chain(cop,.096,4,false,.129);
  trim.chain(frontLine.map(p=>up(p,low+.013)),.053,4,false,.053);
  for(const p of b.panes) post.strut(up(p,window),up(p,head),.082);
  post.chain(b.back.map(p=>up(p,y+.114)),.142,4,false,.113);
  post.chain(b.back.map(p=>up(p,head-.071)),.154,4,false,.114);
  const i=Math.floor(rail.length*.5);
  const a=rail[i-1],c=rail[i];
  const mid=between(a,c,.5),rear=between(b.back[i-1] as Point,b.back[i] as Point,.5);
  const f0=front(a,c),r=f0(0,0,1);
  const flip=(r[0]-mid[0])*(rear[0]-mid[0])+(r[2]-mid[1])*(rear[1]-mid[1])>0;
  const f=flip?front(c,a):f0;
  const seed=(phase*79+index*31)%71;
  const full=length(frontLine[0],frontLine[frontLine.length-1])>4.12;
  if(full&&seed%5===2){
    // A few occupied terraces. Keep all furnishings behind the rail
    // and leave a clear passage beside the sliding panels.
    const p=f(.412,y+.628,-.491);
    g.add(new THREE.CylinderGeometry(.341,.341,.058,12),k.timber,p);
    post.strut(f(.412,y,-.491),p,.078,6);
    for (const side of [-1,1]){
      const u=.412+.623*side;
      panel(g,f,[.411,.073,.431],[u,y+.397,-.482],k.timber);
      panel(g,f,[.057,.321,.422],[u+.19*side,y+.63,-.482],k.timber);
      for(const x of [-.179,.179])post.strut(f(u+x,y,-.479),f(u+x,y+.398,-.479),.147);
    }
  }
  if(seed%7===2)k.lamp.strut(f(-.446,next-.256,-.779),f(.446,next-.256,-.779),.085,4,.048);
}

function vertical(k:Apartments,f:Face,w:number,bottom:number,top:number,bays:number,kind:number) {
  const {post,trim,white}=k;
  // The apartment joint is a full-depth wall. The thin dark cap beside
  // the glazing is independent of the external balcony handrail.
  if(kind===1||kind===2||kind===4||kind===6||kind===7) {
    const m=kind===7?trim:white;
    m.strut(f(-w*.5+.123,bottom,0),f(-w*.5+.123,top,0),.314,4,.314);
    sheet(white,f,bottom,top,-w/2,w/2,.022);
    if(kind===4){
      for(const x of [.36,.76])trim.strut(f((x-.5)*w,bottom,.147),f((x-.5)*w,top,.147),.123);
    }
    return;
  }
  if(kind===3)return;
  for(let i=0;i<bays;i++){
    const u=(i/bays-.5)*w;
    const heavy=bays>5 && i%4===0;
    const m=heavy?white:post;
    m.strut(f(u,bottom,heavy?.071:-.006),f(u,top,heavy?.071:-.006),heavy?.245:.069);
  }
  if(w>3.76)trim.strut(f(w/2,bottom,0),f(w/2,top,0),.144);
}

function pierWindow(k:Apartments,f:Face,w:number,lo:number,top:number,kind:number,i:number,phase:number) {
  if(kind===2 || w<1.18)return;
  const n=kind===4?1:Math.max(1,Math.round(w/(kind===6?3.316:4.19)));
  const {post,skin}=k;
  for(let j=0;j<n;j++){
    const width=w/n, u=kind===4?w*.06:((j+.5)/n-.5)*w;
    const half=kind===4?w*.2:Math.min(1.289,width*(kind===6?.374:.27));
    const y=kind===4?lo:lo+(kind===7?.376:.486);
    const h=kind===4?top:top-.188;
    const base=phase*11+j*3;
    sheet(skin,f,y,h,u-half,u+half,.078,base,i+.132,base+2,i+.947);
    post.strut(f(u,y,.112),f(u,h,.112),.073);
    for(const v of [y,h]) post.strut(f(u-half,v,.114),f(u+half,v,.114),.079);
    if(kind===4||width>3.91){
      const x=u-half+.038;
      post.strut(f(x,y,.091),f(x,h,.091),.071);
    }
  }
}

export function floorStack(k:Apartments,tier:Tier,seed:number) {
  const {g,skin,white,trim,post}=k;
  const points=corners(tier.slab as Plan);
  const e=tier.edge as Plan;
  const reverse=counterclockwise(e)!==e;
  const bottom=tier.floors[0][1],top=tier.floors[tier.floors.length-1][4]-.164;
  for(const [i,level] of tier.floors.entries()){
    g.extrude({points},level[0],level[1]-level[0],k.plaster);
    for(const [j,b] of tier.balconies.entries())loggia(k,b,level,i+tier.level,j*3+seed);
  }
  let u=seed*73;
  for(const [j,a] of e.entries()){
    const b=e[(j+1)%e.length], span=length(a,b);
    const f=reverse?front(b,a):front(a,b);
    const kind=tier.side[j];
    const bays=Math.max(1,Math.round(span/1.413));
    vertical(k,f,span,bottom,top,bays,kind);
    for(const [i,level] of tier.floors.entries()){
      const [,y,lo,hi,next]=level;
      const floor=i+tier.level;
      if(kind===1||kind===2||kind===4||kind===6||kind===7){
        pierWindow(k,f,span,lo,hi,kind,floor,seed+j);
      }else{
        const m=kind===5?k.cap:skin;
        sheet(m,f,y,hi,-span/2,span/2,0,u,floor+.036,u+bays,floor+.956);
        const wall=kind===5?trim:white;
        edgeStrip(wall,f,span,(hi+next-.183)*.5,.02,.211,next-hi-.132);
        if(kind!==3) {
          edgeStrip(wall,f,span,y+.018,.036,.185,.253);
          edgeStrip(post,f,span,hi-.032,.028,.119,.062);
        }
      }
    }
    u+=bays;
  }
}
