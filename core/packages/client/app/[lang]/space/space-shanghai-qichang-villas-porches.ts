import type { Face, Point } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import { facade, gallery, plate, sill, type House, type Works } from './space-shanghai-qichang-villas-frame';
import { door, sash, shutters, wall } from './space-shanghai-qichang-villas-joinery';
import { ceilingRose, drain, pickets, spiral, stairs } from './space-shanghai-qichang-villas-rails';
import { tile } from './space-shanghai-qichang-villas-roofs';

export const porchDepth=2.365;
export const porchEntry=(h:House)=>h.gap+(h.w-h.gap)*.42;

function veranda(k:Works,h:House) {
  const {m,box}=k,{f,gap,w,skin,index}=h;
  const rear=-porchDepth,enter=porchEntry(h),length=w-gap;
  const right=w-.265;
  const inner=facade(f,[gap,0],[gap,rear]);
  wall(k,inner.face,inner.w,m.brick,[]);
  const garden=facade(f,[gap,rear],[w,rear]);
  wall(k,garden.face,length,m.brick,[
    door(enter-gap,0,1.777,true),door(enter-gap,1,1.687,true),
    sash(length*.829,0,'closed',1.181),sash(length*.829,1,'sash',1.182),
  ]);
  if(index===0)shutters(k,garden.face,door(enter-gap,0,1.777,true));
  box(f,m.step,gap-.036,w+.053,.04,sill,rear-.04,.045);
  box(f,skin,gap-.027,w+.077,gallery-.337,gallery,rear-.052,.078);
  box(f,m.ecru,gap-.013,w+.051,gallery-.339,gallery-.264,rear+.013,-.025);
  box(f,skin,gap-.032,w+.075,plate-.337,plate+.031,rear-.033,.078);
  box(f,m.pale,gap+.063,w-.065,plate-.386,plate-.248,rear+.044,-.031);
  for(const x of [gap-.041,right]){
    box(f,skin,x-.273,x+.275,sill-.205,plate-.071,-.496,.063);
    box(f,m.step,x-.31,x+.315,.051,sill-.115,-.538,.104);
  }
  if(index!==0) for(const s of [-1,1])spiral(k,f,enter+s*1.236,-.255,gallery-sill-.32);
  for (const floor of [sill,gallery]){
    const upper=floor===gallery,lit=upper?plate-.39:gallery-.34;
    if (upper) {
      pickets(k,f,gap+.2,right-.21,floor,-.179,true);
    } else {
      const wing=index===0?1.09:1.236;
      pickets(k,f,gap+.216,enter-wing,floor,-.175,true);
      pickets(k,f,enter+wing,right-.211,floor,-.175,true);
      if(index===0)for (const sign of [-1,1]){
        const x=enter+sign*wing;
        box(f,m.oak,x-.054,x+.054,floor,floor+1.071,-.229,-.115);
      }
    }
    const flank=facade(f,[right,-.387],[right,rear]);
    pickets(k,flank.face,0,flank.w,floor,0,index===0);
    ceilingRose(k,f,enter+.44,lit,-1.326);
  }
  stairs(k,f,enter,1.923);
  drain(k,f,right+.173,plate+.061,.133,.68);
}

function eastEntrance(k:Works,h:House,f:Face,w:number) {
  const {m,g,box}=k;
  const u=w-(h.index===1?1.535:1.604), a=u-1.345, b=u+1.345;
  const openings=[door(u,0,1.355),sash(u,1,'half',1.257)];
  if(w>4.41)openings.push(sash(1.27,0,'closed',1.02),sash(1.27,1,'sash',1.023));
  wall(k,f,w,h.skin,openings);
  stairs(k,f,u,1.816,.317);
  // A freestanding tiled bonnet above the panelled side door. The
  // paired timber brackets return into the wall below the purlins.
  const e=3.525,peak=4.129,reach=1.331;
  const p=f(a,e,reach),q=f(b,e,reach),r=f(b,e,-.067),s=f(a,e,-.067);
  const t=f(u-.827,peak,-.041),v=f(u+.827,peak,-.041);
  tile(k,p,q,v,t);tile(k,q,r,v,v);tile(k,s,p,t,t);
  for (const [start,end] of [[p,t],[q,v]])member(g,m.ridge,start,end,.094,.094,true);
  for (const sign of [-1,1]){
    const x=u+sign*.973;
    box(f,m.oak,x-.061,x+.061,e-.23,e-.117,-.042,reach-.046);
    box(f,m.oak,x-.068,x+.068,e-.839,e-.174,-.051,.095);
    member(g,m.oak,f(x,e-.776,.074),f(x,e-.194,.731),.108,.091);
  }
  box(f,m.ecru,a+.071,b-.071,e-.173,e-.126,-.041,reach-.074);
  ceilingRose(k,f,u,e-.173,.561);
  if(w>4.41) {
    const x=u-1.876;
    box(f,m.brick,x-.544,x+.544,.244,plate+.063,-.12,.287);
    box(f,m.step,x-.6,x+.6,.065,.493,-.09,.344);
    // Small dark and light plaques in the property photographs. No
    // readable historical lettering is available at this resolution.
    box(f,m.iron,x-.21,x+.21,1.83,2.105,.277,.321);
    box(f,m.pale,x-.225,x+.225,1.44,1.791,.275,.313);
  }
}

function eaveBraces(k:Works,h:House) {
  const {m,g,box}=k;
  const {f,w,east,west}=h;
  for(const s of [-1,1]) {
    const end=s<0?west:east[1],x=s<0?0:w;
    const side:Face=(u,y,d=0)=>f(x+d*s,y,-u*s);
    for(const z of [end+.235,-.262]) {
      const u=-z*s;
      box(side,m.oak,u-.064,u+.064,plate-.739,plate-.045,-.026,.093);
      box(side,m.pale,u-.071,u+.071,plate-.129,plate+.017,-.051,.679);
      let old=side(u,plate-.656,.077);
      for(let j=1;j<=5;j++){
        const a=j*Math.PI*.1;
        const pt=side(u,plate-.656+.561*Math.sin(a),.077+.58*(1-Math.cos(a)));
        member(g,m.pale,old,pt,.126);old=pt;
      }
    }
  }
}

export function porches(k:Works,h:House) {
  const {m}=k,{f,w,p,gap,skin,index,tip,east,wing,north,partition,west}=h;
  // Southern brick-lined recessed loggia. The south end of the east
  // elevation is open over the same depth on both storeys.
  const cuts=[];
  if (index===0) {
    cuts.push(sash(3.242,0,'closed',2.428),sash(3.242,1,'open',2.276));
  } else for(const x of [gap*.294,gap*.726]){
    cuts.push(sash(x,0,x<3?'half':'closed',1.338,true),sash(x,1,x<3?'closed':'sash',1.337,true));
  }
  wall(k,f,gap,skin,cuts);
  veranda(k,h);
  const se:Point=[w,-porchDepth];
  const side=facade(f,se,east);
  const pair=side.w>6?[1.702,side.w-1.767]:[side.w*.487];
  const opened=pair.flatMap(x=>[sash(x,0,'sash',1.22),sash(x,1,'half',1.223)]);
  if(index===1) {
    const x=side.w*.507,balcony=facade(side.face,[x-.766,.154],[x+.766,.154]);
    opened.push(door(x,0,1.216,true),door(x,1,1.219,true));
    for(const y of [sill,gallery]){
      k.box(side.face,m.pale,x-.866,x+.866,y-.109,y+.013,-.161,.266);
      pickets(k,balcony.face,0,balcony.w,y,0);
    }
  }
  wall(k,side.face,side.w,skin,opened);
  drain(k,side.face,side.w-.163,plate+.073);
  const turn=facade(f,east,wing);
  wall(k,turn.face,turn.w,skin,turn.w>4.3?[sash(turn.w*.53,1,'closed',1.07)]:[]);
  const service=facade(f,wing,[tip[0],north]);
  eastEntrance(k,h,service.face,service.w);
  // North gable rises between the stair range and the service entrance.
  const northFace=facade(f,[tip[0],north],[partition,north]);
  const x=northFace.w*.493;
  wall(k,northFace.face,northFace.w,skin,[sash(x,0,'slot',1.067),sash(x,1,'slot',1.08)]);
  drain(k,northFace.face,northFace.w-.22,8.978,.128,.626);
  if(index===1) {
    // Three exposed sides of the surveyed notch in the central house.
    for(const i of [1,2,3]){
      const recess=facade(f,p[i],p[i+1]);
      const openings=i===2?[sash(1.667,0,'sash',1.064),sash(1.665,1,'sash',1.067)]:[];
      wall(k,recess.face,recess.w,skin,openings,i===1?7.049:plate);
    }
  }
  const westFace=facade(f,index===1?p[4]:index===2?p[2]:[0,west],[0,0]);
  const brick=index!==0;
  const u=index===1?1.619:2.099,v=westFace.w-(index===1?.985:.706);
  wall(k,westFace.face,westFace.w,skin,[
    sash(u,0,'half',1.37,brick),sash(v,0,'sash',1.012,brick),
    sash(u,1,'closed',1.261,brick),sash(v,1,'closed',1.032,brick),
  ]);
  drain(k,westFace.face,.294,plate+.064,.115,.612);
  eaveBraces(k,h);
}
