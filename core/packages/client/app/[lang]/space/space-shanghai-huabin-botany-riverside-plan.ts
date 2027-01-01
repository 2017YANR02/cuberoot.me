import type { Plan, Point } from './space-shanghai-block';
import { northPark } from './space-shanghai-botanic-north-plan';
import { gardenWorld } from './space-shanghai-huabin-botany-bridges-plan';
import { westChannels } from './space-shanghai-huabin-botany-west-plan';
import { westBankEdge, westWings, wingsLawn } from './space-shanghai-huabin-botany-wings-plan';

const centre:Point=[190,590], origin=northPark(centre);
const local=([x,z]:Point):Point=>[x-centre[0],z-centre[1]];
const {lower,upstream}=westChannels;
const ends=gardenWorld(westWings,[...westBankEdge,wingsLawn[4],wingsLawn[3]])
  .map(([x,z]):Point=>[x-origin[0],z-origin[1]]);
// Between the narrow garden lawn and the river, keep the original
// banks as the dry boundaries. The near strip meets the blue hall.
export const bankLawns: Plan[]=[
  [...ends,
    local([171.19,558.42]),...upstream.slice(0,8).reverse().map(local)],
  ([...upstream.slice(8).reverse(),[180.21,624.28],[209.83,621.49],...lower.slice(1,7).reverse(),
    [398.79,613.82],[361.83,617.02],[307.51,621.59],[279.12,624.99],[219.49,632.52],
    [193.68,632.42],[142.71,638.71],[99.44,642.09],[36.82,648.83]] as Plan).map(local),
];
export const riversideGrade=-.697;

// Seen between the river and the three white apartment blocks. Work in
// the same rotated frame to keep the little returns clear of the path.
function court(u:number,v:number,w:number,d:number,height:number,wing:number) {
  const [a,b]=gardenWorld(westWings,[[u,v]])[0],yaw=westWings.yaw;
  const x=a-origin[0],z=b-origin[1];
  const ring=(p:Plan):Plan=>gardenWorld({origin:[x,z],yaw},p);
  const l=-w/2,r=w/2,front=d/2;
  const outline:Plan=[[l,-front],[r,-front]];
  if(wing>0) outline.push([r,front+5.734],[r-wing,front+5.734],[r-wing,front],[l,front]);
  else if(wing<0) outline.push([r,front],[l-wing,front],[l-wing,front+5.734],[l,front+5.734]);
  else outline.push([r,front],[l,front]);
  const dx=wing?2.61:1.614,dz=wing?2.83:1.86;
  const end=front+(wing?5.734:0)+dz;
  const pad=ring([[l-dx,-front-dz],[r+dx,-front-dz],[r+dx,end],[l-dx,end]]);
  return {x,z,w,d,height,yaw,wing,points:ring(outline),pad};
}
const bodies=[
  court(-125.97,87.87,27.71,13.08,10.52,-9.36),
  court(-79.91,86.64,30.51,12.48,10.76,9.27),
  court(-50.16,95.21,10.54,31.873,10.86,0),
];
const trees:[number,number,number,number][]=[];
function belt(line:Plan,start:number,end:number,count:number,depth:number) {
  for (let i=0;i<count;i++) {
    const u=start+(end-start)*i/(count-1)+Math.cos(i*2.49)*.836;
    const j=line.findIndex(([x])=>x>=u);
    if (j<=0) throw new Error('Tree line extends beyond the bank');
    const [x,z]=line[j-1],[a,b]=line[j];
    const v=z+(b-z)*(u-x)/(a-x)+depth+Math.sin(i*1.82)*1.07;
    const h=10.57+1.669*Math.cos(v*.25)+1.08*Math.sin(u*.544);
    trees.push([u-centre[0],v-centre[1],h,2.135+h*.191]);
  }
}
const west=upstream.slice(0,8);
belt(west,32,166,17,-5.36);
belt(west,50,102,7,-13.77);
belt(upstream.slice(8).reverse(),34,172,17,5.1);
belt(lower.slice(1,7).reverse(),218,389,21,5.38);
belt(lower.slice(7,15),216,351,16,-5.32);
// Taller, uneven clusters on the park side. Leave gaps for the
// existing meanders and the trees generated on the lower garden lawn.
for(const [u,v] of [[36.8,644],[44.33,644.73],[69.47,640.3],[80.82,639.3],[89.26,637.8],
    [98.4,638.36],[107.7,637.32],[126.25,634.51],[133.17,636],[160.23,633.04],
    [171.46,630.87],[179.23,629.09],[188.75,627.28],[200.87,626.36],[213.18,626.32],
    [222.35,626.09],[233.43,624.84],[241.58,623.07],[250.74,625.22],[260.38,622.58],
    [270.41,620.44],[279.28,621.59],[309.47,617.47],[317.28,619.33],[328.57,616.93],
    [337.66,614.84],[357.04,614.21],[365.76,612.81],[376.2,615.2],[385.88,612.74]])
  trees.push([u-centre[0],v-centre[1],12.87+Math.cos(u)*2.34,5.39+.82*Math.sin(v)]);
export const westRiverside={
  key:'huabinBotanyRiverside', origin,yaw:0,grade:.038,ways:[],stands:[],trees,bodies,
  paving:bodies.map(({pad})=>pad),
};
