import { wall, type Plan } from './space-shanghai-block';
import { R,axis,deg,ellipse,field,mix,pi,polar,ring,roofLine,tau,type OrbitKit } from './space-shanghai-west-orbit-kit';
import { flutes,type OrbitBeds } from './space-shanghai-west-orbit-steps';

// In the aerial view the four crescents contain an open lawn around a
// round light well. Leave two axial paths and the transverse garden loop.
function garden(k:OrbitKit,plants:OrbitBeds) {
  const {m,g,plate,strip,batch}=k;
  const grass=ring(96,a=>12.31-.93*Math.cos(2*a)-.38*Math.sin(2*a)**2);
  const eye=ellipse(0,0,3.43,3.43,72);
  g.extrude({points:ring(128,roofLine),holes:[eye]},R-.365,.365,m.paver);
  g.extrude({points:grass,holes:[ellipse(0,0,4.106,4.106,72)]},R+.006,.043,m.grass);
  k.band(m.brass,R+.051,4.103,4.165,72);
  // Twelve light pipes under the circular seat form the blue pupil seen
  // from above. A separate opal diffuser below them lights the upper hall.
  g.extrude({points:ellipse(0,0,4.104,4.104,72),holes:[eye]},R+.002,.386,m.pearl);
  k.band(m.brass,R+.391,3.465,3.509,72);
  plate(eye,R+.174,m.steel);
  for(const sign of [-1,1]) for(let i=0;i<4;i++){
    const u=sign*.726,v=(i-1.5)*1.409;
    k.drum(u,v,R+.16,R+.206,.682,m.blue,18);
    k.band(m.silver,R+.21,.619,.683,18,u,v);
  }
  for(const x of [-2.169,2.169])for(const z of [-.70,.70]){
    k.drum(x,z,R+.16,R+.206,.673,m.blue,18);
    k.band(m.silver,R+.21,.616,.68,18,x,z);
  }
  for(let i=0;i<4;i++){
    const u=i*pi/2;
    const pos=(t:number)=>u+mix(6.8,81.5,t)*deg;
    const inside=(t:number)=>11.008-.482*Math.cos(pos(t)*2)-.29*Math.sin(t*pi);
    const outside=(t:number)=>inside(t)+.168+1.55*Math.sin(t*pi)**.52+.76* Math.sin(2*pi*t)**2;
    const high=(t:number)=>R+.385+.234*Math.cos(t*tau+u);
    strip(m.pearl,17,t=>[polar(pos(t),outside(t),R+.017),polar(pos(t),outside(t),high(t))]);
    strip(m.lip,17,t=>[polar(pos(t),inside(t),high(t)),polar(pos(t),inside(t),R+.017)]);
    strip(m.moss,17,t=>[polar(pos(t),outside(t),high(t)),polar(pos(t),inside(t),high(t))]);
    for(const t of [0,1]){
      const a=pos(t),h=high(t),ex=outside(t),ix=inside(t);
      const p=polar(a,ex,R+.017),q=polar(a,ix,R+.017),r=polar(a,ix,h),s=polar(a,ex,h);
      if(t)batch(m.pearl).quad(q,p,s,r);
      else batch(m.pearl).quad(p,q,r,s);
    }
    for(let j=0;j<43;j++){
      const t=(j+.45)/43,a=pos(t);
      const r=mix(inside(t),outside(t),.32+.356*plants.random());
      plants.spray(a,r,high(t),.89,.506+.235*plants.random(),j%6===0?2:j%2);
      if(j%2===0)plants.spray(a,inside(t)+.273,high(t),.657,.448+.173*plants.random(),3+j%3);
    }
  }
}

function pergola(k:OrbitKit,plants:OrbitBeds,center:number){
  const {m,batch,strip}=k;
  const angle=(t:number)=>center+(2*t-1)*68*deg;
  const radius=(t:number)=>roofLine(angle(t))-.997;
  const h=(t:number)=>R+.513+4.114*Math.sin(t*pi)**1.86;
  const width=(t:number)=>4.721+.32*Math.cos(t*tau);
  const edgeAt=(inner:boolean)=>(t:number):[number,number,number]=>[angle(t),radius(t)-(inner?width(t):0),h(t)];
  flutes(k,48,edgeAt(false),.981,1.16);
  flutes(k,48,edgeAt(true),.981,1.16,true);
  const point=(t:number,u:number,y:number)=>polar(angle(t),radius(t)-width(t)*u,h(t)+y);
  // Daylight comes through an open grid of curved blades. There is no
  // continuous cap across the two river-facing arches.
  for(let i=0;i<=9;i++){
    const u=mix(.062,.938,i/9);
    const a0=.078,b0=.922;
    const blade=field(30).map(j=>point(mix(a0,b0,j/29),u,-.114));
    batch(m.bronze).chain(blade,.076,4,false,.177);
  }
  for(let j=0;j<=22;j++){
    const t=mix(.074,.926,j/22);
    batch(m.steel).strut(point(t,.057,-.326),point(t,.943,-.326),.182,4,.209);
  }
  for(const end of [0,1]){
    const dir=end? -1:1;
    const f=(t:number)=>end+dir*.273*t;
    const pos=(t:number)=>angle(f(t));
    const outer=(t:number)=>radius(f(t))-.236;
    const inner=(t:number)=>radius(f(t))-width(f(t))+.236;
    const y=(t:number)=>R+.328+.665*t**1.6;
    const plan:Plan=[...field(17).map(i=>axis(pos(i/16),outer(i/16))),
      ...field(17).map(i=>axis(pos(1-i/16),inner(1-i/16)))];
    const heights=[...field(17).map(i=>y(i/16)),...field(17).map(i=>y(1-i/16))];
    if(dir<0){plan.reverse();heights.reverse();}
    wall(k.g,plan,R-.134,heights,m.bronze);
    strip(m.moss,16,t=>[polar(pos(t),outer(t),y(t)),polar(pos(t),inner(t),y(t))],dir<0);
    for(let i=0;i<22;i++){
      const t=(i+.4)/22;
      for(let j=0;j<4;j++) {
        const ratio=(j+.47)/4;
        plants.spray(pos(t),mix(inner(t),outer(t),ratio),y(t),1.343,.73+.326*plants.random(),j%2);
        if(j%2===0)plants.spray(pos(t)+.013,mix(inner(t),outer(t),ratio),y(t)+.15,.945,.71+.3*plants.random(),2+(i%3));
      }
    }
    // A pair of deep supports under each grid, interrupted at the viewing
    // platform. Shorter vertical fins emerge out of the planted slope.
    for(let j=0;j<5;j++){
      const t=end+dir*(.169+j*.032);
      const a=angle(t),mid=radius(t)-width(t)*.5;
      const [u,v]=axis(a,mid);
      const height=h(t)-R-.419;
      k.box(u,R+height*.5,v,width(t)-.733,height,.17,m.bronze,a);
    }
  }
}

// The two lift overruns stand on the western side of the roof. Their
// blackened flank is pleated in the same direction as the curtain below.
function lift(k:OrbitKit,side:number){
  const {m,box,batch}=k;
  const u=side*13.661, v=-7.21, a=side*.974;
  const point=(x:number,z:number):[number,number]=>[u+x*Math.cos(a)-z*Math.sin(a),v+x*Math.sin(a)+z*Math.cos(a)];
  box(u,R+1.998,v,5.279,3.996,2.609,m.steel,a);
  box(u,R+4.012,v,5.37,.074,2.73,m.groove,a);
  for(let i=0;i<5;i++){
    const left=point(-2.64+i*1.056,-1.377),right=point(-2.64+(i+1)*1.056,-1.594);
    const face=(p:[number,number],y:number):[number,number,number]=>[p[0],R+y,p[1]];
    batch(m.glass).quad(face(left,.066),face(right,.066),face(right,4.006),face(left,4.006));
    batch(m.bronze).strut(face(right,0),face(right,4.05),.126,4,.188);
    batch(m.bronze).strut(face(left,4.04),face(right,4.04),.09);
    batch(m.bronze).strut(face(left,1.961),face(right,1.961),.057);
  }
  for(const side of [-1,1]){
    const [x,z]=point(side*.497,1.315);
    box(x,R+1.25,z,.96,2.5,.046,m.bronze,a);
    const [s,t]=point(side*.127,1.359);
    box(s,R+1.23,t,.033,1.28,.041,m.brass,a);
  }
}

export function orbitRoof(k:OrbitKit,plants:OrbitBeds){
  garden(k,plants);
  for(const sign of [-1,1]){
    pergola(k,plants,sign*pi*.5);
    lift(k,sign);
  }
}
