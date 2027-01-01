import { between, length } from './space-shanghai-block';
import { shoreRailing } from './space-shanghai-huabin-street-shore';
import {
  inletGrades, inletInner, inletKey, inletLawn, inletOuter, inletReturn, inletWall,
} from './space-shanghai-huabin-street-shore-inlet-plan';
import { shoreOrigin, shorePoint, shoreStart } from './space-shanghai-huabin-street-shore-plan';
import { riparianTrees } from './space-shanghai-huabin-street-shore-riparian-plan';
import { stationPavement } from './space-shanghai-huabin-street-shore-square';
import { eastHouseTrees, eastHouseY } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { contains } from './space-shanghai-sightlines';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function retainingWall(p:Plot) {
  p.surface('concrete','concrete',0xa49b8d,.031,.879,.012);
  p.surface('cap','concrete',0xc1b8a6,.025,.818,.017);
  p.paint('joint',0x787975,.078,.713,.022);
  p.slab('concrete',inletWall,-1.267,.105);
  p.slab('cap',inletWall,.105,.217);
  for(let i=1;i<inletOuter.length;i++){
    const left=inletOuter[i-1],right=inletOuter[i],steps=Math.round(length(left,right)/3.692);
    for(let j=0;j<steps;j++){
      const [x,z]=between(left,right,j/steps);
      const [u,v]=between(inletInner[i-1],inletInner[i],j/steps);
      p.beam('joint',[x,.217,z],[u,.217,v],.015);
      p.beam('joint',[x,-1.226,z],[x,.217,z],.016);
    }
  }
  p.slab('concrete',inletReturn,-1.232,-.321);
  p.slab('cap',inletReturn,-.321,-.207);
  shoreRailing(p,[[inletReturn[0][0]+.29,shoreStart+.271],shorePoint(shoreStart+.271,.271)],false);
}

function margins(p:Plot) {
  const plants=new Plants(p);
  const axes=[...eastHouseTrees,...riparianTrees.map(t=>t.point)];
  const bed=(x:number,z:number)=>contains(inletLawn,x,z)&&contains(inletLawn,x+.69,z)
    &&contains(inletLawn,x-.69,z)&&contains(inletLawn,x,z+.69)&&contains(inletLawn,x,z-.69);
  for(const [a,b] of axes){
    if(b>shoreStart)continue;
    const t=p.random()*6.283;
    for(let i=0;i<9;i++){
      const angle=t+i*.698,r=1.21+1.536*p.random(),x=a+r*Math.cos(angle),z=b+r*Math.sin(angle);
      if(!bed(x,z))continue;
      const height=.511+.486*p.random();
      if(i%4===1)plants.bush(x,eastHouseY,z,.791+.247*p.random(),height,p.random()>.87);
      else plants.tuft(i%4?leaf.privet:leaf.silver,x,eastHouseY,z,1.523,height,4,.183);
    }
  }
  for(const {face:[a,b,c],finish} of inletGrades){
    if(finish!=='grass')continue;
    const area=.5*Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]));
    const n=Math.ceil(area/5.743);
    for(let i=0;i<n;i++){
      const t=Math.sqrt(p.random()),s=p.random();
      const at=(j:number)=>a[j]*(1-t)+b[j]*t*s+c[j]*t*(1-s);
      plants.tuft(i%4?leaf.blade:leaf.silver,at(0),at(1),at(2),.82,.225+.19*p.random());
    }
  }
  plants.flush();
}

export const huabinLongtengInlet:ShanghaiSite={
  key:inletKey,ways:[],requires:[1303420409],
  build(_lots,material,font){
    const p=new Plot(material,font,...shoreOrigin,'Chunshen Port south bank');
    stationPavement(p);
    p.slab('grass',inletLawn,-.84,eastHouseY);
    for(const {finish,face} of inletGrades)p.tri(finish,...face);
    retainingWall(p);
    margins(p);
    return p.finish();
  },
};
