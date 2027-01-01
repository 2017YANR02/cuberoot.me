import type { Plan } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { avenueSection, avenueWalk } from './space-shanghai-huabin-street-avenue-axis';
import { advanceArrows, longruiStop } from './space-shanghai-huabin-street-avenue-board';
import { avenueJoints, avenuePalette, avenueStripe, planeStays, plantedStrip } from './space-shanghai-huabin-street-avenue-road';
import { avenueCentre, avenueEnd, avenueLine } from './space-shanghai-huabin-street-avenue-road-plan';
import {
  arcadeWalk, atDepth, eastBorder, eastStart, eastStrip, islands, junctionCycle, junctionDashes, junctionEastTrees, junctionEnd, junctionFill,
  junctionGreenStart, junctionHedges, junctionKerbs, junctionKey, junctionLights, junctionMedianTrees, junctionOrigin,
  junctionWalks, junctionWestTrees, marketWalk, medianPoint, platformEnd, platformStart, refugePoint, refugePosts,
  ruiCentre, ruiLocal, ruiPoint, ruiTurn, westPlatform, westStop, westStrip, zebra,
} from './space-shanghai-huabin-street-junction-plan';
import { junctionSigns } from './space-shanghai-huabin-street-junction-signs';
import { avenueLamp } from './space-shanghai-huabin-street-landing';
import { spanSides, type SpanSide } from './space-shanghai-huabin-street-span-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function markings(p:Plot) {
  const {west,north,south,half}=zebra;
  function bars(first:number,last:number,n:number,centre:number,across=false) {
    const pt=(u:number,v:number):Vec3=>{
      const [x,z]=across ? ruiPoint(v,u) : ruiPoint(u,v);
      return [x,-.614,z];
    };
    for(let i=0;i<n;i++) {
      const l=first+i*(last-first)/n,r=l+.435*(last-first)/n;
      const a=pt(l,centre-half),b=pt(l,centre+half),c=pt(r,centre+half),d=pt(r,centre-half);
      if(across)p.quad('line',a,d,c,b);
      else p.quad('line',a,b,c,d);
    }
  }
  for(const v of [north,south]){
    const centre=ruiLocal(refugePoint(v))[0];
    const curb=(s:SpanSide)=>{
      const z=atDepth(v,z=>avenueWalk(s,z,0));
      return ruiLocal(avenueWalk(s,z,0))[0];
    };
    bars(curb(-1)+.279,centre-.322,14,v);
    bars(centre+.471,curb(1)+.318,10,v);
  }
  const centre=ruiCentre(west),stop=west-half-1.419;
  bars(centre-2.769,centre+3.147,6,west,true);

  // The seam with the Longwu paint lies directly over node -4850.
  // Preserve that width and allow the broken sections at the gates.
  const line=(u:number,v:number)=>ruiPoint(u,ruiCentre(u)+v);
  const stripe=(finish:string,a:number,b:number,v:number,width:number)=>{
    const cuts=[a,...[ruiTurn,126,132].filter(t=>t>a&&t<b),b];
    const path:Plan=cuts.map(u=>line(u,v));
    p.strip(finish,path,-.614,width);
  };
  for(const side of spanSides){
    for(const [a,b] of [[0,18.61],[26.83,122.15],[133.18,174.26],[185.68,stop-.17]]) {
      const v=side*2.81;
      if(a===0)p.strip('line',[line(0,v),line(12,side*2.143),line(b,side*2.143)],-.614,.116);
      else stripe('line',a,b,side*2.143,.116);
    }
    for(const u of [19.983,23.979,123.786,127.713,131.154,175.115,179.117,183.117])
      stripe('line',u,u+1.46,side*2.143,.116);
  }
  for(let u=2.06;u<184;u+=6)stripe('yellow',u,u+2.976,0,.116);
  stripe('yellow',185.3,stop-.17,0,.116);
  p.strip('line',[line(stop,0),line(stop,2.967)],-.614,.333);

  for(const side of spanSides){
    const incoming=side<0 ? north-3.478 : south+3.478;
    const outgoing=side<0 ? south+2.664 : north-2.664;
    const at=(v:number,line:'outer'|'inner'|'divider')=>atDepth(v,z=>avenueLine(side,z,line));
    const stop:Plan=[];
    for(const edge of ['outer','inner','divider'] as const) {
      const a=at(incoming+side*.201,edge),b=at(outgoing-side*.042,edge);
      if(edge!=='divider'){
        stop.push(avenueLine(side,at(incoming,edge),edge));
        avenueStripe(p,side,edge,avenueEnd,side<0?a:b);
        avenueStripe(p,side,edge,side<0?b:a,junctionEnd);
      }else if(side<0) {
        avenueStripe(p,side,edge,avenueEnd,a);
      }else {
        avenueStripe(p,side,edge,a,a+28.35);
      }
    }
    for(const [a,b] of junctionDashes(side,avenueEnd,junctionEnd))avenueStripe(p,side,'divider',a,b);
    p.strip('line',stop,-.614,.398);
  }
  for(const z of [12427.41,12444.32,12461.3])advanceArrows(p,z,1);
}
function planting(p:Plot) {
  for(const ring of [...islands,...junctionHedges,eastBorder])plantedStrip(p,ring);
  p.slab('walk',westPlatform,-.827,-.53);
  const {tree,plants}=streetTrees(p);
  for(const [row,narrow] of [[junctionWestTrees,false],[junctionEastTrees,true],[junctionMedianTrees,true]] as const) {
    for(const pt of row){
      tree([pt[0],-.535,pt[1]],6.735+p.random()*.651,narrow?1.648:2.188,5);
      planeStays(p,pt,narrow);
    }
  }
  for(let z=junctionGreenStart+.43;z<junctionEnd-.22;z+=1.129) {
    if(z>platformStart-.58&&z<platformEnd+.58)continue;
    for(const t of [.19,.5,.81]){
      const [x]=westStrip(z,t);
      plants.tuft(leaf.privet,x,-.529,z,1.515,.507+p.random()*.146,3,.183);
    }
  }
  for(let z=eastStart+.5;z<junctionEnd-.22;z+=1.152) {
    const [x]=eastStrip(z);
    plants.tuft(leaf.privet,x,-.529,z,1.182,.491+p.random()*.088,3,.16);
    if(z>12441.25){
      const [m]=medianPoint(z);
      plants.tuft(leaf.privet,m,-.529,z,Math.max(.761,avenueCentre(z).r*2),.467+p.random()*.071,3,.152);
    }
  }
  plants.flush();
}

export const huabinLongtengJunction:ShanghaiSite={
  key:junctionKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...junctionOrigin,'Longteng Avenue at Longrui Road');
    avenuePalette(p);
    // The neighbouring shops use different paving on the two sides.
    // Continue their respective material across the property boundary.
    civicFinishes((_,...args)=>p.paint('market walk',...args))('warm-grey-paving');
    civicFinishes((_,...args)=>p.paint('arcade walk',...args))('pale-pavers');
    p.paint('yellow',0xe1b946,.052,.766,.151);
    p.paint('red',0xad302d,.037,.612,.05);
    p.paint('cycle',0x484c51,.025,.93,.007);
    avenueJoints(p,avenueEnd,junctionEnd);
    for(const tri of junctionFill)p.tri('patch',...tri);
    for(const tri of junctionCycle)p.tri('cycle',...tri);
    for(const tri of [...junctionWalks,...junctionKerbs])p.tri('walk',...tri);
    for(const tri of marketWalk)p.tri('market walk',...tri);
    for(const tri of arcadeWalk)p.tri('arcade walk',...tri);
    for(const [x,z] of refugePosts){
      p.beam('line',[x,-.653,z],[x,.158,z],.097,7);
      for(const y of [-.381,-.033])p.beam('red',[x,y,z],[x,y+.179,z],.103,7);
      p.box('rail',x,.165,z,.094,.026,.094);
    }
    for(const pt of junctionLights)avenueLamp(p,pt,avenueSection(-1,pt[1]).motor.slope);
    markings(p);
    planting(p);
    junctionSigns(p,font);
    longruiStop(p,font,westStop,-1);
    return p.finish();
  },
};
