import { DoubleSide } from 'three';
import type { Plot } from './space-xuhui-plot';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { tau } from './space-xuhui-kit';
import { parkGrade } from './space-xuhui-land';
import { plantingAt } from './space-xuhui-meadow';
import { mix, polar3 } from './space-xuhui-survey';

// At knee height the silhouette of a flower matters more than a flat cutout.
// These small independent patches follow the lower carpet of the same bed.
// Each botanical colour is a single mesh and drops out of the skyline.
function palette(p:Plot, colors:Record<string,number>) {
  for (const [name,hex] of Object.entries(colors)) {
    const type=/^(butter|lemon|flame|carmine)$/.test(name) ? 'tepal' : name==='stem'||name==='sage' ? 'foliar' : null;
    if(type)p.surface('petal-'+name,type,hex,0,.693,.023,true);
    else p.paint('petal-'+name,hex,0,.755,.037).side=DoubleSide;
  }
}
function leafBlade(p:Plot,[x,y,z]:Vec3,a:number,h:number,r:number,w:number,light:boolean) {
  // A folded midrib, growing upright at its base then curling outwards.
  const lean=.21+p.random()*.53;
  p.patch(light?'petal-sage':'petal-stem',2,4,(u,t)=>{
    const side=u*2-1;
    const width=w*(.079+.93*Math.sin(Math.PI*Math.pow(t,.79)));
    const angle=a+t*lean;
    const reach=r*t*t+.006+.273*width*Math.abs(side);
    const [ax,ay,az]=polar3(x,z,reach,angle,y+h*(1.554*t-.56*t*t));
    return polar3(ax,az,width*side,angle+Math.PI/2,ay+side*width*t*.219);
  });
}

function tulip(p:Plot,x:number,z:number,h:number,amber:boolean){
  const y=parkGrade(x,z)-.031,a=p.random()*tau;
  const s=p.random()*.336+.803;
  const lean=h*(.04+p.random()*.163);
  const open=p.random()<.164?.186:p.random()*.617+.406;
  const height=(.091-.019*open)*s;
  const foot:Vec3=[x,y,z];
  const mid=polar3(x,z,lean*.423,a+.123,y+h*.618);
  const [cx,cy,cz]=polar3(x,z,lean,a,y+h);
  p.beam('petal-stem',foot,mid,.0106,4);
  p.beam('petal-sage',mid,[cx,cy+.009,cz],.0081,4);
  for(let j=0;j<3;j++){
    const q=h*(.68-.091*j);
    const start=polar3(x,z,lean*.16*j,a,y+.045+j*h*.184);
    leafBlade(p,start,a+j*2.92,q,.126+.13*p.random(),.026+.011*p.random(),j>0);
  }
  // Two staggered whorls of three overlapping tepals. Each rim is tilted
  // independently and curls back as its flower opens.
  for(let j=0;j<6;j++){
    const outer=j%2===0,front=a+j*tau/6;
    const heightScale=.92+.11*p.random(),curl=.68+.43*p.random();
    const k=amber?(outer?'butter':'lemon'):(outer?'flame':'carmine');
    p.patch('petal-'+k,(x< -19&&z> -9)?6:4,5,(t,v)=>{
      const edge=t*2-1;
      const width=.54+.602*Math.sin(Math.PI*(.076+.842*v));
      const angle=front+edge*width*(outer?1.157:1.089)+.15*v;
      const profile=.065+(outer?.426:.327)*Math.sin(Math.PI*v*.86)+open*curl*(outer?.382:.265)*v*v*v;
      const rad=height*(profile+.036*edge*edge);
      const lift=(v*heightScale-.117*v*v*edge*edge+.019*edge+.016*v*v*Math.sin(7.4*edge+a))*height;
      const [u,,w]=polar3(cx,cz,lift*lean*2.02,a,cy);
      return polar3(u,w,rad,angle,cy+lift+(outer?0:.004));
    });
  }
  if(open>.54) {
    p.beam('petal-stem',[cx,cy,cz],polar3(cx,cz,lean*.066,a,cy+height*.414),.0083,4);
    for(let j=0;j<5;j++)p.beam('ink',[cx,cy+.004,cz],polar3(cx,cz,.0095,a+j*tau/5,cy+.031),.0029,3);
  }
}
function babyBlue(p:Plot,x:number,y:number,z:number) {
  const a=p.random()*tau,h=.302+p.random()*.139;
  const [u,v,w]=polar3(x,z,.109,a,y+h);
  p.beam('petal-stem',[x,y+.051,z],[u,v,w],.0031,3);
  const light=p.random()<.46;
  const r=.014+.007*p.random(),lean=.44+p.random()*.49;
  const point=(d:number,t:number,b:number):Vec3=>{
    const [xx,,zz]=polar3(u,w,d*r,t,0);
    return [xx,v+r*(b+Math.cos(t-a)*d*lean),zz];
  };
  for(let j=0;j<5;j++){
    const t=a+tau*j/5;
    const left=point(.31,t-.657,.18),right=point(.31,t+.657,.18);
    p.tri('petal-ivory',[u,v,w],left,right);
    const tip=point(1,t,.367);
    for(const side of [-1,1]){
      const edge=side<0?left:right;
      const corner=point(.827,t+side*.496,.388);
      const k=light?'petal-skies':'petal-blue';
      p.tri(k,point(.305,t,.161),edge,tip);
      p.tri(k,edge,corner,tip);
    }
  }
}
export function bulbBeds(p:Plot) {
  palette(p,{stem:0x3c6929,sage:0x839d49,butter:0xffad18,lemon:0xffdf54,flame:0xf44f23,
    carmine:0xd92d25,ivory:0xfff9dd,skies:0x9fc9fe,blue:0x6aa5f8});
  // Islands of gold alternate with the orange drifts, rather than dying
  // into one uniform strip along the edge of the walk.
  const rows=[
    [-24.12,-6.93,1.61,.685,.61],[-20.77,-7.87,1.58,.941,.59],
    [-25.18,-10.09,2.16,.859,.52],[-18.7,-12.06,2.41,1.19,.518],
    [-25.94,-13.27,2.13,1.109,.667],[-15.78,-8.11,1.36,.892,.556],
    [-29.16,-9.5,1.33,.824,.608],[-21.532,-16.26,1.814,.763,.698],
  ];
  for(const [i,[cx,cz,rx,rz,H]] of rows.entries()){
    for(let j=0;j<38;j++){
      const r=Math.sqrt((j+.32)/38),t=j*2.39996+.29*p.random();
      const x=cx+rx*r*Math.cos(t),z=cz+rz*r*Math.sin(t)+.169*(x-cx);
      const bed=plantingAt(x,z);
      if(!bed||bed.species!==leaf.nemophila&&bed.species!==leaf.poppies)continue;
      tulip(p,x,z,(.836+.273*p.random())*H,(i%3!==1)!==(p.random()<.12));
    }
  }
  for(let j=0;j<520;j++){
    const x=mix(-26.994,-19.777,p.random()),z=mix(-9.178,-5.152,p.random());
    if(plantingAt(x,z)?.species===leaf.nemophila)babyBlue(p,x,parkGrade(x,z),z);
  }
}

export function silverGrass(p:Plot) {
  palette(p,{stem:0x677130,sage:0xa5a05c,wheat:0xdec388,silk:0xf1eed3});
  // Narrow, tapering plumes with opposite branches and a common bent stem.
  for(let j=0;j<292;j++) {
    const x=mix(81.1,86.63,p.random()),z=mix(14.53,21.34,p.random());
    const bed=plantingAt(x,z);
    if(!bed||bed.edge<.36||bed.species!==leaf.silver&&bed.species!==leaf.panicle)continue;
    const y=parkGrade(x,z),a=tau*p.random(),h=.875+.492*p.random();
    const lean=.13+.18*p.random(),angle=.4+Math.cos(a)*.766;
    const pt=(t:number)=>polar3(x,z,t*t*lean,angle,y+h*t);
    p.beam('petal-stem',pt(0),pt(.71),.0046,3);
    p.beam('petal-wheat',pt(.71),pt(1),.004,3);
    leafBlade(p,pt(.163),a,h*.526,.341,.013,p.random()<.5);
    for(let i=0;i<13;i++){
      const t=.716+i*.0197, s=.067*(1-.047*i), phi=a+i*2.4;
      const b=pt(t),[u,v,w]=pt(t+.045);
      const [ax,ay,az]=polar3(u,w,s,phi,v);
      const l=polar3(ax,az,.0057,phi+1.57,ay),r=polar3(ax,az,.0057,phi-1.57,ay);
      const tip=polar3(ax,az,.017,phi,ay+.033);
      p.quad(i%5?'petal-silk':'petal-wheat',b,l,tip,r);
    }
  }
}
