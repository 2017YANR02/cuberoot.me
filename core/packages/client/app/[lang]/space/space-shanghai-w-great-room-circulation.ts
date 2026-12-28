import { length, type Face, type Plan } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import { along } from './space-shanghai-w-great-room-envelope';
import type { Events } from './space-shanghai-w-great-room-kit';
import {
  great, greatHead, greatY, high, lanes, low, mega, megaHead, megaY, stepCount, wingHead, type Halls,
} from './space-shanghai-w-great-room-plan';

function escalators(k: Events) {
  const {box,batch,m}=k;
  const dy=(megaY-greatY)/stepCount, pitch=(low-high)/stepCount;
  for(const v of lanes) {
    const f=at(great,0,v);
    const up=(i: number)=>low-i*pitch;
    const grey=batch(m.mirror), dark=batch(m.black), brass=batch(m.brass);
    // Rolled nosings, closed risers and a flat, combed landing at each end.
    for(let i=0;i<stepCount;i++) {
      const x=up(i),z=up(i+1), y=(i+1)*dy;
      grey.quad(f(z,y,-.635),f(z,y,.635),f(x,y,.635),f(x,y,-.635));
      dark.quad(f(x,y-dy,.635),f(x,y-dy,-.635),f(x,y,-.635),f(x,y,.635));
      brass.quad(f(x-.033,y+.004,-.635),f(x-.033,y+.004,.635),f(x-.003,y+.004,.635),f(x-.003,y+.004,-.635));
    }
    for(const side of [-1,1]) {
      const x=side<0?high-.751:low+.751, y=side<0?6:0;
      box(f,[1.502,.024,1.354],[x,y-.005,0],m.mirror);
      for(let i=-5;i<=5;i++) dark.strut(f(x-.711,y+.008,i*.109),f(x+.711,y+.008,i*.109),.012);
    }
    const profile=[[low+1.47,0],[low-.01,0],[high,6],[high-1.47,6]];
    for(const sign of [-1,1]) {
      const track=(offset: number, z=.706)=>profile.map(([x,h])=>f(x,h+offset,z*sign));
      const foot=track(.137), head=track(1.063);
      for(let i=1;i<4;i++) batch(m.clear).quad(foot[i-1],head[i-1],head[i],foot[i]);
      grey.chain(track(.054),.187,4,false,.201);
      dark.chain(head,.095,4,false,.108);
      brass.chain(track(.169),.046);
      batch(m.pearl).chain(track(.085,.591),.021);
      for(const i of [0,3]) dark.strut(foot[i],head[i],.087);
      const end=f(high,5.459,sign*.735),start=f(low-.943,.01,sign*.735);
      grey.quad(f(low-.943,.511,sign*.735),f(high,6.054,sign*.735),end,start);
    }
    grey.quad(f(low-.943,.01,-.735),f(low-.943,.01,.735),f(high,5.459,.735),f(high,5.459,-.735));
    // Wall closes the inaccessible end underneath the upper landing.
    box(f,[.13,5.584,1.579],[high+.044,2.792,0],m.walnut);
  }
  const rail: Plan=[[high,-17.044],[low+.159,-17.044],[low+.159,-13.59],[high,-13.59]];
  for(let i=1;i<rail.length;i++) {
    const a=rail[i-1],b=rail[i], w=length(a,b),f=along(mega,a,b);
    batch(m.clear).quad(f(-w/2,.079),f(w/2,.079),f(w/2,1.04),f(-w/2,1.04));
    box(f,[w,.126,.126],[0,.063,0],m.mirror);
    box(f,[w,.056,.089],[0,1.065,0],m.brass);
    const bays=Math.ceil(w/2.6);
    for(let j=0;j<=bays;j++) {
      if(j===0&&i>1) continue;
      const x=j*w/bays-w/2;
      batch(m.brass).strut(f(x,.08),f(x,1.063),.037);
    }
  }
}

function windows(k: Events,level: Face, run: Plan) {
  const {box,m,batch}=k;
  const upper=level===mega;
  for(let i=1;i<run.length;i++) {
    const a=run[i-1], b=run[i], w=length(a,b);
    const f=along(level,b,a);
    const head=upper?megaHead:i<4?wingHead:greatHead;
    // Existing aluminium spandrels remain. Add their inside liners, cill
    // and roller-box shadow slots without laying a second sheet of glass.
    box(f,[w+.008,.231,.294],[0,.1155,.216],m.stone);
    box(f,[w+.012,.036,.343],[0,.243,.222],m.brass);
    box(f,[w+.022,head-4.399,.231],[0,(head+4.399)/2,.195],m.ivory);
    box(f,[w+.017,.069,.367],[0,4.424,.231],m.black);
    box(f,[w,.026,.154],[0,4.383,.223],m.amber);
    if(w>1.35) {
      const bays=Math.ceil(w/3.25);
      for(let j=1;j<bays;j++) {
        const u=j*w/bays-w/2;
        batch(m.brass).strut(f(u,.214,.117),f(u,4.427,.117),.078,4,.109);
      }
    }
    batch(m.mirror).strut(f(w/2,.206,.118),f(w/2,4.427,.118),.095,4,.153);
  }
  for(const u of (upper?[-8.91,-1.313,7.375,13.321]:[-8.91,-1.313,7.375,9.432,21.516,37.582,54.098,65.978])) {
    const v=(u<0?u*.409:u*.09848)-1.391-(u>60?2.172:0);
    const head=upper?megaHead:u<14.81?wingHead:greatHead;
    const p=level(u,0,v);
    k.turned(p,[[.363,0],[.363,.168],[.301,.228],[.301,head-.493],[.399,head-.124],[.513,head]],m.stone,14);
    for(const y of [.164,head-.493])k.disc(level(u,y,v),y<1?.369:.316,.052,m.brass,14);
  }
}

function lift(k: Events,f: Face,level: string) {
  const {box,m}=k;
  box(f,[2.33,3.108,.274],[0,1.554,.266],m.brass);
  box(f,[1.956,2.821,.046],[0,1.411,.419],m.black);
  for(const sign of [-1,1]) {
    box(f,[.915,2.749,.043],[sign*.466,1.394,.447],m.mirror);
    box(f,[.031,2.748,.028],[sign*.044,1.394,.475],m.gold);
  }
  box(f,[.364,.217,.022],[0,2.954,.411],m.black);
  k.label(f,level,[0,2.947,.429],.079,.132,m.pearl);
  box(f,[.126,.316,.073],[1.074,1.249,.467],m.black);
  box(f,[.048,.056,.015],[1.074,1.269,.512],m.amber);
}

export function circulation(k: Events,h: Halls) {
  windows(k,great,h.lower);
  windows(k,mega,h.balcony);
  escalators(k);
  // Four lift doors line the curved approach on both venue plans. The
  // cars and the bridge to the separate meeting studios remain closed.
  for(const [f,base] of [[great,h.core],[mega,h.upper]] as const) {
    for(const [i,n] of [[0,2],[1,2]]) {
      const line=along(f,base[i],base[i+1]);
      for(let j=0;j<n;j++)lift(k,at(line,2.739*(j-.5),0),f===great?'2':'3');
    }
  }
}
