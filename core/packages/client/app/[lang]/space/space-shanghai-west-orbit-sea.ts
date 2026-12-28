import { wall } from './space-shanghai-block';
import { L, axis, ellipse, field, mix, pi, polar, ring, roofLine, tau, type OrbitKit } from './space-shanghai-west-orbit-kit';

const y=L+.017;
const cove=y+4.04;
// 32 plan radii read from the Ruyi-shaped central hall on the 2F plan.
// The Brand Access route turns west from the south stair to bypass the
// screening room. A separate opening reveals the marble basin vestibule.
const sectors=[
  12.11,11.66,10.05,10.45,9.42,8.86,8.12,8.78,
  9.01,8.92,8.12,9.12,9.42,10.31,10.04,11.84,
  12.19,11.54,9.76,10.29,9.43,8.46,8.74,9.68,
  10.18,9.68,8.74,8.53,9.4,10.24,9.6,11.59,
];
export function shore(a:number) {
  const i=a*sectors.length/tau;
  const j=Math.floor(i),f=i-j;
  const at=(offset:number)=>sectors[(j+offset+sectors.length)%sectors.length];
  const p=at(0),q=at(1);
  const s=(q-at(-1))*.5,t=(at(2)-p)*.5;
  return p+f*(s+f*(3*(q-p)-2*s-t+f*(s+t-2*(q-p))));
}
const bays=160,pitch=tau/bays;
const doors=[[0,3],[40,3],[62,2],[90,3]];
const open=(i:number)=>doors.some(([center,n])=>{
  const d=Math.abs((i+bays)%bays+.5-center);
  return Math.min(d,bays-d)<n;
});
function lining(k:OrbitKit){
  const {m,batch,strip}=k;
  const head=y+3.103;
  for(let i=0;i<bays;i++){
    const opening=open(i);
    const bottom=opening?head:y;
    const a=i*pitch,b=a+pitch;
    const line=(angle:number,offset:number,height:number)=>polar(angle,shore(angle)+offset,height);
    const lip=(d:number,e:number,h:number,mat:typeof m.brass)=>{
      batch(mat).quad(line(a,d,h),line(a,e,h),line(b,e,h),line(b,d,h));
    };
    const trim=(d:number,h0:number,h1:number,mat:typeof m.brass)=>{
      batch(mat).quad(line(a,d,h1),line(a,d,h0),line(b,d,h0),line(b,d,h1));
    };
    trim(-.023,bottom,bottom+.054,m.brass);
    trim(-.023,cove-.071,cove,m.warm);
    // Fine vertical facets return the oblique light across the undulation.
    strip(m.plaster,8,t=>{
      const u=mix(a,b,t),d=Math.round(t*8)%2?-.038:0;
      return [line(u,d,cove-.062),line(u,d,bottom+.047)];
    });
    batch(m.pearl).quad(line(a,.178,bottom),line(a,.178,cove),line(b,.178,cove),line(b,.178,bottom));
    if(opening)lip(-.046,.192,head,m.walnut);
    else if(i%8===3)batch(m.brass).strut(line(a,-.053,y),line(a,-.053,cove-.061),.035);
    if(opening!==open(i-1)){
      const right=!opening;
      const p=line(a,-.042,y),q=line(a,.184,y),r=line(a,.184,head),s=line(a,-.042,head);
      if(right)batch(m.walnut).quad(q,p,s,r);
      else batch(m.walnut).quad(p,q,r,s);
      batch(m.brass).strut(line(a,-.049,y),line(a,-.049,head),.063);
    }
  }
  // Soffit outside the central oval, stopping just inside the outer screen.
  strip(m.pearl,bays,t=>{
    const a=t*tau;
    return [polar(a,shore(a)+.091,cove-.014),polar(a,roofLine(a)-.094,cove-.014)];
  });
}

function sky(k:OrbitKit){
  const {plate,m,strip,drum}=k;
  const rise=(s:number)=>cove+1.033*(1-s*s);
  const radius=(a:number,s:number)=>{
    const profile=mix(3.365,9.985+1.006*Math.cos(a*2),s);
    return mix(profile,shore(a)+.119,Math.max(0,(s-.631)/.369));
  };
  // A shallow vault and four bronze tracks focus on the luminous reveal.
  const sections=[0,.016,.031,.162,.182,.398,.567,.586,.822,.842,.934,1];
  for(let i=0;i+1<sections.length;i++){
    const s=sections[i],e=sections[i+1];
    const track=[1,3,6,8].includes(i);
    strip(track?m.brass:m.plaster,bays,t=>[polar(t*tau,radius(t*tau,s),rise(s)),polar(t*tau,radius(t*tau,e),rise(e))]);
    if(track)for(let j=0;j<20;j++) {
      const a=tau*(j+.07*i)/20,[u,v]=axis(a,radius(a,(s+e)/2));
      drum(u,v,rise(e)-.029,rise(e)+.036,.044,m.light,6);
    }
  }
  strip(m.light,64,t=>[polar(t*tau,3.365,rise(0)),polar(t*tau,3.332,rise(0)+.039)]);
  plate(ellipse(0,0,3.34,3.34,64),rise(0)+.037,m.light,true);
  for(const u of [-6.13,6.13]){
    const v=-4.712;
    drum(u,v,y,cove+1,.136,m.plaster,14);
    drum(u,v,y,y+.045,.157,m.brass,14);
  }
}

function ripples(k:OrbitKit) {
  const {m,plate,band}=k;
  plate(ring(128,a=>roofLine(a)-.119),y,m.terrazzo);
  const pools=[
    [0,0,2.88],[-6.722,-2.088,1.945],[-5.167,-5.937,1.767],[-7.468,1.761,1.773],
    [-3.017,4.796,2.283],[3.332,6.02,2.047],[6.992,2.003,2.435],[7.699,-2.83,1.847],
    [4.592,-4.432,1.953],[5.072,.034,1.29],[-1.971,-4.723,1.543],[-4.534,.259,.858],
    [-3.924,-2.57,.687],[-5.168,2.185,.934],[.096,7.456,.837],[1.802,3.831,1.125],
    [-9.833,-.117,.886],[-8.748,-1.388,.418],[1.548,-6.263,.916],[4.476,3.18,.858],
    [9.788,.09,1.267],[-9.321,3.27,.71],[0,10.799,.826],
  ];
  for(const pool of pools) {
    let [u,v,r]=pool;
    for(const q of pools)if(pool!==q) {
      r=Math.min(r,pool[2]*(Math.hypot(u-q[0],v-q[1])-.032)/(pool[2]+q[2]));
    }
    const n=r>2?36:24;
    plate(ellipse(u,v,r*.527,r*.527,n),y+.005,m.mist);
    band(m.pearl,y+.005,r*.527,r*.721,n,u,v);
    band(m.brass,y+.005,r*.721,r*.726,n,u,v);
    band(m.pearl,y+.005,r*.726,r*.814,n,u,v);
    band(m.mist,y+.005,r*.983,r,n,u,v);
  }
  // The pale current crosses the concentric inlays right through to
  // the timber portal. Keep it close to the quiet terrazzo in daylight.
  const inlay=(t:number,d:number):[number,number,number]=>[
    1.912*Math.sin(t*tau+.49)*Math.sin(t*pi)**.63+.347*Math.sin(4*t*pi)+d,
    y+.009,-7.187+16.261*t];
  k.strip(m.pearl,68,t=>[inlay(t,.128),inlay(t,-.128)]);
  k.strip(m.mist,68,t=>[inlay(t,-.128),inlay(t,-.171)]);
}

function islands(k:OrbitKit) {
  const {g,m,box,batch}=k;
  // The planning display at the west end uses a split dark base. Keep
  // the projected wall quiet, with a polished line for the river alone.
  box(0,y+1.73,-8.651,6.317,3.416,.177,m.bronze);
  box(0,y+1.731,-8.551,6.169,3.304,.035,m.steel);
  for(let i=0;i<3;i++){
    const u=(i-1)*2.122,v=-6.388+(i===1?.452:0);
    const shape=ellipse(u,v,1.361,.897,11);
    const base=ellipse(u,v,.694,.434,11);
    const h=y+.732+i*.013;
    wall(g,base,y,h,m.slate,shape);
    g.extrude({points:shape},h,.076,m.bronze);
    // Scale models on the display table are part of the furniture.
    // The taller silhouettes sit at the western end of the main island.
    for(let j=-2;j<=2;j++)for(const side of [-1,1]){
      const tx=u+.394*j,tz=v+side*(.261+.083*Math.sin(i*4+j));
      const h0=.105+(.286+.051*j)*(1+Math.sin(i*1.923+j*6.89+side));
      box(tx,h+.079+h0/2,tz,.225+.071*Math.cos(j),h0,.18,m.scrim,.101*(i+j));
      if(h0>.35)box(tx,h+.089+h0,tz,.131,.061,.119,m.pearl);
      else box(tx,h+.177,tz+.112,.193,.211,.167,m.plaster);
    }
    for(let j=0;j<7;j++){
      const a=tau*(j+.15)/7;
      const x=u+Math.cos(a)*.866,z=v+Math.sin(a)*.484;
      k.drum(x,z,y+.813+i*.013,y+.831+i*.013,.069,m.light,6);
    }
  }
  const river=field(34).map((i):[number,number,number]=>{
    const t=i/33;
    return [mix(-2.94,2.94,t),y+1.854+.597*Math.sin(t*tau+.721)+.197*Math.cos(t*tau*2.16),-8.517];
  });
  batch(m.blue).chain(river,.061);
}

export function seaHall(k:OrbitKit) {
  ripples(k);
  lining(k);
  sky(k);
  islands(k);
}
