import type { Plan, Point } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import { facade } from './space-xuhui-elements';
import { channel, handrail, loop, segment, walk } from './space-xuhui-dome-mall-common';
import { face, main } from './space-xuhui-dome-mall-one';
import { benchBed, table } from './space-xuhui-dome-mall-terrace';
import { flight } from './space-xuhui-dome-mall-three';
import type { Plot } from './space-xuhui-plot';
import { between, plaza, polar3 } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

function westernEntry(p:Plot) {
  const a:Point=[88.278,331.731],b:Point=[92.635,344.868];
  const path:Plan=[[90.916,345.189],[91.918,353.513],[92.853,354.241],
    [106.826,359.416],[107.839,354.123],[97.657,343.433]];
  const m=(plaza+walk)/2;
  p.slab('pearl',path,walk-1.246,walk-.071);
  p.slab('granite-pavers',path,walk-.078,walk+.026);
  p.line('zinc',loop(path),walk-.058,.127,.137);
  p.line('silver',loop(path),walk-1.128,.238,.122);
  const first=between(a,b,.437),second=between(a,b,.561);
  flight(p,a,first,plaza,m,3.113);
  flight(p,second,b,m,walk,3.113);
  const f=segment(p,first,second);
  f.box('pearl',0,m-.282,0,f.width+.188,.547,3.151);
  for(const s of [-1,1])f.box('champagne',0,m+1.168,s*1.557,f.width+.027,.069,.082);
  const g=segment(p,a,b);
  const r=g.width/2;
  // Deep stringers and an enclosed service room behind the flight.
  g.beam('pearl',[-r,plaza-.078,1.591],[r,walk-.21,1.591],.21,4,1.391);
  g.beam('smoked',[-r,plaza+.544,1.619],[r,walk+.434,1.619],.261,4,.069);
  g.box('spandrel',r-1.877,plaza+1.172,-2.138,4.383,2.344,4.051);
  for(let j=0;j<9;j++)g.box('smoked',j*.947-3.171,plaza+1.676,-2.132,.913,3.348,.737);
  const louvers=segment(p,[91.117,339.776],[92.645,344.421]);
  louvers.box('smoked',0,plaza+1.152,.069,louvers.width,2.307,.22);
  for(let j=0;j<12;j++){
    channel(p,louvers,'steel',0,plaza+.22+j*.159,.176,louvers.width-.189,.052,.117);
  }
  const service:Plan=[[92.017,345.441],[93.047,352.274],[95.437,353.476],[102.127,354.342],[96.737,344.329]];
  p.slab('spandrel',service,plaza-.079,walk-1.19);
  handrail(p,path.slice(0,4),walk+.014);
  handrail(p,[path[5],[94.301,344.318]],walk+.013);
  const h=segment(p,path[2],path[3]);
  h.label('smoked','1',-6.327,walk-.623,.067,.431,.925,.087);
  h.label('smoked','NO',-5.711,walk-.474,.072,.527,.248,.054);
  h.label('smoked',signs.gateMTowers,-5.701,walk-.835,.069,.678,.329,.061);
  h.box('smoked',-.141,walk-1.242,-.961,h.width*.778,.35,.297);
  h.box('light-box',-.131,walk-1.429,-.966,h.width*.672,.047,.137);
  const west=segment(p,service[0],service[1]);
  channel(p,west,'smoked',0,plaza+.121,.028,west.width,.227,.086);
  channel(p,west,'smoked',0,plaza+3.342,.024,west.width,.527,.077);
  channel(p,west,'honey',0,plaza+3.079,.061,west.width,.028,.06);
  for(let i=-2;i<=2;i++){
    channel(p,west,'zinc',1.174*i,plaza+1.647,.028,.038,2.862,.041);
    channel(p,west,'brass',1.174*i,plaza+3.359,.061,.028,.529,.027);
  }
  // Doorway visible behind the recessed stair.
  const door=segment(p,service[2],service[3]);
  door.box('smoked',0,plaza+1.601,.058,3.012,3.246,.125);
  door.box('display',0,plaza+1.529,.139,2.851,3.041,.082);
  for(const s of [-1,1])door.box('zinc',s*.139,plaza+1.561,.262,.054,.974,.13);
  door.box('honey',0,plaza+3.081,.21,2.314,.074,.05);
}

function emblem(p:Plot){
  const [x,z]=[134.517,358.674],h=walk+.02;
  p.band('brass',x,z,2.19,h,.119,.047,48);
  p.band('champagne',x,z,2.034,h,.046,.036,48);
  for(let j=0;j<48;j++){
    const a=j*Math.PI/24,b=a+Math.PI/24;
    p.tri('smoked',[x,h,z],polar3(x,z,1.977,a,h),polar3(x,z,1.977,b,h));
    p.beam('brass',polar3(x,z,1.054,a,h+.01),polar3(x,z,1.974,a,h+.01),.017);
  }
  for(let i=0;i<4;i++)p.band('lattice',x,z,1.21+i*.222,h+.019,.019,.019,48);
}

function frontage(p:Plot,plants:Plants){
  for(const u of [-29.742,-21.764,-13.764]){
    const [x,z]=main(u,-1.358);
    benchBed(p,plants,x,z,face,5.847,plaza);
    const bed=facade(p,x,z,face);
    for(const s of [-1,1]){
      bed.box('smoked',s*2.413,plaza+.161,-.767,.118,.321,.13);
      bed.box('sconce',s*2.413,plaza+.193,-.831,.091,.053,.042);
    }
  }
  const [x,z]=main(-36.174,-.336);
  const f=facade(p,x,z,face);
  f.box('smoked',0,plaza+1.087,0,1.338,2.176,.241);
  f.box('zinc',0,plaza+.123,0,1.453,.214,.477);
  f.box('light-box',0,plaza+1.244,-.135,1.247,1.708,.046);
  const marker=facade(p,x,z,face+Math.PI);
  marker.label('smoked','1',0,plaza+1.581,.176,.418,.716,.047);
  marker.label('smoked','GATE M',0,plaza+.813,.173,.983,.229,.027);
  const post=facade(p,x-5.958,z+.491,1.06);
  post.pole('smoked',0,0,plaza-.052,plaza+4.322,.156,8);
  post.box('champagne',0,plaza+4.134,0,.163,.089,.163);
  post.box('smoked',0,plaza+4.437,0,.442,.268,.442);
  for(const side of [-1,1]){
    post.box('sconce',side*.142,plaza+4.303,0,.088,.027,.339);
  }
  for(const [u,v] of [[12.031,6.946],[16.53,7.158]]){
    const [x,z]=main(u,v);
    table(p,x,z,face,walk+.019,'copper');
  }
  const border:Plan=[[95.821,341.812],[91.317,336.518],[90.057,331.174],[91.232,329.219],
    [93.711,331.918],[93.553,335.745],[96.121,340.293]];
  p.slab('verge',border,plaza-.046,plaza+.149);
  p.line('zinc',loop(border),plaza+.164,.051,.09);
  for(let i=0;i<105;i++){
    const t=p.random();
    const [x,z]=between(border[3],border[0],t);
    plants.tuft(i%5===0?leaf.silver:leaf.blade,x-.15-.751*p.random(),plaza+.139,z,.647,.29+p.random()*.55,2);
  }
}

export function oneCourt(p:Plot,plants:Plants){
  westernEntry(p);
  emblem(p);
  frontage(p,plants);
  benchBed(p,plants,96.118,352.673,.354,3.769,walk+.021);
}
