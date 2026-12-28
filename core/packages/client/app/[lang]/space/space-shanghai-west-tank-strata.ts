import type { Plot } from './space-xuhui-plot';
import type { Vec3 } from './space-state';
import { facade } from './space-xuhui-elements';
import { offset, tau } from './space-xuhui-kit';
import { threeFloor as y } from './space-shanghai-west-tank-plan';

// Interpret the earth, aggregate, steel and tall casts in the opening-period
// photograph as an original temporary installation. No artwork, lettering
// or photograph is sampled or attached to the architectural mesh.
function aggregate(p:Plot, k:string, x:number, base:number, z:number, rx:number, rz:number,
  h:number, yaw:number, n:number, taper:number, rock=false) {
  const seed=p.random()*13;
  const ratios=Array.from({length:n},()=>.91+p.random()*.157);
  const layers=rock?[[.01,.65],[.17,1],[.57,1.036],[.78,.914],[1,.67]]:
    [[0,1],[.19,.94],[.68,taper+.061],[.98,taper]];
  let previous:Vec3[]=[];
  for(let j=0;j<layers.length;j++) {
    const [rise,r]=layers[j];
    const layer=ratios.map((q,i):Vec3=>{
      const t=tau*(i+.078*Math.sin(seed+3.6*j+i))/n;
      const scale=r*q*(.955+p.random()*.088);
      const [u,v]=offset(x,z,yaw,rx*(scale*Math.sin(t)+.053*rise),
        rz*(scale*Math.cos(t)+.074*Math.cos(seed+rise)));
      const roughness=j===0?0:rock?.148:.056;
      return [u,base+h*(rise+roughness*(p.random()-.5)),v];
    });
    for(let i=0;i<n;i++){
      const l=(i+1)%n;
      if(j===0)p.tri(k,[x,base,z],layer[l],layer[i]);
      else {
        const alt=(i+3*j)%11===0 && !rock?'earth':k;
        p.tri(alt,previous[i],previous[l],layer[i]);
        p.tri(k,previous[l],layer[l],layer[i]);
      }
      if(j===layers.length-1)p.tri(k,[x,base+h,z],layer[i],layer[l]);
    }
    previous=layer;
  }
}

function casting(p:Plot,x:number,z:number,w:number,d:number,height:number,angle:number,k:string,tones:string[]) {
  const n=9;
  const corners=[[-1,-1],[-1,.63],[-.936,.981],[-.56,1],[.47,1],[.96,.9],[1,-.67],[.85,-1],[-.58,-1]];
  let ring:Vec3[]=[];
  const bottom=y+.261;
  for(let j=0;j<=n;j++){
    const pts=corners.map(([u,v],i):Vec3=>{
      const depth=.94+.07*p.random()-(i===4&&j===5?.392:0);
      const [a,b]=offset(x,z,angle,u*depth*w/2,v*depth*d/2);
      const jitter=j===0||j===n?0:.029*(p.random()-.5);
      return [a,bottom+height*(j/n+jitter),b];
    });
    for(let i=0;i<pts.length;i++) {
      const l=(i+1)%pts.length;
      if(j>0) {
        const color=p.random()<.22?tones[(i+j)%tones.length]:k;
        p.tri(color,ring[i],ring[l],pts[l]);
        p.tri(color,ring[i],pts[l],pts[i]);
      }else p.tri(k,[x,bottom,z],pts[l],pts[i]);
      if(j===n)p.tri(k,[x,bottom+height,z],pts[i],pts[l]);
    }
    ring=pts;
    if(j>0&&j<n&&j%3!==2)for(let i=0;i<ring.length;i++)
      p.beam(tones[(j+i)%tones.length],ring[i],ring[(i+1)%ring.length],.025,4,.028);
  }
}

function card(p:Plot,x:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('carbon',0,y+.021,0,.386,.042,.303);
  f.box('nickel',0,y+.371,0,.037,.704,.034);
  f.box('carbon',0,y+.784,0,.411,.23,.024);
  f.box('paper',0,y+.784,.015,.382,.2,.006);
  for(let j=0;j<5;j++){
    const width=[.171,.133,.297,.276,.246][j];
    f.box('ink',-.149+width/2,y+.846-.029*j,.02,width,j===0?.018:.008,.003);
  }
}

export function earthStudy(p:Plot) {
  const a=-.188,x=-1.15,z=-.743;
  const f=facade(p,x,z,a);
  f.box('joint',0,y+.051,0,5.34,.102,3.43);
  f.box('tuff',0,y+.166,0,5.59,.174,3.639);
  f.box('earth',0,y+.277,0,5.53,.048,3.58);
  // Five strata with slightly offset edges rather than a stack of boxes.
  const plinth=(u:number,v:number)=>offset(x,z,a,u,v);
  for(const [u,v,w,d,h,color,tones] of [
    [-1.652,-.45,1.365,.87,7.76,'slag',['earth','track','carbon']],
    [.817,-.26,1.29,1.1,4.801,'chalk stone',['earth','tuff','paper']],
    [1.732,-.696,.28,1.79,5.307,'tuff',['slag','nickel','track']],
    [-.336,.731,.685,.527,1.311,'clay',['earth','tuff']],
    [-1.05,.875,.344,.43,.879,'slag',['carbon','earth']],
  ] as const){
    const [X,Z]=plinth(u,v);
    casting(p,X,Z,w,d,h,a,color,[...tones]);
  }
  for(let i=0;i<96;i++){
    const u=p.random()*5.12-2.56, v=p.random()*3.15-1.575;
    if(Math.abs(u)>1 && v<.71 && v> -1.3)continue;
    const [X,Z]=plinth(u,v), size=.061+p.random()*.176;
    aggregate(p,['clay','earth','tuff','clay'][i%4],X,y+.278,Z,size,size*.79,size*.68,p.random(),7,.68,true);
  }
  // A weathered monolith on a compacted earth pedestal and a scattering of
  // aggregate at its base. A clear path remains around all four studies.
  aggregate(p,'earth',-3.713,y-.015,3.333,1.348,1.081,1.53,.184,47,.686);
  aggregate(p,'tuff',-3.618,y+1.406,3.32,1.369,.866,.844,.314,23,.732,true);
  for(let i=0;i<26;i++) {
    const t=i*tau/26;
    aggregate(p,i%5===0?'clay':'earth',-3.713+1.329*Math.sin(t),y-.007,3.333+1.068*Math.cos(t),
      .09+p.random()*.098,.107,.037+p.random()*.05,t,7,.52);
  }
  const row=facade(p,4.51,-2.298,1.009);
  row.box('slag',0,y+.061,0,5.42,.122,.924);
  for(let i=0;i<14;i++) {
    const [X,,Z]=row.at((i-6.5)*.379,y,0);
    aggregate(p,['chalk stone','earth','clay'][i%3],X,y+.084,Z,.224,.458,.23+.081*p.random(),
      1.009,10,.771,true);
  }
  const bed=facade(p,.869,-6.71,-.43);
  bed.box('track',0,y+.126,0,2.946,.252,2.16);
  for(let i=0;i<6;i++){
    const t=i*tau/6;
    aggregate(p,i%2?'slag':'track',.869+.569*Math.cos(t),y+.249,-6.71+.348*Math.sin(t),
      .628,.477,.85+.57*p.random(),t,12,.72,true);
  }
  card(p,1.873,1.522,.164);
  card(p,-5.425,3.845,-.67);
}
