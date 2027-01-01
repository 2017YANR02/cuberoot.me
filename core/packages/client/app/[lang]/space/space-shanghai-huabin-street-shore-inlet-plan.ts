import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueWalk } from './space-shanghai-huabin-street-avenue-axis';
import { canalSouthCorner, yingtaiShore } from './space-shanghai-huabin-street-bank-plan';
import { grades, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  inletCapWidth, inletCorner, shoreLip, shorePoint, shoreStart,
} from './space-shanghai-huabin-street-shore-plan';
import { lodgeHead } from './space-shanghai-huabin-street-shore-square-plan';
import {
  eastHouseLanding, eastHouseLink, eastHousePoint, eastHouseWalk, eastHouseY, houseApron, inletDriveZ,
  spanWalkPoint, spanWalkWidth, walkEnds,
} from './space-shanghai-huabin-street-span-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const inletKey='huabinLongtengInlet';

// Intersect the last canal edge with the outer bridge fascia. Offset the
// retaining wall towards land, including the small return at the mouth.
const deckX=(z:number)=>spanWalkPoint(1,z,spanWalkWidth)[0];
const a=yingtaiShore[yingtaiShore.length-1],b=canalSouthCorner;
const westCut=(deckX(b[1])-b[0])/(a[0]-b[0]-deckX(a[1])+deckX(b[1]));
const water:Plan=[between(b,a,westCut-.009),b,[-4645.2,12055.4],[-4628.7,12059.8],
  [-4614.3,12066.5],[-4605.6,12076.7],[-4602.3,12089.2],inletCorner];
const rim=(d:number)=>water.map((_,i)=>offsetPoint(water,i,d));
export const inletOuter=rim(.012),inletInner=rim(inletCapWidth);
const cap=inletInner.length-1;
inletInner[cap]=lodgeHead[1][0];
inletOuter[cap]=[inletCorner[0]-.012,shoreStart];
const railEnd=shorePoint(shoreStart,shoreLip);
export const inletReturn:Plan=[lodgeHead[1][0],railEnd,
  shorePoint(shoreStart+shoreLip,shoreLip),[lodgeHead[1][0][0],shoreStart+shoreLip]];
export const inletWall=[...inletOuter,...inletInner.slice().reverse()];
function solid(id:string,p:Plan):ShanghaiPolygon {
  return {id:inletKey+'/'+id,kind:'building',height:1.218,points:[...p,p[0]]};
}
export const inletSolids=[solid('wall',inletWall),solid('return',inletReturn)];

type Finish='grass'|'walk'|'plaza';
export const inletGrades:{finish:Finish;face:StreetGrade}[]=[];
function lay(finish:Finish,...corners:GradeCorner[]) {
  for(const face of grades(...corners))inletGrades.push({face,finish});
}
function fan(finish:Finish,hub:GradeCorner,ring:GradeCorner[]) {
  for(let i=0;i<ring.length;i++)lay(finish,ring[i],ring[(i+1)%ring.length],hub);
}
const level=(p:Point):GradeCorner=>[p,eastHouseY];
const corner=(x:number,z:number):GradeCorner=>level([x,z]);
const [west,east]=eastHouseWalk,[apron,branch]=eastHouseLink;
const [houseWest,houseSouth]=eastHouseLanding;
const [nw,ne,se]=houseApron;
const toe=walkEnds[1][5];
const bridgeEdge=walkEnds[1].slice(-3).map((z):GradeCorner=>[[deckX(z),z],z===toe?-.64:eastHouseY]);
const northTip:GradeCorner=corner(deckX(12065.39),12065.39);
fan('grass',corner(-4654.3,12094.65),[
  level(inletInner[0]),northTip,...bridgeEdge,[avenueWalk(1,toe+4),-.555],west,
  apron,houseWest,level(nw),
]);

// The east spur ends inside the riverside trees. Keep the short path
// already on the bridge lot as the walk from the avenue to the gables.
const front=level(eastHousePoint(-3.717,9.77));
const q=corner(-4642.692,12113.221),l=corner(-4644.181,12120.23),r=corner(-4641.68,12119.69);
const u=corner(-4642.124,12123.19),v=corner(-4638.55,12121.886);
const w=corner(-4641.48,12126.46),x=corner(-4638.12,12124.972);
const y=corner(-4640.14,12140.96),z=corner(-4637.226,12140.624);
const entryLeft=corner(-4638.134,12154.028),entryRight=corner(-4634.538,12153.523);
const tipLeft=corner(-4617.684,12110.749),tipRight=corner(-4616.332,12113.244);
const drive:GradeCorner=[avenueWalk(1,inletDriveZ),-.555];
const paths=[[houseSouth,front],[branch,q],[l,r],[u,v],[w,x],[y,z],[entryLeft,entryRight]];
for(let i=1;i<paths.length;i++)lay('walk',paths[i-1][0],paths[i-1][1],paths[i][1],paths[i][0]);
lay('walk',v,tipLeft,tipRight,x);
fan('grass',corner(-4647.393,12134.645),[east,branch,l,u,w,y,entryLeft,drive]);

// The last strip rises gently to the station forecourt. Match the exact
// corner at the flood wall, leaving the water beyond it unchanged.
const lowerLeft=corner(-4630.533,inletDriveZ);
const A=inletInner[cap-1],B=inletInner[cap];
const lowerRight=level(between(A,B,(inletDriveZ-A[1])/(B[1]-A[1])));
const lowerToe:GradeCorner=[[-4627.71,12162.232],-.517];
lay('grass',lowerLeft,lowerRight,lodgeHead[1],lowerToe);
fan('plaza',[[-4637.46,12161.239],-.523],[
  drive,entryLeft,entryRight,lowerLeft,lowerToe,lodgeHead[1],lodgeHead[0],
]);
export const inletLawn:Plan=[...inletInner.slice(0,-1),lowerRight[0],lowerLeft[0],entryRight[0],
  z[0],x[0],tipRight[0],tipLeft[0],v[0],r[0],q[0],front[0],se,ne,nw];
export function inletPaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  t.addPaving(inletLawn,()=>eastHouseY);
  registerGradedMesh(t,inletGrades.map(({face})=>face),5);
}
