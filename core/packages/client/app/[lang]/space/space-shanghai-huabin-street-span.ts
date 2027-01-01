import { avenueOrigin } from './space-shanghai-huabin-street-avenue-axis';
import { longtengLanding } from './space-shanghai-huabin-street-landing';
import { eastGables } from './space-shanghai-huabin-street-gables';
import { roadJoint } from './space-shanghai-huabin-street-grade';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import {
  bridgehead, driveEnd, northApproach, spanDriveToe, spanEnd, spanFootSections, spanRailSections,
  spanSection, spanSides, spanStart,
  spanStations, spanWalkPoint, spanWalks,
  spanWalkWidth, walkEnds, type SpanSide,
} from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Longteng Avenue's two trusses leave the centre of the bridge open.
// Heights and span from sbp's project sheet. See huabin-street.md.
type Section = [x:number,y:number,halfWidth:number,depth:number];
function girder(p:Plot,key:string,zs:number[],section:(z:number)=>Section) {
  let last:Vec3[]=[];
  for(const z of zs) {
    const [x,y,r,d]=section(z);
    const a:Vec3[]=[[x-r,y,z],[x+r,y,z],[x+r,y-d,z],[x-r,y-d,z]];
    if(!last.length)p.quad(key,a[0],a[1],a[2],a[3]);
    else for(let i=0;i<4;i++){
      const j=(i+1)%4;
      p.quad(key,last[i],a[i],a[j],last[j]);
    }
    last=a;
  }
  p.quad(key,last[3],last[2],last[1],last[0]);
}
function intervals(z:number[],step:number,draw:(a:number,b:number)=>void) {
  for(let i=1;i<z.length;i++){
    const a=z[i-1],span=z[i]-a,n=Math.ceil(span/step);
    for(let j=0;j<n;j++)draw(a+j*span/n,a+(j+1)*span/n);
  }
}

const peak=12046.85, arm=28.58;
// Adjacent OSM strips end perpendicular to their respective tangents.
// Check the deck ends as well as the crest. The approaches are flat,
// while a centreline inside the bridge follows the sloping deck.
function join(p:Plot,side:SpanSide,z:number,kind:'bike'|'drive') {
  const cycle=kind==='bike';
  const start=cycle?walkEnds[side][0]:driveEnd(side,false);
  const end=cycle?walkEnds[side][5]:driveEnd(side,true);
  const at=(v:number)=>{
    if(v>=start&&v<=end)return spanSection(side,v)[kind];
    const approach=bridgehead(side,v>end,v);
    return cycle?approach.bike:approach.motor;
  };
  const {x,y}=at(z);
  const tri=roadJoint([x,z>start&&z<end?y:-.64,z],at(z-.01),at(z+.01),cycle?1:4);
  if(tri)p.tri(cycle?'paving':'patch',...tri);
}
function truss(p:Plot,side:SpanSide) {
  const zs=[...spanStations,peak,peak-arm,peak+arm,peak-arm*.76,peak+arm*.76].sort((a,b)=>a-b);
  const axis=(z:number)=>spanSection(side,z);
  const apex=axis(peak), crown=apex.drive.y+10.6;
  // A narrow closure beneath the truss links the separate deck edges.
  // The cycle track is lower than the carriageway at midspan.
  girder(p,'sill',spanStations,z=>{
    const {drive,bike,rib,gap}=axis(z);
    return [rib,Math.min(drive.y,bike.y)-.074,Math.max(.092,gap*.5+.076),.348];
  });
  const chord=(z:number):Section=>{
    const {drive,bike,rib,half}=axis(z);
    const f=Math.abs(z-peak)/arm;
    const h=drive.y+Math.max(.26,1.31-Math.abs(f-.76)*1.47);
    return [rib,h,half,h-Math.min(drive.y,bike.y)+.45];
  };
  girder(p,'sill',zs,chord);
  girder(p,'alloy',zs,z=>{
    const [x,y,half]=chord(z);
    return [x,y+.055,half+.023,.084];
  });
  girder(p,'alloy',zs.filter(z=>Math.abs(z-peak)<=arm+.001),z=>{
    const end=axis(peak+(z<peak?-arm:arm)),low=end.drive.y+.963;
    const f=Math.abs(z-peak)/arm;
    const half=apex.half+(end.half-apex.half)*f;
    return [apex.rib+(end.rib-apex.rib)*f,crown+(low-crown)*f,
      Math.max(.142,half+.095*(1-f)),.786+.71*Math.sin(f*Math.PI)];
  });
  // A single vertical web at the apex of each triangular opening.
  girder(p,'alloy',[peak-.565,peak+.565],z=>[axis(z).rib,crown-.45,apex.half,10.148]);
  const posts=zs.filter(z=>Math.abs(z-peak)<arm*.78);
  for(const h of [.414,.57,.731,.895,1.071]) {
    const at=(z:number):Vec3=>{
      const {drive,rib}=axis(z);
      return [rib,drive.y+h,z];
    };
    intervals(posts,3.08,(a,b)=>{
      p.beam('rail',at(a),at(b),h===1.071 ? .062 : .034);
      if(h===1.071)p.box('rail',at(a)[0],at(a)[1]-.428,a,.067,.88,.061);
    });
  }
}

function walk(p:Plot,side:SpanSide) {
  const ends=spanFootSections(side);
  for(const z of [walkEnds[side][2],walkEnds[side][3]])join(p,side,z,'bike');
  girder(p,'sill',ends,z=>{
    const {bike}=spanSection(side,z);
    return [bike.x+side*spanWalkWidth/2,bike.y-.026,bike.scale+spanWalkWidth/2,.453];
  });
  // The bright paving is above the black cycle track. Close the reveal
  // on both sides without drawing a second road surface over either lane.
  for(let i=1;i<ends.length;i++){
    const a=ends[i-1],b=ends[i];
    for(const d of [-.008,spanWalkWidth]){
      const l=spanWalkPoint(side,a,d),r=spanWalkPoint(side,b,d);
      const low=([x,y,z]:Vec3):Vec3=>[x,y-.152,z];
      if((d>0)===(side>0))p.quad('edge',l,r,low(r),low(l));
      else p.quad('edge',r,l,low(l),low(r));
    }
  }
  const railAt=(z:number,y:number):Vec3=>{
    const [x,h]=spanWalkPoint(side,z,spanWalkWidth-.03);
    return [x,h+y,z];
  };
  for(const stations of spanRailSections(side))deckRail(p,stations,railAt);
}

export function deckRail(p:Plot,stations:number[],at:(z:number,y:number)=>Vec3,finish='rail',end=true) {
  intervals(stations,2.21,(a,b)=>{
    p.beam(finish,at(a,.01),at(a,1.139),.073,5);
    for(let i=0;i<8;i++){
      const y=.109+i*.147;
      p.beam(finish,at(a,y),at(b,y),i===7 ? .056 : .027);
    }
  });
  const last=stations[stations.length-1];
  if(end)p.beam(finish,at(last,.01),at(last,1.139),.073,5);
}

function road(p:Plot,side:SpanSide) {
  const at=(z:number)=>spanSection(side,z).drive;
  const k=side<0 ? 12047 : 12047.2;
  join(p,side,k,'drive');
  girder(p,'sill',spanStations,z=>{
    const {x,y,scale}=at(z);
    return [x,y-.068,4*scale,.54];
  });
  const mark=(a:number,b:number,w:number,d:number)=>{
    const pt=(z:number,q:number):Vec3=>{
      const {x,y,scale,crossfall}=at(z);
      return [x+scale*q,y+.026+q*crossfall,z];
    };
    p.quad('line',pt(a,d-w),pt(b,d-w),pt(b,d+w),pt(a,d+w));
  };
  for(const d of [-3.74,3.74]){
    // Follow the oblique crest along its actual high point.
    const a=at(k-.01),b=at(k+.01);
    const z0=k-.5*d*(a.slope/a.scale+b.slope/b.scale);
    const peakAt=(q:number):Vec3=>[at(z0).x+at(z0).scale*q,at(k).y+.026,z0];
    const l=d-.066,r=d+.066;
    p.quad('line',spanDriveToe(side,false,l),peakAt(l),peakAt(r),spanDriveToe(side,false,r));
    p.quad('line',peakAt(l),spanDriveToe(side,true,l),spanDriveToe(side,true,r),peakAt(r));
  }
  for(let z=spanStart+3;z<spanEnd-3;z+=6)mark(z,z+2.91,.073,0);
}

// The west cycle track and the carriageway crest at different stations.
// Close each side of the rib to its own level. Only this side of the
// surveyed road leaves a continuous strip wide enough for planting.
function westVerge(p:Plot,plants:Plants) {
  const ledge=(z:number,cycle:boolean):Section=>{
    const {drive,bike,inner,outer,rib,half}=spanSection(-1,z);
    const edge=cycle ? outer : inner, back=rib+(cycle ? -half : half);
    const y=(cycle ? bike.y : drive.y)+.118;
    return [(edge+back)/2,y,Math.abs(edge-back)/2+.004,y-Math.min(bike.y,drive.y)+.087];
  };
  for (const cycle of [true,false])girder(p,'edge',spanStations,z=>ledge(z,cycle));
  girder(p,'verge',spanStations,z=>{
    const [x,y,w]=ledge(z,true);
    return [x,y+.031,w-.066,.073];
  });
  intervals(spanStations,1.01,(a,b)=>{
    const z=(a+b)/2,[x,y,w]=ledge(z,true);
    plants.tuft(leaf.blade,x,y+.036,z,w*2.11,.267+.106*p.random(),4,.166);
  });
}

function median(p:Plot,plants:Plants) {
  const strip=(z:number):Section=>{
    const {drive:a}=spanSection(-1,z), {drive:b}=spanSection(1,z);
    const west=a.x+4*a.scale,east=b.x-4*b.scale;
    return [(west+east)/2,(a.y+b.y)/2+.131,(east-west)/2+.016,.681];
  };
  girder(p,'edge',spanStations,strip);
  girder(p,'verge',spanStations,z=>{
    const [x,y,w]=strip(z);
    return [x,y+.188,w-.111,.189];
  });
  intervals(spanStations,1.19,(a,b)=>{
    const z=(a+b)*.5,[x,y,r]=strip(z);
    plants.tuft(leaf.privet,x,y+.115,z,Math.min(1.61,r*1.87),.319+.068*p.random(),4);
  });
  westVerge(p,plants);
}

export const huabinChunshenSpan:ShanghaiSite={
  key:'huabinChunshenSpan',ways:[],requires:[1303420404],
  build(_lots,material,font) {
    const p=new Plot(material,font,...avenueOrigin,'Chunshengang Bridge on Longteng Avenue');
    p.surface('alloy','aluminium',0xd2d7dc,.47,.435,.047);
    p.surface('sill','aluminium',0x929da9,.36,.597,.029);
    p.surface('edge','concrete',0xb8b6ac,.027,.782,.031);
    p.surface('walk','pavers',0xcfcabe,.033,.819,.023);
    p.paint('patch',0x414746,.025,.93,.001);
    p.paint('paving',0xa7a69a,.025,.93,.001);
    p.surface('verge','verge',0x5c793c,.02,.942,.006);
    p.paint('rail',0xa7aeb2,.496,.48,.036);
    p.paint('line',0xe7e4d9,.014,.797,.114);
    for(const tri of spanWalks)p.tri('walk',...tri);
    for(const side of spanSides) {
      const {car,cycle}=northApproach[side<0?0:1];
      for(const [,z] of car.slice(-2))join(p,side,z,'drive');
      join(p,side,cycle[cycle.length-1][1],'bike');
      join(p,side,driveEnd(side,true),'drive');
      join(p,side,walkEnds[side][5],'bike');
      if(side>0) {
        join(p,side,12169.7,'drive');
        join(p,side,12170.3,'bike');
      }
      road(p,side);
      truss(p,side);
      walk(p,side);
    }
    const verge=streetTrees(p);
    median(p,verge.plants);
    longtengLanding(p,verge);
    eastGables(p,verge);
    verge.plants.flush();
    return p.finish();
  },
};
