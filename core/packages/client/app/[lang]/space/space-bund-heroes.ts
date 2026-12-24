import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, lettering, localFace, onFace, panel, planPoint, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial, tree } from './space-shanghai-planting';
import { heroesFinish, memorialAxis as axis, memorialLights, memorialOpening as opening } from './space-bund-heroes-finish';
import { gallery } from './space-bund-heroes-relief';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

// The old extrusion used a 24 m fallback on the three footprints. Register
// the documented 56 m island to the waterline instead; retain the axis of the
// south pylon and its opposite approach. Measurements: bund-heroes.md.
const origin: Point = [-1157.9, 1016.1];
const rad = Math.PI / 180, tau = Math.PI * 2;
const gate = localFace(0, 0, axis - Math.PI / 2);
const deck = 4.68, court = .38, dais = 1.44;
const polar = (r:number, y:number, a:number): Vec3 => [r * Math.cos(a), y, r * Math.sin(a)];
type Mat = THREE.Material;

export function heroes(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group } = block('Huangpu Memorial', origin, lots, material);
  const pale = heroesFinish(finish('pylon granite',0xd0c8bc,.06,.75,.022),'pylon');
  const inside = heroesFinish(finish('inward folds',0x948879,.041,.84,.021),'rib');
  const face = heroesFinish(finish('screen stone',0xbcb8b0,.053,.78,.098),'slab');
  const cool = heroesFinish(finish('coping granite',0xc3bfb2,.05,.72,.093),'wall');
  const grey = heroesFinish(finish('substructure',0x6b6863,.034,.84,.028),'wall');
  const ash = heroesFinish(finish('radial paving',0xa8a59d,.036,.76,.034),'circle');
  const flags = heroesFinish(finish('square paving',0xbdbbb5,.045,.68,.038),'plaza');
  const stone = heroesFinish(finish('relief ground',0xb6a495,.023,.84,.062),'sculpture');
  const leaf = heroesFinish(finish('boxwood',0x54692c,.024,.96,.056),'leaf');
  const fluted = finish('fluted recesses',0x3c3731,.07,.91,.036);
  const steel = finish('steel',0x525450,.47,.45,.047);
  const brass = heroesFinish(finish('inscription',0xf2ce7e,.562,.36,.872),'gilt');
  const bronze = finish('dedication',0x583829,.373,.551,.069);
  const gold = finish('floor lights',0xffbf55,.01,.32,2.47);
  const ruby = finish('projectors',0xff1418,.05,.23,2.09);
  const ice = finish('river lighting',0x80ceff,.15,.4,1.72);
  const cord = finish('expansion joints',0x574c42,.05,.87,.048);
  const bark = finish('bark',0x4b4029,.01,.97,.018);
  const canopy = plantMaterial(finish('trees',0x51703d,.01,.91,.001));
  const petals = [0xde3a37,0xec726e,0xf8adb5,0xad1f2e,0xff9a4c].map((color,i)=>{
    const m=heroesFinish(finish('flowers '+(i+1),color,.015,.83,.136),'bloom');
    m.side=THREE.DoubleSide;
    return {m,positions:[] as number[],uv:[] as number[]};
  });
  const box = (f:Face,u:number,y:number,v:number,w:number,h:number,d:number,m:Mat) => panel(g,f,[w,h,d],[u,y,v],m);

  // A sweep is an actual section of the island. In section order the outer
  // edge runs upwards, the cap inwards and the inner edge down to the court.
  function sweep(profile: Plan, m:Mat, start=axis, end=axis+tau, count=Math.ceil((end-start)*220/tau-.0001)) {
    const arc=(r:number,y:number)=>Array.from({length:count+1},(_,i)=>polar(r,y,start+(end-start)*i/count));
    const curves=profile.map(p=>arc(...p));
    for(let i=0;i<curves.length;i++) ribbon(g,curves[i],curves[(i+1)%curves.length],m);
    if (end-start<tau-.0001) {
      for(const [angle,side] of [[start,1],[end,-1]]) {
        const shape=new THREE.Shape(profile.map(([r,y])=>new THREE.Vector2(-side*r,y)));
        onFace(g,localFace(0,0,side>0?angle+Math.PI:angle),new THREE.ShapeGeometry(shape),m);
      }
    }
  }
  function ring(inner:number, outer:number, bottom:number, top:number, m:Mat, start=axis, end=axis+tau) {
    sweep([[outer,bottom],[outer,top],[inner,top],[inner,bottom]],m,start,end);
  }
  const disc=(r:number,bottom:number,top:number,m:Mat) =>
    g.add(new THREE.CylinderGeometry(r,r,top-bottom,156),m,[0,(top+bottom)/2,0]);
  const socket=(p:Vec3,r:number,h:number,m:Mat) => g.add(new THREE.CylinderGeometry(r,r,h,10),m,p);

  // Three free-standing, tapered spearheads. The inner nibs are suspended
  // above the court. The narrowing gaps remain open all the way to the tips.
  for (let k=0;k<3;k++) {
    const a=axis+(2*k+1)*Math.PI/3;
    const blade=localFace(0,0,a-Math.PI/2);
    const half=(h:number)=>1.78-.0151*h, front=(h:number)=>9.21-.0985*h, back=(h:number)=>4.523-.0564*h;
    const section=(h:number): Vec3[]=>{
      const w=half(h), f=front(h), v=back(h), groove=.165-.00131*h;
      const profile:Plan=[
        [-w+.12,v],[w-.12,v],[w,v+.12],[w,f-.063],[w-.063,f],
        [groove,f],[groove,f-.206],[-groove,f-.206],[-groove,f],[-w+.063,f],[-w,f-.063],[-w,v+.12],
      ];
      return profile.map(([u,r])=>blade(u,dais+h-(h===60?.415*(f-r):0),r));
    };
    const bottom=section(0), top=section(60);
    for(let j=0;j<top.length;j++){
      const n=(j+1)%top.length;
      ribbon(g,[bottom[j],bottom[n]],[top[j],top[n]],j===6?fluted:j===0||j===5||j===7?inside:pale);
    }
    // Cap the inclined profile, including the open slot on each outside face.
    const plan=top.map(([x,,z])=>new THREE.Vector2(x,-z));
    const cap=new THREE.BufferGeometry();
    const points=THREE.ShapeUtils.triangulateShape(plan,[]).flatMap(tri=>tri.map(i=>top[i]));
    cap.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
    cap.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap(([x,,z])=>[x,z]),2));
    cap.computeVertexNormals();
    g.add(cap,pale);
    // A flush infill leaves the upper saw-cut exposed.
    const cover=(h:number,u:number)=>blade(u*(.165-.00131*h),dais+h,front(h)-.011);
    ribbon(g,[cover(0,1),cover(0,-1)],[cover(41.2,1),cover(41.2,-1)],pale);
    const recess=(u:number)=>blade(u*(.165-.00131*41.2),dais+41.2,front(41.2)-.206);
    ribbon(g,[cover(41.2,1),cover(41.2,-1)],[recess(1),recess(-1)],fluted);
    const rib=(h:number,s:number,r:number)=>blade(s*(.95-.009*h),dais+h,back(h)+r);
    const low=12.36, high=52.36;
    const corners:Plan=[[-1,-1.01],[1,-1.01],[1,.08],[-1,.08],[-1,-1.01]];
    ribbon(g,corners.map(([s,r])=>rib(low,s,r)),corners.map(([s,r])=>rib(high,s,r)),inside);
    for (const h of [low,high]){
      const edge=h===low?1:-1;
      ribbon(g,[rib(h,-edge,-1.01),rib(h,edge,-1.01)],[rib(h,-edge,.08),rib(h,edge,.08)],inside);
    }
    // The lower end of the central web casts a deep reveal over the entrance.
    for (const s of [-1,1]){
      const edge=(height:number,u:number,d:number)=>blade(s*.625+u,dais+height,back(height)+d);
      const notch:Plan=[[-.161,-.336],[.161,-.336],[.161,.012],[-.161,.012],[-.161,-.336]];
      ribbon(g,notch.map(([u,d])=>edge(7.308,u,d)),notch.map(([u,d])=>edge(low,u,d)),inside);
      ribbon(g,[edge(7.308,-.161,-.336),edge(7.308,.161,-.336)],
        [edge(7.308,-.161,.012),edge(7.308,.161,.012)],inside);
      ribbon(g,[edge(3.066,-.056,-.014),edge(3.066,.056,-.014)],
        [edge(7.31,-.056,-.014),edge(7.31,.056,-.014)],fluted);
      for(let j=0;j<7;j++){
        const p=blade(2.026*s,dais+.085,4.686+.719*j);
        socket(p,.115,.142,steel);
        socket([p[0],p[1]+.081,p[2]],.084,.026,ruby);
      }
    }
    const web=(h:number,u:number,t:number)=>blade(u*(.755-.006*h),dais+h,t*(back(h)-.889)+.022);
    const webPlan:Plan=[[-1,0],[1,0],[1,1],[-1,1],[-1,0]];
    ribbon(g,webPlan.map(([u,t])=>web(22.537,u,t)),webPlan.map(([u,t])=>web(51.468,u,t)),inside);
    if(!k)g.add(new THREE.CylinderGeometry(.712,1.357,28.736,6).rotateY(-axis),inside,[0,dais+37.129,0]);
    for (let j=0;j<5;j++) {
      const u=(j-2)*.707;
      box(blade,u,dais+.071,9.61,.699,.135,.292,steel);
      box(blade,u,dais+.15,9.61,.633,.026,.167,ruby);
      box(blade,u,dais+.042,10.07,.694,.078,.087,cord);
    }
  }
  disc(19.8,-.12,court,ash);
  disc(12.84,court-.035,dais,ash);
  ring(12.77,12.93,court+.04,dais-.141,cool);
  ring(12.69,12.98,dais-.141,dais+.009,face);
  ring(13.01,13.115,court,court+.006,cord);
  ring(18.11,18.32,court,court+.006,grey);
  ring(11.65,11.91,dais,dais+.006,grey);
  ring(4.17,4.26,dais,dais+.006,cord);

  // The memorial court is below the perimeter walk. Its outward-sloping
  // relief, planted ring and waterside parapet are continuous except at the
  // entry and the two ramps which descend beside the dedication wall.
  const lo=axis+opening, hi=axis+tau-opening;
  sweep([[27.88,-.27],[27.88,deck-.13],[19.39,deck-.13],[18.45,court+.31],[18.45,-.27]],grey);
  ring(19.33,28,deck-.135,deck,ash);
  ring(27.475,28.11,deck,deck+1.014,cool,axis+36*rad,axis+324*rad);
  ring(27.423,28.164,deck+1.014,deck+1.117,face,axis+36*rad,axis+324*rad);
  ring(27.66,28.17,deck-.514,deck-.192,cool);
  // Cove under the outer cantilever. The old OSM revetment remains inside.
  ring(27.822,28.004,deck-1.18,deck-.62,grey);
  ring(27.93,28.178,deck-1.154,deck-1.093,ice,axis+35*rad,axis+325*rad);
  ring(28.838,29.048,1.68,1.805,ice,axis+35*rad,axis+325*rad);
  sweep([[28.118,1.57],[29.008,1.718],[29.008,1.875],[28.322,2.17],[27.91,2.17],[27.91,1.57]],
    grey,axis+36*rad,axis+324*rad);
  ring(27.82,28.024,2.17,2.25,cool);
  sweep([[19.585,.19],[19.585,deck],[19.475,deck],[18.38,.66],[18.38,.19]],cool);
  sweep([[19.479,.61],[19.479,4.47],[19.32,4.43],[18.307,.63]],stone,lo,hi);
  gallery(g,lo,hi,stone,heroesFinish(finish('figure carving',0xcabbac,.05,.81,.093),'sculpture'),cord);
  ring(19.36,19.97,deck,deck+.32,cool,lo,hi);
  ring(19.97,22.16,deck,deck+.255,grey,lo,hi);
  sweep([[22.235,deck+.214],[22.235,deck+.743],[22.08,deck+.886],[19.657,deck+.886],
    [19.48,deck+.74],[19.48,deck+.286]],leaf,lo+.004,hi-.004);
  for(const a of memorialLights){
    const f=localFace(0,0,a-Math.PI/2);
    box(f,0,deck+.317,21.21,.52,.54,2.21,grey);
    box(f,0,deck+.565,22.188,.426,.062,.36,steel);
    box(f,0,deck+.603,22.236,.314,.022,.214,gold);
    for(const r of [23.08,26.76]) {
      socket(polar(r,deck+.017,a),.118,.047,steel);
      socket(polar(r,deck+.046,a),.079,.018,gold);
    }
  }
  // The inner handrails descend beside the curved ramps, leaving the
  // relief wall on the outside unobstructed. Each landing extends past
  // the inscription supports so a visitor can turn at the top.
  ring(12.59,19.37,court+.007,deck-.004,flags,axis-opening,axis+opening);
  ring(12.598,13.013,1.364,deck+.956,cool,axis-opening,axis+opening);
  ring(12.547,13.074,deck+.955,deck+1.04,face,axis-opening,axis+opening);
  const count=60, slopeAngle=98*rad-opening;
  for(const s of [-1,1]){
    function station(i:number) {
      const t=i/count, angle=axis+s*(opening+t*slopeAngle);
      const drop=t-.45*Math.sin(t*tau)/tau;
      const y=deck-.004-(deck-.004-court-.008)*drop;
      const outer=18.31+.26658*(y-.625);
      return {y,outer,at:(r:number,h:number)=>polar(r,y+h,angle)};
    }
    function edge(radius:number,rise:number,external=false,foot=false) {
      return Array.from({length:count+1},(_,i)=>{
        const {y,outer,at}=station(s>0?i:count-i);
        return at(radius+(external?outer:0),rise-(foot?y:0));
      });
    }
    ribbon(g,edge(.083,0,true),edge(12.954,0),ash);
    ribbon(g,edge(-.124,.006,true),edge(-.276,.006,true),grey);
    ribbon(g,edge(13.013,court,false,true),edge(13.013,.956),cool);
    ribbon(g,edge(12.598,.956),edge(12.598,court,false,true),cool);
    ribbon(g,edge(13.074,.956),edge(13.074,1.04),face);
    ribbon(g,edge(13.074,1.04),edge(12.547,1.04),face);
    ribbon(g,edge(12.547,1.04),edge(12.547,.956),face);
    for(let i=0;i<count;i++){
      const {at}=station(i), next=station(i+1);
      for(const h of [.618,.917]){
        g.beam(at(13.178,h),next.at(13.178,h),.049,steel,.049,true);
        if(i%4===0)g.beam(at(12.99,h),at(13.179,h),.035,steel);
      }
    }
  }
  // Opposite the dedication wall a short flight connects the circular
  // route and the raised, stone-clad foundation of the three pylons.
  const rear=axis+Math.PI, bay=7.45*rad;
  for(let i=0;i<7;i++){
    const r=12.935+.321*i, y=dais-(dais-court)*(i+1)/8;
    ring(r,r+.322,court-.015,y,ash,rear-bay,rear+bay);
    ring(r+.243,r+.33,y-.034,y+.007,cool,rear-bay,rear+bay);
  }

  // The wings of the inscription curve toward the viewer. Setting letters
  // on individual tangents keeps their bevels crisp and clear of the joints.
  const sign:Face=(u,y,v=0)=>gate((18.35-v)*Math.sin(u/18.35),deck+y,33.83-(18.35-v)*Math.cos(u/18.35));
  function beam(u:number,y:number,v:number,w:number,h:number,d:number,m:Mat) {
    const geometry=new THREE.BoxGeometry(w,h,d,Math.ceil(w/.56));
    onFace(g,sign,geometry.translate(u,y,v),m);
  }
  for(const s of [-1,1]){
    beam(s*5.8,2.024,-.455,1.38,4.127,1.436,face);
    beam(s*8.301,3.432,-.491,4.452,1.285,1.183,face);
    beam(s*8.435,3.382,.114,4.087,.037,.042,grey);
  }
  beam(0,3.108,-.39,10.22,1.958,1.1,face);
  beam(0,3.116,.233,10.28,1.385,.183,face);
  beam(0,1.913,-.39,5.894,.531,1.034,face);
  beam(0,.771,-.542,10.39,1.549,1.12,face);
  for(const y of [2.403,3.819]) beam(0,y,.174,10.23,.037,.073,grey);
  lettering(g,sign,font,labels.heroes,[0,3.109,.342],8.952,.846,brass,.066);
  socket(sign(0,1.576,-.35),.199,.225,steel);
  const medallion=new THREE.CylinderGeometry(.154,.167,.26,18).rotateX(Math.PI/2);
  onFace(g,sign,medallion.translate(0,1.564,.072),fluted);
  // Crescent bed and the two tubular rails in front of the foundation stone.
  const verge=(x:number,y:number,v:number)=>gate(x,deck+y,19.442-.039*x*x+v);
  const course=(y:number,v:number)=>Array.from({length:33},(_,i)=>verge((i-16)*.318,y,v));
  ribbon(g,course(.135,.031),course(-.015,.031),cool);
  ribbon(g,course(.218,-.516),course(.135,.031),face);
  ribbon(g,course(-.021,-.517),course(.218,-.517),grey);
  for(const s of [-1,1]){
    for(let i=0;i<17;i++){
      const u=i*.291*s;
      if(i%4===0 && (i>0 || s>0)) g.beam(verge(u,.121,-.517),verge(u,.545,-.517),.043,steel);
      for(const y of [.386,.539])g.beam(verge(u,y,-.517),verge(u+.291*s,y,-.517),.045,steel,.045,true);
    }
    box(gate,3.27*s,deck+.99,16.131,.875,.088,.174,steel);
    box(gate,3.27*s,deck+.96,16.234,.71,.041,.069,gold);
  }
  const tablet=new THREE.BoxGeometry(1.991,.558,1.377);
  const top=tablet.attributes.position;
  for(let i=0;i<top.count;i++) if(top.getY(i)>0) top.setY(i,top.getY(i)-top.getZ(i)*.397);
  onFace(g,gate,tablet.translate(0,deck+.298,19.025),bronze);
  onFace(g,gate,new THREE.BoxGeometry(1.875,.045,1.323).rotateX(.378).translate(0,deck+.59,19.025),fluted);
  box(gate,0,deck+.056,19.291,2.3,.113,1.1,grey);
  const crescent:Plan=[];
  for(let i=0;i<=24;i++) crescent.push([(i-12)*.416,15.471+.0276*((i-12)*.416)**2]);
  for(let i=24;i>=0;i--) crescent.push([(i-12)*.416,18.95-.0389*((i-12)*.416)**2]);
  g.extrude({points:crescent.map(([x,z])=>planPoint(gate,x,z))},deck-.008,.239,leaf);

  let seed=94;
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  // Each crown has a cupped whorl with six scallops. The fan UVs supply
  // petal veins and a contrasting centre in the web version.
  function blooms(u:number,v:number,y:number,width:number,depth:number,style:number) {
    for(let i=.105;i<width;i+=.226) for(let j=.095;j<depth;j+=.218) {
      const x=u+i-width/2+rand()*.115-.058;
      const z=style===0?15.622+.026*x*x+(3.032-.0643*x*x)*j/depth:v+j-depth/2+rand()*.12-.06;
      if(style===0&&Math.abs(x)>3.8&&j%.72>.56) continue;
      const h=.079+.078*rand()+.124*Math.max(0,1-((2*i/width-1)**2+(2*j/depth-1)**2));
      const bush=gate(x,y+h-.113,z);
      g.add(new THREE.IcosahedronGeometry(.163+rand()*.049).scale(1,.791,1.128),leaf,bush);
      const turns=rand()*tau;
      for(let k=0;k<3;k++){
        const tone=style===0?rand()<.43?3:0
          :i/width+j/depth*.328<.727?rand()<.21?2:style:rand()<.31?0:3;
        const {positions,uv}=petals[tone];
        const a=turns+k*tau/3,b=rand()*tau,r=.044+rand()*.048;
        const cx=x+.076*Math.cos(a),cz=z+.075*Math.sin(a);
        const cy=y+h+rand()*.045+.01;
        const center=gate(cx,cy,cz);
        const tx=rand()-.5,tz=rand()-.5;
        const edge=(n:number)=>{
          const direction=b+n*tau/12;
          const radius=n%2?.677:1;
          const dx=Math.cos(direction)*radius,dz=Math.sin(direction)*radius;
          positions.push(...gate(cx+dx*r,cy+r*(.404*radius+tx*dx+tz*dz),cz+dz*r));
          uv.push(.5+.5*dx,.5+.5*dz);
        };
        for(let n=0;n<12;n++){
          positions.push(...center);uv.push(.5,.5);
          edge(n+1);edge(n);
        }
      }
    }
  }
  blooms(0,17.24,deck+.235,9.843,2.816,0);

  // Bridge to the peninsula. The two notches in the bank between the
  // island and the promenade stay open to the water on either side.
  const span=28*Math.sin(36*rad), splice=28*Math.cos(36*rad);
  const platform:Plan=[
    [-span,splice],[-span,29.99],[-21.231,29.86],[-38.9,14.325],[-45.341,21.63],[-32.965,32.712],
    [-23.512,39.8],[-13.84,42.48],[13.84,42.48],[30.5,41.56],[43.5,37.4],[43.5,23.72],
    [40.015,17.411],[29.407,26.16],[20.545,30.267],[span,28.956],[span,splice],
    ...Array.from({length:43},(_,i):Point=>[28*Math.sin((21-i)*tau/220),28*Math.cos((21-i)*tau/220)]),
  ];
  const polygon=(points:Plan,b:number,t:number,m:Mat)=>g.extrude({points:points.map(([u,v])=>planPoint(gate,u,v))},b,t-b,m);
  polygon(platform,-.19,deck,flags);
  const parapet=(a:Point,b:Point,top:number)=>{
    const start=gate(a[0],deck,a[1]), end=gate(b[0],deck,b[1]);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const f=localFace((start[0]+end[0])/2,(start[2]+end[2])/2,Math.atan2(end[2]-start[2],end[0]-start[0]));
    box(f,0,deck+top*.5-.041,0,length+.017,top+.081,.457,cool);
    box(f,0,deck+top+.028,0,length+.055,.078,.51,face);
    box(f,0,deck+top-.131,0,length+.047,.028,.466,grey);
  };
  for(const i of [0,1,2,5,6,8,9,13,14,15]) parapet(platform[i],platform[i+1],1.018);
  // Leave a 5.8 m gap where the Suzhou Creek path meets this arm.
  // Both landings share the same 4.03 m elevation in the city.
  const riverEdge=(t:number):Point=>[-38.9-6.441*t,14.325+7.305*t];
  parapet(platform[3],riverEdge(.203),1.018);
  parapet(riverEdge(.797),platform[4],1.018);
  parapet([43.5,35.407],platform[10],1.018);
  parapet(platform[11],[43.5,28.593],1.018);
  // Angled black railings and the tapered lanterns on the river overlook.
  function balustrade(a:Point,b:Point) {
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.73);
    const at=(i:number,h:number)=>{
      const s=i/n;
      return gate(a[0]+(b[0]-a[0])*s,deck+h,a[1]+(b[1]-a[1])*s+.497*(1-h));
    };
    for(let j=0;j<=n;j++){
      if(j<n)g.beam(at(j,-.05),at(j,1.093),.07,steel,.074);
      if(j<n)for(let k=1;k<=5;k++)g.beam(at(j,k*.213),at(j+1,k*.213),k===5?.091:.031,steel);
    }
  }
  function lantern([x,z]:Point){
    box(gate,x,deck+.55,z,.739,1.126,.729,cool);
    box(gate,x,deck+1.133,z,.803,.073,.781,face);
    const y=deck+1.176;
    socket(gate(x,y+.081,z),.182,.16,steel);
    socket(gate(x,y+1.668,z),.077,3.337,steel);
    const turned=(r:number,q:number,start:number,end:number,m:Mat)=>{
      g.add(new THREE.CylinderGeometry(q,r,end-start,12),m,gate(x,y+(start+end)/2,z));
    };
    turned(.08,.155,3.276,3.552,steel);
    turned(.14,.222,3.55,4.067,gold);
    turned(.222,.173,4.066,4.233,gold);
    turned(.258,.271,4.231,4.285,steel);
    turned(.271,.083,4.285,4.406,steel);
    for(let i=0;i<4;i++){
      const at=(r:number,h:number)=>gate(x+r*Math.sin(i*Math.PI/2),y+h,z+r*Math.cos(i*Math.PI/2));
      g.beam(at(.152,3.525),at(.232,4.056),.028,steel);
      g.beam(at(.232,4.056),at(.208,4.236),.028,steel);
    }
  }
  for(const i of [11,12])balustrade(platform[i],platform[i+1]);
  lantern(platform[12]);lantern(platform[13]);lantern(platform[3]);lantern(platform[1]);
  for (const side of [-1,1]) {
    const x=side*9.36, z=33.42;
    box(gate,x,deck+.147,z,6.851,.335,6.217,face);
    box(gate,x,deck+.293,z,6.993,.097,6.392,cool);
    box(gate,x,deck+.362,z,6.528,.15,5.93,leaf);
    blooms(x,z,deck+.413,6.295,5.711,side===1?4:1);
    // Narrow ducts inset in the paving frame the garden and turn toward
    // the screen; a flush row of discrete lights leads from the steps.
    box(gate,side*4.881,deck+.004,33.5,.097,.026,16.16,grey);
    for(let i=0;i<6;i++) {
      const point=gate(side*4.881,deck+.023,26.1+i*2.75);
      socket(point,.119,.054,steel);socket([point[0],point[1]+.031,point[2]],.081,.011,gold);
    }
  }

  for(const {m,positions,uv} of petals) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    g.add(geo,m);
  }

  // Main staircase is on the existing garden axis. Flat intermediate
  // landings and side exits meet the original ground-level public paths.
  const stairs=(f:Face,start:number,width:number,flights:number)=>{
    const rise=(deck-.084)/30, run=.361;
    const tread=(i:number)=>start+i*run+Math.floor(i/(30/flights))*1.364;
    for(let i=0;i<30;i++){
      const length=tread(i+1)-tread(i), z=tread(i)+length*.5, h=deck-rise*(i+1);
      box(f,0,(h-.104)*.5,z,width,h+.104,length+.004,flags);
      box(f,0,h-.017,z+length/2,width,.041,.074,cool);
      box(f,0,h+.008,z+length/2-.091,width-.041,.018,.045,grey);
    }
    for(const u of [-width*.5+.281,0,width*.5-.281]){
      const posts=[0,3,6,9,10,13,16,19,20,23,26,29,30];
      posts.forEach((i,j)=>{
        const y=deck-i*rise;
        const p=f(u,y-.169,tread(i));
        g.beam(p,f(u,y+.959,tread(i)),.074,steel,.074,true);
        socket(f(u,y-.062,tread(i)),.083,.149,steel);
        if(!j)return;
        const prev=posts[j-1];
        for(const delta of [.39,.91,.987])g.beam(f(u,y+delta,tread(i)),f(u,deck+delta-prev*rise,tread(prev)),
          delta<.9?.032:.068,steel,.058,true);
      });
    }
  };
  stairs(gate,42.465,18.73,3);
  // Tie the two wings into the riverside walking paths at ground level.
  stairs((u,y,v=0)=>gate(43.483+v,y,32-u+.253*v),0,6.814,2);
  const endA=platform[4], endB=platform[5], width=Math.hypot(endB[0]-endA[0],endB[1]-endA[1]);
  const pivot=(u:number,y:number,v=0)=>gate((endA[0]+endB[0])*.5+((endB[0]-endA[0])*u-(endB[1]-endA[1])*v)/width,
    y,(endA[1]+endB[1])*.5+((endB[1]-endA[1])*u+(endB[0]-endA[0])*v)/width);
  stairs(pivot,-.016,width,2);
  const edge=(point:Point,y:number,v:number)=>gate(point[0],y,point[1]+v);
  for(const s of [-1,1]){
    const start:Point=[s*11.585,42.408];
    const top=edge(start,deck+.777,0), bottom=edge(start,.807,14.57);
    for(let i=0;i<3;i++) {
      const d=i*.14;
      g.beam([top[0],top[1]-d,top[2]],[bottom[0],bottom[1]-d,bottom[2]],.122,steel);
    }
    for(let k=0;k<8;k++) {
      const v=14.57*k/7;
      const y=top[1]+(bottom[1]-top[1])*k/7;
      g.beam(edge(start,y-.71,v),edge(start,y,v),.087,steel);
    }
    for(let j=0;j<28;j++){
      const height=(1-j/28)*(deck-.084)+.267;
      const depth=14.57/28;
      const centre=edge(start,(height-.544)/2,(j+.5)*depth);
      const sideFace=localFace(centre[0],centre[2],axis-Math.PI/2);
      box(sideFace,0,centre[1],0,4.564,height+.544,depth+.008,grey);
      box(sideFace,0,height+.09,0,4.59,.183,depth+.006,leaf);
    }
  }
  // Pocket gardens flanking the western approach do not disturb the kiosk
  // by the bridge or the north/south lanes of Zhongshan East Road.
  const groves:Plan=[[-13.9,50.63],[-17.8,47.2],[-21.5,46.3],[-25.96,43.25],[-31.84,40.98],
    [-36.21,39.24],[-43.683,52.68],[-44.57,46],
    [-38.73,45.2],[-35.06,51.08],[-30.98,51.66],[-24.83,53.12],[-18.01,56.11],[-13.69,59.8],
    [-10.42,64.55],[-18.89,64.2],[-26.26,61.211],[-32.86,59.31],[-41.81,56.215],[-48.03,54.28],
    [14.5,50.82],[18.7,48.3],[22.86,46.71],[27.21,45.8],[32.98,45.17],[38.92,43.26],
    [40.99,48.5],[36.57,51.202],[29.68,53.77],[25.26,56.22],[18.47,55.7],[13.98,60.231],
    [9.17,66.201],[17.82,65.32],[24.2,63.45],[29.79,61.73],[34.87,58.182],[43.47,57.61]];
  for(const [u,v] of groves){
    const h=6.7+rand()*6.86;
    tree(g,gate(u,-.179,v),h,h*(.332+rand()*.137),bark,canopy);
  }
  return group();
}
