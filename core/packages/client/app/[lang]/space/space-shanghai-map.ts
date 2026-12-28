import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, lettering, onFace, panel, planPoint, sides, wall,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { retailFinishes } from './space-shanghai-ifc-mall';
import { mirrorWall } from './space-shanghai-map-mirror';
import { mapLamp, mapStone } from './space-shanghai-map-stone';
import { museumYards } from './space-shanghai-map-yards';
import { plantMaterial, tree } from './space-shanghai-planting';
import { reflectivePool } from './space-shanghai-glass';
import { guardRail } from './space-shanghai-retail';
import { member } from './space-shanghai-walkway';
import plan from './space-shanghai-map-plan.json';
import labels from './space-shanghai-inscriptions.json';

function finishes(finish: ReturnType<typeof block>['finish']) {
  return {
    ...retailFinishes(finish),
    pearl:exteriorFinish(finish('white unit stone',0xe6e4dd,.043,.657,.196),'map'),
    outside:exteriorFinish(finish('flamed stone paving',0xceccc2,.066,.686,.06),'promenade'),
    plaster:finish('interior plaster',0xf5f1e9,.049,.754,.396),
    chalk:finish('recesses',0xc6c3b9,.069,.635,.113),
    hall:exteriorFinish(finish('gallery floor',0xc8c7c3,.13,.493,.154),'promenade'),
    coal:finish('ceiling tracks',0x252523,.319,.485,.01),
    seal:finish('glass seals',0x1d2024,.233,.389,.069),
    water:reflectivePool(finish('court pool',0x758c8d,.309,.211,.001)),
    mirror:mirrorWall(finish('mirror backing',0x304961,.618,.08,.001)),
    bronze:finish('stair rails',0x8a7c6c,.614,.323,.134),
    windows:curtain(finish('east gallery glass',0x86a0aa,.414,.161,.001),'foyer'),
    bulbs:mapLamp(finish('perforation lighting',0x282929,.264,.41,.001)),
    green:bedding(finish('low evergreen borders',0x437339,.017,.791,.051)),
    redFlowers:bedding(finish('vermilion beds',0xbf3e28,.02,.818,.127)),
    marigold:bedding(finish('amber beds',0xe5a529,.03,.848,.116)),
    leaves:plantMaterial(finish('garden sprays',0xffffff,0,.79,.018)),
  };
}
export type MuseumKit = ReturnType<typeof finishes>;
type Aperture = [start:number, end:number, sill:number, head:number, panes?:number];

// View of the Bund. The glass perimeter follows the actual west elevation,
// 18 panes of 3 m per hall. A thin joint replaces a structural mullion.
function glassHalls(g: CityGeometry, f: Face, kit: MuseumKit) {
  const {pearl,coal,clear,chalk,hall,mirror,steel,seal,lamps,grey}=kit;
  const layer=(w:number,b:number,t:number,d:number,m:THREE.Material)=>
    wall(g,[planPoint(f,w/2,d),planPoint(f,-w/2,d)],b,t,m,undefined,false);
  layer(57.29,.061,5.58,-.377,grey);
  for(let i=0;i<110;i++) {
    const x=(i-54.5)*.5189;
    panel(g,f,[.172,5.38,.861],[x,2.821,.096],pearl);
    if(i%2===1)panel(g,f,[.094,.074,.233],[x,5.425,.33],lamps);
  }
  for(const [lo,hi] of [[5.46,6.7],[12.7,13.8],[25.8,27.1]]){
    panel(g,f,[57.33,hi-lo,.701],[0,(hi+lo)/2,-.033],pearl);
    panel(g,f,[56.3,.187,5.94],[0,lo+.103,-2.975],coal);
  }
  for(const side of [-1,1]){
    panel(g,f,[1.632,20.44,5.971],[side*27.823,16.902,-2.641],pearl);
    panel(g,f,[.164,19.1,1.033],[side*27.083,16.248,.018],chalk);
  }
  for(const [lo,hi] of [[6.7,12.7],[13.8,25.8]]){
    layer(54,lo,hi,.034,clear);
    layer(53,lo+.008,hi-.014,-5.201,mirror);
    panel(g,f,[53.74,.173,5.51],[0,lo-.067,-2.627],hall);
    panel(g,f,[53.74,.119,5.55],[0,hi+.056,-2.616],coal);
    for(let i=0;i<=18;i++){
      const u=(i-9)*3;
      panel(g,f,[.021,hi-lo,.132],[u,(hi+lo)/2,-.027],seal);
      if(i===0||i===18)continue;
      panel(g,f,[.019,hi-lo-.029,.068],[u,(hi+lo)/2,-5.171],seal);
      panel(g,f,[.018,.023,5.366],[u,lo+.026,-2.605],chalk);
      for(const d of [-4.491,-.689])panel(g,f,[.138,.033,.197],[u,lo+.034,d],steel);
    }
    for(const side of [-1,1]){
      panel(g,f,[.466,hi-lo,5.391],[side*26.747,(lo+hi)/2,-2.623],seal);
      panel(g,f,[1.226,.101,.267],[0,lo-.014,side===1?-.076:-5.08],steel);
    }
    for(let j=0;j<12;j++){
      const d=-.216-j*.43;
      panel(g,f,[53,.116,.072],[0,hi-.084,d],seal);
      if(j%3!==1)continue;
      for(let i=-6;i<=6;i++){
        const u=i*3.821;
        g.add(new THREE.CylinderGeometry(.093,.114,.21,8),coal,f(u,hi-.124,d));
        g.add(new THREE.CylinderGeometry(.089,.089,.029,8),lamps,f(u,hi-.239,d));
      }
    }
  }
}

// A single cut stone skin around the sparse windows. Wide stone returns
// follow the opening back to its glass. The east sightline has a real room
// through which the tower and the park can be seen.
function facade(g: CityGeometry, a: Point, b: Point, base: number, top: number, slots: Aperture[],
  kit: MuseumKit, deep = false) {
  const {pearl,windows,seal,steel,clear,warm,coal,hall}=kit;
  const f=front(b,a),w=length(a,b);
  const shape=new THREE.Shape();
  const rect=(p:THREE.Path,x:number,y:number,r:number,t:number)=>{
    p.moveTo(x,y);p.lineTo(r,y);p.lineTo(r,t);p.lineTo(x,t);p.closePath();
  };
  rect(shape,-w/2,base,w/2,top);
  for(const [l,r,lo,hi,n=1] of slots){
    const hole=new THREE.Path();
    rect(hole,l-w/2,lo,r-w/2,hi);
    shape.holes.push(hole);
    const u=(l+r-w)/2,h=hi-lo;
    const room=deep&&lo===12.911;
    const d=room?-.675:-.283;
    if(n===0){
      panel(g,f,[r-l+.034,h+.031,.16],[u,(lo+hi)/2,-.281],seal);
      continue;
    }
    // The entrance and shop infills in museumArrival have real door leaves.
    // Only the four low east sheets change. Keep the original frames.
    if (!(deep && (lo===.21 || lo===.167))) {
      wall(g,[planPoint(f,r-w/2,d),planPoint(f,l-w/2,d)],lo,hi,room?clear:windows,undefined,false,l);
    }
    for(let j=0;j<=n;j++){
      const t=room?[0,.237,.475,.65,.83,1][j]:j/n;
      const x=l-w/2+(r-l)*t;
      panel(g,f,[room?.042:.077,h,room?.072:.144],[x,(hi+lo)/2,d+.044],room?seal:steel);
      if(lo<.8 && j%2===0 && j<n) {
        const y=lo+1.225;
        for(const offset of [-.121,.121])panel(g,f,[.046,1.27,.074],[x+offset,y,d+.171],steel);
      }
    }
    for(const y of [lo,hi]){
      panel(g,f,[r-l,.064,.124],[u,y,d+.033],steel);
      if(y===hi&&!room)panel(g,f,[r-l-.183,.054,.072],[u,y-.058,d+.128],warm);
    }
    if(room) {
      // The gallery looking towards the Pearl has a set-back, five-pane
      // picture window. Its broad reveal frames the lower sphere from within.
      const mid=(lo+hi)/2, sill=lo+.046, inner=-1.69;
      const plaster=kit.plaster;
      const place=(x:number,height:number,depth:number)=>[x+u,height,depth] as [number,number,number];
      panel(g,f,[23.8,.408,13.08],place(0,sill-.204,-6.572),hall);
      panel(g,f,[23.8,.438,11.618],place(0,hi+1.185,-7.382),plaster);
      panel(g,f,[23.8,.835,1.673],place(0,hi+.414,-.855),plaster);
      for(const sign of [-1,1]){
        panel(g,f,[.534,h+.34,1.664],place(sign*((r-l)/2+.264),mid,-.892),plaster);
        panel(g,f,[8.62,h+.197,.41],place(sign*((r-l)/2+4.31),mid,inner+.203),plaster);
        panel(g,f,[.27,h+1.94,11.71],place(sign*11.758,mid,-7.415),plaster);
        for(let k=0;k<3;k++){
          panel(g,f,[.053,h,.063],place(sign*((r-l)/2-.027),mid,-.778-k*.361),steel);
          if(sign===1)panel(g,f,[r-l,.043,.054],place(0,hi-.067,-.778-k*.361),steel);
        }
        for(let j=0;j<4;j++){
          const x=sign*(1.729+j*1.773);
          g.add(new THREE.CylinderGeometry(.077,.077,.037,12),steel,f(...place(x,sill+.011,-1.29)));
        }
      }
      panel(g,f,[23.652,1.174,.656],place(0,hi+.587,inner+.305),plaster);
      panel(g,f,[23.669,.302,11.671],place(0,hi+1.111,-7.49),coal);
      for(let k=-14;k<=14;k++){
        const x=k*.767;
        panel(g,f,[.197,.342,11.653],place(x,hi+.821,-7.51),plaster);
        for(const u of [-.156,.156])panel(g,f,[.043,.152,11.612],place(x+u+.38,hi+.853,-7.53),steel);
        if(k%3===0)for(const v of [-3.03,-5.482,-8.176,-10.867]){
          g.add(new THREE.CylinderGeometry(.094,.095,.094,10),warm,f(...place(x+.376,hi+.832,v)));
        }
        if(k%2===0)panel(g,f,[.142,.049,.142],place(x,hi+.444,inner-.015),warm);
      }
    }
  }
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.227,bevelEnabled:false}).translate(0,0,-.227);
  onFace(g,f,geo,pearl);
}

function east(g: CityGeometry, p: Plan, font: Font, kit: MuseumKit) {
  // Measured as fractions of the east wall in the museum's published
  // frontal photograph. The set-back sign tower occupies the last bay.
  const f=front(p[13],p[12]);
  const slots: Aperture[]=[
    [4.285,12.12,.21,8.322,4],[4.285,12.12,10.36,18.49,4],[21.287,22.258,6.64,14.901],
    [21.287,22.258,15.254,18.44],[21.287,22.258,21,24.986],
    [30.533,34.044,6.521,11.034,1],[32.169,36.748,19.773,24.616,3],
    [35.787,38.925,10.576,11.034,1],[40.982,46.502,10.576,11.034,1],
    [40.982,48.381,12.911,17.447,5],[43.174,53.262,19.317,21.016,2],
    [55.179,62.575,7.079,8.41,3],[32.095,38.75,.167,4.97,4],
    [40.858,53.06,.167,4.97,7],[55.129,65.212,.167,4.97,5],
    [1.116,1.523,3.77,8.176,0],[23.474,26.285,3.572,3.879,0],[42.187,44.916,5.87,6.137,0],
  ];
  facade(g,p[12],p[13],.061,27.12,slots,kit,true);
  const u=17.433-length(p[12],p[13])/2;
  const sign:Face=(x,y,d=0)=>f(x+u,y,d+.34);
  panel(g,sign,[6.549,19.48,.166],[0,16.643,-.156],kit.white);
  mapStone(g,sign,5.173,19.295,24.946,kit.white,kit.coal,'banner');
  lettering(g,sign,font,labels.mapMuseum,[0,18.712,.017],5.211,.803,kit.coal,.111);
  // Retain the permanent identity, without a time-limited exhibition date.
  for(const [x,y,w,color] of [[-.3,13.85,3.1,kit.warm],[-1.1,11.12,2.5,kit.coal],[.9,9.857,1.87,kit.red]] as const){
    member(g,color,sign(x-w/2,y-w/2,.036),sign(x+w/2,y+w/2,.036),.08,.748);
  }
  for(const [l,r] of [[-.6,9.315],[14.6,31.7],[34.07,53.42]]){
    const x=-length(p[12],p[13])/2;
    member(g,kit.chalk,f(l+x,3.133,.013),f(r+x,3.652,.013),.036,.042);
  }
}

function signalTower(g: CityGeometry, kit: MuseumKit) {
  const shaft=plan.shaft as Plan;
  const {steel,coal,pearl,bulbs}=kit;
  g.extrude({points:shaft},27.072,8.194,coal);
  sides(shaft,(a,b,_,w)=>{
    const face=front(a,b);
    for(let j=0;j<58;j++)panel(g,face,[w,.073,.17],[0,27.167+j*.14,.069],steel);
    if(w>12 && face(0,0,1)[0]<face(0,0)[0]){
      mapStone(g,face,w,35.24,49,pearl,bulbs,'river');
      panel(g,face,[2.74,1.952,.112],[w*.279,28.112,.192],steel);
    } else if(w>12) {
      // The garden face is flush to the roof. The two narrow elevations
      // keep their dark louvre bands below the plan cut-outs.
      panel(g,face,[w,4.684,.279],[0,29.394,.089],pearl);
      mapStone(g,face,w,31.689,49,pearl,bulbs,'east');
    } else mapStone(g,face,w,35.247,49,pearl,bulbs,'gallery');
  });
  g.extrude({points:shaft},48.756,.228,pearl);
  for(const intake of plan.fans as Plan[]){
    g.extrude({points:intake},48.981,.086,coal);
    const f=front(intake[0],intake[1]);
    for(let j=0;j<10;j++)panel(g,f,[.066,.077,7.275],[(j-4.5)*.242,49.102,3.612],steel);
  }
}

function roof(g: CityGeometry, ring: Plan, kit: MuseumKit) {
  const {pearl,outside,steel,seal,clear,grey,green,leaves,dark,glass}=kit;
  g.extrude({points:ring},26.901,.199,outside);
  sides(ring,(a,b,_,w)=>{
    const face=front(a,b);
    panel(g,face,[w,.219,.319],[0,27.122,-.057],pearl);
    if (w>7 && a[1]>-45 && b[1]>-45)guardRail(g,face,w,27.111,clear,steel,-.464,1.16);
  });
  for(const p of [plan.northWing,plan.southWing] as Plan[]){
    g.extrude({points:p},27.052,2.828,pearl);
    sides(p,(a,b,_,w)=>{
      if(w>8)panel(g,front(a,b),[w*.823,.573,.085],[.012,28.123,0],seal);
    });
  }
  sides(plan.whiteCafe as Plan,(a,b,i,w)=>{
    const f=front(a,b);
    if(i===1){
      panel(g,f,[w,2.72,.275],[0,28.434,-.069],pearl);
    } else {
      wall(g,[a,b],27.08,29.756,glass,undefined,false);
      const n=Math.round(w/2.347);
      for(let j=0;j<n;j++)panel(g,f,[.066,2.623,.135],[w*(j/n-.5),28.362,.039],steel);
    }
  });
  g.extrude({points:plan.roofFascia as Plan},29.613,.467,pearl);
  g.extrude({points:plan.centralSkylight as Plan},30.079,.15,grey);
  for(let i=0;i<=8;i++)g.box([.091,.185,16.16],[-17.47+i*13.49/8,30.224,4.96],steel);
  for(let j=0;j<=5;j++)g.box([13.49,.168,.105],[-10.73,30.237,-3.07+j*16.06/5],steel);
  for(const x of [-704.1,-680.4])for(const s of [-1,1]){
    const z=4.7+s*(x< -700 ? 7.24:11.813);
    g.box([1.41,.318,1.34],[x+680,30.215,z],steel);
    g.box([1.166,.116,1.082],[x+680,30.377,z],grey);
  }
  for(const p of [...plan.beds,plan.greenPocket] as Plan[]){
    g.extrude({points:p},27.055,.469,pearl);
    g.extrude({points:p},27.522,.373,green);
  }
  for(const [x,z,h] of [[30.84,4.4,4.42],[26.711,5.082,3.95],[28.79,8.969,5.17],[33.8,10.69,4.383],
    [29.81,12.85,4.973],[-5.97,-24.65,3.11],[-7,-42.1,2.56],[-27.64,43.822,2.784]]){
    tree(g,[x,27.542,z],h,h*.401,dark,leaves);
  }
  signalTower(g,kit);
}

export function museumPudong(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,finish,group}=block('Museum of Art Pudong',[-680,1464],lots,material);
  const kit=finishes(finish);
  const p=plan.outline as Plan,lo=plan.ground as Plan;
  g.extrude({points:lo},-.128,.264,kit.pearl);
  glassHalls(g,front(p[1],p[0]),kit);
  east(g,p,font,kit);
  for(let i=1;i<19;i++){
    if(i===12)continue;
    const a=p[i],b=p[i+1];
    if (i===6 || i===7){
      const w=length(a,b);
      const slots:Aperture[]=[[.19,w-.19,.235,5.435,i===6?8:9],[.19,w-.19,6.675,11.734,i===6?8:9],
        [.19,w-.19,13.75,18.69,i===6?8:9],[.19,w-.19,20.596,25.731,i===6?8:9]];
      facade(g,a,b,.075,27.12,slots,kit);
    }else if(i===3){
      facade(g,a,b,.073,27.12,[[1.16,7.74,6.665,9.868,4]],kit);
    }else if(i===9||i===11) {
      const w=length(a,b);
      const start=i===9?.95:3.18;
      facade(g,a,b,.074,27.112,[[start,start+2.44,.147,12.92,1],[start,w-2.44,15.663,18.47,i===9?8:10]],kit);
      const face=front(b,a);
      member(g,kit.chalk,face(-w*.488,2.16,.015),face(w*.438,25.71,.015),.027,.091);
    }else wall(g,[b,a],.058,27.115,kit.pearl,undefined,false);
  }
  facade(g,p[19],p[0],9.9,27.123,[[2.5,9.6,19.8,23.45,3],[4.3,8,14.1,15.56,2],[9.2,13.1,10.22,11.64,1]],kit);
  wall(g,[lo[20],lo[19]],.081,9.91,kit.pearl,undefined,false);
  facade(g,lo[20],lo[21],.074,9.92,[[.555,4.954,6.646,9.837,3]],kit);
  wall(g,[lo[0],lo[21]],.082,9.92,kit.pearl,undefined,false);
  g.extrude({points:[lo[0],lo[21],lo[20],lo[19]]},9.864,.185,kit.chalk);
  roof(g,p,kit);
  museumYards(g,p,kit);
  return group();
}
