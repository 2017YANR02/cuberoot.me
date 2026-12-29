import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { between, corners, front, length, lettering, localFace, panel, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { lift } from './space-shanghai-walkway';
import { Members } from './space-shanghai-tower-members';
import { edge, veneer, type PodiumKit } from './space-shanghai-tower-podium-kit';
import { rotaryDoor } from './space-shanghai-tower-fittings';
import { up } from './space-shanghai-tower-layout';
import entrances from './space-shanghai-tower-entry.json';

function visors(k:PodiumKit) {
  const {g,steel,rim,lamps}=k;
  for (const [j,q] of entrances.visors.entries()){
    const [lo,hi]=q.y, [outer,inner]=q.edges as Plan[];
    const points=corners([...outer,...inner.slice().reverse()]);
    g.extrude({points},lo+.021,hi-lo-.021,j===2?k.trim:k.white);
    g.extrude({points},hi,.018,k.glass);
    for(const [a,b] of q.ribs as Vec3[][]){
      k.posts.strut(lift(a,-.059),lift(b,-.059),.132,4,.106);
      steel.strut(lift(a,-.117),lift(b,-.117),.055,4,.027);
    }
    const fascia=outer.map(p=>up(p,(lo+hi)/2));
    rim.chain(fascia,.117,4,false,hi-lo);
    lamps.chain(outer.map(p=>up(p,lo+.058)),.139,4,false,.039);
    for(const [x,,z] of q.lights) {
      g.add(new THREE.CylinderGeometry(.141,.141,.058,12),k.seal,[x,lo-.017,z]);
      g.add(new THREE.CylinderGeometry(.106,.106,.037,12),k.light,[x,lo-.053,z]);
    }
  }
}

function doorway(k:PodiumKit,line:number[][],normal:Point,top:number,lintel:number,radius:number,centres:number[][]) {
  const [a,b]=line as Plan;
  const width=length(a,b), f=edge(a,b,normal);
  const {g,rim,lamps}=k;
  panel(g,f,[width,top-lintel,.317],[0,(top+lintel)/2,0],k.black);
  for(const h of [top-.109,lintel+.032])rim.strut(f(-width/2,h,.173),f(width/2,h,.173),.073);
  lamps.strut(f(-width/2,lintel-.063,.061),f(width/2,lintel-.063,.061),.087);
  const slots=centres.map(p=>{
    const q=f(0,0),r=f(1,0);
    return (p[0]-q[0])*(r[0]-q[0])+(p[1]-q[2])*(r[2]-q[2]);
  }).sort((a,b)=>a-b);
  let u=-width/2;
  for(const v of [...slots.map(s=>s-radius),width/2]){
    const d=v-u;
    if(d>.11){
      panel(g,f,[d,lintel-.034,.046],[(v+u)/2,lintel/2,0],k.glass);
      const n=Math.ceil(d/1.384);
      for(let j=0;j<=n;j++)panel(g,f,[.069,lintel-.034,.157],[u+j/n*d,lintel/2,0],k.bronze);
      for(const y of [.14,1.179,lintel-.083]) panel(g,f,[d,.064,.107],[(u+v)/2,y,0],k.bronze);
    }
    u=v+2*radius;
  }
  for(const p of centres)rotaryDoor(k,p as Point,.046,lintel-.065,radius,Math.atan2(normal[1],normal[0]));
}

function office(k:PodiumKit) {
  const {g,posts,steel}=k;
  const entry=entrances.office;
  for(const [i,[x,z]] of entry.columns.entries()){
    const f=localFace(x,z,entry.angles[i]*Math.PI/180);
    panel(g,f,[.72,5.286,.52],[0,2.667,0],k.white);
    for(const y of [.137,1.762,3.538,5.17]) panel(g,f,[.725,.021,.525],[0,y,0],k.trim);
  }
  for(const p of entry.bollards as Vec3[]){
    g.add(new THREE.CylinderGeometry(.1425,.1425,.86,20),k.seal,lift(p,.429));
    g.add(new THREE.CylinderGeometry(.14,.142,.026,20),k.trim,lift(p,.865));
    g.add(new THREE.CylinderGeometry(.161,.177,.072,20),k.seal,lift(p,.034));
  }
  const stone=entry.stone as Plan;
  veneer(k,stone,.041,5.321,k.limestone,.134);
  veneer(k,entry.jamb as Plan,.046,5.32,k.limestone,.464);
  for(const y of [.129,1.72,3.43,5.137]) {
    for(let i=1;i<stone.length;i++){
      const a=stone[i-1],b=stone[i],w=length(a,b),f=front(b,a);
      posts.strut(f(-w/2,y,.066),f(w/2,y,.066),.013);
    }
  }
  const glazing=entry.glazing as Plan;
  veneer(k,glazing,.046,4.66,k.glass,.042);
  veneer(k,glazing,4.66,5.34,k.bronze,.217);
  for(const p of glazing)steel.strut(up(p,.052),up(p,4.71),.11);
  doorway(k,entry.line,[-1,-.05],5.31,3.09,1.55,entry.rotors);
}

// TOTO, J Hotel Shanghai Tower, p. 17 (entrance photograph). Keep the
// surveyed fan and lamp centres. Flange widths and reveals are estimates.
function hotelCanopy({g,posts,steel,glass}:PodiumKit) {
  const entry=entrances.hotel;
  const ribs=entry.ribs as Vec3[][], beam=entry.beam as Vec3[];
  const glazing=ribs[0][0][1]+.019, thickness=.024;
  const outline=entry.glass as Plan, plan=corners(outline);
  g.extrude({points:plan},glazing,thickness,glass);

  // Recess the web behind two broad flanges, with a folded lower edge.
  // Seat the glass 2 mm into the top flange to avoid coincident faces.
  const y=glazing-.219;
  const section:Plan=[
    [-.103,y],[.103,y],[.124,y+.018],[.124,y+.046],[.034,y+.046],
    [.034,glazing-.046],[.139,glazing-.046],[.139,glazing+.002],
    [-.139,glazing+.002],[-.139,glazing-.046],[-.034,glazing-.046],
    [-.034,y+.046],[-.124,y+.046],[-.124,y+.018],
  ];

  // The four columns stop short of the last bays. A continuous saddle over
  // the curved bearer picks up the outboard ribs as well as the middle ones.
  posts.chain(beam,.41,10);
  const saddle:Vec3[]=[];
  for(const [bay,[a,b]] of ribs.entries()) {
    const root:Point=[a[0],a[2]], tip:Point=[b[0],b[2]];
    const span=length(root,tip), f=front(tip,root);
    saddle.push(up(between(root,tip,.19),beam[0][1]+.211));

    // Close both cut ends explicitly since these ribs face the drive.
    const cut=(u:number)=>section.map(([d,h])=>f(u,h,d));
    const start=cut(-span/2), end=cut(span/2);
    for(let i=0;i<section.length;i++){
      const j=(i+1)%section.length;
      const finish=i===1||j===0?steel:posts;
      finish.quad(start[i],end[i],end[j],start[j]);
    }
    for(const [i,j,l,m] of [[0,1,2,13],[13,2,3,12],[11,4,5,10],[9,6,7,8]]){
      posts.quad(start[i],start[j],start[l],start[m]);
      posts.quad(end[m],end[l],end[j],end[i]);
    }
    // The outline comes back along the overhanging edge in reverse bay
    // order. Its two end rails already serve as the outermost glazing bars.
    if(bay>0 && bay<ribs.length-1) {
      const cap=glazing+thickness+.009;
      steel.strut(up(root,cap),up(outline[outline.length-1-bay],cap),.082,4,.02);
    }
  }
  posts.chain(saddle,.326,4,false,.102);
  for(const line of entry.ties as Vec3[][]) {
    posts.chain(line.map(p=>lift(p,-.025)),.088,4,false,.087);
  }
  // Slim return wrapping the actual glass outline, including its overhang
  // beyond the shorter rib tips. The upper lip catches light from the drive.
  posts.chain(plan.map(p=>up(p,glazing-.019)),.085,4,true,.091);
  steel.chain(plan.map(p=>up(p,glazing+thickness+.012)),.109,4,true,.022);
}

function hotel(k:PodiumKit) {
  const {g,lamps}=k;
  const entry=entrances.hotel;
  hotelCanopy(k);
  for(const [x,z,angle] of entry.posts){
    const f=localFace(x,z,angle*Math.PI/180);
    panel(g,f,[.51,5.13,.46],[0,2.584,0],k.trim);
    for(const y of [.178,5.02])panel(g,f,[.527,.112,.472],[0,y,0],k.bronze);
  }
  for (const p of entry.lamps as Vec3[]) {
    g.add(new THREE.CylinderGeometry(.108,.089,.099,8),k.seal,lift(p,.015));
    g.add(new THREE.CylinderGeometry(.064,.072,.046,8),k.light,lift(p,-.05));
  }
  g.extrude({points:corners(entry.end as Plan)},4.78,.49,k.bronze);
  lamps.chain(entry.end.map(q=>up(q,4.736)),.083,4,true);
  doorway(k,entry.line,[.966,-.259],4.878,3.02,1.57,[entry.rotor]);
  doorway(k,entry.aux,[.787,.617],5.287,3.04,1.48,[entry.rear]);
}

function north(k:PodiumKit){
  const q=entrances.north;
  for(const p of q.posts) k.steel.strut(up(p,q.y[0]),up(p,q.y[1]),q.d,10);
  k.slab(q.marker,k.trim);
  doorway(k,q.line,[.121,-.993],5.408,3.461,1.66,[q.rotor]);
  const f=front(q.line[0] as Point,q.line[1] as Point);
  panel(k.g,f,[9.532,.108,6.67],[0,5.322,-2.803],k.white);
  for(const u of [-3.41,-1.697,0,1.697,3.41])k.lamps.strut(f(u,5.236,-5.882),f(u,5.236,.042),.063);
  k.lamps.strut(f(-3.884,4.445,.199),f(3.884,4.445,.199),.066);
  for(const [a,b] of entrances.gates as Vec3[][]){
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.919);
    if(n>40)continue;
    for(let i=0;i<n;i++){
      const s=between([a[0],a[2]],[b[0],b[2]],(i+.5)/n);
      k.posts.strut(up(s,.046),up(s,.118),.113,6);
    }
  }
}

// One lobe of the recessed seal. Wavy strips turn through the same
// threefold symmetry as the tower, with a short outer tail at each overlap.
function relief(k:PodiumKit,face:Face,at:Vec3,w:number,material:THREE.Material){
  const strips=[
    [73,574,169,472,23,5],[50,532,153,456,24,5],[31,486,145,437,24,5],
    [29,439,137,414,22,5],[36,397,134,393,19,5],[50,360,134,373,16,5],
    [65,331,137,355,13,5],[83,309,138,338,10,4],[105,295,140,320,8,4],
    [121,286,141,306,6,3],[134,282,144,292,5,3],[146,278,149,282,3,1.7],
    [24,463,27,462,2,1],[20,450,27,449,3,2],[17,437,26,437,3,2],
    [16,424,28,424,4,3],[14,410,30,410,4,3],[13,396,33,397,5,3],
    [13,380,37,385,6,3],[13,363,43,372,7,3],[13,345,54,358,8,4],
    [14,320,64,340,9,4],[16,292,78,319,10,4],[21,263,94,300,13,4],
    [29,229,114,276,16,4],
  ];
  const frame=new Members(k.g,material);
  for(let side=0;side<3;side++){
    const t=side*2*Math.PI/3, c=Math.cos(t)*w/483,s=Math.sin(t)*w/483;
    for(const [x,y,u,v,start,end] of strips){
      const width=Math.hypot(u-x,v-y), a=(y-v)/width,b=(u-x)/width;
      const sample=(f:number,sign:number,depth:number)=>{
        const d=sign*(start+(end-start)*f)*.49-Math.sin((f-.02)*Math.PI*2)*width*.044;
        const px=x-227+(u-x)*f+d*a,py=361-y+(y-v)*f-d*b;
        return face(px*c-py*s,at[1]+px*s+py*c,at[2]+depth);
      };
      const n=Math.ceil(width/12);
      for(let j=1;j<=n;j++){
        const i=(j-1)/n,t=j/n;
        const A=sample(i,1,0),B=sample(i,-1,0),C=sample(t,-1,0),D=sample(t,1,0);
        frame.quad(A,D,C,B);
        frame.quad(A,sample(i,1,-.024),sample(t,1,-.024),D);
        frame.quad(C,sample(t,-1,-.024),sample(i,-1,-.024),B);
        if(j===1)frame.quad(B,sample(i,-1,-.024),sample(i,1,-.024),A);
      }
    }
  }
  frame.flush();
}

function inscriptions(k:PodiumKit,font:Font) {
  for(const {p,d,label,w,height} of entrances.markers){
    const face=localFace(p[0],p[2],Math.atan2(d[1],d[0]));
    const large=p[1]>5, metal=large?k.light:p[2]>0?k.bronze:k.black;
    const at:Vec3=[0,p[1],large?.307:p[2]>0?.112:.062];
    if(label==='Shanghai Tower emblem'){
      relief(k,face,at,w,metal);
      continue;
    }
    if(/[^a-zA-Z ]/.test(label))lettering(k.g,face,font,label,at,w,height,metal,.039);
    else wordmark(k.g,face,font,label,at,w,height,metal,{depth:large?.178:.036,spacing:.055});
  }
}
export function podiumEntries(k:PodiumKit,font:Font){
  visors(k);
  office(k);
  hotel(k);
  north(k);
  inscriptions(k,font);
}
