import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { longruiMap, yingtaiLawn } from './space-shanghai-huabin-neighbors-plan';
import { avenueWalk, avenueWalkY } from './space-shanghai-huabin-street-avenue-axis';
import { postRing } from './space-shanghai-huabin-street-avenue-road-plan';
import { grades, levelJoint, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { ruiBend, ruiCorners, ruiFront, ruiLocal, ruiPoint, ruiStations } from './space-shanghai-huabin-street-junction-plan';
import { arcadeRectangle } from './space-shanghai-huabin-street-longrui-north-plan';
import { spanWalkWidth } from './space-shanghai-huabin-street-span-plan';
import { terraceEdge, terraceEnd, terraceLawn } from './space-shanghai-huabin-street-terraces-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const forecourtKey='huabinLongruiForecourt';
export const forecourtSolids:ShanghaiPolygon[]=[];
function solid(name:string,points:Plan,height:number) {
  forecourtSolids.push({id:forecourtKey+'/'+name,kind:'building',height,points:[...points,points[0]]});
}
export const shopPaving=-.487;
export const northCourt:StreetGrade[]=[],rearCourt:StreetGrade[]=[];
const lawn=-.6;
const flat=(p:Point):GradeCorner=>[p,shopPaving];
const walk=(u:number)=>flat(ruiFront(-1,u,spanWalkWidth));
const gateEnd=185.816,clear=-8.536,turn=219.344;
const fenceAt=(u:number)=>ruiPoint(u,clear);
const inner=(u:number)=>fenceAt(u<=gateEnd ? u : gateEnd+(turn-gateEnd)*(u-gateEnd)/(ruiBend-gateEnd));
for(let i=1;i<ruiStations.length;i++) {
  const u=ruiStations[i-1],v=ruiStations[i];
  northCourt.push(...grades(walk(u),walk(v),flat(inner(v)),flat(inner(u))));
}

// Round the corner at exactly the same sections and levels as the public
// walk. The hedge line has a tighter radius on the building side.
const bend=ruiCorners.north;
const gardenCorner:GradeCorner[]=bend.map((row,i)=>{
  const a=Math.PI*.5*i/(bend.length-1);
  return [ruiPoint(turn+5.752*Math.sin(a),clear-5.752*(1-Math.cos(a))),row[2][1]];
});
for(let i=1;i<bend.length;i++){
  northCourt.push(...grades(bend[i-1][2],bend[i][2],gardenCorner[i],gardenCorner[i-1]));
}
const wallEnd=ruiPoint(225.234,-46.44);
const endPaving:GradeCorner[]=[gardenCorner[gardenCorner.length-1],[wallEnd,-.531],[terraceEdge(terraceEnd),-.536]];
const outside:GradeCorner[]=[bend[bend.length-1][2],[avenueWalk(-1,wallEnd[1]),-.555],
  [avenueWalk(-1,terraceEnd),avenueWalkY(terraceEnd)]];
const sideJoint=levelJoint(outside.map(([p])=>p));
const frontJoint=levelJoint(ruiStations.map(u=>walk(u)[0]));
for(let i=1;i<outside.length;i++){
  northCourt.push(...grades(outside[i-1],outside[i],endPaving[i],endPaving[i-1]));
}

const back=-22,start=ruiStations[0],west=ruiPoint(start,back),east=ruiPoint(gateEnd,back);
northCourt.push(...grades(flat(fenceAt(start)),flat(fenceAt(gateEnd)),flat(east),flat(west)));
// Three vertices shared with the established apartment grounds, then
// the narrow end of the verge behind the Longteng shops.
const [a,b,c]=yingtaiLawn.slice(-6,-3);
const clip=between(a,b,(start-ruiLocal(a)[0])/(ruiLocal(b)[0]-ruiLocal(a)[0]));
const station=ruiPoint(ruiLocal(b)[0],back);
rearCourt.push(...grades(flat(west),flat(station),[b,lawn],[clip,lawn]),
  ...grades(flat(station),flat(east),[c,lawn],[b,lawn]));
export const northFence:Plan=[fenceAt(gateEnd),...gardenCorner.map(([pt])=>pt),wallEnd];
export const northLawn:Plan=[...northFence,terraceEdge(terraceEnd),terraceLawn[2],c,east];
export const northPanels=northFence.slice(1).map((pt,i)=>{
  const from=northFence[i],width=length(from,pt),n=Math.max(1,Math.round(width/4.41));
  const step=(x:number)=>between(from,pt,x/n);
  const dx=(pt[0]-from[0])/width,dz=(pt[1]-from[1])/width;
  function along(x:number,d:number):Point{
    const [u,v]=step(x);
    return [u+d*dz,v-d*dx];
  }
  solid('fence/'+i,[along(0,-.129),along(n,-.129),along(n,.129),along(0,.129)],1.87);
  return {along,n,step,w:width/n,angle:Math.atan2(dz,dx)};
});

export const entryBox=arcadeRectangle(174.691,176.681,-15.96,-12.639);
export const entryWall=arcadeRectangle(183.934,185.816,-9.174,-8.463);
export const gatePosts=longruiMap([[176.498,-12.403],[183.553,-12.403]]);
export const gatePicket=arcadeRectangle(176.463,183.582,-12.46,-12.31);
export const gateLimit=ruiPoint(185.437,-6.314);
const hydrantStation=169.738;
export const shopHydrant=ruiFront(-1,hydrantStation,.37);
export const shopTrees=longruiMap([[132.128,-6.516],[142.861,-6.394],[152.226,-6.237],
  [162.267,-6.148],[172.49,-6.17]]);
export const northCanopy=longruiMap([
  [190.201,-10.191],[197.537,-10.152],[204.937,-10.046],[212.447,-10.247],[217.926,-11.203],
  [221.654,-14.072],[223.186,-18.467],[223.796,-23.255],[223.885,-29.703],[223.93,-37.86],
  [223.766,-44.845],[193.428,-32.03],[202.396,-33.019],[196.401,-38.846],
  [203.412,-43.424],[190.306,-46.473],[199.477,-51.088],[208.325,-50.443],[217.411,-48.454],
]);
solid('entry',entryBox,3.17);
solid('wall',entryWall,2.163);
solid('picket',gatePicket,1.074);
solid('limit',postRing(gateLimit,.084),3.1);
solid('hydrant',arcadeRectangle(hydrantStation-.187,hydrantStation+.187,
  ruiLocal(shopHydrant)[1]-.131,ruiLocal(shopHydrant)[1]+.131),1.02);
for(const [i,pt] of gatePosts.entries())solid('post/'+i,postRing(pt,.179),1.219);
for(const [i,pt] of [...shopTrees,...northCanopy].entries())solid('tree/'+i,postRing(pt,.157),3.29);

export function forecourtPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  for(const g of [...northCourt,...rearCourt])registerGrade(t,g);
  t.addPaving(northLawn,()=>lawn);
  t.addPaving(sideJoint,()=>avenueWalkY(terraceEnd));
  t.addPaving(frontJoint,()=>shopPaving);
}
