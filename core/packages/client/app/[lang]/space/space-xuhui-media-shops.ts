import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import type { Plants } from './space-xuhui-botany';
import { leaf } from './space-xuhui-botany';
import { between, heading, plaza } from './space-xuhui-survey';
import { Elevation, plantRoom } from './space-xuhui-media-bays';
import { gardenLevel } from './space-xuhui-media-campus';

// The three free-standing commercial wings share a seven-and-a-half metre
// lower level and a five metre upper storefront. Their oblique sides follow
// OSM 1160634221–223, pulled back slightly at the two street corners.
type Wing={ name:string; polygon:Plan; entry:number; plant:Point; angle:number };
const wings:Wing[]=[
  {name:'C',polygon:[[-261.48,470.61],[-246.86,465.44],[-235.415,478.341],[-259.04,498.269]],
    entry:0,plant:[-252.11,480.94],angle:-.724},
  {name:'D',polygon:[[-228.45,484.441],[-195.515,484.921],[-184.344,504.716],[-247.74,503.509]],
    entry:0,plant:[-209.12,497.53],angle:.022},
  {name:'E',polygon:[[-182.846,481.736],[-167.753,476.114],[-152.382,481.277],[-168.762,498.031]],
    entry:1,plant:[-167.33,484.49],angle:.174},
];
const g=gardenLevel,top=14.6+plaza;

// Mitered offsets rather than widening a bounding box. The northeast and
// southwest corner setbacks are both much smaller than the long sides.
function inset(poly:Plan,dist:number):Plan {
  return poly.map((b,i)=>{
    const a=poly[(i+poly.length-1)%poly.length],c=poly[(i+1)%poly.length];
    const t=heading(a,b),r=heading(b,c);
    const d=dist/(1+Math.cos(t-r));
    return [b[0]-(Math.sin(t)+Math.sin(r))*d,b[1]+(Math.cos(t)+Math.cos(r))*d];
  });
}

function front(f:Elevation,w:number,letter?:string){
  const bays=Math.ceil(w/2.182);
  const dx=w/bays;
  const p=f.p;
  for(let j=0;j<bays;j++){
    const x0=dx*j-w/2;
    const warm=p.random()<.356;
    for(const [y0,y1] of [[plaza-.18,g-1.05],[g,12.337]]){
      const k=warm?'lobby':(j%4?'steel-blue':'shadow-pane');
      f.sheet(k,x0,x0+dx,y0,y1,0);
      f.sheet('liner',x0,x0+dx,y1-.35,y1,.019);
      f.block('brushed',x0,(y0+y1)/2,.066,.126,y1-y0,.179);
      f.block('silver',x0,(y0+y1)/2,.167,.055,y1-y0,.077);
      if(j%3!==1)f.block('honey',x0+dx*.5,y1-.482,.04,dx*.825,.054,.077);
      if(j%3===0)f.sheet('champagne',x0+.118,x0+.297,y0+.19,y1-.431,.067);
    }
  }
  for(const [y,d] of [[4.365,.125],[g+.277,.246],[11.471,.146]]){
    f.block('brushed',0,y,d*.5,w,.156,d);
  }
  if(letter){
    for(const [y,h] of [[plaza,3.761],[g,3.446]]){
      const door=f.side(0,.163);
      door.entrance(6.384,y,h,6,'champagne');
      door.block('liner',0,y+h+.414,.558,8.12,.313,1.764);
      door.block('honey',0,y+h+.244,1.308,7.67,.087,.135);
      for(const side of [-1,1]){
        door.block('brushed',side*3.65,y+1.97,.174,.608,3.854,.409);
        door.block('honey',side*3.649,y+2.276,.407,.061,2.572,.089);
      }
    }
    f.block('liner',4.334,g+1.972,.157,1.278,3.84,.321);
    f.block('liner',-4.419,plaza+1.866,.168,1.271,3.717,.338);
    f.sign('led',letter,-4.419,plaza+2.465,.347,.633,.879,.064);
    for(let j=0;j<4;j++)f.block('champagne',-4.419,plaza+1+j*.156,.368,.826-j*.126,.058,.072);
    f.sign('led',letter,4.334,g+2.657,.356,.628,.875,.061);
    for(let j=0;j<5;j++)f.block('champagne',4.334,g+.973+j*.148,.328,.907-j*.072,.051,.052);
  }
}

function shop(p:Plot,plants:Plants,wing:Wing) {
  const corners=wing.polygon,roof=inset(corners,-.48),base=inset(corners,-.066);
  for(let i=0;i<corners.length;i++){
    const a=corners[i],b=corners[(i+1)%corners.length];
    const mid=between(a,b,.5);
    const span=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const side=new Elevation(p,...mid,heading(b,a));
    front(side,span,i===wing.entry?wing.name:undefined);
    if(i!==wing.entry){
      const m=Math.max(1,Math.floor(span/9));
      for(let j=0;j<m;j++){
        const u=span*((j+.5)/m-.5);
        const [x,z]=side.at(u,1.016);
        p.beam('brushed',side.pt(u,11.951,.167),side.pt(u,11.4,1.631),.147);
        p.box('champagne',x,11.378,z,span/m-.231,.162,1.446,side.angle);
        p.box('honey',x,11.282,z,span/m-.489,.075,.186,side.angle);
      }
    }
    const count=Math.max(1,Math.floor(span/6.1));
    for(let j=0;j<count;j++){
      const u=span*(j/count-.5);
      if(wing.entry===i&&Math.abs(u)<5.41)continue;
      side.block('precast',u,(plaza+g-.87)/2,.533,.49,g-.87-plaza,.451);
    }
  }
  p.slab('liner',base,plaza-.481,plaza-.029);
  p.slab('brushed',base,g-1.076,g-.347);
  p.slab('champagne',roof,12.282,12.769);
  p.slab('brushed',base,12.738,top-.322);
  p.slab('panel',inset(corners,-.173),top-.357,top);
  p.line('honey',roof,12.554,.163,.166,true);
  p.line('silver',inset(corners,.061),top+.09,.341,.244,true);
  const green=inset(corners,1.162);
  p.slab('verge',green,top-.062,top+.176);
  for(let i=0;i<green.length;i++){
    const a=green[i],b=green[(i+1)%green.length];
    const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.732);
    const edge=(u:number,y:number):Vec3=>{
      const [x,z]=between(a,b,u);
      return [x,y,z];
    };
    p.beam('precast',edge(0,top+.213),edge(1,top+.213),.272,4,.386);
    for(let j=0;j<count;j++){
      const [x,z]=between(a,b,(j+.5)/count);
      plants.tuft(j%5===0?leaf.spiraea:leaf.privet,x,top+.294,z,1.094,.606+p.random()*.354,2,.126);
    }
  }
  const f=new Elevation(p,...wing.plant,wing.angle);
  f.block('brushed',0,top+.171,0,9.126,.236,6.143);
  plantRoom(f,7.284,4.149,top+.276,1.296);
  for(let j=-2;j<=2;j++)f.block('silver',j*1.676,top+.257,0,.066,.084,5.985);
  if(wing.name==='D'){
    plantRoom(f.side(-14.2,0),9.326,4.278,top+.198,1.423);
    for(let j=0;j<31;j++)f.block('precast',j*.913-23.91,top+.239,-4.778,.824,.091,1.101);
  }
}

export function shops(p:Plot,plants:Plants){
  for(const wing of wings)shop(p,plants,wing);
}
