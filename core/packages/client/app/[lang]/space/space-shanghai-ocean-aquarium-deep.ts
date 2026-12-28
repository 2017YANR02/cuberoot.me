import type { Plan, Point } from './space-shanghai-block';
import { deep as h, ocean, returnLift } from './space-shanghai-ocean-aquarium-layout';
import { course } from './space-shanghai-ocean-aquarium-course';
import { box, deck, disk, edge, frame, sheet, span, wall, type Kit, type Station } from './space-shanghai-ocean-aquarium-kit';
import { boulder, fan, ray, shoal, turtle } from './space-shanghai-ocean-aquarium-marine';
import { escalator } from './space-shanghai-ocean-aquarium-flights';
import { deepTunnel } from './space-shanghai-ocean-aquarium-tunnel';

function gallery(q:Kit,a:Point,b:Point) {
  const {m}=q,{f,len}=span(a,b);
  const base=h+.35,high=h+3.97;
  wall(m.glass,f,0,len,0,base,high);
  wall(m.navy,f,0,len,0,h,base);
  wall(m.navy,f,0,len,0,high,h+4.32);
  const wallPoint=(i:number,k:number)=>{
    const a=i/24;
    return f(a*len,h+k*.757+(k>0&&k<6?.131*Math.sin(i*2.2+k*.66):0),
      4.77-.371*Math.pow(2*a-1,8)-.076*Math.sin(k*.73+i*2.17));
  };
  for(let i=0;i<24;i++)for(let j=0;j<6;j++){
    const tone=j<2?m.deep:j>4?m.surf:m.water;
    tone.quad(wallPoint(i,j),wallPoint(i,j+1),wallPoint(i+1,j+1),wallPoint(i+1,j));
  }
  for(const t of [0,len]){
    m.deep.quad(f(t,h,0),f(t,h+4.55,0),f(t,h+4.55,4.77),f(t,h,4.77));
    m.steel.strut(f(t,base,-.024),f(t,high,-.024),.079);
  }
  deck(m.deep,f,0,len,0,4.92,h+.18);
  deck(m.water,f,0,len,0,4.92,h+4.4);
  for(let i=0;i<62;i++) {
    const v=1.991+.731*Math.sin(i*1.667)+1.003*Math.cos(i*.831);
    const p=(j:number,b:number)=>f(.4+(len-1.291)*(i/62)+.28*j,h+4.341+.024*Math.cos(i+j),v+.149*Math.cos(j*1.912+i)+b);
    for(let j=0;j<3;j++)(i%9?m.surf:m.cyan).quad(p(j,0),p(j+1,0),p(j+1,.028),p(j,.088-.019*j));
  }
  for(let i=0;i<19;i++) {
    const t=.32+i*(len-.64)/18;
    boulder(q,f,t,h+.2,3.77,.44+.355*Math.sin(i*.84),i*2.33);
    if(i%2)fan(q,f,t,h+.39,3.43,.62+.17*Math.sin(i),i,true);
    for(let j=0;j<3;j++)shoal(q,f,t,h+1.76+.52*j+.38*Math.sin(i*.83+j),2.94+.49*Math.sin(i-j),.26+.047*Math.sin(i*j),3.01+.1*Math.sin(i));
  }
  for(const sign of [-1,1])for(let i=0;i<12;i++){
    const u=sign>0?len-.29:.29,v=.83+i*.257,y=h+.39+.194*Math.sin(i*.817);
    boulder(q,f,u,y,v,.498+.27*Math.cos(1.54*i),i+3);
    if(i>5) boulder(q,f,u,h+.347+(i-5)*.235,v,.553+.037*i,i*3.8);
    if(i%3===1)fan(q,f,u+.156*-sign,y+.23,v,.737,i,i%2===0);
  }
  for(let i=0;i<68;i++) {
    const a=i*2.856,scale=.56+.44*Math.cos(i*.221),x=len*.5+scale*3.472*Math.cos(a);
    shoal(q,f,x,h+2.77+.423*Math.sin(i*.529)+.305*Math.cos(a),1.931+1.55*scale*Math.sin(a),.231+.051*Math.cos(i*1.77),a+1.571);
  }
  turtle(q,f,3.143,h+1.722,1.215,1.263,-.48,.068);
  for(const [t,y,v,d,yaw] of [[1.5,2.614,1.846,1.03,.31],[4.4,2.961,2.27,1.93,2.41],
    [5.68,1.58,1.77,1.23,-.41],[8.166,2.53,1.12,1.51,.69]]) {
    ray(q,f,t,h+y,v,d,yaw,t*.765);
  }
  // Low viewing benches face the panel. Leave an uninterrupted wide
  // aisle on the opposite side for the turn into the conveyor tunnel.
  for(let j=0;j<4;j++){
    const x=(j+.5)*len/4;
    for(let i=0;i<4;i++)box(m.wood,f,x,h+.448,-1.29+.106*i,2.257,.055,.097);
    for(const s of [-1,1]){
      const u=x+s*.834;
      m.belt.chain([f(u-.084,h+.025,-1.33),f(u,h+.408,-1.304),f(u,h+.408,-.941),f(u-.084,h+.025,-.926)],.057);
      m.steel.strut(f(u-.084,h+.035,-1.36),f(u-.084,h+.035,-.899),.042);
    }
  }
  for(const y of [.488,.934])m.belt.strut(f(.043,h+y,-.551),f(len-.043,h+y,-.551),.044,8);
  for(let i=0;i<8;i++){
    const u=.043+i*(len-.086)/7;
    m.belt.strut(f(u,h,-.551),f(u,h+.934,-.551),.046,6);
  }
  for(let i=0;i<5;i++) {
    const t=(i+.52)*len/5;
    disk(i%2?m.cyan:m.pearl,f,t,h+4.112,-1.95,.92,22,.717);
    disk(m.navy,f,t,h+4.16,-1.95,.976,22,.82);
    m.steel.strut(f(t,h+4.09,-.53),f(t,h+4.288,-.53),.026);
    disk(m.cyan,f,t,h+4.064,-.53,.071,8);
  }
}
function maritimeDoor({m}:Kit,f:Station) {
  // Three small canvas panels, lashings and bollards beside the turn.
  for(let i=0;i<3;i++){
    const x=i*.955;
    const a=f(x,h+.601,.172),b=f(x+.692,h+.598,.174),c=f(x+.736,h+2.886-.193*i,.142);
    m.warm.quad(a,b,c,f(x+.015,h+3.093-.093*i,.142));
    m.wood.chain([f(x-.037,h,.329),f(x-.046,h+3.397,.182),f(x+.839,h+3.256,.198)],.043,6);
    m.steel.chain([f(x-.155,h+.077,.836),a,c,f(x+.588,h+3.441,.212)],.019);
    for(const v of [.32,.497])m.steel.strut(f(x+.35,h+.018,v),f(x+.35,h+.226,v),.159,8);
    box(m.belt,f,x+.35,h+.246,.42,.422,.068,.417);
  }
  box(m.navy,f,3.68,h+1.71,.085,1.25,2.67,.13);
  box(m.cyan,f,3.68,h+2.883,.16,1.08,.034,.037);
}
function hall(q:Kit) {
  const {m}=q;
  const a:Point=[20.15,11.75],b:Point=[24.08,21.37];
  const start=course(0),end=course(155);
  const left:Plan=[ocean.at(0,-1.46),[20.51,7.83],[19.54,9.85],a];
  const right:Plan=[b,[24.56,22.86],start.at(1.22)];
  const outside:Plan=[start.at(-1.22),[25.51,28.37],[28.71,28.63],[31.32,27.54],
    [33.44,24.01],[34,18],[34,9],[32.15,6.11],ocean.at(0,1.46)];
  const floor=[...left,...right,...outside];
  sheet(m.slate,floor,h);
  sheet(m.navy,floor,h+4.32,[],false);
  for(const ring of [left,right,outside])edge(m.navy,ring,h,h+4.32);
  edge(m.deep,[left[0],outside.at(-1)!],h+2.42,h+4.32);
  edge(m.deep,[right.at(-1)!,outside[0]],h+2.345,h+4.32);
  gallery(q,a,b);
  maritimeDoor(q,frame(21.08,7.822,-.257));
  // Low circular stage at the sail wall and the ceiling's curved wash.
  disk(m.wood,frame(22.773,8.02),0,h+.021,0,2.263,22,1.149);
  for(const [x,z] of [[25.42,8.3],[28.65,10.4],[29.57,14.74],[30.33,18.96],[30.61,23.25],[28.31,25.97]]) {
    const f=frame(x,z);
    disk(m.blue,f,0,h+4.264,0,.785,20,.59);
    disk(m.cyan,f,0,h+4.242,0,.636,16,.473);
  }
  // The doorway at the end is offset by the width of the return flight.
  const passage:Plan=[end.at(1.22),[18.164,-9.731],[16.39,-9.17],[15.61,-7.618],returnLift.at(0,1.45)];
  const c:Plan=[returnLift.at(0,-1.45),[20.266,-6.149],end.at(-1.22)];
  const exit=[...passage,...c];
  sheet(m.slate,exit,h);sheet(m.deep,exit,h+2.687,[],false);
  edge(m.deep,passage,h,h+2.687);edge(m.deep,c,h,h+2.687);
  edge(m.navy,[exit[0],exit.at(-1)!],h+2.345,h+2.687);
  edge(m.navy,[passage.at(-1)!,c[0]],h+2.405,h+2.687);
  disk(m.pearl,frame(18.40,-8.013),0,h+2.613,0,.37,16);
}
export function oceanWalk(q:Kit) {
  escalator(q,ocean,'ocean');
  hall(q);
  deepTunnel(q);
  escalator(q,returnLift,'return');
}
