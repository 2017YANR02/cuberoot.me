import { between, length, localFace, offsetPoint, type Plan } from './space-shanghai-block';
import { gardenBankReturn } from './space-shanghai-huabin-garden-bank';
import { pendant, shelter } from './space-shanghai-huabin-garden-court';
import { fitnessLanding } from './space-shanghai-huabin-garden-fitness';
import { parkingBays } from './space-shanghai-huabin-garden-layout';
import { pocketGarden } from './space-shanghai-huabin-garden-leaf';
import { border, lawn } from './space-shanghai-huabin-garden-paths';
import { pavilionTrim } from './space-shanghai-huabin-garden-trim';
import {
  parkingLip, southLevel, southLink, southWalk, southWidth, westCourtPoint, westParking, westPaths, westShelter,
} from './space-shanghai-huabin-garden-west-court-plan';
import {
  coverRidge, coverSill, runDepth, runEdge, westApron, westApronLevel, westCovers,
  westGrade, westLip, westPoint, westRails, westRailTop, westTrees, westYaw,
} from './space-shanghai-huabin-garden-west-plan';
import { leaf, Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// A narrow ribbed strip and two smooth side runs. The ribs are flush
// inserts. The image only shows the surface and the railing on each side.
function passage(p:Plot) {
  const at=localFace(...westPoint(0,0),westYaw);
  const point=(u:number,v:number,h=0)=>at(u,westGrade(v)+h,v);
  p.slab('asphalt',westApron,lawn-.029,westApronLevel);
  p.slab('flags',westLip.points,lawn-.028,westLip.level);
  const band=(key:string,left:number,right:number,start:number,end:number,dy=0)=>{
    p.quad(key,point(left,start,dy),point(left,end,dy),point(right,end,dy),point(right,start,dy));
  };
  const edge=runEdge;
  band('curb',-edge,edge,0,runDepth);
  p.quad('curb',point(-edge,0,-.034),point(-edge,0),point(edge,0),point(edge,0,-.034));
  p.quad('curb',point(edge,runDepth),point(edge,runDepth,-.073),point(edge,0,-.073),point(edge,0));
  band('slate',-.464,.464,.083,runDepth-2.28,.002);
  for(let i=0;i<35;i++) {
    const v=.097+.349*i;
    band('stone',-.449,.449,v,v+.313,.0046);
  }
  for(const side of [-1,1]) {
    const centre=side*.741;
    band('stone',centre-.238,centre+.238,.093,runDepth-2.271,.003);
    for(let i=0;i<11;i++) {
      const v=1.14*i+.41;
      band('slate',centre-.237,centre+.237,v,v+.017,.005);
    }
  }
  for(const path of westRails) {
    p.slab('curb',border(path,.192),lawn-.031,westApronLevel+.174);
    p.slab('slate',border(path,.201),westApronLevel+.173,westApronLevel+.202);
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],n=Math.ceil(length(a,b)/1.42)*5;
      p.stick('silver',a,b,westApronLevel+.336,.033,.033);
      p.stick('silver',a,b,westRailTop-.026,.052,.052);
      for(let j=i===1?0:1;j<=n;j++) {
        const [x,z]=between(a,b,j/n);
        const column=j%5===0;
        p.pole('silver',x,z,westApronLevel+(column?.195:.326),westRailTop-.023,column?.052:.022,5);
        if(column) p.box('silver',x,westApronLevel+.221,z,.086,.041,.086,westYaw);
      }
    }
  }
}

// The pale panels line up in pairs behind the parking rows. Use opaque
// frosted panes where the aerial does not resolve the space beneath.
function covers(p:Plot) {
  for(const {centre,yaw,width,depth} of westCovers) {
    const f=localFace(...centre,yaw);
    const x=width/2,z=depth/2,sill=coverSill,ridge=coverRidge,edge=sill+.246;
    p.box('stone',...f(0,(lawn+sill)/2-.03),width-.095,sill-lawn+.06,depth-.095,yaw);
    p.box('slate',...f(0,sill),width,.068,depth,yaw);
    for(const s of [-1,1]) {
      p.quad('frame',f(s*x,sill,s*z),f(s*x,sill,-s*z),f(s*x,edge,-s*z),f(s*x,edge,s*z));
      p.tri('frame',f(s*x,edge,s*z),f(s*x,edge,-s*z),f(s*x,ridge));
      p.quad('frame',f(-s*x,sill,s*z),f(s*x,sill,s*z),f(s*x,edge,s*z),f(-s*x,edge,s*z));
      p.quad('frost',f(-s*x,edge,s*z),f(s*x,edge,s*z),f(s*x,ridge),f(-s*x,ridge));
      p.box('frame',...f(0,edge,s*z),width+.088,.066,.087,yaw);
      for(let j=-2;j<=2;j++) {
        const u=j*x/2;
        p.beam('frame',f(u,ridge),f(u,edge,s*z),.066,4,.038);
        p.box('frame',...f(u,sill+.12,s*z),.048,.243,.058,yaw);
      }
    }
    p.box('frame',...f(0,ridge),width+.088,.081,.088,yaw);
  }
}

function edging(p:Plot) {
  // Split the pale course at the T junction. The asphalt continues
  // through to the outer edge of the drive without a raised threshold.
  const line=(path:Plan,d:number)=>path.map((_,i)=>offsetPoint(path,i,d));
  const trim=(edge:Plan,y:number,span:number)=>{
    p.strip('stone',edge,y+.004,span);
    const inner=line(edge,-span*.494),outer=line(edge,span*.494);
    for(let i=1;i<edge.length;i++) {
      const n=Math.ceil(length(edge[i-1],edge[i])/.867);
      for(let k=0;k<n;k++) {
        const cut=(a:Plan)=>between(a[i-1],a[i],(k+.5)/n);
        p.stick('slate',cut(inner),cut(outer),y+.005,.004,.016);
      }
    }
  };
  for(const side of [-1,1]) {
    const edge=line(southWalk,(southWidth/2-.093)*side);
    if(side>0) edge[0]=between(edge[0],edge[1],.304);
    trim(edge,southLevel,.171);
    const arm=line(southLink.slice(0,3),side*.963);
    arm[0]=between(arm[0],arm[1],side<0?.156:.534);
    arm[2]=between(arm[2],arm[1],side<0?.282:.225);
    trim(arm,lawn+.05,.143);
  }
  const {points,level}=parkingLip;
  p.slab('curb',points,lawn-.019,level);
  for(let i=1;i<9;i++) p.stick('stone-edge',between(points[0],points[1],i/9),
    between(points[3],points[2],i/9),level+.001,.005,.015);
}

function plantedEdges(p:Plot,plants:Plants) {
  // Low privet along the rear edge of the parked cars, with an opening
  // for the lamp and the short path to the front of the pavilion.
  const rear=parkingLip.points.slice(0,2).map((_,i,line)=>offsetPoint(line,i,-.674));
  for(let i=0;i<14;i++) {
    const [x,z]=between(rear[0],rear[1],(i+.5)/14);
    plants.tuft(i%6?leaf.privet:leaf.blade,x,lawn,z,1.034,.592+.23*p.random(),4,.173);
  }
  for(const [u,v,r,h] of [
    [5.14,-2.94,.737,.54],[5.571,-1.17,.748,.645],[5.137,1.465,.835,.58],
    [6.54,2.035,.656,.619],[5.341,5.52,.71,.64],[3.14,5.389,.677,.54],
    [1.92,5.976,.86,.64],[-4.953,5.963,.815,.61],[-5.31,3.398,.76,.53],
    [-6.71,2.26,.878,.624],[-6.52,.816,.683,.567],[-7.75,.372,.793,.492],
    [-5.11,7.82,.702,.56],[-8.5,7.583,.73,.664],[-9.87,8.117,.668,.577],
    [-8.64,14.51,1.046,.845],[-6.873,13.875,1.114,.765],[-4.517,14.37,.994,.672],
    [-2.387,14.59,1.086,.794],[-.17,14.479,.979,.868],[1.097,14.267,.844,.58],
  ]) {
    const [x,z]=westCourtPoint(u,v);
    plants.bush(x,lawn,z,r,h);
    plants.tuft(leaf.privet,x,lawn,z,r*1.84,h*.87,4,.181);
  }
}

export function gardenWest(p:Plot) {
  p.surface('stone','concrete',0xa7a7a1,.052,.79,.035);
  p.surface('slate','concrete',0x585e61,.033,.79,.023);
  p.surface('frost','glazing',0x758488,.279,.295,.027);
  p.paint('frame',0x52595a,.397,.469,.027);
  p.paint('silver',0x939796,.544,.418,.046);
  passage(p);
  covers(p);
  parkingBays(p,[westParking]);
  for(const {points,level,key} of westPaths) p.slab(key,points,lawn-.027,level);
  shelter(p,...westShelter);
  pendant(p,westShelter[0]);
  pavilionTrim(p,[westShelter]);
  edging(p);
  const plants=new Plants(p);
  for(const [i,[x,z,h,r]] of westTrees.entries()) {
    plants.tree(i%3===2?'lime':'camphor',x,lawn,z,h,r,false,true);
    for(let j=0;j<5;j++) {
      const a=i*2.48+j*1.26;
      plants.tuft(j===2?leaf.silver:leaf.privet,x+.44*Math.cos(a),lawn,z+.44*Math.sin(a),
        .843,.368+.248*p.random(),4,.22);
    }
  }
  // The west strip is open grass with a few low clusters. Keep the
  // centre bare and the taller plants against the shaded margins.
  for(const [u,v,r] of [[-2.63,1.21,.69],[-5.16,2.47,.95],[-6.71,2.19,.89],
    [-7.59,3.43,.82],[-8.17,4.31,.72],[-4.38,13.55,.65],[-5.33,14.45,.72]]) {
    const [x,z]=westPoint(u,v);
    plants.bush(x,lawn,z,r,.432+.396*p.random());
    plants.tuft(leaf.privet,x,lawn,z,r*1.91,.279+.172*p.random(),4,.173);
  }
  for(let i=0;i<63;i++) {
    const angle=2.4*i,r=1.35+2.35*p.random();
    const [x,z]=westPoint(-6.16+r*Math.cos(angle),7.35+r*1.44*Math.sin(angle));
    plants.tuft(i%4?leaf.blade:leaf.silver,x,lawn,z,.52+.61*p.random(),.106+.12*p.random(),3,.23);
  }
  fitnessLanding(p,plants);
  plantedEdges(p,plants);
  pocketGarden(p,plants);
  gardenBankReturn(p,plants);
  plants.flush();
}
