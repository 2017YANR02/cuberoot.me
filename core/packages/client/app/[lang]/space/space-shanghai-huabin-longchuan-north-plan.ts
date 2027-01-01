import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { footGrade, northExtension } from './space-shanghai-huabin-longchuan-foot-plan';
import { bridgeWorld, longchuanSection } from './space-shanghai-huabin-longchuan-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const northBankKey='huabinLongchuanNorthBank',northLaneKey='huabinLongchuanNorthLane';
export const redNorthKey='huabinLongchuanNorthRoofs';
export const northGuardA=bridgeWorld(-longchuanSection.post,-longchuanSection.length/2-.187);
export const northGuardB:Point=[-6278.81,11510.467];
export const northFir:Point=[-6286.34,11513.717];

function row(east:Point,length:number,width:number,yaw:number,pitch:number,returns:number|number[]=0,levels=6){
  const angle=-yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const toWorld=([u,v]:Point):Point=>[east[0]+u*c-v*s,east[1]+u*s+v*c];
  const r=width/2,eave=.307+pitch*levels;
  const ring:Plan=[[-length,-r],[0,-r],[0,r]];
  const gaps=typeof returns==='number'?Array.from({length:returns},(_,i)=>-(i+.5)*length/returns):returns;
  const depth=gaps.length?width*.224:0;
  const half=gaps.length?length/gaps.length*.109:0;
  for(const u of gaps){
    ring.push([u+half,r],[u+half,r-depth],[u-half,r-depth],[u-half,r]);
  }
  ring.push([-length,r]);
  const fronts=gaps.concat([-length]).map((u,i)=>{
    const left=i===gaps.length?u:u+half,right=i?gaps[i-1]-half:0;
    return {left,right};
  });
  return {east,length,width,angle,eave,pitch,points:ring.map(toWorld),toWorld,gaps,depth,half,fronts,levels};
}
export type NorthBlock=ReturnType<typeof row>;
// The paired waterfront elevations have five recesses each. Back the
// roof outlines off the measured river walk, including the projecting sills.
const bankRows=[
  row([-6358.846,11513.547],56.427,12.527,4.334,3.087,5),
  row([-6423.034,11517.656],55.376,12.971,4.731,3.064,5),
];
// A short masonry return at either end of each riverside frontage
// leaves the walk continuous past both gables and the bridge landing.
export const bankScreens=bankRows.map(row=>{
  const left=-row.length+.239,right=-.239,back=row.width/2,out=back+1.044,r=.096;
  const rim:Plan=[[left-r,back],[left+r,back],[left+r,out-r],[right-r,out-r],
    [right-r,back],[right+r,back],[right+r,out+r],[left-r,out+r]];
  return {row,left,right,back,out,r,points:rim.map(row.toWorld),height:1.516};
});
const laneEast=row([-6372.384,11488.832],45.563,11.122,4.775,3.001);
const laneRows=[
  laneEast,
  row([-6422.028,11490.196],56.804,11.675,4.93,3.085),
  row(laneEast.toWorld([10.662,2.078]),10.662,12.216,4.775,3.137,0,4),
];
// The two pitched roofs align with the pale hall. The measured south
// facades have six and five irregularly spaced balcony recesses.
const redRows=[
  row([-6441.14,11421.81],63.415,16.658,22.9484,3.126,[-4.018,-16.101,-26.893,-37.735,-48.729,-58.918]),
  row([-6389.885,11402.36],52.985,15.954,22.9742,3.107,[-5.143,-15.85,-26.725,-36.965,-48.426]),
];

// Align both south corners with the top edge of the west landing.
const entry=(x:number):Point=>{
  const a=northExtension[3],b=northExtension[4];
  return [x,a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])];
};
const entryLeft=entry(-6419.713),entryRight=entry(-6417.051);
const laneUpper:Plan=[
  [-6422.029,11472.551],[-6421.674,11487.774],[-6420.671,11499.91],[-6420.451,11503.851],
  [-6417.77,11503.672],[-6418.077,11499.761],[-6419.085,11487.589],[-6419.403,11472.475],
];
export const laneHead:[Point,Point]=[laneUpper[0],laneUpper[7]];
const eastBend:Plan=[
  [-6417.77,11503.672],[-6386.176,11501.387],[-6370.184,11501.093],[-6352.669,11502.183],
  [-6352.622,11505.29],[-6370.178,11504.206],[-6386.146,11504.469],[-6417.551,11506.797],
];
const bankPaths:Plan[]=[
  [laneUpper[3],entryLeft,entryRight,eastBend[7],laneUpper[4]],
  eastBend,
  [laneUpper[2],[-6471.829,11505.428],[-6471.63,11508.42],laneUpper[3]],
];
const turn=(a:Point,b:Point,z:number):Point=>[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z];
const lanePaths:Plan[]=[
  laneUpper,
  [laneUpper[7],[-6387.115,11468.919],[-6360.472,11466.49],[-6360.154,11469.874],
    [-6386.811,11472.322],turn(laneUpper[7],laneUpper[6],11475.569)],
  [laneUpper[0],[-6462.134,11476.625],[-6461.793,11479.695],turn(laneUpper[0],laneUpper[1],11475.675)],
];
export const northRows=[
  {
    key:northBankKey,origin:[-6416.183,11514.783] as Point,rows:bankRows,paths:bankPaths,
    trees:[
      northFir,[-6354.65,11510.079],[-6351.964,11517.082],[-6349.588,11504.156],
      [-6364.19,11505.71],[-6374.178,11506.955],[-6382.074,11506.794],
      [-6396.526,11507.724],[-6404.991,11508.08],[-6412.765,11509.902],
      [-6426.274,11509.893],[-6435.381,11509.948],[-6446.339,11511.56],
      [-6454.449,11512.279],[-6464.494,11512.991],[-6473.397,11513.072],
    ] as Plan,
  },
  {
    key:northLaneKey,origin:[-6420.158,11484.413] as Point,rows:laneRows,paths:lanePaths,
    trees:[
      [-6355.073,11484.182],[-6359.896,11496.391],[-6361.545,11477.204],[-6369.678,11474.271],
      [-6379.465,11475.483],[-6387.452,11476.542],[-6396.641,11477.096],[-6405.684,11476.791],
      [-6414.753,11479.027],[-6426.63,11479.245],[-6433.416,11478.877],[-6442.793,11481.202],
      [-6452.678,11481.394],[-6461.872,11482.837],[-6473.384,11484.543],
      [-6431.727,11470.37],[-6441.428,11471.174],[-6452.322,11472.153],
    ] as Plan,
  },
  {
    key:redNorthKey,origin:[-6444.05,11419.263] as Point,rows:redRows,paths:[] as Plan[],trees:[] as Plan,
  },
];
export function northWalks(t:ShanghaiTerrain,keys:ReadonlySet<string>){
  for(const {key,paths}of northRows){
    if(keys.has(key))for(const points of paths)t.addPaving(points,()=>footGrade);
  }
}
export function northFootprints(keys:ReadonlySet<string>){
  const out:ShanghaiPolygon[]=[];
  const add=(id:string,points:Plan,height:number)=>{
    out.push({id,kind:'building',points:[...points,points[0]],height});
  };
  if(keys.has(northBankKey)){
    const edge=([x,z]:Point,t:number):Point=>[x+t*.089,z-t*.023];
    add(northBankKey+'/guard',[edge(northGuardA,-1),edge(northGuardA,1),edge(northGuardB,1),edge(northGuardB,-1)],1.26);
    bankScreens.forEach(({points,height},i)=>add(northBankKey+'/wall'+i,points,height));
  }
  for(const {key,rows,trees}of northRows){
    if(!keys.has(key))continue;
    rows.forEach(({points,eave},i)=>add(key+'/house'+i,points,eave+2.147));
    trees.forEach(([x,z],i)=>add(key+'/tree'+i,[[x-.186,z-.186],[x+.186,z-.186],
      [x+.186,z+.186],[x-.186,z+.186]],3.425));
  }
  return out;
}
