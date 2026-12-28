import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import { lawnY, pathY, seq, signs, up, type Paint, type Park } from './space-shanghai-bund-parkland-kit';
import type { Vec3 } from './space-state';

// 761660744 / 742 / 743. Aerial photographs show two unequal approaches:
// a planted walk over the long wing, and a fan of steps over the short one.
// Each station records north edge, river edge and height of the walking deck.
type Station = [north:Point,south:Point,y:number];
const west:Station[]=[
  [[-56.4,-3.1],[-50.9,19.1],.708],
  [[-51.8,-1.7],[-48.1,15.6],1.162],
  [[-46,-1.32],[-43.2,12.46],1.884],
  [[-39,-1.68],[-36.79,9.04],2.825],
  [[-30.3,-2.57],[-29.27,6.15],3.98],
  [[-22.8,-3.53],[-22.1,4.11],4.981],
  [[-16.3,-4.3],[-15.79,2.75],5.82],
  [[-11.9,-4.75],[-11.47,1.994],6.326],
  [[-6.2,-5.12],[-6.01,1.36],6.87],
  [[-.44,-5.26],[-.36,1.126],7.026],
  [[5.51,-5.08],[5.36,1.268],6.897],
  [[11.78,-4.873],[10.9,1.875],6.461],
];
const first:Station=[[-58.06,-2.341],[-52.49,19.841],pathY];
const fan:Station[]=[
  west[west.length-1],[[19.29,-4.25],[17.93,3.46],5.064],
  [[27.69,-4.01],[23.26,7.35],3.519],[[36.28,-4.66],[26.32,12.55],1.997],
  [[45.61,-6.86],[27.31,19.83],pathY],
];
function sections(points:Station[],n:number) {
  const spline=(j:0|1)=>new THREE.SplineCurve(points.map(p=>new THREE.Vector2(...p[j])));
  const north=spline(0),south=spline(1);
  const heights=new THREE.SplineCurve(points.map((p,i)=>new THREE.Vector2(i,p[2])));
  return seq(n+1).map((i):Station=>{
    const u=i/n;
    return [north.getPoint(u).toArray(),south.getPoint(u).toArray(),heights.getPoint(u).y];
  });
}
const slope=sections(west,55);
// Ease the last two centimetres of grade into a level lookout at the
// broad crown. The deck, edge profiles and coloured fins share one datum.
const crest=45;
for(let i=crest-2;i<=crest+2;i++)slope[i][2]=slope[crest][2];
const risers=seq(36).map(i=>i+1+2*Math.floor(i/12));
const stair=sections(fan,risers[risers.length-1]);
// Two flat rest landings interrupt the steps. Interpolate the glass and
// lower edge rail against the tread stations rather than a second spline.
for(const [i,end] of risers.entries()) {
  const start=i?risers[i-1]:0;
  for(let j=start+1;j<=end;j++) {
    const progress=(i+(j-start)/(end-start))/risers.length;
    stair[j][2]=stair[0][2]+(pathY-stair[0][2])*progress;
  }
}
const soffit=([,,y]:Station)=>Math.max(.038,y-.71-.187*Math.sin(y*.21));

function rainbowRails(k:Park,deck:Station[]) {
  const {batch,m,finish}=k;
  // Form the balustrade out of folded, two-colour fins. The return faces
  // are deliberately different colours, so the mix changes as one walks.
  const red=finish('poppy enamel',0xd9462b,.156,.412,.781);
  const blue=finish('azure enamel',0x0081bf,.195,.37,.849);
  const green=finish('viridian enamel',0x0ea677,.155,.39,.821);
  const gold=finish('lemon enamel',0xf5bd22,.121,.365,.968);
  const palette=[green,blue,red,gold,m.white,green,blue,gold,red];
  for(const j of [0,1] as const) {
    let dist=0;
    for(let i=1;i<deck.length;i++) {
      const start=deck[i-1],end=deck[i];
      const a=start[j],b=end[j],span=length(a,b);
      const nx=(a[1]-b[1])/span,nz=(b[0]-a[0])/span;
      const at=(s:number,h:number,w=0):Vec3=>[a[0]+s*(b[0]-a[0])+w*nx,
        start[2]+s*(end[2]-start[2])+h,a[1]+s*(b[1]-a[1])+w*nz];
      const inset=j===0?.022:-.022;
      batch(m.alloy).strut(at(-.002,.127),at(1.002,.127),.213,4,.295);
      batch(m.white).strut(at(-.002,1.264),at(1.002,1.264),.169,4,.064);
      const count=Math.max(1,Math.round(span/.151));
      for(let l=0;l<count;l++) {
        const u=(l+.5)/count,d=dist+u*span;
        const phase=Math.floor((d+.79*j)/8.248)%palette.length;
        const left=palette[phase],right=palette[(phase+3)%palette.length];
        const front=palette[(phase+1+l%3)%palette.length];
        const p=(i:number,h:number,w:number)=>at(u+i*.017/span,h,w);
        batch(left).quad(p(-1,.247,.073),p(-1,1.236,.073),p(-1,1.236,-.073),p(-1,.247,-.073));
        batch(right).quad(p(1,.247,-.073),p(1,1.236,-.073),p(1,1.236,.073),p(1,.247,.073));
        for(const sign of signs) {
          const w=.073*sign;
          batch(front).quad(p(sign,.247,w),p(sign,1.236,w),p(-sign,1.236,w),p(-sign,.247,w));
        }
      }
      batch(m.lamp).strut(at(0,1.223,inset),at(1,1.223,inset),.075,4,.044);
      dist+=span;
    }
  }
}

// Continuous soffit. The treads change elevation in discrete steps while
// the folded edge mouldings follow the smooth ramp on both sides.
function underside(k:Park,deck:Station[]) {
  const {m,batch}=k;
  for(let i=1;i<deck.length;i++) {
    const a=deck[i-1],b=deck[i];
    const y=soffit(a),h=soffit(b);
    for(const j of [0,1] as const) {
      const p=up(a[j],y),q=up(b[j],h);
      const u=up(a[j],a[2]+.161),v=up(b[j],b[2]+.161);
      if(j===0)batch(m.alloy).quad(p,u,v,q);
      else batch(m.alloy).quad(q,v,u,p);
      batch(m.dark).strut(p,u,.012);
    }
    for(let t=0;t<5;t++) {
      const p=up(between(a[0],a[1],t/5),y),q=up(between(b[0],b[1],t/5),h);
      batch(m.alloy).quad(p,q,up(between(b[0],b[1],(t+1)/5),h),up(between(a[0],a[1],(t+1)/5),y));
      if(t&&Math.abs(p[0])<16.7)batch(m.dark).strut(p,q,.011);
    }
    if(i%2===0&&Math.abs(a[0][0])<16.7)batch(m.dark).strut(up(a[0],y),up(a[1],y),.019);
  }
}

function stairway(k:Park,stations:Station[],ends:number[],tile:Paint) {
  const {m,batch}=k;
  const low=stations[stations.length-1][2],high=stations[0][2],rise=(high-low)/ends.length;
  for(let i=0;i<ends.length;i++) {
    const a=stations[i?ends[i-1]:0],b=stations[ends[i]],y=high-i*rise;
    const p=up(b[0],y),q=up(b[1],y);
    batch(tile).quad(up(a[0],y),up(a[1],y),q,p);
    batch(m.white).quad(p,q,up(b[1],y-rise),up(b[0],y-rise));
    batch(m.ink).strut(up(b[0],y-.032),up(b[1],y-.032),.016,4,.023);
    if(i%3===2)batch(m.lamp).strut(up(b[0],y-.072),up(b[1],y-.072),.031,4,.032);
  }
}

function raisedBeds(k:Park) {
  const {m,batch}=k;
  const rim=(s:Station,j:number,side:number,inner:boolean) => {
    const span=length(s[0],s[1]),u=j/30,mid=.51+.157*Math.sin(u*10.84-.74);
    const center=span*(side===1?mid:1-mid);
    const width=Math.max(.198,center-1.823);
    const v=(inner?width:.107)/span;
    return between(s[0],s[1],side===1?v:1-v);
  };
  for(const j of signs)for(let i=1;i<=30;i++) {
    const a=slope[i-1],b=slope[i];
    const p=rim(a,i-1,j,false),q=rim(a,i-1,j,true);
    const r=rim(b,i,j,true),s=rim(b,i,j,false);
    const y=a[2]+.239,h=b[2]+.239;
    const strip=batch(m.lawn);
    if(j===1)strip.quad(up(p,y),up(q,y),up(r,h),up(s,h));
    else strip.quad(up(q,y),up(p,y),up(s,h),up(r,h));
    for(const [t,u] of [[q,r],[s,p]]) {
      const start=t===q?y:h,end=t===q?h:y;
      const edge=[up(t,start),up(u,end),up(u,end-.255),up(t,start-.255)] as const;
      if(j===1)batch(m.alloy).quad(...edge);
      else batch(m.alloy).quad(edge[3],edge[2],edge[1],edge[0]);
    }
    batch(m.white).strut(up(q,y),up(r,h),.058,4,.047);
    if(i===1||i===30) {
      const l=i===1?p:r,v=i===1?q:s,top=i===1?y:h;
      const a=j===1?l:v,b=j===1?v:l;
      batch(m.alloy).quad(up(a,top),up(b,top),up(b,top-.238),up(a,top-.238));
    }
    if(i%3===1&&length(p,q)>1.28) {
      const [x,z]=between(q,p,.45);
      k.post(x,y-.096,z,.149,.289,m.dark,.106);
      k.post(x,y+.187,z,.126,.113,m.lamp,.132);
      k.post(x,y+.283,z,.165,.038,m.dark);
    }
  }
}

// Each roof starts below the deck fascia and curls out to a flush line of
// glass set into the lawn. A separate folded grid follows the actual surface.
function roof(k:Park,sections:Station[],side:0|1,ground:Plan,n:number) {
  const {m,batch}=k;
  const curve=new THREE.SplineCurve(ground.map(p=>new THREE.Vector2(...p)));
  const rows=sections.map(([a,b],i)=>{
    const p=side?b:a,end=curve.getPoint(i/(sections.length-1)).toArray() as Point;
    return seq(n+1).map(j=>{
      const t=j/n;
      return up(between(p,end,Math.sin(t*1.414)/Math.sin(1.414)),
        .208+(Math.max(.18,soffit(sections[i])+.184)-.208)*Math.cos(t*Math.PI*.5));
    });
  });
  // Flush gasket ribbons. Their outer edges follow the panes exactly.
  // Keep deep metal profiles only around the perimeter of each skylight.
  const seam=(a:Vec3,b:Vec3,c:Vec3,d:Vec3,offset:number)=>{
    const inward=(p:Vec3,q:Vec3):Vec3=>{
      const d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),f=Math.min(.271,.053/d);
      return [p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])+offset,p[2]+f*(q[2]-p[2])];
    };
    const u:Vec3=[a[0],a[1]+offset,a[2]],v:Vec3=[b[0],b[1]+offset,b[2]];
    if(side===1)batch(m.dark).quad(u,v,inward(b,c),inward(a,d));
    else batch(m.dark).quad(inward(a,d),inward(b,c),v,u);
  };
  for(const row of [rows[0],rows[rows.length-1]]) {
    for(let j=1;j<row.length;j++) {
      const p=row[j-1],q=row[j];
      const a:Vec3=[p[0],.067,p[2]],b:Vec3=[q[0],.067,q[2]];
      batch(m.pane).quad(p,q,b,a);
      if(j>1)batch(m.alloy).strut(a,p,.072);
    }
  }
  for(let i=1;i<rows.length;i++)for(let j=1;j<=n;j++) {
    const a=rows[i-1][j-1],b=rows[i-1][j],c=rows[i][j],d=rows[i][j-1];
    const tile=batch(m.pane);
    if(side===1)tile.quad(a,b,c,d);
    else tile.quad(d,c,b,a);
    if(i%2===1&&i>1)seam(a,b,c,d,.017);
    if(j<n)seam(b,c,d,a,.011);
    else batch(m.alloy).strut(b,c,.118);
    if(i===1)batch(m.alloy).strut(a,b,.105);
    if(i===rows.length-1)batch(m.alloy).strut(c,d,.105);
  }
}

// Close each glass wing behind the inclined fork columns. The ends of the
// panels align with two different edge stations of the flared approaches.
function abutment(k:Park,north:Station,south:Station) {
  const {m,batch}=k;
  const a=north[0],b=south[1];
  const n=Math.ceil(length(a,b)/1.29);
  const h=(u:number)=>soffit(north)*(1-u)+soffit(south)*u+.18;
  const pt=(u:number,y:number)=>up(between(a,b,u),y);
  for(let j=0;j<n;j++) {
    const u=j/n,v=(j+1)/n;
    batch(m.pane).quad(pt(u,.057),pt(v,.057),pt(v,h(v)),pt(u,h(u)));
    batch(m.alloy).strut(pt(u,.237),pt(v,.237),.187,4,.313);
    batch(m.alloy).strut(pt(u,.127),pt(u,h(u)),.071);
    batch(m.alloy).strut(pt(u,2.679),pt(v,2.679),.056);
    batch(m.lamp).strut(pt(u,.446),pt(v,.446),.039);
    if(j===n-1)batch(m.alloy).strut(pt(v,.127),pt(v,h(v)),.071);
  }
}

export function rainbowBridge(k:Park) {
  const {m,batch}=k;
  const tile=heritageFinish(k.finish('fired clay pavers',0xbcb3a3,.027,.736,.088),'paving');
  const lip=sections([first,west[0]],3);
  const deck=[...lip.slice(0,-1),...slope,...stair.slice(1)];
  for(let i=1;i<slope.length;i++) {
    const a=slope[i-1],b=slope[i];
    batch(tile).quad(up(a[0],a[2]),up(a[1],a[2]),up(b[1],b[2]),up(b[0],b[2]));
  }
  stairway(k,[...lip].reverse().map(([a,b,y])=>[b,a,y]),[1,2,3],tile);
  stairway(k,stair,risers,tile);
  underside(k,deck);
  rainbowRails(k,deck);
  raisedBeds(k);
  roof(k,slope.slice(1,36),0,[[-56.1,-7.52],[-46.7,-8.14],[-38,-8.61],
    [-29.1,-8.94],[-20.22,-8.925],[-15.81,-8.044],[-12.69,-6.09]],6);
  roof(k,slope.slice(1,37),1,[[-47,27.1],[-44.85,24.56],[-39.2,21.6],
    [-31.06,18.43],[-21.17,14.21],[-15.73,10.87],[-12.17,7.43],[-10.87,3.56]],9);
  roof(k,[...slope.slice(52),...stair.slice(1)],1,[[6.99,3.29],[7.93,11.71],
    [8.01,23.1],[10.03,27.86],[14.65,27.07],[21.64,23.36],[26.07,19.48]],9);
  roof(k,stair.slice(1),0,[[12.6,-8.87],[17.67,-9.16],[26.95,-9.37],
    [37.46,-9.79],[44.81,-8.64]],4);
  abutment(k,slope[35],slope[36]);
  abutment(k,stair[1],slope[52]);
  for(const side of signs) {
    const x=side*5.42;
    k.post(x,lawnY-.045,-1.78,.348,.229,m.slab,.32,10);
    for(const j of signs)batch(m.alloy).strut([x,.258,-1.78],[x+side*.95,6.121,-1.88+j*2.24],.218,8);
    batch(m.lamp).strut([x-.338,6.008,-3.1],[x-.338,6.008,-.338],.042);
  }
}
