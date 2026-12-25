import type { Plan, Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import type { Facade } from './space-xuhui-elements';
import { channel, panel } from './space-xuhui-dome-mall-common';
import { mix, plaza } from './space-xuhui-survey';

// Small wayfinding panels are adhesive vinyl. Thin extruded type on
// the 12 cm sign faces produces hairline caps at city coordinates. Keep
// each printed stroke flat, joining its edges at the angle bisector.
const print:Plan[]=[
  [[.08,.96],[.08,.05],[.644,.05]],
  [[.86,.96],[.86,.356],[.882,.229],[.943,.133],[1.038,.067],[1.172,.044],
    [1.302,.067],[1.401,.133],[1.462,.229],[1.483,.356],[1.483,.96]],
  [[1.786,.039],[1.786,.936],[2.142,.285],[2.498,.936],[2.498,.039]],
  [[2.819,.039],[2.819,.96]],
  [[3.141,.039],[3.141,.941],[3.778,.059],[3.778,.961]],
  [[4.036,.029],[4.391,.932],[4.747,.029]],
  [[4.219,.364],[4.564,.364]],
];
const stroke=(a:Point,b:Point):Point=>{
  const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y);
  return [-y/d,x/d];
};
export function luminaPrint(p:Plot,f:Facade,u:number,y:number,d:number,w:number,h:number){
  for(const path of print){
    const edge=path.map(([x,z],i)=>{
      const a=stroke(path[Math.max(i-1,0)],path[Math.max(i,1)]);
      const b=stroke(path[Math.min(i,path.length-2)],path[Math.min(i+1,path.length-1)]);
      const gain=.052/(1+a[0]*b[0]+a[1]*b[1]);
      const side=(s:number)=>f.at(u+(x+s*gain*(a[0]+b[0])-2.39)*w/4.78,
        y+(z+s*gain*(a[1]+b[1])-.5)*h,d);
      return [side(-1),side(1)];
    });
    for(let i=1;i<edge.length;i++)p.quad('light',edge[i-1][0],edge[i][0],edge[i][1],edge[i-1][1]);
  }
}

export function slidingDoors(p:Plot,f:Facade,u:number,y:number,d:number,r:number){
  const h=y+3.282;
  panel(p,f,'display',u-r,u+r,y,h,d-.391);
  panel(p,f,'rail',u-r,u+r,y,h,d+.05);
  for(const s of [-1,1]){
    const x=u+r*s*.782;
    channel(p,f,'steel',x,y+1.632,d+.124,.128,3.249,.106);
    channel(p,f,'silver',u+s*.038,y+1.613,d+.091,.06,3.241,.146);
    panel(p,f,'silver',u+s*r*.47-.227,u+s*r*.47+.227,y+1.26,y+1.344,d+.152);
    f.pole('silver',u+s*.157,d+.263,y+.597,y+2.357,.047,6);
    for(const a of [.746,2.192])
      f.box('steel',u+s*.158,y+a,d+.172,.038,.041,.231);
  }
  channel(p,f,'silver',u,h,d+.104,2*r,.271,.228);
  f.box('graphite',u,h-.041,d+.239,.258,.095,.102);
  f.box('steel',u,y+.019,d+.138,2*r,.049,.749);
}

function glassWall(p:Plot,f:Facade,r:number){
  // A 13.2 m suspended glass screen. Six translucent end panes, the
  // return glazing and its visible fittings all use the same rake.
  const base=plaza+5.391;
  const xyz=(u:number,t:number,d=0)=>f.at(u*(r-.23-t*.31),base+t*13.2,2.054+t*1.157+d);
  const rib=(u:number,t:number)=>f.at(u*(r-.52),base+t*13.2,.38);
  for(let i=-3;i<3;i++){
    const a=i/3,b=(i+1)/3;
    p.quad('rail',xyz(a,0),xyz(b,0),xyz(b,1),xyz(a,1));
    for(let j=0;j<2;j++){
      const u=mix(a,b,j*.5);
      p.quad('opal-wall',rib(u,0),rib(u+1/6,0),rib(u+1/6,1),rib(u,1));
      p.quad('panel',rib(u,0),xyz(u,0,-.243),xyz(u,1,-.243),rib(u,1));
      p.quad('silver',xyz(u+.004,0,-.243),rib(u+.004,0),rib(u+.004,1),xyz(u+.004,1,-.243));
      p.beam('light',rib(u+.009,0),rib(u+.009,.98),.084);
      f.box('light',(u+.08)*(r-.52),base+.143,1.126,.817,.141,.347);
    }
    if(i===-3)continue;
    p.beam('steel',xyz(a,0,.028),xyz(a,1,.028),.027);
    for(let j=1;j<6;j++){
      const t=j/6;
      p.beam('graphite',xyz(a,t,-.016),xyz(a,t,.067),.163,6);
      p.beam('silver',xyz(a,t,.063),xyz(a,t,.109),.131,8);
      if(i%2===0)p.beam('steel',xyz(a,t),rib(a,t),.028);
    }
  }
  for(let j=1;j<6;j++){
    const t=j/6;
    p.beam('steel',xyz(-1,t,.024),xyz(1,t,.024),.027);
  }
  for(const s of [-1,1]){
    p.quad('rail',rib(s,0),xyz(s,0),xyz(s,1),rib(s,1));
    // Fold the reveal into the sloping upper return. The roof slab below
    // the pitched cap would otherwise leave a slit open to the sky.
    const side=f.at(s*r,base+13.2,3.185);
    const lower=f.at(s*r,base,2.036);
    if(s>0)p.quad('panel',xyz(s,0),lower,side,xyz(s,1));
    else p.quad('panel',lower,xyz(s,0),xyz(s,1),side);
    p.beam('silver',xyz(s,0),xyz(s,1),.146);
    for(let i=1;i<6;i++)p.beam('steel',rib(s,i/6),xyz(s,i/6),.029);
  }
  f.box('panel',0,base-.183,.834,2*r-.32,.366,2.51);
  f.box('light',0,base-.259,2.11,2*r-.35,.114,.048);
  f.box('panel',0,base+13.302,1.319,2*r-.56,.262,3.969);
  f.box('silver',0,base+13.452,1.312,2*r-.382,.089,4.151);
  for(let j=-2;j<=2;j++){
    const u=(r-.522)*j/3;
    f.box('steel',u,base+13.503,1.361,.037,.016,3.883);
    f.box('steel',u,base-.375,1.144,.031,.022,1.788);
    f.box('light',u+.579,base-.393,1.754,.227,.062,.177);
  }
}

export function gateway(p:Plot,f:Facade,r:number,principal:boolean){
  const y=plaza;
  panel(p,f,'graphite',-r,r,y-.022,y+18.51,.109);
  panel(p,f,'pane',-r,r,y+.054,y+5.303,.146);
  const w=principal?2.117:1.722;
  for(const u of [-2*w,0,2*w])slidingDoors(p,f,u,y,.621,w);
  for(let j=-3;j<=3;j++)channel(p,f,'steel',w*j,y+4.227,.371,.068,1.677,.692);
  channel(p,f,'panel',0,y+3.402,.266,2*r,.184,1.037);
  for(const s of [-1,1]){
    const a=s*(r+.116);
    f.box('graphite',a,y+9.096,1.763,.559,18.391,3.887);
    f.box('panel',a,y+9.198,3.798,.682,18.479,.303);
    f.box('silver',a,y+.056,1.783,.787,.276,4.454);
    f.box('light',a,y+.211,3.883,.379,.033,.146);
    for(let j=1;j<7;j++){
      f.box('graphite',a,y+j*2.608,3.954,.687,.033,.021);
      f.box('light',a-s*.291,y+.236+j*2.474,2.641,.046,.128,.246);
    }
    channel(p,f,'silver',s*(r-.269),y+2.461,.423,.431,4.964,.695);
  }
  glassWall(p,f,r);
  if(principal){
    // Recessed entrance mat and two stainless guides at the kerb. Keep
    // the central approach to the automatic pair free of obstacles.
    f.box('graphite',0,y+.023,1.519,5.522,.049,1.094);
    for(let j=0;j<12;j++){
      const v=1.017+.089*j;
      const at=(u:number,d:number)=>f.at(u,y+.055,d);
      p.quad('steel',at(-2.727,v),at(-2.727,v+.03),at(2.727,v+.03),at(2.727,v));
    }
    for(const s of [-1,1]){
      const center=4.651*s;
      const rail=(u:number,h:number)=>f.at(center+u,y+h,2.809);
      p.beam('silver',rail(-.986,.942),rail(.986,.942),.06,8);
      for(const sign of [-1,1]){
        const x=center+sign*1.074;
        p.beam('silver',rail(sign*.986,.942),rail(sign*1.074,.852),.06,8);
        p.beam('silver',rail(sign*1.074,.862),rail(sign*1.074,.041),.06,8);
        f.box('steel',x,y+.047,2.809,.073,.081,.652);
        for(const d of [-1,1])f.box('graphite',x,y+.029,2.809+d*.303,.092,.059,.112);
      }
      p.beam('steel',rail(-1.066,.243),rail(1.066,.243),.037,6);
      for(let j=-3;j<=3;j++)
        p.beam('steel',rail(j*.267,.248),rail(j*.267,.931),.03,4);
      f.box('panel',center,y+.669,2.821,.374,.241,.031);
      f.box('graphite',center,y+.629,2.848,.277,.039,.022);
      const u=s*(r-.94);
      f.box('graphite',u,y+.973,3.674,.774,1.977,.249);
      f.box('steel',u,y+.046,3.679,.831,.136,.396);
      f.box('light',u,y+1.973,3.672,.745,.021,.228);
      luminaPrint(p,f,u,y+.491,3.819,.652,.13);
      for(let j=0;j<5;j++){
        const t=j*Math.PI*.4;
        f.beam('light',[u,y+1.328,3.833],[u+.265*Math.sin(t),y+1.328+.265*Math.cos(t),3.833],.074);
      }
    }
  }
}
