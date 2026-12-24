import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import { lettering, localFace, panel, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import type { QuayPalette } from './space-bund-quay';
import type { QuayLight } from './space-bund-quay-light';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

// Continue the Regent parapet along OSM way/71118583. In the projecting
// warehouse district the pavement widens to a plaza immediately below
// the +4.39 m historic reception terrace. Its stair openings stay clear.
export const eastBank:Plan=[
  [-1047.9,898.1],[-1041.2,897.8],[-1033.9,895.8],[-1027.8,892.8],[-1021.4,889.5],
  [-979.2,858.2],[-814.1,742.6],[-788.8,725.1],[-779.7,718.2],[-773.5,710.3],
];
const pair=[-1,1];
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
const angle=-.58355159436583;
const c=Math.cos(angle),s=Math.sin(angle);
const grade=.314;
type Mat=THREE.Material;

export function esplanade(g:CityGeometry,font:Font,m:QuayPalette,light:QuayLight,
  xy:(x:number,z:number)=>Point,bench:(f:Face,u:number,h:number,v:number)=>void) {
  const [x0,z0]=xy(-1026.15,823.5);
  const at=localFace(x0,z0,angle);
  const edge=eastBank.map(([x,z])=>{
    const dx=x+1026.15,dz=z-823.5;
    return [dx*c+dz*s,dz*c-dx*s] as Point;
  });
  const trim=(u:number,y:number,v:number,w:number,h:number,d:number,mat:Mat)=>
    panel(g,at,[w,h,d],[u,y,v],mat);
  const post=(p:Vec3,r:number,h:number,mat:Mat,r2=r,n=10)=>
    g.add(new THREE.CylinderGeometry(r2,r,h,n),mat,p);

  const aligned:Point[]=[];
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i],n=Math.ceil((b[0]-a[0])/5.1);
    for(let j=0;j<n;j++)aligned.push([a[0]+j*(b[0]-a[0])/n,a[1]+j*(b[1]-a[1])/n]);
  }
  aligned.push(edge.at(-1)!);
  const border=(y:number,d:number)=>aligned.map(([u,v])=>at(u,y,v+d));
  const wall=(y:number,v:number)=>aligned.map(([u])=>at(u,y,v));
  // East end of the preceding stone strip at the joint. Trim to its
  // actual angle so the two surfaces share an edge without z-fighting.
  const joint=localFace(...xy(...eastBank[0]),Math.atan2(1.5,9.6));
  const inner=wall(grade,34.933),outer=border(grade,.044);
  inner[0]=joint(0,grade,-6.783);
  outer[0]=joint(0,grade,.043);
  // Fan the corner into the shared edge. Keep subsequent inner points
  // ahead of it in the direction of travel.
  inner[1]=at(-52.69,grade,34.933);
  inner[2]=at(-50.7,grade,34.933);
  ribbon(g,inner,outer,m.paving);
  ribbon(g,inner.map(([x,,z])=>[x,-.759,z]),inner,m.stone);
  for (const [d,width] of [[-.862,.116],[-1.145,.219],[-3.088,.046],[-3.311,.178]])
    ribbon(g,border(grade+.011,d-width),border(grade+.011,d),m.basalt);
  for (const [v,w] of [[35.513,.241],[36.012,.061],[39.281,.128]])
    ribbon(g,wall(grade+.009,v),wall(grade+.009,v+w),m.blockwork);
  const end=outer.at(-1)!,back=inner.at(-1)!;
  ribbon(g,[back,end],[[back[0],-.746,back[2]],[end[0],-.746,end[2]]],m.stone);
  g.extrude({points:[[-59.25,26],[-42.1,26],[-41.79,35.093],[-50.931,35.112],
    [-52.62,35.114],[-54.33,45.8],[-64.98,35.57]].map(([u,v])=>{
      const [x,,z]=at(u,0,v);return [x,z];
    })},-.654,.956,m.blockwork);

  // The slim, level-topped lights and support sockets follow the
  // floodwall rather than a straight line through the curved corner.
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i],r=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.max(1,Math.round(r/19.3));
    if(r<11&&i%3)continue;
    for(const j of seq(count)) {
      const t=(j+.422)/count;
      const x=THREE.MathUtils.lerp(a[0],b[0],t),v=THREE.MathUtils.lerp(a[1],b[1],t)-.619;
      const f=(h:number)=>at(x,grade+h,v);
      post(f(.046),.143,.089,m.metal);
      post(f(1.54),.073,3.079,m.cap,.046);
      post(f(3.064),.073,.087,m.metal,.151);
      post(f(3.16),.147,.109,m.lamp,.237);
      post(f(3.23),.282,.039,m.metal,.242);
      post(f(3.267),.247,.032,m.cap,.04);
      light.lamp(f(3),6.44,.275);
    }
  }

  // Continuous warm line where the terrace meets the lower walk. Keep
  // openings for the stairs at both ends and setbacks for the benches.
  for(const [a,b] of [[-28.77,21.76],[22.86,77.83],[84.3,156.92],[162.12,231]]) {
    const u=(a+b)/2;
    trim(u,.515,35.127,b-a,.427,.251,m.basalt);
    trim(u,.757,35.131,b-a,.064,.268,m.blockwork);
    trim(u,.647,35.264,b-a-.204,.054,.044,m.led);
    const n=Math.ceil((b-a)/2.492);
    for(const j of seq(n)) {
      const x=a+(j+.5)*(b-a)/n;
      light.lamp(at(x,grade,35.338),2.896,.198);
      if(j%2)trim(x,.539,35.268,.054,.376,.046,m.metal);
    }
  }
  for(const x of [-18.83,12.283,44.19,74.732,115.197,155.128,182.33,221.81]) {
    bench(at,x,grade,37.147);
    const u=x+3.062;
    trim(u,.73,36.961,.736,.833,.546,m.metal);
    for(const j of seq(8))trim(u-.302+.087*j,.712,37.245,.059,.658,.043,m.twig);
    trim(u,1.15,36.96,.799,.073,.591,m.cap);
    for(const s of pair) {
      trim(u+s*.177,1.193,36.944,.291,.028,.319,m.dark);
      trim(u+s*.177,1.019,37.271,.163,.065,.021,s===1?m.grass:m.cap);
    }
    light.shade(at(u,grade,37),.901,.727,angle);
  }

  function guide(x:number,z:number) {
    const [px,,pz]=at(x,0,z);
    const f=localFace(px,pz,angle);
    const box=(y:number,w:number,h:number,d:number,mat:Mat)=>panel(g,f,[w,h,d],[0,y,0],mat);
    box(.406,1.65,.183,.412,m.basalt);
    box(1.448,1.415,2.117,.188,m.metal);
    box(2.543,1.469,.085,.248,m.bronze);
    box(2.426,1.36,.027,.231,m.lamp);
    lettering(g,f,font,labels.northBundWalk,[0,2.216,.103],1.177,.138,m.white,.019);
    for(const [i,name] of [labels.waibaidu,labels.receptionHall,labels.riverWalkEast].entries()) {
      const y=1.859-.323*i,d=i?1:-1,u=.564*d;
      lettering(g,f,font,name,[0,y,.107],.748,.124,m.white,.017);
      panel(g,f,[1.196,.018,.027],[0,y-.162,.095],m.cap);
      for (const t of pair)g.beam(f(u,y,.114),f(u-.057*d,y+t*.055,.114),.018,m.white);
      panel(g,f,[.145,.018,.022],[u-.066*d,y,.114],m.white);
    }
    for(const i of seq(16))panel(g,f,[.024,.239,.052],[(i-7.5)*.076,.788,.116],m.bronze);
    light.shade(f(0,0),1.241,.615,angle);
    light.lamp(f(0,0,.4),2.051,.186);
  }
  guide(-24.449,36.743);
  guide(130.08,36.413);

  // Two isolated lighted pontoons east of the creek entrance. Their
  // mooring line is visually separate from the submerged floodgate.
  const boom=localFace(...xy(-1110.72,951.846),1.823);
  for(const u of [-24.793,24.793]) {
    const landing:Face=(x,y,v=0)=>boom(x+u,y,v);
    const hull=(x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat)=>
      panel(g,landing,[w,h,d],[x,y,z],mat);
    hull(0,-.309,0,29.655,.611,4.087,m.metal);
    hull(0,.021,0,29.84,.121,4.143,m.cement);
    for(const s of pair) {
      hull(0,.093,1.972*s,29.615,.038,.184,m.bronze);
      hull(0,-.166,2.022*s,29.887,.177,.146,m.led);
      hull(0,-.341,2.042*s,29.974,.086,.168,m.orange);
      for(const k of seq(12)) {
        const x=(k-5.5)*2.465;
        hull(x,-.204,2.123*s,.184,.532,.119,m.dark);
        if(s>0)hull(x,.109,0,.036,.043,3.816,m.blockwork);
        if (k%2===0) continue;
        post(landing(x,.236,1.56*s),.136,.289,m.metal,.102);
        hull(x,.369,1.56*s,.39,.095,.179,m.metal);
      }
      for(const t of pair) {
        post(landing(14.03*t,.351,s*1.622),.169,2.248,m.metal);
        post(landing(14.03*t,1.552,s*1.622),.186,.145,m.led);
        post(landing(14.03*t,1.668,s*1.622),.206,.081,m.white,.085);
      }
    }
    // The seaward end carries a taller beacon and a guard cage.
    const t=u>0?1:-1;
    post(landing(12.46*t,1.261,0),.093,2.37,m.metal,.067);
    post(landing(12.46*t,2.455,0),.193,.135,m.bronze);
    post(landing(12.46*t,2.69,0),.127,.36,m.lamp,.123);
    post(landing(12.46*t,2.907,0),.186,.079,m.dark);
    for(const r of pair) {
      hull(10.7*t,.545,r*.662,3.786,.061,.056,m.rope);
      for(const x of [8.835,10.709,12.568])
        hull(x*t,.308,r*.662,.057,.467,.061,m.metal);
    }
  }
  for(const [a,b] of [[-66.76,-39.714],[-9.872,9.872],[39.714,69.21]]) {
    const at=(k:number)=>boom(a+(b-a)*k/8,-.176-.29*Math.sin(k*Math.PI/8),0);
    for(const k of seq(8)) g.beam(at(k),at(k+1),.054,m.dark);
  }
}
