import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { walkwayHeight, walkwayWidth } from './space-shanghai-banks31-dongjiadu-quay-plan';
import { siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { apronCars, apronFence, apronSouth, expoApronKey } from './space-shanghai-banks31-jiangnan-deck-apron-plan';
import { arenaAngle, arenaEave, arenaFeet, arenaForum, arenaForumKey, arenaKey, arenaOrigin, arenaOutline } from './space-shanghai-banks31-jiangnan-arena-plan';
import { footballBlocks, footballKey } from './space-shanghai-banks31-jiangnan-dock-football-plan';
import { busKey, depotFeet, depotKey, gates, hall, paveIslands, shelters } from './space-shanghai-banks31-jiangnan-bus-plan';
import { arcadeSeats, bollardBases, eastAwning, loungeFeet, loungeSeats, paveQuay, paveWharf, pierArcade, pierBuildings,
  pierFive, pierHouses, pierThree, quayAngle, quayKey, quayOrigin, quayPoint, terraceBenches, westAwning, wharfKey, wharfLights }
  from './space-shanghai-banks31-jiangnan-quay-plan';
import { courtFeet, courtKey, parkingFeet, parkingKey } from './space-shanghai-banks31-jiangnan-jumen-court-plan';
import { binfenBuildings, bundAngle, bundOrigin, bundPoint, courtPiers, courtRoofKey, jiangbinKey, jiangbinPierFeet, podiumHeight }
  from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { garageFeet, garageKey, gardenFeet, gardenKey, sportsKey as binfenSportsKey, squareFeet, squareKey, tennisFeet }
  from './space-shanghai-banks31-jiangnan-haiwaitan-square-plan';
import { eastFeet, eastKey, palaceFeet, palaceKey, sillHeight, sillOutline, westFeet, westOfficeKey }
  from './space-shanghai-banks31-jiangnan-jumen-plan';
import { shipAngle, shipFeet, shipGroveKey, shipOrigin, shipSailFeet, shipTroughs, shipWalkKey,
  waterPoint } from './space-shanghai-banks31-jiangnan-ship-plan';
import { gatePlan, hallPlan, industryAngle, industryCourtKey, industryGateKey, industryHallKey,
  industryPoint, industryWorksKey, worksPlan, yardBoxes, yardCars } from './space-shanghai-banks31-jiangnan-industry-plan';
import { annexes, annexKey, arcadeCrown, boarding, dockArcade, dockGroundKey, dockLips, dockOrigin, dockAngle, dockRoofKey, dockRoofWay,
  lobbyBoard, lobbyBoxes, lobbyHouse, lobbyKey, lobbyLantern, lobbyTents, mastBase, mastX, mastZ, museumAxis,
  museumKey, museumWalks, museumWalls, padelFences, padelKey, paveMuseum, quayEnd, quayWalls, shoe,
  waterPedestal, yuanwangKey } from './space-shanghai-banks31-jiangnan-dock-plan';
import { paveSkatePark, rinkBoards, rollerNets, skateKey, skateWalls } from './space-shanghai-banks31-jiangnan-dock-skate-plan';
import { designAngle, designBase, designFigure, designOrigin, designPlazaKey, firstBasin, fishBeds, gardenHouse,
  practiceCourtKey, practicePlan, serviceHeight, serviceKey, servicePavilion, serviceStairs, settling,
  terracottaAngle, terracottaOrigin, wetlandAngle, wetlandChannel, wetlandKey, wetlandOrigin, workshopWheel }
  from './space-shanghai-banks31-jiangnan-ubpa-plan';
import { footprintAngle, footprintCourtKey, footprintOrigin, gridAngle, gridCars, gridCourtKey, gridOrigin,
  longhuaAngle, longhuaCars, longhuaParking }
  from './space-shanghai-banks31-jiangnan-workshops-plan';

export const waimaKey = 'bansongWaima';
export const greenwayKey = 'bansongGreenway';
export const ferryKey = 'bansongLujiaFerry';
export const sportsKey = 'bansongSports';
export const pitchKey = 'bansongPitch';
export const baseKey = 'bansongBaseOffice';
export const baotunKey = 'bansongBaotunCourt';
export const campusKey = 'bansongGardenCampus';
export const cornerKey = 'bansongBaotunCorner';
export const cornerGardenKey = 'bansongCornerGardens';
export const field: Plan = [[36.8, -9.7], [91.3, -9.1], [92.5, -98.1], [37.9, -98.9]];
export const parkingBay = 2.596;
export const parkingStart = -90.392;
export const clubRows = [
  { x: 13.133, stalls: [2, 5, 12, 18], face: 1 },
  { x: 29.501, stalls: [1, 3, 4, 11, 22, 24], face: -1 },
] as const;
export const clubCars = clubRows.flatMap(({ x, stalls, face }) => stalls.map((i, j) => ({
  x, z: parkingStart + parkingBay * i, face, w: 1.839 + (j % 2) * .066,
  d: 4.346 + (i % 3) * .171, h: i % 3 === 0 ? 1.711 : 1.498,
})));
export const ferryWings = [[-17.945, -3.297], [12.92, 21.89]] as const;
export const ferryHall = { z: 14.77, d: 14.79, h: 8.162 };
export const ferryPier = { a: 3.32, b: 6.551, front: 22.165, back: 20.954 };
export const secondHall = { x: 2.46, z: 55.61, w: 75.24, d: 25.56, h: 11.956 };
export function tennisHall(): Plan {
  const { x, z, w, d } = secondHall;
  return [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
}
export const sportsOrigin: Point = [-218.5, 5112.6];
export const sportsAngle = Math.atan2(5155.2 - sportsOrigin[1], -153.7 - sportsOrigin[0]);
export const baotunOrigin: Point = [-996.3,5562.3];
export const baotunAngle = Math.atan2(5592.2-5614.9, -942.4+964.4);
export const baotunLots = [1287059321,1287059322,1287059323,1287059324];
// The eastern podium fills the gap between the two towers. The narrow
// road beside the clubhouse remains an open route into the garden.
export const baotunPodium = [
  { x: 25.442, z: -42.854, w: 14.691, d: 40.682, angle: .037, h: 9.943 },
  { x: 24.615, z: 34.697, w: 12.002, d: 93.529, angle: .037, h: 9.538 },
];
export const baotunSign = { x: 35.299, z: -9.201, w: 5.589, d: .706, angle: -Math.PI/2+.037, h: 2.877 };
// Pitched roof school immediately behind the Baotun towers. Use the
// photographed wings independently so the courts remain outside.
export const campusOrigin: Point = [-978,5702];
export const campusAngle = -.193;
export const campusBlocks = [
  { x: -12.19, z: -5.412, w: 28.637, d: 18.569, angle: 0, h: 15 },
  { x: 30.914, z: -11.112, w: 45.247, d: 14.648, angle: 0, h: 15 },
  { x: 60.221, z: -12.462, w: 17.822, d: 13.467, angle: Math.PI/2, h: 15 },
  { x: 27.663, z: 36.354, w: 36.218, d: 15.727, angle: .064, h: 15 },
  { x: 13.929, z: 13.334, w: 11.824, d: 34.506, angle: 0, h: 14.776 },
  { x: 12.938, z: 28.341, w: 8.086, d: 8.1, angle: 0, h: 21.184 },
  { x: 5.211, z: -9.81, w: 6.426, d: 8.911, angle: 0, h: 10.712 },
];
// The two brick-coloured towers have different bearings. The shorter
// southern base turns towards the public sidewalk. These are separate
// silhouettes in 3D-GloBFP grid 2435, rows 685121, 685117 and 685116.
export function cornerPoint(index: number, x: number, z: number): Point {
  const a=index===0 ? -.498 : .512;
  return [(index===0 ? 103 : 56) + x*Math.cos(a) - z*Math.sin(a),
    (index===0 ? -13 : 47) + x*Math.sin(a) + z*Math.cos(a)];
}
export const cornerTowers = [
  { h: 50.27, points: [[-24.6,-1],[-17.3,-1],[-17.3,-3],[-6.1,-3],[-6.1,-4.8],[-.5,-4.8],
    [-.5,-6.9],[16.2,-6.9],[16.2,-9.7],[24.2,-9.7],[24.2,2.8],[16.9,2.8],
    [16.9,5.9],[10.1,5.9],[10.1,2.6],[5.2,2.6],[5.2,4.9],[1.8,4.9],
    [1.8,8.5],[-7.5,8.5],[-7.5,13.7],[-15.8,13.7],[-15.8,7.7],[-24.6,7.7]] },
  { h: 50.05, points: [[-9.1,-.6],[-9.1,-4.2],[-7.2,-4.2],[-7.2,-6.5],[8.3,-6.5],[8.3,-.3],
    [4.4,-.3],[4.4,2.8],[8,2.8],[8,6],[4.3,6],[4.3,9.2],[-2.2,9.2],[-2.2,6.7],
    [-5.1,6.7],[-5.1,3.6],[-2.1,3.6],[-2.1,-.6]] },
].map(({h,points},index)=>({h,points:points.map(([x,z])=>cornerPoint(index,x,z))}));
export const cornerPodium = { h: 4.658, points: [
  [-9.478,.124],[-9.478,-4.499],[-7.556,-4.499],[-7.556,-6.892],[10.817,-6.892],
  [10.817,-15.713],[12.117,-17.794],[19.123,-21.167],[19.682,-18.493],
  [14.778,-16.829],[13.389,-13.257],[14.747,1.711],[14.231,6.521],[12.864,10.42],
  [10.096,14.943],[6.952,18.237],[.953,20.49],[-8.074,8.491],
].map(([x,z])=>cornerPoint(1,x,z)) };
export const cornerStreet: Point = [151.5,-3.1];
export const cornerBearing = Math.atan2(98.8,-90.1);
export const cornerStart = 66.883;
export const cornerCars = [1,2,5,6,7,11,14,16,17].map((bay,i)=>({
  x:14.374, z:-cornerStart-bay*parkingBay, face: i%4===1 ? -1 : 1, w:1.834+(i%2)*.068,
  d:4.281+(i%3)*.127, h: i%3===2 ? 1.689 : 1.493,
}));
// Curved entrance canopy. Its columns, like the parked cars, use the
// Bansongyuan Road axis. The centre of the walk stays open.
export const cornerCanopy: Plan = [[50.964,19.83],[51.527,21.834],[52.624,23.638],
  [54.173,25.231],[55.922,26.153],[58.328,26.586],[60.047,26.331],[63.091,25.709],
  [68.301,24.138],[74.061,22.751]];
export const cornerPiers = [0,4,7,9].map(i=>{
  const [u,v]=cornerCanopy[i];
  return {x:v+.79,z:-u,h:4.12,w:.497,d:.497,angle:0};
});
// The former business block at No. 20 has no building polygon. Its three
// street facades need independent bearings. Nearby OSM ways 1287055054
// and 1287055055 are the pitched roof halls farther southwest.
export const baseOrigin: Point = [-250, 5056];
export const baseBuildings = [
  { x: 7.073, z: 16.817, w: 44.012, d: 15.334, angle: -.054, h: 36.945 },
  { x: 31.382, z: -13.177, w: 12.392, d: 37.802, angle: .174, h: 11.897 },
  { x: 9.157, z: 48.793, w: 18.241, d: 29.116, angle: -.164, h: 10.787 },
];
export const rockLane: Point = [-253.8, 5438.8];
export const rockBank: Point = [-248.9, 5441.6];
export const ferryAxis: [Point, Point] = [[98.4, 4865.8], [92.7, 4875.3]];
export const ferryOrigin = ferryAxis[0];

// Pedestrians follow the same bends as the stonework. Only the two
// at-grade sections are raised. The three OSM bridges keep their own
// existing decks and collision profiles, including the crossing over
// the terminal. Way 870468703 continues south from Dongjiadu.
const roadPath = (roads: readonly ShanghaiRoad[], id: number) => roads.find(r => r.id === id)?.points;
export function waimaPaths(roads: readonly ShanghaiRoad[]) {
  const north = roadPath(roads, 870468703)?.filter(([, z]) => z >= 4720.1);
  const east = roadPath(roads, 1117841027);
  const crossing = roadPath(roads, 1117838847);
  const west = roadPath(roads, 1117841026);
  const street = roadPath(roads, 1298040473)?.filter(([, z]) => z > 4719);
  const bend = roadPath(roads, 1117841025);
  const south = roadPath(roads, 954628960);
  if (north?.length !== 3 || east?.length !== 9 || crossing?.length !== 4 || west?.length !== 6 ||
      street?.length !== 3 || bend?.length !== 6 || !south) return;
  // Use the outgoing tangent for the final metre of the common path.
  north.splice(2, 0, [188.2, 4721.09375]);
  const streetEdge = [...south.slice(-13), ...bend.slice(1, -1), ...street, [169.5, 4719] as Point];
  const deck = [...west].reverse().concat(crossing.slice(1), east.slice(1));
  return { north, streetEdge, deck, crossing: west.length + crossing.length - 2 };
}

// Way 1117838848 turns inland at the old sports park. Its short spur
// joins the path to the football pitch. The bank continues around the
// circular terrace and the two recessed piers to the Nanshi rock garden.
const c = Math.cos(sportsAngle), s = Math.sin(sportsAngle);
function sportsPoint([x, z]: Point): Point {
  return [sportsOrigin[0] + x * c - z * s, sportsOrigin[1] + x * s + z * c];
}
export function greenwayPaths(roads: readonly ShanghaiRoad[]) {
  const walk = roadPath(roads, 1117838848);
  const south = roadPath(roads, 775160487);
  if (walk?.length !== 10 || south?.length !== 4) return;
  const afterTurn: Plan = [[156.41, 31.72], [154.46, 56.37], [149.71, 72.12], [149.97, 82.18],
    [151.02, 99.7], [150.82, 107.55], [148.69, 111.89], [142.21, 115.61], [135.21, 116.54],
    [128.14, 119.41], [124.23, 127.55], [124.54, 141.21], [127.31, 163.84], [132.86, 175.76],
    [144.57, 181.84], [149.86, 187.21]];
  return [...walk.slice(0, -1), ...afterTurn.map(sportsPoint), south[2], rockLane];
}

export function bindJiangnanBanks(terrain: ShanghaiTerrain, authored: ReadonlySet<string>) {
  function strip(path: Plan) {
    const edge = (side: number) => path.map((_, i) => offsetPoint(path, i, side * walkwayWidth / 2));
    terrain.addPaving([...edge(-1), ...edge(1).reverse()], () => walkwayHeight - .65);
  }
  if (authored.has(waimaKey)) {
    const route = waimaPaths(terrain.roads);
    if (route) strip(route.north);
  }
  if (authored.has(greenwayKey)) {
    const route = greenwayPaths(terrain.roads);
    if (route) strip(route);
  }
  if (authored.has(pitchKey)) terrain.addPaving(field.map(sportsPoint), () => -.623);
  if (authored.has(skateKey)) paveSkatePark(terrain);
  if (authored.has(museumKey)) paveMuseum(terrain);
  if (authored.has(busKey)) paveIslands(terrain);
  if (authored.has(palaceKey)) terrain.addPaving(sillOutline.map(([x,z])=>quayPoint(x,z)),()=>sillHeight-.65);
  if (authored.has(quayKey)) paveQuay(terrain,authored.has(dockGroundKey));
  for(const pier of [pierThree,pierFive])if(authored.has(pier.key))paveWharf(terrain,pier);
}

// The second hall was captured only as a green tennis court. Preserve the
// pitch and open-air courts. The ticket hall has two public passages,
// so its rooms and short front pier receive separate solids. Do this only for
// loaded geometry. Keep the original roads and land outlines. The dock's
// overhead canopy needs separate ground supports and a clear span.
export function bindJiangnanGround(ground: ShanghaiPolygon[], authored: ReadonlySet<string>) {
  function add(id: string, points: Plan, height: number) {
    ground.push({ id, kind: 'building', height, points: [...points, points[0]] });
  }
  if (authored.has(sportsKey)) {
    add(sportsKey + '/tennis', tennisHall().map(sportsPoint), secondHall.h);
  }
  function blocks(key: string, origin: Point, bearing: number, buildings: typeof baseBuildings) {
    if (!authored.has(key)) return;
    const co = Math.cos(bearing), si = Math.sin(bearing);
    for (const [i, { x,z,w,d,angle,h }] of buildings.entries()) {
      const u = origin[0] + x*co - z*si, v = origin[1] + x*si + z*co;
      const a = angle + bearing;
      const at = siteAxis([[u,v], [u + Math.cos(a),v + Math.sin(a)]]);
      add(key + '/block/' + i, [at(-w/2,-d/2), at(w/2,-d/2), at(w/2,d/2), at(-w/2,d/2)], h);
    }
  }
  blocks(baseKey, baseOrigin, sportsAngle, baseBuildings);
  if (authored.has(expoApronKey)) {
    function parked(cars:typeof apronCars,angle:number) {
      return cars.map(({x,z,w,d,h})=>({x,z,w:d,d:w,h,angle}));
    }
    blocks(expoApronKey,dockOrigin,dockAngle,[...apronFence,...parked(apronCars,0),
      ...parked(apronSouth,Math.PI/2).map(p=>({...p,x:-p.z,z:p.x}))]);
  }
  blocks(padelKey, dockOrigin, dockAngle, padelFences);
  blocks(footballKey, dockOrigin, dockAngle, footballBlocks);
  blocks(busKey,dockOrigin,dockAngle,[hall,...gates,...shelters]);
  blocks(depotKey,dockOrigin,dockAngle,depotFeet);
  blocks(pierThree.key,pierThree.origin,pierThree.angle,[...pierThree.supports,...pierHouses,...pierArcade,...arcadeSeats,...eastAwning.feet]);
  blocks(pierFive.key,pierFive.origin,pierFive.angle,[...pierFive.supports,...pierBuildings,...westAwning.feet]);
  blocks(wharfKey,quayOrigin,quayAngle,[...loungeFeet,...loungeSeats,...wharfLights,...terraceBenches,...bollardBases]);
  blocks(palaceKey,quayOrigin,quayAngle,palaceFeet);
  blocks(eastKey,quayOrigin,quayAngle,eastFeet);
  blocks(westOfficeKey,quayOrigin,quayAngle,westFeet);
  blocks(courtKey,quayOrigin,quayAngle,courtFeet);
  blocks(parkingKey,quayOrigin,quayAngle,parkingFeet);
  blocks(jiangbinKey,bundOrigin,bundAngle,jiangbinPierFeet);
  blocks(courtRoofKey,bundOrigin,bundAngle,courtPiers);
  blocks(binfenSportsKey,bundOrigin,bundAngle,tennisFeet);
  blocks(squareKey,bundOrigin,bundAngle,squareFeet);
  blocks(gardenKey,bundOrigin,bundAngle,gardenFeet);
  blocks(garageKey,bundOrigin,bundAngle,garageFeet);
  for(const {key,wings} of binfenBuildings) {
    if(authored.has(key))for(const [i,ring] of wings.entries())
      add(key+'/wing/'+i,ring.map(p=>bundPoint(...p)),podiumHeight);
  }
  blocks(shipWalkKey,shipOrigin,shipAngle,[...shipSailFeet,...shipTroughs]);
  blocks(shipGroveKey,shipOrigin,shipAngle,[...shipFeet,waterPoint]);
  blocks(industryCourtKey,industryPoint(0,0),industryAngle,[
    ...yardCars.map(({x,z,d,w,h})=>({x,z,w:d,d:w,h,angle:0})),
    ...yardBoxes.flatMap(({box,fence})=>[box,fence]),
  ]);
  // Use the temporary perimeter only when it is present. If streaming
  // just one of the structures, keep the public paths open around it.
  if (authored.has(industryWorksKey)) {
    add(industryWorksKey+'/fence',worksPlan.map(([x,z])=>industryPoint(x,z)),3.72);
  } else {
    if (authored.has(industryHallKey))
      add(industryHallKey+'/shell',hallPlan.map(([x,z])=>industryPoint(x,z)),45);
    if (authored.has(industryGateKey))
      add(industryGateKey+'/base',gatePlan.map(([x,z])=>industryPoint(x,z)),23.3);
  }
  blocks(skateKey, dockOrigin, dockAngle, [...rinkBoards,...rollerNets,...skateWalls]);
  blocks(dockGroundKey,dockOrigin,dockAngle,dockLips.map(({wall})=>wall));
  blocks(yuanwangKey,dockOrigin,dockAngle,[...quayWalls,quayEnd]);
  blocks(lobbyKey,dockOrigin,dockAngle,[...lobbyTents,lobbyHouse,lobbyBoard,lobbyLantern,...lobbyBoxes]);
  blocks(annexKey,dockOrigin,dockAngle,[...annexes,waterPedestal]);
  if (authored.has(arenaKey)) add(arenaKey+'/hall',arenaOutline,arenaEave);
  blocks(arenaForumKey,arenaOrigin,arenaAngle,[arenaForum,...arenaFeet]);
  if (authored.has(museumKey)) {
    const axis=museumAxis(ground);
    if(axis) {
      const {inner,outer,run}=boarding;
      const walks=museumWalks.flatMap(({z,h,heading})=>[
        {x:outer,z:z+heading*1.728,w:1.699,d:3.456,h:2.395,angle:0},
        {x:inner,z:z+heading*.12,w:.33,d:.33,h:h-.2,angle:0},
        ...[inner,outer].map(x=>({x,z:z+heading*(run+.932),w:.33,d:.33,h:h/2,angle:0})),
      ]);
      blocks(museumKey,axis.origin,axis.angle,[...museumWalls,...walks]);
    }
  }
  if (authored.has(dockRoofKey)) {
    // The tensile roof was a solid wall across cycleway 1307691769.
    // Keep its overhead volume for the camera. The actual walls and
    // feet, but no part of the open concourse, meet the ground.
    const i=ground.findIndex(p=>p.id==='way/'+dockRoofWay && p.kind==='building');
    if (i>=0) {
      const roof=ground[i], [a,b]=roof.points;
      const origin:Point=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2;
      const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
      ground[i]={...roof,minHeight:3.08,height:24.68};
      add(dockRoofKey+'/arcade',practicePlan(origin,angle,dockArcade),arcadeCrown);
      for(const s of [-1,1]) {
        const footing:Plan=Array.from({length:8},(_,j):Point=>[
          mastX+mastBase*Math.cos(j*Math.PI/4),s*mastZ+mastBase*Math.sin(j*Math.PI/4),
        ]);
        add(dockRoofKey+'/mast/'+s,practicePlan(origin,angle,footing),26.14);
      }
      blocks(dockRoofKey,origin,angle,[-1,1].map(s=>({...shoe,z:s*span/2,h:2.39,angle:0})));
    }
  }
  blocks(baotunKey, baotunOrigin, baotunAngle, [...baotunPodium, baotunSign]);
  blocks(campusKey, campusOrigin, campusAngle, campusBlocks);
  blocks(practiceCourtKey, terracottaOrigin, terracottaAngle, [workshopWheel]);
  blocks(wetlandKey, wetlandOrigin, wetlandAngle, [gardenHouse]);
  if (authored.has(wetlandKey)) {
    add(wetlandKey+'/sediment',practicePlan(wetlandOrigin,wetlandAngle,firstBasin),settling.h);
    add(wetlandKey+'/beds',practicePlan(wetlandOrigin,wetlandAngle,fishBeds),.554);
    add(wetlandKey+'/channel',practicePlan(wetlandOrigin,wetlandAngle,wetlandChannel),.422);
  }
  if (authored.has(cornerKey)) {
    for (const [i,{points,h}] of [cornerTowers[0],cornerPodium].entries()) {
      add(cornerKey+'/base/'+i,practicePlan(campusOrigin,campusAngle,points),h);
    }
  }
  if (authored.has(cornerGardenKey)) {
    const co=Math.cos(campusAngle), si=Math.sin(campusAngle);
    const [x,z]=cornerStreet;
    const anchor: Point=[campusOrigin[0]+x*co-z*si,campusOrigin[1]+x*si+z*co];
    blocks(cornerGardenKey,anchor,campusAngle+cornerBearing+Math.PI/2,[
      ...cornerCars.map(({x,z,d,w,h})=>({x,z,w:d,d:w,h,angle:0})), ...cornerPiers,
    ]);
  }
  if (authored.has(designPlazaKey)) {
    add(designPlazaKey+'/figure',practicePlan(designOrigin,designAngle,designBase),designFigure.h);
  }
  if (authored.has(footprintCourtKey)) {
    const [origin]=practicePlan(footprintOrigin,footprintAngle,[longhuaParking]);
    blocks(footprintCourtKey,origin,footprintAngle+longhuaAngle+Math.PI/2,
      longhuaCars(parkingBay).map(({x,z,w,d,h})=>({x,z,w:d,d:w,h,angle:0})));
  }
  if (authored.has(gridCourtKey)) {
    blocks(gridCourtKey,gridOrigin,gridAngle+Math.PI/2,
      gridCars(parkingBay).map(({x,z,w,d,h})=>({x,z,w:d,d:w,h,angle:0})));
  }
  if (authored.has(serviceKey)) {
    add(serviceKey+'/hall',practicePlan(terracottaOrigin,terracottaAngle,servicePavilion),serviceHeight);
    const {x,z,w,d,h}=serviceStairs;
    add(serviceKey+'/riser',practicePlan(terracottaOrigin,terracottaAngle,[
      [x,z],[x+w,z],[x+w,z+d],[x,z+d],
    ]),h);
  }
  if (authored.has(pitchKey)) {
    for (const [i, { x, z, d, w, h }] of clubCars.entries()) {
      const a = x - d / 2, b = x + d / 2, l = z - w / 2, r = z + w / 2;
      const shape: Plan = [[a, l], [b, l], [b, r], [a, r]];
      add(pitchKey + '/parking/' + i, shape.map(sportsPoint), h);
    }
  }
  if (authored.has(ferryKey)) {
    const at = siteAxis(ferryAxis);
    const { z, d, h } = ferryHall;
    for (const [i, [a, b]] of ferryWings.entries()) {
      const l = z - d / 2, r = z + d / 2;
      add(ferryKey + '/room/' + i, [at(a, l), at(b, l), at(b, r), at(a, r)], h);
    }
    const { a, b, front, back } = ferryPier;
    add(ferryKey + '/pier', [at(a, back), at(b, back), at(b, front), at(a, front)], 3.842);
  }
}
