import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { huabinCampuses, yuannanGate } from './space-shanghai-huabin-campus-plan';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { gateV, westPanel, yuannanAt } from './space-shanghai-huabin-yuannan-towers-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Baise Road, May 2019. The dark brick piers read 园南新村. The blue
// canopy further east belongs to a smaller pedestrian opening.
export const walkAnchor = yuannanAt([239,28]);
export const walkSite = 'huabinYuannanWalk';
export const schoolWall = 332.58;
export const streetLights = [164.93,205.87,245.84,286.22,325.69];
export const planes = [
  162.2,170.1,178.6,187.54,196.39,204.33,213.2,221.58,230.33,239.5,
  248.42,257.63,266.29,274.1,282.63,291.28,302.34,309.13,317.15,325.05,
];
export const walkTreeV = 5.047;
export const rails = [[160.25,275.41],[278.36,327.38]] as const;
export const gatePosts = [141.48,143.14,144.8,146.46];
export const gateSignV = gateV, guardU = 157.93, guardV = 9.31;
// The crossing is skewed in the April 2025 aerial, with the northern
// dropped kerb to the east of the southern one in both 2019 panoramas.
export const crossingSouth = 157.03, crossingNorth = 162.94;
export const crossingU = (v: number) =>
  crossingSouth + (crossingNorth-crossingSouth)*(.5-v/(2*kerbV));
export const walkOpening = 277.01;
export const shopFace = 155.98, shopStart = 12.413, shopEnd = 31.26;
export const phonePost: Point = [285.19,4.702];
export const streetSign: Point = [300.98,5.391];
export const schoolWarning: Point = [303.97,4.976];
export const streetFence = [[159.68,275.98,17],[278.04,schoolWall,8]] as const;
export const pedestrianPosts = [148.87,154.79];
export const drive: Plan = [
  [151.83,10.9],[152.02,19.34],[152.57,32.86],[154.41,44.83],[155.67,59.33],
];
const start = 145.98, end = 332.69;
const kerbV = 4.012, backV = 7.7, raised = -.493, dropped = -.635;
export const pavement: StreetGrade[] = [], edges: StreetGrade[] = [];
const corner = (u: number,v: number,h: number):GradeCorner => [yuannanAt([u,v]),h];
function band(a: GradeCorner,b: GradeCorner,c: GradeCorner,d: GradeCorner) {
  pavement.push(...grades(a,b,c,d));
  kerb(edges,-.713,a,b,true);
  kerb(edges,-.713,c,d,true);
}

// The lane and the zebra crossing share one lowered strip. The back
// edge slopes into the drive instead of leaving a 15 cm lip at the booth.
const seams = [
  [start,raised,raised],[147.33,dropped,-.58],[155.13,dropped,-.58],
  [crossingSouth+1.88,dropped,-.558],[160.51,raised,raised],[275.05,raised,raised],
  [276.31,-.604,-.573],[277.76,-.604,-.573],[279.06,raised,raised],
  [end,raised,raised],
];
for (let i=1;i<seams.length;i++) {
  const [a,lo,y] = seams[i-1], [b,hi,z] = seams[i];
  band(corner(a,kerbV,lo),corner(b,kerbV,hi),corner(b,backV,z),corner(a,backV,y));
}
// Share the last two vertices with the school's approach in world
// coordinates. The paving at the school wall sits lower than the kerb.
const schoolGate = yuannanGate(huabinCampuses[0])!;
band(corner(end,kerbV,raised),schoolGate.edge[3],schoolGate.strips[3],corner(end,backV,raised));

type Patch = {points:Plan; top:number; finish:string};
export const walkPatches: Patch[] = [];
function add(points: Plan,top:number,finish='fine-granite') {
  walkPatches.push({points:points.map(yuannanAt),top,finish});
}
const side = (d:number) => drive.map((_,i)=>offsetPoint(drive,i,d));
add([...side(2.369),...side(-2.369).reverse()],.068,'grey-stone');
add([[147.33,backV],[155.13,backV],[155.13,11.88],[147.33,11.88]],.07);
add([[147.47,11.88],[150.11,11.88],[150.18,15.99],[147.47,15.99]],.067);
add([[149.19,58.54],[156.09,57.88],[156.01,60.41],[149.35,61.18]],.076,'grey-stone');
add([[154.78,backV],[159.68,backV],[159.68,12.04],[156.23,12.04],
  [156.23,31.34],[155,35.98],[152.93,36.39],[154.04,30.13]],.079);
add([[275.98,backV],[278.04,backV],[278.02,9.46],[282.81,11.53],
  [281.67,13.54],[275.98,10.8]],.077);
add([[schoolWall,backV],[end,backV],[end,10.58],[schoolWall,10.58]],.099);
for (const [a,b] of streetFence)
  add([[a,backV],[b,backV],[b,10.56],[a,10.56]],.033,'park-grass');

const solids: ShanghaiPolygon[] = [];
function item(u:number,v:number,w:number,d:number,height:number,minHeight=0) {
  const ring:Plan = [[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
  const points = ring.map(yuannanAt);
  solids.push({id:walkSite+'/'+solids.length,kind:'building',height,minHeight,points:[...points,points[0]]});
}
for (const [u,x] of streetFence)item((u+x)/2,gateSignV,x-u,.431,2.42);
for (const [u,x] of rails)item((u+x)/2,4.179,x-u,.107,1.069);
for (const u of planes)item(u,walkTreeV,.426,.426,3.528);
for (const u of streetLights)item(u,5.113,.234,.234,8.33);
for (const u of pedestrianPosts)item(u,9.256,.102,4.68,1.076);
item(149.22,9.91,.47,4.21,.264);
item((westPanel+147.18)/2,gateSignV,147.18-westPanel,1.02,2.214);
item(guardU,guardV,3.51,3.76,3.185);
item(shopFace+1.177,(shopStart+shopEnd)/2,2.354,shopEnd-shopStart,3.44);
item(...phonePost,.287,.42,2.48);
item(...streetSign,.155,.155,5.877);
item(...schoolWarning,.158,.158,5.481);
item(159.09,5.221,.107,.107,3.18);
for (const s of [-1,1])item(walkOpening+s*.973,gateSignV,.263,1.059,2.479);
item(walkOpening,gateSignV,2.245,1.44,2.89,2.312);
export function yuannanWalkExtras(sites: ReadonlySet<string>) {
  return sites.has(walkSite)?solids:[];
}
export function yuannanWalkPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>,sites: ReadonlySet<string>) {
  if (!sites.has(walkSite))return;
  for (const {points,top} of walkPatches)terrain.addPaving(points,()=>top-.65);
  for (const grade of pavement)registerGrade(terrain,grade);
}
