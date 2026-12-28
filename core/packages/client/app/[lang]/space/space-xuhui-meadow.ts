import type { Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { Plants, leaf } from './space-xuhui-botany';
import { insidePark, northLimit, parkGrade, parkPaths } from './space-xuhui-land';
import { tau } from './space-xuhui-kit';
import { clamp, drums, ease, mix, polar, segmentDistance } from './space-xuhui-survey';
import { flowers, bloomPalette } from './space-xuhui-wildflowers';

// Artist's seasonal composite of the spring blue and orange fields and
// the purple border along the upper walk. High embankments are clipped
// hedges. Leave the entire lawn east of the theatre open.
type Lane={a:Point;b:Point;r:number};
const grid=4;
const key=(x:number,z:number)=>Math.floor(x/grid)+100*Math.floor(z/grid);
const nearby=new Map<number,Lane[]>();
for(const {plan,width} of parkPaths)for(let i=1;i<plan.length;i++){
  const a=plan[i-1],b=plan[i],lane={a,b,r:width/2};
  const u=Math.floor(a[0]/grid),v=Math.floor(a[1]/grid);
  for(let m=u-2;m<=u+2;m++)for(let n=v-2;n<=v+2;n++){
    const id=m+n*100;
    if(!nearby.has(id))nearby.set(id,[]);
    nearby.get(id)!.push(lane);
  }
}
function boundary(x:number,z:number) {
  if(!insidePark(x,z))return -1;
  let edge=Math.min(x+40,z-northLimit(x),x<82?24-z:z>24?Math.min(x-82,80-z):100);
  if(z<-18.9)edge=Math.min(edge,16-x);
  if(x<118&&z<20.5)edge=Math.min(edge,118-x);
  if(z>-23&&z<0)edge=Math.min(edge,Math.hypot(x-16,z+18.9));
  if(x>119||x>106&&z>38)return -1;
  if(Math.min(Math.hypot(x+.84,z+43.93),Math.hypot(x,z))<12.69)return -1;
  for(let i=2;i<=4;i++){
    const d=drums[i];
    edge=Math.min(edge,Math.hypot(x-d.x,z-d.z)-d.r-(i===2?.654:.096));
  }
  if((Math.abs(z+43.93)<2.37&&x<14)||(Math.abs(z)<2.377&&x<0)
     ||(Math.abs(x-45)<1.935&&z<-11)||(Math.abs(x-108)<2&&z<-6.6)
     ||(z>45.91&&z<65.63&&x>83)||(x>108&&z>67))return -1;
  for(const {a,b,r} of nearby.get(key(x,z))??[])edge=Math.min(edge,segmentDistance(x,z,a,b)-r);
  return edge;
}
function swath(x:number,z:number){
  return Math.sin(.271*x+.202*z)+.61*Math.sin(z*.58-x*.247)+.42*Math.cos(.58*x+.671*z);
}
function crop(x:number,z:number,edge:number) {
  const g=swath(x,z);
  const r1=Math.hypot(x+.84,z+43.93)+g*.263;
  const r2=Math.hypot(x,z)+g*.242,r3=Math.hypot(x-43.5,z+.12)+g*.21;
  const r4=Math.hypot(x-104.07,z-5.9)+g*.373;
  if(r3<15.33||r2<14.39||r1<14.67)return leaf.spiraea;
  if(r3<17.13&&x>30)return leaf.privet;
  if(r1<17&&x>-.41)return leaf.gold;
  if(r4<17.64)return leaf.silver;
  if(r4<21.13)return leaf.panicle;
  if(x<-25&&z>2.8)return g>.89?leaf.poppies:leaf.nemophila;
  if(x<-16&&z<-32)return z<-45.22?leaf.silver:g<-.75?leaf.privet:leaf.purple;
  if(x<-11&&z<-5&&z>-23.3)return g>.86?leaf.poppies:leaf.nemophila;
  if(z<-27.32)return g<.33?leaf.panicle:g<1.36?leaf.gold:leaf.privet;
  if(z<0&&x<15)return edge<1.8||g<.353?leaf.purple:leaf.privet;
  if(x<17.3&&z>6.43)return z<16?leaf.gold:leaf.purple;
  if(x<31.7&&z<14.2)return z>(x-16)*1.31-5.8?leaf.blade:leaf.purple;
  if(x<52.8&&z>10)return edge<1.84?leaf.purple:g>.62?leaf.panicle:leaf.privet;
  if(x<32.64)return g<.2?leaf.spiraea:leaf.privet;
  if(z<3&&x>56)return g>.87?leaf.spiraea:leaf.silver;
  if(x<75.67&&z>11.6)return z>18.83+g?leaf.panicle:edge<2.56?leaf.purple:leaf.spiraea;
  if(z>30)return g<-.73?leaf.spiraea:leaf.privet;
  if(x>73)return g>.45?leaf.silver:g<-.55?leaf.spiraea:leaf.privet;
  return g<-.31?leaf.gold:leaf.spiraea;
}
// Close-up flowers use the exact same path clearance, swath boundaries
// and species as the supporting carpet. Never grow through the hardscape.
export function plantingAt(x:number,z:number) {
  const edge=boundary(x,z);
  return edge<.195 ? undefined : {edge, species:crop(x,z,edge)};
}
const sizes:Record<number,[width:number,height:number]>={
  [leaf.privet]:[.956,.642],[leaf.spiraea]:[.938,.737],[leaf.panicle]:[1.073,.819],
  [leaf.silver]:[1.174,.984],[leaf.purple]:[.748,.567],[leaf.nemophila]:[.628,.311],
  [leaf.gold]:[.789,.434],[leaf.blade]:[.785,.556],[leaf.poppies]:[.724,.629],
};

// Deliberately avoid a grid of stems. A fitted jittered lattice controls
// coverage while independent upper sprays break up the silhouette.
export function meadow(p:Plot,sector:0|1|2) {
  bloomPalette(p);
  const plants=new Plants(p);
  const min=[-40,15,65][sector],max=[15,65,119][sector];
  const rand=(lo:number,hi:number)=>mix(lo,hi,p.random());
  const step=.461;
  for(let i=0;i<Math.ceil((max-min)/step);i++)for(let j=0;j<Math.ceil(145/step);j++){
    const x=min+(i+rand(.073,.944))*step,z=-64+(j+rand(.025,.971))*step;
    if(x>=max)continue;
    const edge=boundary(x,z);
    if(edge<.267)continue;
    const y=parkGrade(x,z);
    const tile=crop(x,z,edge);
    const [w,h]=sizes[tile];
    const width=Math.min(w*rand(.91,1.156),edge*1.963);
    const height=h*rand(.858,1.077)*(.842+.161*ease(.27,1.66,edge))*(1+swath(x,z)*.071);
    const low=tile===leaf.nemophila;
    const bush=tile===leaf.spiraea||tile===leaf.privet;
    const purple=tile===leaf.purple;
    const near=edge<2.47;
    // Lower shoots enter the bank. Larger leaf clusters lean downslope.
    const slopeX=parkGrade(x+.31,z)-parkGrade(x-.31,z),slopeZ=parkGrade(x,z+.31)-parkGrade(x,z-.31);
    const sink=clamp(Math.hypot(slopeX,slopeZ)*.371,0,.192);
    plants.tuft(tile,x,y-sink,z,width,height,near||purple?3:2,bush?.227:.34);
    if(low||purple||bush||p.random()>.761) {
      const angle=Math.atan2(slopeX,-slopeZ)+rand(-1.44,1.44);
      const dx=width*.338*Math.sin(angle),dz=-width*.338*Math.cos(angle);
      const layer=low||purple?'flower':bush?'shrub':'reed';
      plants.spray(tile,layer,x+dx,parkGrade(x+dx,z+dz)+height*.291,z+dz,width*.937,
        height*rand(.32,.54)-sink,angle,width*.619,rand(-.17,.172));
    }
    // Build a softer bank edge from low blades through a middle shrub layer
    // into the existing field. The footprint is bounded by the measured
    // clearance, so it cannot spill back onto a path or stair landing.
    if(edge>.82&&edge<2.25&&p.random()<.083){
      const a=rand(0,tau),reach=Math.min(width*.44,(edge-.54)*.31);
      const [u,v]=polar(x,z,reach,a);
      const bedEdge=boundary(u,v);
      if(reach>.14&&bedEdge>reach+.31){
        const bedY=parkGrade(u,v);
        plants.layeredBed(u,bedY,v,Math.min(reach*.9,bedEdge*.24),height*(.71+.18*p.random()),purple||low);
      }
    }
    if(purple&&p.random()<.389)plants.tuft(leaf.verbena,x,y-sink,z,.739,height*1.65,2,.196);
    if((low||tile===leaf.poppies)&&p.random()<.217)plants.tuft(leaf.poppy,x,y-sink,z,.618,.676,1,.138);
    if(edge<1.89&&p.random()<(purple||low?.173:.073))flowers(p,x,y,z,tile,height);
    // Grass blades interweave with the perimeter cord without spreading
    // across the paving. Taller blades are concentrated in the lower swales.
    if(edge<.867){
      const [u,v]=polar(x,z,rand(.04,.223),rand(0,6.283));
      if(boundary(u,v)>.132)plants.tuft(leaf.blade,u,parkGrade(u,v),v,.239,rand(.168,.307),2,.21);
    }
  }
  plants.flush();
}
