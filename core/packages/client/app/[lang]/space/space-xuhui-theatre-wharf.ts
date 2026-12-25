import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade, slattedSeat } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { between, ease, heading, mix, plaza, right } from './space-xuhui-survey';
import { cableRail, quayLamp, rescue } from './space-xuhui-theatre-pier';
import { shoreline } from './space-xuhui-theatre-square';
import { tidalMargin } from './space-xuhui-theatre-tidal';

// Restored wharf at Gate M. Keep the dry promenade at the top of the
// seawall separate from the low tidal inlet and the outer timber deck.
const north=194.639,south=409.719,width=15.463;
const y=.327;
const point=(a:Point,h:number):Vec3=>[a[0],h,a[1]];
export const inner=(z:number):Point=>[304.74+.02602*(z-194.14)-width,z];
const edge=(z:number,d=width):Point=>[inner(z)[0]+d,z];
export function shore(z:number):Point{
  let j=1;
  while(j<shoreline.length-1&&z>shoreline[j][1])j++;
  const a=shoreline[j-1],b=shoreline[j];
  return between(a,b,(z-a[1])/(b[1]-a[1]));
}
const brow=(z:number,center:number,range:number)=>ease(1,0,Math.abs(z-center)/range);
const grade=(z:number,d:number)=>{
  const lift=brow(z,299.431,11.874)*1.131+.684*brow(z,317.602,8.363);
  return y+lift*(1-ease(2.15,12.374,d));
};

function boardwalk(p:Plot){
  const row=(z:number,d:number,dh=0):Vec3=>point(edge(z,d),grade(z,d)+dh);
  const reach=(a:number,b:number,n:number)=>{
    // Widen the crests on the landward side. The outside strip retains
    // a continuous level surface for wheels and small service carts.
    p.patch('iroko',n,12,(s,t)=>row(mix(a,b,s),width*t));
    const band=(k:string,offset:number,w:number,h:number)=>{
      p.patch(k,n,1,(s,t)=>row(mix(a,b,s),offset+t*w,h));
    };
    band('oxide',.022,.128,.015);
    band('liner',width-.122,.108,.015);
    for(let j=1;j<6;j++)band('burnished',j*width/6,.036,.013);
    for(const d of [0,width]){
      for(const [k,lo,hi] of [['oxide',-.59,-.205],['weathered',-.205,-.052],['liner',-.052,0]] as const){
        p.patch(k,n,1,(s,t)=>row(mix(a,b,d?1-s:s),d,mix(lo,hi,t)));
      }
    }
  };
  reach(north,286.43,2);
  reach(286.43,326.127,66);
  reach(326.127,south,2);
  for(let i=0;i<31;i++){
    const z=mix(north+.499,south-.406,i/30),h=grade(z,1.59);
    const a=edge(z,.137),b=edge(z,width-.132);
    p.stick('weathered',a,b,y-.498,.262,.577);
    for(const d of [.79,width-.79]){
      const [x,v]=edge(z,d);
      const rise=grade(z,d)+1.243;
      p.box('oxide',x,grade(z,d)-.477-rise*.5,v,.59,rise,.741,-.026);
      p.box('liner',x,-.353,v,.641,.373,.787,-.026);
      p.box('weathered',x,grade(z,d)-.489,v,.95,.451,.991,-.026);
    }
    if(i%5===0||i%5===2){
      const [x,v]=edge(z,width-1.635);
      slattedSeat(p,x,y,v,2.426,-right-.026,true);
    }
    // Flush approach lights set into the level outer strip of wood.
    for(const d of [2.15,width-3.124]){
      const [x,v]=edge(z,d);
      const h=grade(z,d);
      p.box('liner',x,h+.009,v,.214,.033,.381,-.026);
      p.box('honey',x,h+.028,v,.101,.015,.284,-.026);
    }
    if(i%4===1){
      const [x,v]=edge(z,width-2.523);
      quayLamp(p,x,y,v,4.606);
    }
    if(i%6===4){
      const [x,v]=edge(z,width-.748);
      rescue(p,x,y,v,right-.026);
    }
    if(i===0||i===30){
      const zi=i?south:north;
      p.stick('weathered',edge(zi,0),edge(zi),h-.229,.462,.184);
    }
  }
  cableRail(p,edge(north),edge(south),y);
  cableRail(p,edge(south),edge(south,0),y);
  cableRail(p,edge(north,0),edge(north),y);
  for(const [a,b] of [[214.27,223.05],[229.91,251.78],[270.21,287.577],
      [326.427,331.884],[339.399,386.424],[393.172,south]]){
    cableRail(p,inner(b),inner(a),y);
  }
  const rim=(j:number)=>row(mix(287.577,326.427,j/26),.137);
  for(let j=0;j<=26;j++){
    const [x,h,z]=rim(j);
    p.pole('liner',x,z,h,h+.678,.061,6);
    p.pole('zinc',x,z,h+.662,h+.722,.079,6);
    if(!j)continue;
    const [u,w,v]=rim(j-1);
    p.beam('steel',[u,w+.665,v],[x,h+.665,z],.023);
    p.beam('honey',[u,w+.642,v],[x,h+.642,z],.018);
  }
}

// All four edges of each span meet at explicit elevations. The junction
// faces are shared by adjacent spans; only the exposed edges need fascia.
function span(p:Plot,a:Point,b:Point,c:Point,d:Point,h:number,H:number,landing=false){
  const at=(t:number,s:number)=>between(between(a,b,s),between(d,c,s),t);
  const n=Math.ceil(Math.hypot(a[0]-d[0],a[1]-d[1])/2.168);
  for(let i=0;i<n;i++){
    const x=i/n,z=(i+1)/n;
    const A=point(at(x,0),mix(h,H,x)),B=point(at(x,1),mix(h,H,x));
    const C=point(at(z,1),mix(h,H,z)),D=point(at(z,0),mix(h,H,z));
    p.quad(i%4===0?'limestone':'granite-pavers',A,B,C,D);
    if(i>0)p.beam('seam',A,B,.031,4,.054);
  }
  for(const [u,v,ha,hb] of [[a,d,h,H],[c,b,H,h]] as const){
    if(landing&&u===a)continue;
    p.beam('precast',point(u,ha-.268),point(v,hb-.268),.505,4,.38);
    p.beam('liner',point(u,ha-.129),point(v,hb-.129),.212,4,.432);
    p.beam('honey',point(u,ha-.056),point(v,hb-.056),.062,4,.438);
    cableRail(p,v,u,hb,ha);
  }
  for(const t of [.318,.742]){
    for(const s of [.177,.826]){
      const [u,v]=at(t,s);
      const top=mix(h,H,t);
      p.box('weathered',u,(top-1.554)/2,v,.512,top+1.331,.563);
    }
  }
}

function gateBridge(p:Plot){
  // Angular ramp around the triangular basin. The narrower inside
  // perimeter leaves the illuminated central opening visible from above.
  const A=shore(235.13),B=shore(245.344),C=shore(271.459),D=shore(282.918);
  const north:Point=[284.657,254.107],south:Point=[285.04,266.006];
  const entry=inner(251.78),exit=inner(270.21);
  span(p,A,B,north,entry,plaza,y);
  span(p,entry,north,south,exit,y,y,true);
  span(p,C,D,exit,south,plaza,y);
}

function northApron(p:Plot){
  const entrance=shore(194.87),a=inner(north),b=inner(214.27),out=shore(214.27);
  const at=(u:number,v:number)=>between(between(entrance,out,u),between(a,b,u),v);
  p.patch('iroko',5,11,(u,v)=>point(at(u,v),mix(plaza,y,v)));
  const wall=(a:Point,b:Point)=>{
    p.beam('oxide',point(a,plaza-.232),point(b,y-.232),.451,4,.246);
    p.beam('liner',point(a,plaza-.067),point(b,y-.067),.133,4,.272);
  };
  wall(entrance,a);
  wall(out,b);
  cableRail(p,entrance,a,plaza,y);
  cableRail(p,b,out,y,plaza);
  for(const d of [.175,.413,.767]){
    const [x,z]=at(.266,d),h=mix(plaza,y,d);
    slattedSeat(p,x,h,z,2.831,heading(a,b),true);
  }
}

function seaWall(p:Plot){
  for(const [a,b] of [[214.27,223.05],[229.91,235.13],[245.344,271.459],
      [282.918,331.884],[339.399,386.424],[393.172,419.638]]){
    const section:Plan=[shore(a),...shoreline.filter(([,v])=>v>a&&v<b),shore(b)];
    for(let j=1;j<section.length;j++){
      const l=section[j-1],r=section[j];
      p.stick('seam',l,r,plaza-.146,.417,.364);
      p.stick('limestone',l,r,plaza+.069,.092,.418);
      cableRail(p,l,r,plaza+.119);
    }
  }
}

function pump(p:Plot){
  const x=275.996,z=399.735;
  const {box,beam}=facade(p,x,z,.021);
  for(const s of [-1,1]){
    box('oxide',s*2.636,-.426,0,.591,1.741,.637);
    box('weathered',s*2.636,.315,0,1.861,.386,1.392);
    box('liner',s*2.636,.568,0,.751,.212,.529);
    beam('oxide',[s*2.638,.278,0],[0,-.559,0],.211);
  }
  box('weathered',0,.277,0,5.162,.427,.953);
}

export function dreamWharf(p:Plot){
  p.surface('iroko','wood',0x96715f,.071,.632,.052);
  p.paint('oxide',0x735140,.29,.692,.061);
  p.paint('weathered',0x856e5f,.113,.731,.047);
  p.paint('burnished',0x6a5144,.109,.69,.039);
  boardwalk(p);
  northApron(p);
  gateBridge(p);
  for(const [a,b] of [[223.05,229.91],[331.884,339.399],[386.424,393.172]]){
    span(p,shore(a),shore(b),inner(b),inner(a),plaza,y);
  }
  seaWall(p);
  pump(p);
  tidalMargin(p,shore,inner);
}
