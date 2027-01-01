import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { sideGate, sidewalkGrade, westRamp } from './space-shanghai-huabin-baise-north-plan';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { yuannanAt, yuannanOffset } from './space-shanghai-huabin-yuannan-towers-plan';
import { crossingNorth } from './space-shanghai-huabin-yuannan-walk-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The southwest edge of way/47005216 runs diagonally behind Baise Road.
// The wall and the paving stay on the road side of the park boundary.
export const parkSite = 'huabinBaisePark';
export const parkAnchor = yuannanAt([115,-8]);
const west = -8, east = 234.48;
const [stopU,stopV] = yuannanOffset(sideGate[0]);
export const wallV = (u:number) => u<=east
  ? -9.421+(u-east)*6.824/398
  : -9.421+(u-east)*(stopV+9.421)/(stopU-east);
export const parkWalls = [[west,83.01,23],[83.01,east,20],[east,stopU,1]] as const;
export const parkRails = [[-7.81,160.31],[165.56,176.81],[191.73,238.78]] as const;
export const parkTreeV = -5.182;
export const parkTrees = [
  -4.21,3.37,11.84,20.29,29.52,38.56,46.83,55.59,64.31,72.43,80.37,89.73,98.64,
  107.13,116.43,124.67,133.58,141.26,151.14,159.29,168.61,177.06,185.47,193.47,
  201.84,210.33,218.67,227.91,236.43,
];
// OSM westbound platform node 11802550470. The shelter sits at the
// back of the pavement and the taxi sign at its road edge.
export const platforms = [184.79,190.13,195.47], platformV = -8.574;
export const transitBoard:Point = [190.89,-4.934];
export const parkTaxi:Point = [181.01,-4.732];
export const parkBin:Point = [189.56,-4.937];
export const parkUtility:Point = [158.41,-5.031];
export const parkRestriction:Point = [196.32,-5.128];
export const parkCrossing:Point = [165.73,-4.736];

export const parkPavement: StreetGrade[] = [], parkEdges: StreetGrade[] = [];
const corner = (u: number,v: number,h=sidewalkGrade):GradeCorner => [yuannanAt([u,v]),h];
const samples: number[][] = [
  [west,-.643],[-6.48,sidewalkGrade],[38,sidewalkGrade],[82,sidewalkGrade],
  [127,sidewalkGrade],[crossingNorth-3.49,sidewalkGrade],[crossingNorth-1.9,-.635],
  [crossingNorth+1.9,-.635],[crossingNorth+3.49,sidewalkGrade],
  [201,sidewalkGrade],[east,sidewalkGrade],
];
function section(a:GradeCorner,b:GradeCorner,c:GradeCorner,d:GradeCorner) {
  parkPavement.push(...grades(a,b,c,d));
  kerb(parkEdges,-.721,a,b);
  kerb(parkEdges,-.721,c,d);
}
for (let i=1;i<samples.length;i++) {
  const [u,h]=samples[i-1], [x,y]=samples[i];
  section(corner(u,-4.012,h),corner(x,-4.012,y),corner(x,wallV(x)),corner(u,wallV(u)));
}
// Match the next section of pavement at its existing world vertices.
section(corner(east,-4.012),westRamp[0],westRamp[1],corner(east,wallV(east)));

const walls: ShanghaiPolygon[] = [];
function item(points:Plan,height:number) {
  const ring=points.map(yuannanAt);
  walls.push({kind:'building',id:parkSite+'/'+walls.length,height,minHeight:0,points:[...ring,ring[0]]});
}
function stand([u,v]:Point,w:number,d:number,h:number) {
  item([[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]],h);
}
for (const [a,b] of parkWalls)
  item([[a,wallV(a)-.196],[b,wallV(b)-.196],[b,wallV(b)+.771],[a,wallV(a)+.771]],2.69);
for (const [a,b] of parkRails)stand([(a+b)*.5,-4.159],b-a,.112,1.071);
for (const u of parkTrees)stand([u,parkTreeV],.413,.413,3.52);
stand([platforms[1],platformV+.146],platforms[2]-platforms[0]+.103,.622,2.68);
stand(transitBoard,.32,.47,2.38);
stand(parkTaxi,.141,.141,3.32);
stand(parkBin,.742,.37,.936);
stand(parkUtility,.779,.458,1.223);
stand(parkRestriction,.149,.149,5.432);
stand(parkCrossing,.107,.107,3.18);
export function yuannanParkExtras(sites:ReadonlySet<string>) {
  return sites.has(parkSite)?walls:[];
}
export function yuannanParkPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,sites:ReadonlySet<string>) {
  if(sites.has(parkSite))for(const grade of parkPavement)registerGrade(terrain,grade);
}
