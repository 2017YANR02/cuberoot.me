import type { Plan } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import { facade } from './space-xuhui-elements';
import { arc } from './space-xuhui-kit';
import { arcade, channel, handrail, loop, segment, walk } from './space-xuhui-dome-mall-common';
import { corner, face, main } from './space-xuhui-dome-mall-one';
import { escalator } from './space-xuhui-dome-mall-rise';
import { flight } from './space-xuhui-dome-mall-three';
import type { Plot } from './space-xuhui-plot';
import { between, plaza, right } from './space-xuhui-survey';

// The glass-block plinth sits forward of the narrow wing. Rounded returns
// keep it separate from the single escalator and entry to the raised walk.
function glassBlocks(p:Plot,path:Plan){
  const floor=plaza+.237,head=walk-.238;
  p.surface('agate','opal',0x753816,.369,.298,.174);
  p.surface('tea','opal',0x924817,.319,.311,.109);
  p.slab('smoked',path,plaza-.084,head+.125);
  p.slab('granite-pavers',path,walk-.148,walk);
  p.line('champagne',loop(path),head+.021,.143,.151);
  p.line('silver',loop(path),walk-.029,.132,.092);
  for(let i=1;i<path.length;i++){
    const f=segment(p,path[i-1],path[i]),r=f.width/2;
    const n=Math.max(1,Math.round(2*r/.295)),rows=17;
    const pitch=2*r/n,h=(head-floor)/rows;
    for(let j=0;j<n;j++){
      const x0=-r+j*pitch;
      for(let k=0;k<rows;k++){
        const y=floor+k*h,t=p.random();
        const material=t<.513?'tea':'agate';
        const d=.027+.016*p.random();
        p.patch(material,1,1,(u,v)=>f.at(x0+.005+(pitch-.01)*u,y+.005+(h-.01)*v,d));
      }
      channel(p,f,'brass',x0,(floor+head)/2,.055,.012,head-floor,.034);
    }
    for(let k=0;k<rows;k++)channel(p,f,'brass',0,floor+k*h,.056,f.width,.013,.03);
  }
}

function roofGarden(p:Plot,plants:Plants) {
  const path:Plan=[
    [21.099,10.526],...arc(18.241,5.518,2.858,0,-right,8),
    ...arc(9.624,4.109,1.449,-right,-Math.PI,5),[8.175,10.526],
  ];
  const ground=path.map(([x,z])=>main(x,z));
  glassBlocks(p,ground);
  const front=segment(p,ground[9],ground[10]);
  front.label('light-box','N',2.002,walk-1.006,.137,.41,.521,.076);
  front.label('light-box','O',2.467,walk-.947,.149,.294,.339,.065);
  front.box('lattice',2.449,walk-1.243,.156,.388,.047,.064);
  front.label('light-box','1',3.231,walk-1.001,.144,.714,1.481,.103);
  handrail(p,ground.slice(0,-1),walk,1.076);
  const f=facade(p,...corner,face);
  const edge=ground.map(a=>between(a,main(14.158,6.532),.236));
  const inner=edge.map(a=>between(a,main(14.158,6.532),.289));
  const bed=[...edge,...inner.reverse()];
  p.slab('smoked',bed,walk+.016,walk+.446);
  p.slab('verge',bed.map(q=>between(q,main(14.158,6.532),.013)),walk+.451,walk+.489);
  for(let j=1;j<edge.length;j++){
    const f=segment(p,edge[j-1],edge[j]);
    const n=Math.ceil(f.width/.341);
    for(let i=0;i<n;i++){
      const [x,z]=f.pt((i/n-.5)*f.width,-.357);
      plants.tuft(j%3?leaf.blade:leaf.privet,x,walk+.468,z,.846,.517+p.random()*.39,3);
    }
  }
  // Shallow timber pergola set behind the guardrail.
  for(let j=0;j<5;j++){
    const u=9.938+j*2.285;
    f.box('champagne',u,walk+1.449,6.194,.072,2.855,.069);
    f.box('lattice',u,walk+2.846,7.782,.073,.084,3.262);
    f.beam('lattice',[u,walk+2.427,6.188],[u,walk+2.846,6.974],.052);
  }
  for(let i=0;i<16;i++)f.box('plank',14.45,walk+2.889,6.127+i*.222,9.568,.114,.163);
  f.box('honey',14.45,walk+2.751,6.265,9.317,.054,.054);
}

function northStair(p:Plot){
  const f=facade(p,...corner,face),u=2.562;
  const middle=(walk+plaza)*.5;
  const a=main(u,3.232),b=main(u,8.744),c=main(u,10.074),d=main(u,15.572);
  flight(p,a,b,plaza,middle,4.337);
  flight(p,c,d,middle,walk,4.337);
  f.box('granite-pavers',u,middle-.279,9.407,4.436,.558,1.458);
  for(const s of [-1,1]){
    const x=u+s*2.167;
    f.box('champagne',x,middle+1.163,9.411,.071,.077,1.381);
    f.box('champagne',x,middle+.107,9.412,.106,.473,1.351);
  }
  const up=segment(p,main(6.126,4.847),main(6.126,15.536));
  escalator(p,up,up.width,0);
  for(const x of [5.275,6.977]){
    f.beam('copper',[x,plaza+.152,4.847],[x,walk+.152,15.536],.141,4,.571);
    f.beam('sconce',[x,plaza+.283,4.847],[x,walk+.283,15.536],.163,4,.057);
    const a=f.at(x,plaza-.066,5.418),b=f.at(x,plaza-.066,15.538),c=f.at(x,walk-.108,15.538);
    if(x>6)p.tri('lattice',a,c,b);
    else p.tri('lattice',a,b,c);
  }
  // The stair retaining walls continue under both landings.
  for(const x of [u-2.141,u+2.141]){
    const a=f.at(x,plaza-.08,3.272),b=f.at(x,plaza-.08,15.655),c=f.at(x,walk-.182,15.655);
    const side=f.at(x,middle-.013,8.707);
    if(x>u){p.tri('pearl',a,side,b);p.tri('pearl',b,side,c);}
    else {p.tri('pearl',a,b,side);p.tri('pearl',b,c,side);}
  }
  f.box('champagne',4.988,plaza+.798,4.421,.458,1.668,.351);
  f.box('smoked',4.988,plaza+1.128,4.244,.403,.803,.024);
  f.box('honey',4.988,plaza+1.435,4.218,.348,.051,.022);
}

function firstGallery(p:Plot){
  const f=facade(p,...corner,face);
  f.box('granite-pavers',3.348,walk-.051,31.441,9.516,.132,31.93);
  f.box('pearl',3.384,walk-.477,31.552,9.457,.887,31.943);
  f.box('smoked',3.144,walk-1.035,31.571,9.357,.247,31.931);
  f.box('pearl',3.407,arcade+.379,21.058,9.523,.647,6.89);
  f.box('pearl',3.407,15.929,21.058,9.404,.534,6.986);
  for(const s of [-1,1]){
    const v=21.058+s*3.355;
    f.box('pane',3.407,13.184,v,9.442,5.113,.14);
    for(let k=0;k<=6;k++)f.box('steel',-.968+k*1.457,13.211,v+s*.086,.047,5.161,.116);
    for(const h of [10.573,12.328,14.221,15.665])f.box('zinc',3.382,h,v+s*.142,9.157,.061,.076);
  }
  f.box('honey',3.144,arcade+.022,17.987,8.992,.049,.116);
  for(let i=0;i<5;i++){
    f.box('sconce',3.507,walk-1.18,18.871+i*6.286,7.172,.049,.082);
  }
  for(let j=0;j<6;j++){
    const h=walk+4.59+j*.101;
    f.box('champagne',.009,h,32.78,.113,.059,16.439);
  }
}

export function mallThreshold(p:Plot,plants:Plants){
  roofGarden(p,plants);
  northStair(p);
  firstGallery(p);
}
