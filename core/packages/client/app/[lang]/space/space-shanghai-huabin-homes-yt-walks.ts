import type { Plan } from './space-shanghai-block';
import { longruiMap } from './space-shanghai-huabin-neighbors-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { yingtaiTurnExit, yingtaiWalkWidth } from './space-shanghai-huabin-homes-yt-court-plan';
import {
  yingtaiApronWidth, yingtaiDoor, yingtaiLanding, yingtaiRiver, yingtaiSouth, type YingtaiTower,
} from './space-shanghai-huabin-homes-yt-plan';

// These paths are flush with the six landings and the ordinary terrain.
// Only the geometry builder needs the curves. No per-frame grade lookup.
export const yingtaiPaths: Plan[] = [];
function path(points: Plan, width: number) {
  const side = (d:number) => points.map((_,i) => offsetPoint(points,i,d));
  yingtaiPaths.push([...side(width/2),...side(-width/2).reverse()]);
}
const link = (points: Plan) => path(longruiMap(points),yingtaiWalkWidth);
// Landing and path use different local origins in their two streamed
// meshes. Bed the paving one millimetre into the landing to cover
// rounding at the T-junction after conversion to float32.
const overlap = .001;
function porch(b: YingtaiTower, points: Plan) {
  path([yingtaiDoor(b,0,yingtaiLanding-overlap),yingtaiDoor(b,0,5.93),...longruiMap(points)],2.14);
}

// The long pale walk skirts the centre lawn. Shorter branches stop
// flush at each actual landing, including the offset at the first elbow.
path(longruiMap([[119.5,43.5],[118,50.3],[112.4,55.4],[109,62],[109,69.2],[111.4,76.4],
  [109,85.1],[104.3,95.8],[104.6,102.5],[109.6,111.2],[111,118.9],[108.1,128.8],[105,136.4],
  [109.1,146],[117.8,153.1],[119.3,158],[115.1,168.4],[115.7,177],[123.9,191.8]]),2.42);
link([[133.4,43.4],[133.9,50.1],[139.4,58.4],[140.6,66.2],[136.4,72.2],[127.9,75.1],[111,75.4]]);
link([[55,86.5],[62.6,82.4],[70.5,77.2],[76.1,77],[83.1,81.1]]);
link([yingtaiTurnExit,[78.39,137.32],[80.16,140.67],[82.84,139.12],[84.2,141]]);
const westWing = { ...yingtaiSouth[2], door:{edge:13,x:0} };
path([yingtaiDoor(westWing,0,yingtaiApronWidth-overlap),yingtaiDoor(westWing,0,3.15),
  ...longruiMap([[74.1,168.7],[72.3,164.1],[68.4,160.7],[62.8,161.3]])],1.83);
link([[105.2,103.2],[112.3,107.1],[120.1,107.9],[128.9,103.7],[138.1,98.8]]);
link([[105.7,137.1],[116.5,138.9],[121.6,141],[127.1,145.8],[131.9,146.1]]);
link([[139.3,68.1],[148.4,77.9],[156.8,80.1],[164.9,79.7],[184.6,71.1],[198.1,70.8]]);
link([[146.2,98.4],[158.8,91.7],[167.4,90.9],[181.2,93.6],[194.1,103.1],[207.5,108.2]]);
link([[145,146],[153.5,145.7],[161.8,141.3],[175.8,137.6],[195.9,138.5],[206.1,135.9]]);
// The slab entrance joins the red court directly via yingtaiFlare.
porch(yingtaiSouth[1],[[82.9,80.9],[85.7,74.3],[91.3,70.2],[98,68],[109.1,68.6]]);
porch(yingtaiSouth[2],[[82.9,145.5],[84.2,141],[91,136.1],[99.4,135.2],[105.2,136.6]]);
porch(yingtaiRiver[0],[[151,41.2]]);
porch(yingtaiRiver[1],[[146.2,98.4],[138.1,98.8]]);
porch(yingtaiRiver[2],[[145,146],[139,144.4],[131.9,146.1],[117.8,153.1]]);
link([[127.1,46.5],[126.1,50.3],[125,55.3],[126.1,59.2],[125.4,64.8],[124.9,69.1],[125.2,75.4]]);
