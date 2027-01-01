import { between, localFace, offsetPoint, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { clearOfBays } from './space-shanghai-huabin-garden-bays-plan';
import { cornerKerb, cornerLevel, courtTurns } from './space-shanghai-huabin-garden-elbows';
import { fitnessPots } from './space-shanghai-huabin-garden-fitness-plan';
import { garageMouth } from './space-shanghai-huabin-garden-garage';
import { wellGrove } from './space-shanghai-huabin-garden-well';
import { wellParking } from './space-shanghai-huabin-garden-well-plan';
import { parkingBays } from './space-shanghai-huabin-garden-layout';
import {
  bend, bendArc, bendCurb, bendRoad, courtLevel, courtParking, courtParkingLevel,
  drives, lane, lawn, walkWidth, walks, westBayJoint, width,
} from './space-shanghai-huabin-garden-paths';
import {
  clearOfApron, courtPoint, courtTrees, glassRoof, hallIsland, hallIslandLevel, northApron, plantingSpace,
  northLevel, pots, steppingStones, stoneLevel,
} from './space-shanghai-huabin-garden-plan';
import { contains } from './space-shanghai-sightlines';
import { leaf, Plants } from './space-xuhui-botany';
import { offset, ring } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading, pathDistance } from './space-xuhui-survey';

// Carry the stone edge around the change in carriageway width. The hedge
// recedes a little behind the curve, with a low fringe on the street side.
function entranceBend(p: Plot, plants: Plants) {
  for(const {road,curb} of courtTurns) {
    p.slab('asphalt',road,lawn-.028,cornerLevel);
    p.slab('curb',curb,lawn-.046,cornerKerb);
  }
  p.slab('asphalt',bendRoad,lawn-.021,lane);
  p.slab('curb',bendCurb,lawn-.053,lane-.018);
  const inner=bendArc(), outer=bendArc(.27);
  for (let i=2;i<inner.length;i+=3)
    p.stick('slate',inner[i],outer[i],lane-.018,.007,.019);
  const bed=bendArc(1.37);
  const entry=heading(drives[0].at(-2)!,bend), exit=heading(bend,drives[1][1]);
  for (let j=1;j<=8;j++) bed.unshift(offset(...bend,entry,-j,width(0)/2+1.37));
  for (let j=1;j<=13;j++) bed.push(offset(...bend,exit,j,width(1)/2+1.37));
  for (const [j,[x,z]] of bed.entries()) {
    if(!clearOfBays([x,z],1.03)) continue;
    if (j<9 || j>23 || j%3===1)
      plants.bush(x,lawn,z,.75+.13*p.random(),.56+.18*p.random(),j>21 && j<28);
    plants.tuft(leaf.blade,x,lawn,z,1.86,.32+.11*p.random(),3,.25);
  }
}

// The street-level photograph resolves the green-grey rectangle in
// the aerial as four bays of glass on a low dark brick upstand.
function roof(p: Plot) {
  const {pt,yaw,width:w,depth:d,height}=glassRoof;
  const at=localFace(...pt,yaw);
  const box=(key:string,u:number,h:number,v:number,a:number,b:number,c:number) =>
    p.box(key,...at(u,northLevel+h,v),a,b,c,yaw);
  const sill=.868,head=height-.106,mid=(sill+head)/2,post=head-sill;
  const x=(w-.117)/2,z=(d-.117)/2;
  box('masonry',0,.354,0,w,.913,d);
  box('slate',0,sill-.035,0,w+.057,.071,d+.057);
  // Keep the roof as the only overhead pane. A closed box would draw
  // a second tinted reflection below it and across the brick sill.
  const pane=(a:number,b:number,h:number)=>at(a,northLevel+h,b);
  for (const side of [-1,1]) {
    p.quad('glass',pane(-side*x,side*z,sill),pane(side*x,side*z,sill),
      pane(side*x,side*z,head),pane(-side*x,side*z,head));
    p.quad('glass',pane(side*x,side*z,sill),pane(side*x,-side*z,sill),
      pane(side*x,-side*z,head),pane(side*x,side*z,head));
    for (let i=-2;i<=2;i++) {
      const end=Math.abs(i)===2,u=i*x/2;
      box('frame',u,mid,side*z,end?.127:.095,post,.127);
      box('flash',u,mid,side*(z+.067),.036,post-.012,.011);
    }
    for (const v of [-z/3,z/3]) box('frame',side*x,mid,v,.103,post,.066);
    for (const h of [sill+.036,1.966,head-.035]) {
      box('frame',0,h,side*(z+.014),w,.103,.109);
      box('frame',side*(x+.014),h,0,.109,.103,d-.06);
      box('flash',0,h+.037,side*(z+.078),w+.019,.019,.021);
    }
  }
  box('glass',0,head+.072,0,w+.173,.034,d+.219);
  for (let i=-2;i<=2;i++) box('frame',i*(w+.163)/4,head+.042,0,.052,.121,d+.273);
  for (let i=-1;i<=1;i++) box('frame',0,head+.044,i*(d+.214)/2,w+.211,.124,.057);
}

// Rounded standards in warm pots stand by the entrance and play area.
function planters(p: Plot, plants: Plants, places:typeof pots) {
  for (const [[x,z],y] of places) {
    p.lathe('pot',x,z,[[.286,y-.036],[.311,y+.084],[.411,y+.509],
      [.449,y+.517],[.449,y+.594],[.378,y+.594],[.372,y+.541]],14);
    p.slab('earth',ring(x,z,.381,14),y+.516,y+.567);
    p.pole('bark-ridge',x,z,y+.557,y+1.47,.074,6);
    const height=.92+.33*p.random();
    plants.bush(x,y+.804,z,.548,.86*height);
    plants.bush(x,y+1.22,z,.441,.72*height);
  }
}

function grove(p: Plot, plants: Plants) {
  for (const [i,[x,z,h,r]] of courtTrees.entries()) {
    const island=contains(hallIsland,x,z), y=island?hallIslandLevel:lawn;
    plants.tree(i%4===2?'lime':i%3?'camphor':'plane',x,y,z,h,r,false,i===6 || i===1 || island);
    for (let j=0;j<4;j++) {
      const [u,v]=offset(x,z,i+j*1.63,.68+.33*p.random(),0);
      if (!clearOfApron([u,v],.83)) continue;
      if (walks.some((path,k)=>pathDistance(u,v,path)<walkWidth(k)/2+.86)) continue;
      if (drives.some((path,k)=>pathDistance(u,v,path)<width(k)/2+.96)) continue;
      if (island && !contains(hallIsland,u,v)) continue;
      plants.tuft(j===1?leaf.silver:leaf.privet,u,y,v,1.39,.53+.28*p.random(),4,.21);
    }
  }
  // Follow the three existing lawn terraces. Leave the walking line
  // open on both ends and keep the broad centre free of planting.
  for (let i=0;i<24;i++) {
    const t=.498+i*.057, c=Math.cos(t),s=Math.sin(t);
    const at=(r:number)=>courtPoint(r*c,6+r*s);
    const [x,z]=at(11.82+.31*p.random());
    plants.bush(x,lawn,z,.82+.183*p.random(),.75+.63*p.random(),i>=8 && i<=13);
    const [u,v]=at(12.82+.43*p.random());
    if (i%3) plants.tuft(leaf.privet,u,lawn,v,1.76,1.02+p.random()*.54,5,.202);
    if (i<2 || i===23) continue;
    const [a,b]=at(10.673);
    plants.tuft(leaf.blade,a,courtLevel+.533,b,.72,.154+.084*p.random(),3,.117);
  }
  const edge: Point[]=[[-5121.56,12460.7],[-5121.47,12464.6],[-5121.7,12469.01]];
  for (let i=1;i<edge.length;i++) for (let k=0;k<5;k++) {
    const [x,z]=between(edge[i-1],edge[i],k/5);
    plants.bush(x,lawn,z,.646,.553+.19*p.random());
  }
}

// Direction arrows on the through lane and on both arms of the
// turnaround. The two-way section keeps its yellow centre dashes.
function loopMarkings(p:Plot) {
  const arrow=(a:Point,b:Point,t:number,side=0)=>{
    const yaw=heading(a,b);
    const f=localFace(...offset(...between(a,b,t),yaw,0,side),yaw);
    const y=lane+.007;
    p.quad('mark',f(-1.66,y,-.075),f(-1.66,y,.075),f(.51,y,.075),f(.51,y,-.075));
    p.tri('mark',f(.51,y,-.298),f(.51,y,.298),f(1.69,y));
  };
  const main=drives[3],loop=drives[14];
  arrow(main[9],main[8],.34,1.52);
  arrow(main[11],main[12],.38,1.52);
  arrow(main[12],main[11],.62,1.52);
  arrow(loop[2],loop[3],.4);
  arrow(loop[17],loop[18],.52);
}

// Low clusters beside the western fork, the leaf-shaped widening and
// the open grass under the pavilion trees. Keep the sight line across
// the island and the walking width over the turf joints.
function loopPlanting(plants:Plants) {
  const groups=[
    [-5178.4,12352.66,.88,.86],[-5179.63,12353.56,.62,.51],[-5178.99,12354.63,.93,.73],
    [-5180,12357.34,1.34,1.19],[-5178.77,12358.15,1.06,.78],[-5180.87,12358.63,.94,.62],
    [-5173,12343.08,.554,.38],[-5171.1,12342.88,1.02,.84],[-5170.12,12342.57,.863,.602],
    [-5167.7,12341.36,.74,.528],[-5168.2,12342.15,1.02,.881],[-5165.1,12341.4,1.06,.76],
    [-5143,12351.16,.585,.446],[-5144.7,12351.44,1.08,.759],[-5146.6,12350.8,.92,.621],
    [-5148.5,12350.79,1.11,.83],[-5151.12,12341.87,.82,.583],[-5152.7,12341.14,1.17,.712],
  ];
  for(const [i,[x,z,r,h]] of groups.entries()) {
    if (!plantingSpace([x,z],r,1.15*r) || !clearOfApron([x,z],r+.24)) continue;
    plants.bush(x,lawn,z,r,h,i%5===2);
    plants.tuft(i%3===0 ? leaf.silver : leaf.blade,x,lawn,z,1.93*r,h*.61,4,.19);
  }
}

export function courts(p: Plot) {
  const plants=new Plants(p);
  p.surface('slate','concrete',0x676f78,.04,.81,.028);
  p.surface('pot','concrete',0xa45f47,.03,.78,.021);
  p.surface('island','verge',0x657846,0,.93,.006);
  p.surface('glass','curtain',0x45665e,.29,.244,.019,true);
  p.paint('frame',0x414847,.39,.425,.023);
  p.paint('flash',0x7c8380,.57,.313,.015);
  exteriorFinish(p.paint('masonry',0x795448,.033,.86,.017),'brick');
  entranceBend(p,plants);
  parkingBays(p,[...courtParking,...wellParking],courtParkingLevel);
  for(const face of westBayJoint) p.tri('asphalt',...face);
  p.slab('island',hallIsland,lawn-.042,hallIslandLevel);
  p.strip('curb',[...hallIsland,hallIsland[0]],hallIslandLevel+.008,.16);
  for (const step of steppingStones) p.slab('curb',step,lawn-.028,stoneLevel);
  // Keep the dark inlay on the stone, including the two tight returns
  // at the street. A centred stripe would project above the drive.
  const edge=[northApron.at(-1)!,...northApron,northApron[0]];
  const inset=northApron.map((_,i)=>offsetPoint(edge,i+1,i===2 || i===3 ? .284 : .192));
  p.slab('slate',northApron,lawn-.037,northLevel-.006);
  p.slab('flags',inset,northLevel-.006,northLevel);
  roof(p);
  planters(p,plants,pots);
  grove(p,plants);
  loopMarkings(p);
  loopPlanting(plants);
  garageMouth(p,plants);
  wellGrove(p,plants);
  planters(p,plants,fitnessPots);
  plants.flush();
}
