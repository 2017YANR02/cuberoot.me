import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { portals } from './space-shanghai-huabin-garden-portal-plan';
import { flagsY, schoolEnd } from './space-shanghai-huabin-garden-sidewalks';
import {
  grades, kerb, registerGrade, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Way 1375058254, from the T junction with Pingfu Road. U follows the
// north carriageway east. Negative V is north, towards the estate.
export const avenueAngle=Math.atan2(-175.5,325.6);
const c=Math.cos(avenueAngle),s=Math.sin(avenueAngle);
export function avenueAt([u,v]:Point):Point {
  return [-5452.6+c*u-s*v,12251.3+s*u+c*v];
}
function avenueUV([x,z]:Point):Point {
  return [(x+5452.6)*c+(z-12251.3)*s,(z-12251.3)*c-(x+5452.6)*s];
}
export type Frontage = ReturnType<typeof frontage>;
export type Span = {a:Point;b:Point;width:number;angle:number;mid:Point};
export function segment(a:Point,b:Point):Span {
  const x=b[0]-a[0], z=b[1]-a[1];
  return {a,b,width:Math.hypot(x,z),angle:Math.atan2(z,x),mid:[a[0]+x*.5,a[1]+z*.5]};
}
export function links(points:Plan) {
  return points.slice(1).map((b,i)=>segment(points[i],b));
}
type Paved={points:Plan;top:number;finish:string};
type Crossing=[u:number,v:number,u1:number,v1:number,y?:number,y1?:number];
export const raised=-.493, lowered=-.635;
function frontage(key:string,anchor:Point) {
  const solids:ShanghaiPolygon[]=[],patches:Paved[]=[],tiles:StreetGrade[]=[],edges:StreetGrade[]=[];
  const corner=(u:number,v:number,y:number):GradeCorner=>[avenueAt([u,v]),y];
  function pave(points:Plan,top:number,finish='fine-grey-pavers') {
    patches.push({points:points.map(avenueAt),top,finish});
  }
  function solid(ring:Plan,height:number,minHeight=0) {
    const points=ring.map(avenueAt);
    solids.push({kind:'building',id:key+'/'+solids.length,minHeight,height,points:[...points,points[0]]});
  }
  function item([x,z]:Point,w:number,d:number,height:number,minHeight=0) {
    solid([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],height,minHeight);
  }
  function wall({a,b,angle}:Span,depth:number,height:number) {
    const x=Math.sin(angle)*depth/2,z=-Math.cos(angle)*depth/2;
    solid([[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]],height);
  }
  function walk(sections:Crossing[]) {
    const corners=sections.map(([u,v,w,z,y=raised,h=y])=>[corner(u,v,y),corner(w,z,h)]);
    for(let i=1;i<corners.length;i++) {
      const [a,b]=corners[i-1], [d,c]=corners[i];
      tiles.push(...grades(a,b,c,d));
      kerb(edges,-.724,a,d);
      kerb(edges,-.724,c,b);
    }
    const [a,b]=corners[0],[d,c]=corners[corners.length-1];
    kerb(edges,-.724,b,a);
    kerb(edges,-.724,d,c);
  }
  return {key,anchor:avenueAt(anchor),solids,patches,tiles,edges,pave,solid,item,wall,walk};
}

export const avenue=frontage('huabinYuannanAvenue',[-91,-11]);
export const cornerStart:Crossing=[-19.38,-5.513,-19.38,-8.212];
export const southGate=-146.398, southGateV=-8.369;
export const gateHouse:Point=[-141.54,-10.453],gateTablet:Point=[-150.71,-8.646];
export const liftingArm:Point=[-143.512,-9.563],footRail:Point=[-145.012,-8.979];
export const roadRails=[[-161.58,-152.505],[-139.077,cornerStart[0]]] as const;
export const railV=-5.647;
// The eastern bay projects to V -7.8. Set the wall out here for the
// ground-floor AC grille. No lamps or tree pits in the narrow section.
export const southWall=[
  ...links([[-162.18,-8.587],[-152.47,-8.587]]),
  ...links([[-139.86,-8.626],[-118.19,-8.478],[-108.34,-8.226],
    [-99.45,-7.882],[-89.21,-7.633],[-68.06,-7.682],[-55.13,-7.591],
    [-47.73,-7.169],[-44.83,-7.169],[-36.07,-7.752],[cornerStart[2],cornerStart[3]]]),
];
for(const w of southWall)avenue.wall(w,.186,1.968);
for(const [a,b] of roadRails)avenue.wall(segment([a,railV],[b,railV]),.089,1.099);
avenue.item(gateTablet,3.76,.589,2.109);
avenue.item([gateTablet[0]+1.188,gateTablet[1]-.02],.689,.099,2.855,2.168);
avenue.item(gateHouse,3.49,3.905,3.91);
avenue.item([gateHouse[0]-2.154,gateHouse[1]-.521],.83,2.601,2.594,2.432);
avenue.item(liftingArm,.334,1.26,1.283);
avenue.item(footRail,.157,1.512,1.455);
export const avenueTrees:Plan=[-158.38,-135.21,-127.53,-119.44,-111.29,-101.34,
  -92.67,-84.03,-75.21,-66.55,-57.38,-36.14,-27.61].map(u=>[u,-5.956]);
export const avenueLights:Plan=[[-132.38,-5.909],[-95.26,-5.901],[-59.19,-5.916],[-22.87,-5.914]];
for(const p of avenueTrees)avenue.item(p,.38,.38,3.671);
for(const p of avenueLights)avenue.item(p,.201,.201,8.432);
avenue.walk([
  [-162.18,-5.513,-162.18,-8.587],
  [-153.68,-5.513,-153.68,-8.587],
  [-152.442,-5.513,-152.442,southGateV,lowered,-.582],
  [-139.297,-5.513,-139.297,southGateV,lowered,-.582],
  [-138.147,-5.513,-138.147,-8.626],
  ...southWall.slice(1,-1).map(({b:[u,v]}):Crossing=>[u,-5.513,u,v]),
  cornerStart,
]);
avenue.pave([[-152.442,southGateV],[-139.297,southGateV],[-139.297,-13.359],
  [-142.889,-18.446],[-148.607,-18.688],[-149.892,-14.21],[-152.442,-10.94]],.068);

export const pingfu=frontage('huabinYuannanPingfu',[-1.64,-39.8]);
const curbU=(v:number)=>-2.202-(19+v)*.01287;
const curbEast=(v:number)=>curbU(v)+6.032;
export const sideV=-52.411, sideU=-5.346;
// The May 2019 panoramas and April 2025 orthophoto both show a
// triangular traffic island with a diagonal gap through the planting.
export const westEntry:Point=[-6.811,-15.981],eastEntry:Point=[8.971,-13.551];
export const gap=segment([-2.312,-13.671],[3.629,-11.798]);
export const crossingArms=[segment(westEntry,gap.a),segment(gap.b,eastEntry)];
const left:Crossing[]=[
  cornerStart,
  [-14.69,-7.14,-15.94,-9.358],
  [-11.29,-9.934,-13.218,-11.524],
  [-8.537,-13.109,-10.462,-14.839],
  [-7.941,-14.196,-10.11,-15.639,lowered,-.531],
  [-5.681,-17.766,-7.77,-19.423,lowered,-.531],
  [-4.836,-19.019,-7.039,-20.815],
  [-3.45,-21.403,-5.884,-22.628],
  [curbU(-25.086),-25.086,sideU,-25.086],
  [curbU(-49.19),-49.19,sideU,-49.19],
  [curbU(-50.262),-50.262,sideU,-50.262,lowered,-.594],
  [curbU(-54.56),-54.56,sideU,-54.56,lowered,-.594],
  [curbU(-55.74),-55.74,sideU,-55.74],
  [curbU(-72.12),-72.12,sideU,-72.12],
  [curbU(-73.37),-73.37,sideU,-73.37,lowered,-.563],
  [curbU(-80.45),-80.45,sideU,-80.45,lowered,-.563],
  [curbU(-81.68),-81.68,sideU,-81.68],
  [curbU(-83.64),-83.64,sideU,-83.64],
];
const [roadEnd,schoolBack]=schoolEnd.map(avenueUV);
const right:Crossing[]=[
  [...roadEnd,...schoolBack,flagsY],
  [16.31,-6.253,16.45,-14.801],
  [12.239,-10.521,14.792,-15.921],
  [10.713,-11.759,13.863,-16.054,lowered,-.515],
  [7.229,-15.343,9.061,-17.297,lowered,-.515],
  [6.102,-17.041,8.235,-18.563],
  [4.849,-19.623,7.558,-20.427],
  [curbEast(-23.866),-23.866,7.42,-23.866],
  [curbEast(-83.64),-83.64,8.183,-83.64],
];
pingfu.walk(left);
pingfu.walk(right.slice().reverse());
// Flared asphalt either side of the original six-metre way. It sits
// just below the road surface and never raises a crossing threshold.
const line=([u,v]:Crossing):Point=>[u,v];
pingfu.pave([...left.slice(0,9).map(line),...right.slice(0,8).map(line).reverse(),
  [roadEnd[0],-4.91],[-19.38,-5.104]],.002,'asphalt-base');
export const arcRailsEnd:Point=[-10.94,-10.586];
export const cornerRails=links([[cornerStart[0],railV],[-14.83,-7.23],arcRailsEnd]);
export const cornerWalls=links([[cornerStart[2],cornerStart[3]],[-15.94,-9.358],
  [-13.218,-11.524],[-10.462,-14.839],[-10.11,-15.639]]);
export const pingfuWall=links([[-10.11,-15.639],[-7.77,-19.423],[-5.884,-22.628],
  [sideU,-25.086],[sideU,-50.569]]);
// The south-west corner of the school is shared with campus 544164096.
export const schoolEdge:Plan=[[11.14,-83.64],[10.43,-34.46],[10.08,-18.731],
  [10.598,-17.316],[12.13,-16.28]];
export const schoolSections=links(schoolEdge);
pingfu.pave([[7.42,-23.866],[7.558,-20.427],[8.235,-18.563],[9.061,-17.297],
  [13.863,-16.054],[12.13,-16.28],[10.598,-17.316],[10.08,-18.731],[10.17,-23.866]],.08);
pingfu.pave([[8.183,-83.64],[7.42,-23.866],[10.17,-23.866],[10.43,-34.46],
  [11.14,-83.64]],.071,'park-grass');
pingfu.pave([schoolBack,[19.578,-15.203],[12.13,-16.28],[13.863,-16.054],
  [14.792,-15.921],[16.45,-14.801]],.067,'park-grass');
for(const span of cornerRails)pingfu.wall(span,.093,1.142);
for(const span of [...cornerWalls,...pingfuWall])pingfu.wall(span,.24,2.117);
for(const span of schoolSections)pingfu.wall(span,.398,2.469);
for(const v of [sideV-1.773,sideV+1.773])pingfu.item([sideU,v],.721,.352,2.512);
pingfu.item([sideU,sideV],1.685,3.89,2.967,2.344);
export const westPlanes:Plan=[[-11.55,-10.494],[-4.946,-20.132],
  ...[-26.74,-35.71,-44.42,-58.29,-67.07].map((v):Point=>[curbU(v)-.653,v])];
export const eastPlanes:Plan=[...[-21.372,-28.081,-36.85,-45.623,-54.46,-62.98,-72.31,-80.76]
  .map((v):Point=>[v>-23?5.072:curbEast(v)+.689,v])];
export const pingfuLights:Plan=[[-2.58,-38.362],[-2.149,-70.891],[5.101,-53.973]];
export const pingfuSpeed:Point=[4.728,-24.4];
for(const p of [...westPlanes,...eastPlanes])pingfu.item(p,.398,.398,3.677);
for(const p of pingfuLights)pingfu.item(p,.213,.213,8.42);
pingfu.item(pingfuSpeed,.17,.17,5.481);
function side(point:Point,s:number):Point {
  return [point[0]-s*Math.sin(gap.angle),point[1]+s*Math.cos(gap.angle)];
}
const n0=side(gap.a,-1.12),n1=side(gap.b,-1.12),s0=side(gap.a,1.12),s1=side(gap.b,1.12);
pingfu.pave([n0,n1,s1,s0],.033,'fine-granite');
export const islands:Plan[]=[
  [n0,[-1.671,-15.512],[.863,-20.548],[1.352,-20.459],[1.847,-19.122],[3.601,-14.032],n1],
  [s0,s1,[6.718,-7.512],[6.697,-6.817],[-5.944,-6.808],[-5.966,-7.292]],
];
export const islandBeds:Plan=[[.82,-15.993],[2.018,-14.788],[-3.426,-8.178],[.294,-9.737],[4.382,-7.714]];
export const stone:Point=[-.51,-16.583];
for(const ring of islands)pingfu.pave(ring,.133,'park-grass');
for(const p of islandBeds)pingfu.item(p,.802,.801,.879);
pingfu.item(stone,1.274,.837,.938);

// Pingfu Road 19. The school edge clips the two northern roofs of
// GloBFP 459335/459336. The tile estimate for the main hall is high:
// the street frontage and the published description both show two floors.
export const civic=frontage('huabinYuannanCivic',[-36.72,-60.81]);
export const redHall:Plan=[
  [-59.29,-83.431],[-47.51,-83.431],[-47.83,-72.1],[-8.447,-72.1],
  [-8.447,-57.331],[-25.283,-57.331],[-29.02,-58.19],[-41.46,-46.21],[-59.88,-65.63],
];
export const sideAnnex:Plan=[[-30.45,-83.62],[-8.31,-83.62],[-8.31,-78.882],[-30.45,-78.882]];
export const mainEave=8.132,annexEave=7.228;
civic.solid(redHall,mainEave+.865);
civic.solid(sideAnnex,annexEave+.244);
export const hallEntry=segment([-8.447,-72.1],[-8.447,-57.331]);
export const signWidth=5.638;
export const hallGates=segment([-7.932,-78.888],[-7.932,-72.133]);
export const parkingPosts=[-60.194,-64.374,-68.841,-71.887];
export const bikes:Point[]=[[-2.293,-61.154],[-2.361,-63.014]];
for(const v of parkingPosts)civic.item([-5.584,v],.113,.113,1.026);
for(const p of bikes)civic.item(p,.373,1.634,1.213);
for(const p of [hallGates.a,hallGates.b])civic.item(p,.821,.807,2.582);
civic.wall(hallGates,.128,2.351);
civic.item([-7.124,-81.234],2.381,4.69,1.971);
civic.item([-6.92,-55.744],3.148,2.823,2.013);
civic.pave([[sideU,-54.154],[sideU,-83.64],[-32.637,-83.64],[-32.637,-70.882],
  [-8.737,-70.882],[-8.737,-54.154]],.087,'pale-pavers');
civic.pave([[-47.647,-83.65],[-32.637,-83.65],[-32.637,-72.006],[-47.647,-72.006]],.044,'park-grass');

// The red court and its pair of beds are visible from above. The small
// metal feature is an interpretation of two published 2011 estate views.
export function oval([x,z]:Point,rx:number,rz=rx,count=28):Plan {
  return Array.from({length:count},(_,i):Point=>
    [x+rx*Math.cos(i*2*Math.PI/count),z+rz*Math.sin(i*2*Math.PI/count)]);
}
export const gardenCentre:Point=[-65.4,-48.26];
export const gardenBeds:[Point,number][]=[[[-63.46,-45.938],2.372],[[-68.846,-50.467],2.114]];
civic.pave(oval(gardenCentre,9.732,8.749),.079,'oxide-red');
civic.pave([[-80.282,-45.105],[-73.415,-49.024],[-71.866,-43.944],
  [-78.792,-42.273]],.072,'fine-granite');
civic.pave([[-67.201,-40.551],[-63.426,-41.075],[-60.6,-36.129],[-64.244,-34.94]],.072,'fine-granite');
for(const [centre,r] of gardenBeds) {
  // The raised beds are solid retaining rings. Only the surrounding
  // court, never the soil inside those rings, can lift a walking path.
  civic.solid(oval(centre,r),.517);
}
civic.item(gardenBeds[0][0],1.572,1.464,4.424);
export const civicTrees:Plan=[[-75.81,-52.254],[-72.61,-53.771],[-66.723,-58.46],
  [-54.348,-44.962],[-53.23,-40.789],[-70.863,-39.187],[-73.818,-41.468]];
for(const p of civicTrees)civic.item(p,.319,.319,3.979);
// Shangzhong Road numbers 600 and 602. The 2019 street views show a
// two-storey rust-red front building and an open, barrel-roofed passage.
// The latter is a roof with posts, not a building across the walking line.
export const west=frontage('huabinYuannanWest',[-217,-31]);
export const former600=-216.417,former602=-172.041;
export const westRails=[-283.17,-237.062] as const;
export const westKerb=-5.513,westWallV=-8.587;
export const westWalls=links([[-284.618,westWallV],[-245.113,westWallV]]);
westWalls.push(segment([-212.413,westWallV],[-177.061,westWallV]),
  segment([-167.03,westWallV],[-162.18,westWallV]));
export const passageRibs=[-8.948,-13.978,-17.152,-20.338,-22.673,-25.732,-30.964,-32.172];
export const passageWidth=9.398,passageBase=3.783,passageRise=1.362;
export const gateLine=-9.087,opening=2.036;
export const westSteps:Point[]=[[-278.74,-5.864],[-270.19,-5.875],[-260.93,-5.924],
  [-253.251,-5.974],[-206.738,-5.902],[-197.921,-5.937],[-188.217,-5.925]];
export const westPosts:Point[]=[[-273.16,-6.043],[-236.96,-5.921],[-203.103,-5.955],[-169.477,-5.984]];
export const worksFence=links([[-153.783,-9.337],[-152.125,-17.529],[-150.897,-24.946]]);
worksFence.push(...links([[-150.041,-33.159],[-148.867,-49.468],[-143.346,-74.787]]));
export const officeLots=[
  {record:459315,centre:[-232.74,-11.606] as Point,angle:0,w:24.746,d:6.021,height:7.496},
  {record:459502,centre:[-275.759,-13.852] as Point,angle:.137,w:9.623,d:6.262,height:7.446},
  {record:459505,centre:[-270.062,-31.507] as Point,angle:-1.381,w:14.513,d:6.658,height:7.644},
  {record:459321,centre:[-160.568,-19.62] as Point,angle:.046,w:10.689,d:9.151,height:4.249},
  {record:459323,centre:[-185.877,-49.829] as Point,angle:.215,w:17.386,d:9.619,height:10.49},
  {record:459324,centre:[-208.36,-76.566] as Point,angle:.214,w:5.777,d:15.584,height:6.472},
];
export function officeRect({centre:[u,v],angle,w,d}:typeof officeLots[number]):Plan {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
    [u+c*w*i/2-s*d*j/2,v+s*w*i/2+c*d*j/2]);
}
for(const row of officeLots)west.solid(officeRect(row),row.height);
for(const wall of [...westWalls,...worksFence])west.wall(wall,.209,2.17);
for(const p of westSteps)west.item(p,.373,.373,3.831);
for(const p of westPosts)west.item(p,.213,.213,8.63);
west.item([(westRails[0]+westRails[1])/2,railV],westRails[1]-westRails[0],.093,1.01);
west.item([former600,westWallV],7.922,.222,2.235);
for(const s of [-1,1]) {
  west.item([former600+s*3.692,westWallV],.583,.619,2.63);
  west.item([former602+s*4.704,gateLine],.682,.659,2.697);
  west.item([former602+s*(opening/2+4.478)/2,gateLine],4.478-opening/2,.159,2.065);
  for(const v of passageRibs.slice(1))west.item([former602+s*passageWidth/2,v],.237,.237,passageBase);
}
const farRib=passageRibs[passageRibs.length-1];
west.item([former602,(farRib+passageRibs[0])/2],passageWidth,passageRibs[0]-farRib,
  passageBase+passageRise+.084,passageBase-.178);
const edge=(u:number,h=raised,k=h):Crossing=>[u,westKerb,u,westWallV,h,k];
west.walk([edge(-284.618),edge(-221.412),edge(-220.136,lowered,-.593),edge(-212.854,lowered,-.593),
  edge(-211.589),edge(-178.31),edge(-176.864,lowered,-.598),edge(-167.201,lowered,-.598),
  edge(-165.813),edge(-162.18)]);
west.pave([[-220.136,westWallV],[-212.854,westWallV],[-212.854,-19.621],[-220.136,-19.621]],.057);
west.pave([[-176.864,westWallV],[-167.201,westWallV],[-166.863,-33.027],[-177.317,-34.219]],.052);
west.pave([[-166.492,-31.106],[-156.327,-75.873],[-153.162,-83.613],[-149.698,-82.935],
  [-152.916,-75.117],[-162.233,-34.317],[-159.674,-27.139],[-162.418,-26.141]],.062);
west.pave([[-177.732,-25.023],[-164.797,-24.205],[-159.7,-24.02],[-151.076,-22.193],
  [-150.074,-27.754],[-163.644,-30.144],[-177.826,-31.66]],.056,'warm-grey-asphalt');
export const vergeTrees:Plan=[[-159.13,-34.175],[-155.27,-38.818],[-152.148,-47.993],
  [-150.469,-54.624],[-148.063,-66.409],[-147.665,-71.683],[-150.446,-18.923],
  [-146.974,-36.218],[-142.844,-50.386],[-133.809,-32.681],[-126.754,-33.271],
  [-130.898,-41.302],[-134.903,-50.226],[-131.864,-61.551],[-121.241,-34.14]];
for(const p of vergeTrees)west.item(p,.342,.342,3.41);
// Use the actual western edge of each portal wall. The two projected
// carriageway centrelines converge by 1.1 m on the way into the tunnel.
const tunnel=portals[0];
const join=(v:number)=>avenueUV(tunnel.at(tunnel.flank,v));
export const screens=frontage('huabinShangzhongScreen',[-136,16]);
export const noiseWalls=[
  segment([-226.37,7.419],join(tunnel.north)),
  segment([-218.47,25.552],join(tunnel.south)),
];
export const centralStrip=segment([-225.34,16.907],join(0));
export const vergeStrip=segment([-252.81,6.866],join(tunnel.north-.511));
for(const edge of noiseWalls)screens.wall(edge,.348,5.12);
screens.wall(centralStrip,.556,.59);
screens.wall(vergeStrip,.534,.439);
// At the western ends short angled braces continue at kerb height.
export const endBraces=noiseWalls.map(({a:[u,v]})=>segment([u-5.936,v],[u,v]));
for(const edge of endBraces)screens.wall(edge,.421,.86);
// Back the uncovered shoulders at the western merge. Keep the visible
// road surface and the mapped lane elevations above the backing slab.
screens.pave([[-278.73,5.49],[-44.172,5.49],noiseWalls[0].b,noiseWalls[1].b,
  noiseWalls[1].a,[-278.67,25.51]],-.014,'asphalt-base');
export const southShoulder:Plan=[[-218.47,25.783],join(9.71),join(12.49),[-218.47,26.229]];
screens.pave(southShoulder,.059,'park-grass');

const streetPlans=[avenue,pingfu,civic,west,screens];
export function yuannanLaneExtras(keys:ReadonlySet<string>) {
  return streetPlans.flatMap(p=>keys.has(p.key)?p.solids:[]);
}
export function yuannanLanePaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>) {
  for(const p of streetPlans)if(keys.has(p.key)){
    for(const {points,top} of p.patches)terrain.addPaving(points,()=>top-.65);
    for(const grade of p.tiles)registerGrade(terrain,grade);
  }
}
