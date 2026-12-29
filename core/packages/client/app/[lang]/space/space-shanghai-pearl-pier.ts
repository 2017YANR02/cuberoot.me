import * as THREE from 'three';
import type { Vec3 } from './space-state';
import {
  corners,front,length,localFace,panel,planPoint,ribbon,wall,type Plan,type Point,
} from './space-shanghai-block';
import { lift,member,railing,spanDeck } from './space-shanghai-walkway';
import { path } from './space-shanghai-plaza';
import { slattedSeat } from './space-shanghai-furnishing';
import { shipDoor,shanghaiStar } from './space-shanghai-star';
import { lounge,pavilion,rectangle } from './space-shanghai-pier-lounge';
import type { CivicWorks } from './space-shanghai-civic';
import plan from './space-shanghai-pearl-pier-plan.json';

const uv=(u:number,v:number)=>planPoint(pavilion,u,v);
const deck=1.8,shore=2.31,terrace=4.11;
export const PIER_LIGHT='pudong-pontoon-guides-v1';

export function lightGuide(m:THREE.Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=PIER_LIGHT;
  m.customProgramCacheKey=()=>PIER_LIGHT;
  m.transparent=true;
  m.depthWrite=false;
  m.opacity=.223;
  m.side=THREE.DoubleSide;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    // On a subpixel rail the centre of an MSAA pixel can be far outside
    // its covered triangle. Extrapolated UVs raised to the fourth power
    // used to feed a single 16000+ HDR sample into the bloom pyramid.
    const vars='centroid varying vec2 guideUV;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      guideUV=vec2(dot(position.xz,vec2(.7388,-.674)),uv.y);`);
    shader.fragmentShader=vars+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float v=clamp(guideUV.y,0.,1.);
      float pixel=fwidth(guideUV.y);
      // The mean of (2v-1)^4 over [0,1] is 1/5. Preserve the energy of
      // the luminous edges even when both fall in the same pixel.
      float edge=mix(pow(abs(v-.5)*2.,4.),.2,smoothstep(.26,1.,pixel));
      float s=guideUV.x*.177;
      float wave=2.731*s+.83*sin(4.1*s)-v*5.21;
      float water=mix(pow(.5+.5*cos(wave),3.),.3125,smoothstep(1.5,5.4,fwidth(wave)));
      vec3 panel=mix(vec3(.072,.104,.538),vec3(.044,.641,.775),.5+.5*sin(s));
      vec3 pulse=panel*(.261+.511*water+edge*.949);
      outgoingLight=outgoingLight*(1.-.82*cityNight)+pulse*cityNight;
      diffuseColor.a=.171+cityNight*(.313+.269*edge);
      #include <opaque_fragment>`);
  };
  return m;
}

function pontoon({g,surface,finish}:CivicWorks) {
  const deckWood=surface('dark-thermowood-ash');
  const hull=surface('dark-navy-metal'), white=surface('white-steel');
  const metal=surface('satin-stainless'), bumper=surface('black-rubber');
  const wash=finish('lit membrane',0xe2e6ec,.147,.574,.526);
  const edge=finish('ice blue soffit',0x7eabff,.171,.31,2.127);
  const plate=lightGuide(finish('acrylic rail lights',0x819fb2,.331,.216,.001));
  const board=plan.pier as Plan;
  g.extrude({points:corners(board)},-.18,1.899,hull);
  g.extrude({points:corners(board)},deck-.133,.133,deckWood);
  for(let j=0;j<board.length;j++) {
    const a=board[j],b=board[(j+1)%board.length];
    const w=length(a,b),f=front(b,a);
    for(const [y,h,d,m]of [[.39,.231,.215,bumper],[1.062,.208,.237,white],[1.592,.129,.317,metal]] as const){
      panel(g,f,[w,h,d],[0,y,0],m);
    }
    const steps=Math.max(1,Math.round(w/5.912));
    for(let k=0;k<steps;k++) {
      const u=((k+.5)/steps-.5)*w;
      panel(g,f,[.371,1.241,.289],[u,.818,0],bumper);
      if(j===4&&Math.abs(u+shipDoor+20.54)<1.672)continue;
      for(const sign of [-1,1])g.beam(f(u+sign*.271,deck,-.343),f(u+sign*.271,deck+.269,-.343),.133,hull,.133,true);
      panel(g,f,[.949,.116,.206],[u,deck+.272,-.343],bumper);
    }
  }
  const posts=new Set<string>();
  const rails=(line:Vec3[],h:number)=>{
    railing(g,metal,line,h,1.813,undefined,posts);
    ribbon(g,line.map(p=>lift(p,.143)),line.map(p=>lift(p,h-.093)),plate);
  };
  for(const [i,[a,b]]of (plan.railLines as Plan[]).entries()){
    const p:Vec3=[a[0],deck,a[1]],q:Vec3=[b[0],deck,b[1]];
    if(i===4){
      const edge=(s:number)=>pavilion(s,deck,-43.556+.00159*s);
      rails([p,edge(shipDoor+1.077)],1.1);
      rails([edge(shipDoor-1.077),q],1.1);
    }else rails([p,q],1.1);
  }
  for(const [l,r]of plan.gangways as Vec3[][][]){
    spanDeck(g,white,l,r,.45);
    for(const side of [l,r]) {
      const a=side[0],b=side[1];
      rails(side,1.122);
      member(g,metal,lift(a,-.337),lift(b,-.337),.279,.285);
      member(g,edge,lift(a,-.166),lift(b,-.166),.187,.061);
      for(let k=0;k<7;k++) {
        const pt=new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),k/6).toArray();
        member(g,hull,lift(pt,-.45),lift(pt,.109),.238,.194);
      }
    }
    const a=l[0],b=r[0];
    g.beam(lift(a,-.031),lift(b,-.031),.294,hull,.294,true);
  }
  // Both sides of the six-bay fabric roof share the same tension ridge.
  for(const [i,[a,b]]of (plan.span as Vec3[][][]).entries()){
    spanDeck(g,wash,a,b,.039);
    const eave=i===0?a:b;
    for(let j=1;j<eave.length;j++){
      member(g,edge,lift(eave[j-1],-.015),lift(eave[j],-.015),.076,.099);
    }
  }
  for(const line of plan.struts as Vec3[][]) {
    g.beam(line[0],line[1],.234,white,.234,true);
    g.add(new THREE.CylinderGeometry(.176,.243,.272,12),metal,lift(line[0],.128));
    g.add(new THREE.CylinderGeometry(.106,.168,.143,12),edge,lift(line[1],-.298));
  }
  for(const [a,b,c]of plan.cantilevers as Vec3[][]){
    member(g,white,lift(a,-.128),lift(b,-.128),.187,.22);
    member(g,white,lift(b,-.128),lift(c,-.128),.187,.22);
  }
  for(const [a,b]of plan.braces as Vec3[][])g.beam(a,b,.146,white,.146,true);
  for(let i=0;i<6;i++){
    const p=(plan.span[0][1] as Vec3[])[8*i+4];
    const seat=localFace(p[0]-.623,p[2]-.69,-.73965+Math.PI);
    panel(g,seat,[4.712,.106,.546],[0,deck+.458,0],deckWood);
    for(const u of [-1.989,0,1.989])panel(g,seat,[.126,.452,.391],[u,deck+.229,0],metal);
  }
}

// Two small structures, each a clear stair and an opaque ventilation bay.
// The cut in the terrace continues down to the former Seagull basement.
function serviceStair(site:CivicWorks,u:number,hand:number) {
  const {g,surface}=site;
  const v=11.378;
  const f=localFace(...uv(u,v),Math.atan2(-.686,.7276));
  const clear=surface('glass-clear'),frame=surface('white-steel'),hardware=surface('brushed-metal');
  const slab=surface('pale-pavers');
  panel(g,f,[3.352,.291,2.315],[0,terrace+.053,2.813],frame);
  panel(g,f,[3.361,.144,7.777],[0,terrace+2.714,0],clear);
  panel(g,f,[3.331,2.983,2.288],[0,terrace+1.401,-2.792],frame);
  const open=rectangle(u-1.611,u+1.611,v-1.702,v+3.809);
  wall(g,open,terrace+.039,terrace+2.773,clear);
  for(let i=0;i<=5;i++){
    const d=-1.635+i*1.074;
    panel(g,f,[3.171,.139,.034],[0,terrace+2.618,d],clear);
    for(const s of [-1,1]){
      panel(g,f,[.179,2.688,.034],[s*1.508,terrace+1.423,d],clear);
      panel(g,f,[.026,2.774,.022],[s*1.612,terrace+1.423,d],hardware);
    }
  }
  const cladding=surface('grey-louvres');
  panel(g,f,[1.738,3.107,2.741],[hand*1.452,terrace+1.485,2.877],frame);
  const grille=front(planPoint(f,hand*2.338,2.877-hand),planPoint(f,hand*2.338,2.877+hand));
  panel(g,grille,[2.61,2.61,.066],[0,terrace+1.618,0],cladding);
  for(let i=0;i<36;i++)panel(g,grille,[2.689,.034,.109],[0,terrace+.349+i*.073,.046],frame);
  for(const sign of [-1,1]) {
    panel(g,f,[.157,1.977,6.132],[sign*1.512,terrace-.861,-.317],frame);
    g.beam(f(sign*1.239,terrace-.844,-2.611),f(sign*1.239,terrace+1.138,1.642),.059,hardware,.059,true);
    for(let i=0;i<=4;i++)panel(g,f,[.048,1.072,.048],[sign*1.239,terrace-1.351+i*.4955,-2.611+i*1.063],hardware);
  }
  for(let i=0;i<12;i++)panel(g,f,[2.671,.183,.367],[0,terrace-1.672+.166*i,-2.426+.355*i],slab);
  panel(g,f,[3.197,.055,.117],[0,terrace+2.55,1.739],surface('warm-linear'));
  path(g,[uv(u,v+3.792),uv(u,19.281),uv(u,22.135)],2.531,terrace+.027,slab);
}

function mound(site:CivicWorks) {
  const {g,surface,outline}=site;
  const stone=surface('pale-quay-stone'),green=surface('park-grass');
  const soil=surface('low-shrub'),steel=surface('satin-stainless');
  const under=outline(165168438);
  const top:Plan=[[-84.733,.22],[-78.637,-3.29],[-70.381,-4.927],[-61.52,-5.109],
    [-16.281,-5.188],[-8.411,-4.827],[-5.261,-3.609],[-2.416,-1.744],
    [-.077,1.716],[-.072,16.822],[-5.35,16.822],[-7.77,22.74],[-84.458,21.462]].map(([u,v])=>uv(u,v));
  const wells=[-21.713,-7.103];
  const holes=wells.map(u=>rectangle(u-1.436,u+1.436,8.537,13.175));
  g.extrude({points:under},-.211,shore+.201,stone);
  g.extrude({points:top,holes},shore-.036,terrace-shore-.037,stone);
  g.extrude({points:top,holes},terrace-.073,.073,green);
  const rail:Vec3[]=top.slice(0,10).map(([x,z])=>[x,terrace,z]);
  rail.push(pavilion(-.072,2.882,24.747));
  railing(g,steel,rail,1.064,1.67);
  for(let j=1;j<rail.length;j++){
    member(g,surface('dark-oak'),lift(rail[j-1],1.093),lift(rail[j],1.093),.123,.089);
  }
  const hedge=top.slice(1,8);
  const hedgeIn=hedge.map(([x,z])=>[x+.739,z+.785] as Point);
  g.extrude({points:hedge.concat(hedgeIn.reverse())},terrace,.438,soil);
  for(const [i,u] of wells.entries())serviceStair(site,u,i===0?-1:1);
  path(g,[uv(-21.67,23.817),uv(-21.644,21.42),uv(-16.811,20.01),uv(-7.125,20.123)],2.486,terrace+.043,stone);
  path(g,[uv(-63.197,22.255),uv(-62.977,17.372),uv(-61.878,6.638),uv(-61.847,-3.873)],2.341,terrace+.025,stone);
  for(const u of [-77.131,-53.948,-38.595,-32.573]){
    slattedSeat(site,localFace(...uv(u,-2.991),Math.atan2(-.686,.7276)+Math.PI),2.881,terrace,.564);
  }
  for(const u of [-81,-71,-61,-52,-43,-34,-15,-3]){
    panel(g,pavilion,[.428,.097,.482],[u,terrace+.051,13.131],surface('grey-service-panel'));
  }
}

// The continuous white path from the running track is outside the old
// basement. Its paving radiates out from the tree, across the eave line.
function forecourt({g,finish,surface}:CivicWorks) {
  const grass=surface('park-grass');
  const steel=surface('satin-stainless'),black=surface('charcoal'),light=surface('warm-white');
  const granite=surface('grey-granite');
  const plaster=finish('bridge white',0xe1e1dc,.077,.482,.337);
  const track=(u:number)=>24.712+u*.0244;
  const entrance=(v:number)=>shore+.012+(v-12)*.043;
  const slope=(a:number,b:number,v:number,y:number,h=y):Vec3[]=>[pavilion(a,y,v),pavilion(b,h,v)];
  const lip=[-.075,6.286].map(u=>pavilion(u,2.864,track(u)));
  spanDeck(g,plaster,slope(-.075,6.286,12,shore),lip,shore+.184);
  spanDeck(g,plaster,slope(.009,4.943,-3.8,shore+.002),slope(.009,4.943,3,shore),shore+.129);
  spanDeck(g,plaster,slope(4.943,9.039,1.198,shore+.003),slope(4.943,9.039,3,shore),2.516);
  spanDeck(g,plaster,slope(6.286,9.045,12,shore),slope(6.286,9.045,13.463,shore+.065),2.515);
  // Perimeter beds climb the concrete edge around the recessed room. The
  // planting falls back to the track without a vertical retaining step.
  const bed=(u:number,v:number)=>{
    const lift=THREE.MathUtils.clamp((v-12.241)/(track(u)-12.241),0,1);
    const edge=THREE.MathUtils.clamp((u-6.286)/3.29,0,1);
    return entrance(v)+.017+edge*(1-lift)*(.545+.19*Math.sin(lift*4.05));
  };
  const nodes=[6.286,7.773,9.052,12,15,18.331,21,24,26.7,30];
  const edges=nodes.map(u=>pavilion(u,2.835+(u>22?(u-22)*.026:0),track(u)+.196));
  const contours=[0,.19,.43,.71].map(t=>nodes.map(u=>{
    const start=u<8.99?13.414:12.214,v=start+(track(u)-start)*t;
    return pavilion(u,bed(u,v),v);
  }));
  contours.push(edges);
  for(let i=1;i<contours.length;i++)spanDeck(g,grass,contours[i-1],contours[i],3.29);
  spanDeck(g,grass,slope(18.249,24.987,-1.104,2.796,.219),slope(18.249,24.987,12.238,2.875,2.919),3.116);
  spanDeck(g,grass,slope(9,18.246,-2.97,2.314,2.285),slope(9,18.246,2.711,2.635,2.674),2.892);
  spanDeck(g,grass,slope(4.934,9,-3.471,2.214,2.369),slope(4.934,9,1.203,2.354,2.314),2.594);
  // Stone cheeks join the service terrace to the lower arrivals forecourt.
  spanDeck(g,granite,slope(-5.528,-.075,16.82,terrace-.021),slope(-5.528,-.075,24.762,terrace-.061,2.88),4.38);
  for(let j=0;j<4;j++){
    const a=-1.901-j*1.121,b=a-1.122;
    const bank=(v:number)=>slope(b,a,v,3.977+(v-17)*(.18*j-.68)*.146,3.907+(v-17)*(.16*j-.73)*.146);
    spanDeck(g,grass,bank(17),bank(24.691),4.134);
  }
  // A narrow mixed hedge leaves the full width of the glass entrance clear.
  let seed=27623;
  const rnd=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;};
  const hedge=(u:number,h:number,v:number,k:number)=>{
    for(let j=0;j<2;j++){
      const r=(.202+.085*rnd())*k;
      const p=pavilion(u+.19*(rnd()-.5),h+.14*k,v+(j-.5)*.314);
      g.add(new THREE.IcosahedronGeometry(r,0).scale(1.217,.75+rnd()*.39,1.21),
        surface(j?'boxwood':'low-shrub'),p);
      if (rnd()<.44) {
        for(let q=0;q<3;q++){
          const x=p[0]+.156*(rnd()-.5),z=p[2]+.188*(rnd()-.5);
          g.add(new THREE.IcosahedronGeometry(.026+rnd()*.021,0),plaster,[x,p[1]+r*.867,z]);
        }
      }
    }
  };
  for(let j=0;j<69;j++){
    const u=6.547+j*.248, v=14.124-.067*(u-9);
    hedge(u,bed(u,v),v,1.065);
  }
  for(let j=0;j<38;j++){
    const v=1.236+j*.387;
    hedge(.356,entrance(Math.max(v,12)),v,1.346);
  }
  for(let j=0;j<22;j++)hedge(9.26+j*.393,2.434,1.119,.858);
  for(const [u,v]of [[8.151,23.214],[12.632,16.613],[17.513,19.817]]){
    const h=bed(u,v);
    g.beam(pavilion(u,h-.24,v),pavilion(u,h+2.803,v),.071,black,.071,true);
    g.beam(pavilion(u,h,v),pavilion(u,h+.439,v),.098,black,.098,true);
    panel(g,pavilion,[.882,.031,.077],[u,h+2.734,v],black);
    for(const hand of [-1,1]){
      panel(g,pavilion,[.352,.127,.134],[u+hand*.249,h+2.837,v],black);
      panel(g,pavilion,[.288,.049,.073],[u+hand*.249,h+2.779,v-.049],light);
    }
  }
  const h=bed(6.656,23.446);
  for(const u of [6.612,6.936]){
    g.add(new THREE.CylinderGeometry(.161,.133,.703,12),black,pavilion(u,h+.366,23.446));
    g.add(new THREE.CylinderGeometry(.162,.17,.044,12),steel,pavilion(u,h+.731,23.446));
  }
  panel(g,pavilion,[.758,.053,.302],[6.766,h+.878,23.448],black);
  for(const u of [6.418,6.766,7.108])panel(g,pavilion,[.028,.928,.051],[u,h+.41,23.441],steel);
  const signH=bed(8.667,22.811)+.565;
  panel(g,pavilion,[.491,.683,.022],[8.667,signH,22.879],plaster);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const u=8.531+.136*i, y=signH+.208-j*.126;
    const disc=new THREE.TorusGeometry(.039,.005,4,9);
    disc.rotateY(-Math.atan2(-.686,.7276));
    g.add(disc,black,pavilion(u,y,22.896));
    member(g,black,pavilion(u-.024,y+.025,22.896),pavilion(u+.024,y-.025,22.896),.007);
  }
  panel(g,pavilion,[.391,.028,.009],[8.667,signH-.267,22.897],steel);
  panel(g,pavilion,[.576,.794,.121],[8.667,bed(8.667,22.811)+.565,22.811],granite);
  for(const u of [8.426,8.895])panel(g,pavilion,[.031,.466,.051],[u,bed(u,22.811)+.079,22.811],black);
  // Flush crossing and a short row of cycle stands on the land side.
  spanDeck(g,black,slope(-.211,6.298,24.707,2.887),slope(-.211,6.298,30.173,2.887),.036);
  for(let j=0;j<7;j++){
    const u=8.21+j*.838,v=30.516+.024*(u-8);
    for(const d of [-.28,.28])g.beam(pavilion(u,2.667,v+d),pavilion(u,3.497,v+d),.061,steel,.061,true);
    const arch=new THREE.TorusGeometry(.28,.031,5,10,Math.PI);
    arch.rotateY(Math.PI/2-Math.atan2(-.686,.7276));
    g.add(arch,steel,pavilion(u,3.497,v));
  }
}

export function cruiseTerminal(site:CivicWorks) {
  mound(site);
  forecourt(site);
  lounge(site);
  pontoon(site);
  shanghaiStar(site);
}
