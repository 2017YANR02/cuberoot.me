import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { Plants, leaf } from './space-xuhui-botany';
import { facade, pathLight, slattedSeat, utilityCover } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { between, heading, plaza, right } from './space-xuhui-survey';
import { jet, nozzle } from './space-xuhui-theatre-fountain';
import { screenRail } from './space-xuhui-theatre-arcade';
import { quay } from './space-xuhui-theatre-plaza';

// The 2024 square follows the old freight alignment as far as the first
// block of Gate M. Continue the projected joints across the whole dry deck.
const course=([u,v]:Point)=>v+u*.125;
const at=(x:number,k:number):Point=>[x,k-.125*x];
const ground=([x,z]:Point):Vec3=>[x,plaza,z];
const margin:Plan=[quay[10],[272.37,264.5],[271.42,282.91],[268.58,304.47],
  [266.47,320.82],[264.21,346.92],[262.34,367.32],[260.73,394.31],
  [258.39,417.26],[258.13,422.87],[255.04,434.08]];
export const shoreline:Plan=[...quay.slice(8,10),...margin];

function section(path:Plan,d:number){
  let i=1;
  while(i<path.length-1&&course(path[i])<d)i++;
  const a=path[i-1],b=path[i];
  return between(a,b,(d-course(a))/(course(b)-course(a)));
}

function paving(p:Plot){
  const end=margin[margin.length-1],start=course(margin[0]),stop=course(end);
  const west:Plan=[[168,254],[168,end[1]],end];
  const cuts=new Set([start,276.56,300.89,course(west[1]),...margin.map(course)]);
  for(let d=275;d<=452;d+=3){
    if(d>323&&(d-323)%12!==0)continue;
    cuts.add(d);
    cuts.add(d+.443);
  }
  const points=[...cuts].sort((a,b)=>a-b);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],mid=(a+b)/2;
    const A=ground(section(west,a)),B=ground(section(west,b));
    const C=ground(section(margin,b)),D=ground(section(margin,a));
    const stripe=(mid-275)%(mid>323?12:3)<.443;
    const k=stripe?'stripe':'granite-pavers';
    if(mid>276.56&&mid<300.89){
      const left=ground(at(186.54,a)),corner=ground(at(186.54,b));
      const right=ground(at(251.24,a)),upper=ground(at(251.24,b));
      p.quad(k,A,B,corner,left);
      p.quad('wash',left,corner,upper,right);
      p.quad(k,right,upper,C,D);
    }else if(b>=stop-.0001)p.tri(k,A,B,D);
    else p.quad(k,A,B,C,D);
  }
  const edge:Plan=[...margin,[168,end[1]]];
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i];
    p.quad('precast',ground(a),ground(b),[b[0],-1.453,b[1]],[a[0],-1.453,a[1]]);
  }
  for(let i=0;i<3;i++){
    const x=170.743+4.358*i;
    p.stick('slate',[x,309.837],[x,427.73],plaza+.013,.031,.159);
  }
}

function splash(p:Plot){
  const angle=-Math.atan(.125);
  for(let j=0;j<8;j++)for(let i=0;i<12;i++){
    const x=188.74+5.458*i,k=278.221+j*3;
    nozzle(p,at(x,k));
    if(i<11&&(i+2*j)%5===0){
      const crest=(j===3||j===4)?.478:0;
      const height=1.146+crest+.624*Math.sin(i*.794-j*.612)+p.random()*.541;
      const a=at(x,k),b=at(x+5.458,k);
      if(j%2)jet(p,a,b,height);
      else jet(p,b,a,height);
    }
  }
  for(const x of [186.644,251.139]){
    const [u,z]=at(x,288.704);
    p.box('liner',u,plaza+.016,z,24.219,.035,.189,right);
    for(let i=0;i<24;i++){
      const [a,b]=at(x,277.129+i*1.009);
      p.box('steel',a,plaza+.038,b,.857,.019,.114,right);
    }
  }
  for(const x of [197.331,221.678,245.739]){
    const [u,z]=at(x,301.362);
    p.box('ink',u,plaza+.022,z,.614,.049,.212,angle);
    for(let j=-3;j<=3;j++){
      const [a,b]=offset(u,z,angle,j*.078,0);
      p.box('steel',a,plaza+.049,b,.044,.024,.187,angle);
    }
  }
}

// Paired beds leave cross paths between the theatre, river bridge and
// basement entrances. Individual tree braces stay on the soil side.
function bed(p:Plot,plants:Plants,a:Point,b:Point,width:number,n:number,seat:boolean){
  const angle=heading(a,b),span=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const {box}=facade(p,...between(a,b,.5),angle);
  box('slate',0,plaza+.087,0,span,.237,width);
  box('verge',0,plaza+.219,0,span-.308,.094,width-.291);
  for(let i=0;i<n;i++){
    const t=(i+.59)/(n+.143);
    const [x,z]=between(a,b,t);
    plants.tree(i%4?'lime':'plane',x,plaza+.249,z,5.29+p.random()*2.711,1.45+p.random()*.782,true,i===0);
    if(seat&&i%2===0){
      const [u,v]=offset(x,z,angle,0,-width*.5-.236);
      slattedSeat(p,u,plaza,v,2.81,angle+Math.PI);
    }
  }
  for(let i=0;i<span*width*2.027;i++){
    const [u,v]=between(a,b,.024+p.random()*.952);
    const [x,z]=offset(u,v,angle,0,(width-.626)*(p.random()-.5));
    const h=.51+.169*Math.sin(u*.669)+p.random()*.239;
    if(i%7===0)plants.bush(x,plaza+.231,z,.501,h,i%3===0);
    else plants.tuft(i%5===4?leaf.purple:i%13===1?leaf.panicle:leaf.privet,
      x,plaza+.223,z,.81+p.random()*.359,h,2);
  }
}

function flag(p:Plot,x:number,z:number,angle:number){
  const {box}=facade(p,x,z,angle);
  pathLight(p,x,plaza,z,6.316,angle);
  for(const s of [-1,1]){
    for(const h of [2.763,4.257])box('zinc',s*.454,h,0,.936,.044,.056);
    box('liner',s*.464,3.507,0,.743,1.477,.033);
    for(const side of [-1,1]){
      const f=facade(p,x,z,side>0?angle:angle+Math.PI);
      const u=s*side*.464;
      if(s===1){
        f.label('chalk','M',u,3.641,.023,.508,.426,.015);
        for(let i=0;i<3;i++)f.box('honey',u,3.074+i*.081,.022,.396-.074*i,.019,.011);
      }else{
        // Folded, two-colour fabric motif, matching the south marquee.
        for(let i=0;i<9;i++){
          const v=2.878+i*.116;
          const left=v+.289*Math.cos(i*.421);
          const right=v+.338*Math.sin(i*.335);
          p.quad(i<5?'oxide':'jade',f.at(u-.358,left,.022),f.at(u+.358,right,.023),
            f.at(u+.358,right+.095,.023),f.at(u-.358,left+.102,.022));
        }
        f.box('chalk',u-.178,4.096,.024,.277,.062,.017);
      }
    }
  }
}

function entrance(p:Plot,[x,z]:Point){
  const angle=-Math.atan(.125);
  const {box,beam}=facade(p,x,z,angle);
  const at=(u:number,v:number)=>offset(x,z,angle,u,v);
  // The visible stair head steps above the plaza flood kerb. End the
  // exterior geometry under a dark grille at the shared city ground.
  box('ink',0,plaza-.023,0,8.923,.122,4.067);
  box('void',1.636,plaza+.053,0,5.127,.055,3.759);
  for(let i=0;i<3;i++){
    const h=plaza+.158*(i+1);
    box('precast',-4.272+.374*i,h-.087,0,.375,.174,3.806);
    box('steel',-4.415+.374*i,h+.008,0,.036,.021,3.612);
  }
  box('granite-pavers',-2.974,plaza+.407,0,.724,.134,3.81);
  for(let i=0;i<6;i++){
    const h=plaza+.413-.062*i;
    box(i>2?'slate':'lip',-2.438+.344*i,h-.069,0,.345,.138,3.82);
    box('ink',-2.297+.344*i,h+.008,0,.039,.019,3.726);
  }
  for(let j=0;j<17;j++){
    box('liner',-.396+j*.267,plaza+.095,0,.033,.051,3.792);
  }
  for(const d of [-1.728,0,1.728]){
    const y=plaza+1.361;
    beam('zinc',[-4.342,y-.289,d],[-3.251,y,d],.06,7);
    beam('zinc',[-3.251,y,d],[-2.575,y,d],.061,7);
    beam('zinc',[-2.575,y,d],[1.586,y-1.209,d],.059,7);
    for(const [x,h] of [[-4.324,1.073],[-2.603,1.359],[-.711,.816],[1.103,.296]]){
      box('steel',x,plaza+h*.5,d,.057,h,.057);
    }
  }
  for(const d of [-1.806,1.806]){
    box('liner',1.583,plaza+.193,d,5.116,.252,.157);
    box('honey',1.559,plaza+.318,d,5.082,.034,.086);
  }
  for(const s of [-1,1]){
    box('precast',0,plaza+.346,s*1.98,8.861,.719,.209);
    screenRail(p,at(-4.39,s*1.981),at(4.39,s*1.981),plaza+.684,.934);
  }
  box('precast',4.319,plaza+.324,0,.263,.63,3.849);
  screenRail(p,at(4.348,-1.872),at(4.348,1.872),plaza+.618,1.009);
  box('exit',4.172,plaza+.498,0,.057,.198,.634);
}

function landmark(p:Plot){
  // The letters face back along the fountain to the former cement works.
  const x=255.44,z=282.74,angle=right-Math.atan(.125);
  const {box,label}=facade(p,x,z,angle);
  box('precast',0,plaza+1.477,0,13.873,2.934,5.528);
  box('liner',0,plaza+2.888,0,13.925,.096,5.63);
  box('turf',0,plaza+2.999,0,13.819,.144,5.529);
  box('panel',0,plaza+2.775,2.893,14.142,.212,.427);
  box('light',0,plaza+2.659,2.927,13.937,.042,.39);
  for(let j=0;j<12;j++){
    const u=(j-5.5)*1.061;
    box('zinc',u,plaza+3.589,.322,.056,1.303,.064);
    box('liner',u,plaza+3.962,.317,.113,.092,.382);
    box('steel',u,plaza+3.742,-2.805,.761,1.141,.066);
  }
  label('light','DREAM',0,plaza+4.411,.577,12.442,2.153,.274);
  box('lip',0,plaza+.154,2.798,13.924,.264,.126);
  box('liner',0,plaza+1.325,2.787,2.334,2.601,.053);
  for(const s of [-1,1]){
    box('panel',s*.576,plaza+1.314,2.853,1.104,2.518,.122);
    box('liner',s*.123,plaza+1.154,2.969,.046,.63,.069);
    for(let j=0;j<9;j++){
      box('steel',s*.581,plaza+.306+j*.061,2.928,.783,.032,.058);
    }
    box('slate',s*3.147,plaza+1.387,2.771,.035,2.337,.053);
    box('light',s*3.147,plaza+1.356,2.825,.055,.721,.061);
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*2.472;
    box(i%2?'jade':'oxide',x,plaza+3.333,.538,1.775,.046,.085);
    box('beacon',x,plaza+3.191,.575,1.812,.067,.086);
  }
  for(const x of [-5.88,5.88]){
    box('liner',x,plaza+1.319,2.794,1.213,2.231,.073);
    for(let j=0;j<14;j++)box('zinc',x,plaza+.338+j*.147,2.859,1.152,.041,.102);
  }
}

export function dreamSquare(p:Plot){
  p.surface('wash','gate',0x6b7986,.38,.247,.028);
  p.surface('stripe','pavers',0x757779,.128,.647,.012);
  p.surface('jet','spray',0x73dbe7,.086,.142,.146,true);
  p.surface('mist','clear',0xa9dce4,.201,.14,.276,true);
  p.paint('oxide',0x853c2e,.263,.641,.059);
  p.paint('jade',0x33786d,.236,.583,.048);
  const plants=new Plants(p);
  paving(p);
  splash(p);
  bed(p,plants,at(176.11,274.129),at(199.311,274.129),3.953,4,false);
  bed(p,plants,at(186.7,306.433),at(213.733,306.433),4.535,5,true);
  bed(p,plants,at(218.582,306.433),at(246.458,306.433),4.535,5,true);
  bed(p,plants,at(183.3,316.18),at(197.541,316.18),2.817,0,false);
  bed(p,plants,at(208.173,316.18),at(220.223,316.18),2.817,0,false);
  bed(p,plants,at(230.851,316.18),at(235.367,316.18),2.817,0,false);
  bed(p,plants,[177.946,310.23],[175.633,331.628],2.937,5,true);
  bed(p,plants,[174.82,350.832],[173.832,360.967],2.711,2,false);
  bed(p,plants,[172.983,375.262],[171.11,396.438],2.96,4,true);
  bed(p,plants,[169.992,404.221],[169.586,425.549],2.786,4,false);
  entrance(p,at(202.738,316.179));
  entrance(p,at(225.398,316.179));
  landmark(p);
  for(const [x,z] of [at(193.28,303.452),at(215.62,303.452),at(232.588,303.452),
      [251.836,274.486],[182.582,363.583],[248.918,317.973],[245.917,359.387],[244.168,393.439]]){
    flag(p,x,z,x>242?right-.138:Math.PI-.124);
  }
  for(const [x,z] of [[252.38,298.31],[179.29,296.35],[249.17,348.31],[237.44,370.72],
      [174.228,372.594],[206.781,371.239],[177.742,414.361]])utilityCover(p,x,plaza,z);
  plants.flush();
}
