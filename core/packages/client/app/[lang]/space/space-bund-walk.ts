import * as THREE from 'three';
import { forEachWalkMesh, siteKey } from './space-shanghai-walk-mesh';
import type { SHANGHAI_VIEWS, ShanghaiView } from './space-shanghai';
import type { StepOff, Vec3 } from './space-state';
import { STREET_STEP, WATER_LEVEL, type ShanghaiTerrain } from './space-shanghai-terrain';
import cameras from './space-shanghai-cameras.json';
import { local, plaza, world } from './space-xuhui-survey';
import { bundPaths, atBundCrossing, isBundPath, type BundPathKey } from './space-bund-paths';

// A room may contain overlapping floors, a genuine stairwell, a balcony
// and furniture. Build a local index only on entering Walk. Reusing the
// visible triangles means Blender edits move collision surfaces too.
const radius = .137;
const step = .227;
const pitch = .65;
const cell = (v:number) => Math.floor(v / pitch);
const key = (x:number,z:number,band:number) => (band * 65536 + x) * 65536 + z;
const layer = (height:number) => Math.floor(height / 4);
const blockSize = 6; // Fine cells per side of a collision block.
const standingProbe = .42;
const departure = 2.2/30; // One normal walking frame at 30 Hz.
const person = 1.65;
const headroom = person + .086;
type MeshSource = { street:boolean; water: boolean; rope:boolean; finish: string; points: THREE.BufferAttribute; index: THREE.BufferAttribute | null };
// Pin only connected areas. In particular, the individual flower clusters
// are excluded, while retaining structural stems, fences and tree trunks.
const outdoorAreas={
  westBundTanks:{anchor:'tankMeadow', adjacent:['Tank1','Tank2','Tank3','Tank4','Tank5','Square','Garden','Pump','Lawn','Grove','Run','QuayBeds','AirLane','AirCars','Airfield','Pier']},
  westBundRun:{anchor:'westBundRun',adjacent:['Pump','Lawn','QuayBeds','Pier','PlayhousePlaza']},
  westBundAirfield:{anchor:'westBundApronWalk',adjacent:['AirRotor','AirLane','AirTower','AirPlaza','AirCars','AirDepot','Tanks','Tank1','Tank2','Tank3','Tank4','Run']},
  westBundDome:{anchor:'westBundDomeEntry',adjacent:['DomePlaza','DomeTower','PlayhousePlaza','Theatre','Pier']},
  westBundTheatre:{anchor:'westBundTheatreEntry',adjacent:['Dome','DomePlaza','PlayhousePlaza','Pier','DreamSquare','Gate2']},
  westBundAIPlaza:{anchor:'westBundAICourt',adjacent:['TwinEast','TwinWest']},
  westBundLumina:{anchor:'westBundLuminaDoor',adjacent:['LuminaPodium','MediaNobu','MediaArcade','MediaSpiralTiles','MediaTencent']},
  westBundMediaNobu:{anchor:'westBundMediaSpiral',adjacent:['MediaTencent','MediaArcade','MediaSpiralTiles','Lumina','LuminaPodium']},
  westBundGate2:{anchor:'westBundDreamWalk',adjacent:['Theatre','PlayhousePlaza','Pier','Gate1','Gate3','Gate4','GatePlaza','DreamSquare','DreamPier','DockStage']},
  // The Yu Garden camera group has no mesh of its own. Pin its twelve
  // physical precincts together for every entrance and the full city.
  yuGarden:{anchor:'yuGarden',members:['yuTea','yuBridge','yuMarket','yuEntrance','yuNorth','yuEast','yuInner','yuCentral','yuLibrary','yuLanes','yuGrove','yuCourt']},
} satisfies Record<string,{anchor:ShanghaiView} & ({adjacent:string[]} | {members:string[]})>;
// Survey cameras can be tens of metres above their walking surface. Pin the
// existing site and identify the arrival mesh by its authored finish. Neither
// a street below the quay nor a roof over the path sets the initial height.
const pathEntries = {
  astor: ['waibaiduDetails', 'deck planks 1'],
  bankE02: ['qiantanTaikooStone', 'pale-pavers'],
  bankR12: ['qiantanSk', 'Silver grey pavers'],
  bankW01: ['qiantanSk', 'Silver grey pavers'],
  bundMarinaNorth: ['bundMarina', 'grass'],
  bundMarinaTwins: ['bankN03', 'Bush hammered granite'],
  bundMarinaTwinsWest: ['bundMarina', 'weathered boardwalk'],
  bundParklandRopesSlide: ['bundParklandEast', 'red asphalt'],
  bundPierEastGantry: ['bundParklandEast', 'red asphalt'],
  bundQinHospitalFacade: ['bundQinFerry', 'granite pavement'],
  bundRiverHotel: ['bundPromenade', 'flamed river granite'],
  bundServiceInteriorFront: ['bundSidewalk', 'pale flamed granite'],
  bundYangpuDouyinFrame: ['bundYangpuDock', 'Wharf deck'],
  galaHall: ['northQuays', 'light-grey-flagstone'],
  longMuseum: ['longShore', 'Rough grass'],
  longMuseumRiver: ['longShore', 'Quayside paving'],
  marineTower: ['pudongCenturyStreet', 'silver granite paving'],
  noahsClub: ['oceanCourt', 'lawn'],
  oceanPool: ['oceanCourt', 'garden paving'],
  oceanTerrace: ['oceanCourt', 'lawn'],
  orientalSportsLake: ['orientalSportsLakefront', 'granite paving'],
  pudongAtourRoof: ['pudongAtour', 'Pucheng sidewalk'],
  superBrand: ['fuduQuay', 'light-concrete'],
  unionChurch: ['bundZhapuSouth', 'river paving'],
  waibaiduTablet: ['consulate', 'grass terraces'],
  westBundOrbit: ['longShore', 'Grey granite flags'],
} as const satisfies Partial<Record<ShanghaiView, readonly [string,string]>>;
type PathEntry = keyof typeof pathEntries;
function isPathEntry(view:string): view is PathEntry { return Object.hasOwn(pathEntries,view); }

// The camera above a cafe, sunken passage or fenced garden is a survey
// position. Only a fresh arrival uses the nearby public path. Its actual
// elevation comes from the streamed surface, including graded paths.
type PublicApproach = {site:string; finish:string; x:number; z:number; landmark:string};
const publicApproaches: Partial<Record<PathEntry, PublicApproach>> = {
  galaHall: {site:'northQuays', finish:'light-grey-flagstone', x:454.5, z:766.5, landmark:'gala'},
  longMuseum: {site:'longShore', finish:'Grey granite flags', x:-3785.2, z:7493.2, landmark:'longMuseum'},
  superBrand: {site:'fuduPark', finish:'muted-purple-permeable-asphalt', x:-642, z:1742, landmark:'superBrand'},
  waibaiduTablet: {site:'suzhouQuay', finish:'walkway', x:-1237.5, z:866.5, landmark:'waibaiduDetails'},
};

// Ground-level sightlines, measured from +X toward +Z in degrees. The
// second angle is positive above the horizon. Keep survey shots intact.
const pathAngles: Partial<Record<PathEntry, readonly [bearing:number, pitch:number]>> = {
  bankE02: [30, 2],
  galaHall: [56.9969, 5.1478],
  longMuseum: [13.1101, 2.4],
  marineTower: [-42, 11],
  noahsClub: [96, 4],
  oceanPool: [-66, 5],
  oceanTerrace: [-111, 7],
  pudongAtourRoof: [-111, 3],
  superBrand: [-30.4034, 5.8492],
  waibaiduTablet: [-120.1097, 17.9665],
};

export function firstPathDirection(id:string, eye:THREE.Vector3, direction:THREE.Vector3) {
  if (!isPathEntry(id)) return;
  const {camera,target} = cameras[id];
  const start = new THREE.Vector3(...camera);
  if (eye.distanceToSquared(start)>1e-6 ||
      direction.distanceToSquared(new THREE.Vector3(...target).sub(start).normalize())>1e-8) return;
  const angles = pathAngles[id];
  const rad = Math.PI/180;
  // Retain the original bearing on clear routes, lifting steep aerial shots.
  if (!angles && direction.y>=Math.sin(-12*rad)) return;
  const bearing = angles ? angles[0]*rad : Math.atan2(direction.z,direction.x);
  const tilt = (angles?.[1] ?? -2)*rad;
  return new THREE.Vector3(Math.cos(bearing)*Math.cos(tilt),Math.sin(tilt),Math.sin(bearing)*Math.cos(tilt));
}

// The receiving stairs or front wall can belong to another streamed site.
// Keep the additional meshes and kerb finishes with their physical walkway.
type PathSite = (typeof pathEntries)[PathEntry][0];
const pathGround: Partial<Record<PathSite, {adjacent: string[]; kerbs?: string[]}>> = {
  bankN03: {adjacent:['bankC05']},
  bundQinFerry: {adjacent:['bundQinHospital'], kerbs:['granite pavement']},
  bundParklandEast: {adjacent:['bundPierEast'], kerbs:['garden path','flamed granite']},
  bundSidewalk: {adjacent:['bundService','bundServiceInterior']},
};
type BuildingStart = {
  [K in ShanghaiView]: typeof cameras[K] extends {walkSites:string[]} ? K : never
}[ShanghaiView];
type WalkingSite = 'regent' | 'broadway' | 'heroes' | keyof typeof outdoorAreas | BundPathKey | BuildingStart | PathEntry;

// Read the same metadata as the menu without importing the scene renderer.
// Different floors of one building can require different sets of meshes.
function buildingSites(view:string) {
  return (cameras as typeof SHANGHAI_VIEWS)[view as ShanghaiView]?.walkSites;
}
function isBuildingStart(view:string): view is BuildingStart {
  return !!buildingSites(view)?.length;
}
export const buildingStarts = Object.keys(cameras).filter(isBuildingStart);

// The promenade and the avenue extend more than a kilometre. Keep the
// selected leg and nearby landings, including the camera at its first end.
function pathBounds(site: BundPathKey) {
  const [x,,z] = cameras[site].camera;
  const point = new THREE.Vector3(x,0,z);
  const bounds = new THREE.Box3().expandByPoint(point);
  const {stops,interiorCorner} = bundPaths[site];
  for (const [[u,v]] of stops) bounds.expandByPoint(point.set(u,0,v));
  if (interiorCorner) bounds.expandByPoint(point.set(interiorCorner[0],0,interiorCorner[1]));
  return bounds.expandByScalar(10);
}
// Knee-height botanical and water-level lenses do not represent a person's
// eye. Start on the path alongside that same bed when changing to walking.
export function outdoorStart(site:WalkingSite, view?:string):ShanghaiView|undefined {
  if (view==='regent') return 'regentDoor';
  // Both views look across the pond. Start on the bridge facing Huxinting.
  if (view==='yuGardenLake'||view==='yuGardenHuxinting') return 'yuGardenBridge';
  if (view==='tankTulips'||view==='tankPerennials') return 'tankPoppies';
  if (view==='tankPlumes') return 'tankGrasses';
  if (view==='tankReflection') return 'tankMist';
  if (view==='westBundMedia') return 'westBundMediaSteps';
  if (view==='westBundMediaStair'||view==='westBundMediaGalleries') return 'westBundMediaSpiral';
  if (site in outdoorAreas) return outdoorAreas[site as keyof typeof outdoorAreas].anchor;
  if (site==='regent'||site==='broadway'||site==='heroes'||isBuildingStart(site)||isPathEntry(site)) return;
  if (isBundPath(site)) return site;
  return outdoorAreas[site].anchor;
}

// These views share a physical pavement with the Regent arrival court.
// A bridge or aerial view still uses the nearest mapped road when walking.
const riverWalk = new Set(['suzhouQuay','quayGarden','quaySteps','quayEast','quayCorner','quayPudong','regentEntrance','astorGate',
  'redHallSteps','redHallCourt','redHallDoor','redHallArcade','redHallGrey',
  'receptionSteps','receptionGarden','receptionEntry']);

const parkWalk = new Set(['heroesGate','heroesWell','creekBridge','creekMouth','creekPark','creekWalk',
  'creekGarden','creekFlowers','creekBench','creekWest','unionGate','unionHall']);
export function hotelAtView(view:string, inside:boolean): WalkingSite | undefined {
  if (isBundPath(view) || isBuildingStart(view) || isPathEntry(view)) return view;
  if (view.startsWith('yuGarden')) return 'yuGarden';
  // An unassigned Pudong camera cannot use the Regent on the other bank.
  if (view.startsWith('regentPudong')) return;
  if (view.startsWith('tank') || view==='alibabaTanks') return 'westBundTanks';
  if (/^westBund(Run|Skywalk|FromRiver|Promenade|Bend)/.test(view)) return 'westBundRun';
  if (/^westBund(Air|Heliport|Apron)/.test(view)) return 'westBundAirfield';
  if (view.startsWith('westBundAI')) return 'westBundAIPlaza';
  if (view.startsWith('westBundLumina')) return 'westBundLumina';
  // Only the southern hotel and its galleries use the indoor route. The public bridge has its own landings.
  if (/^westBundMedia(?:Lobby|Steps|Nobu|Galleries|Stair|Spiral(?:Detail)?)?$/.test(view)) return 'westBundMediaNobu';
  if (view.startsWith('westBundDome')) return 'westBundDome';
  if (view.startsWith('westBundTheatre')) return 'westBundTheatre';
  if (/^westBund(Gate|Dream|Dock|Waves)/.test(view)) return 'westBundGate2';
  if (riverWalk.has(view) || inside && (view.startsWith('astor') || view.startsWith('reception'))) return 'regent';
  if (parkWalk.has(view)) return 'heroes';
  if (view.startsWith('regent') && (inside || view==='regent' || view==='regentDoor' || view==='regentCafe' || view==='regentTerrace')) return 'regent';
  if (view.startsWith('broadway') && inside) return 'broadway';
}

export function walkingSites(hotel: WalkingSite, eyeHeight: number, root?: THREE.Object3D) {
  if (isBundPath(hotel)) {
    const { sites } = bundPaths[hotel];
    if (!root) return new Set(sites);
    const area = pathBounds(hotel), box = new THREE.Box3(), near = new Set<string>();
    // Include just intersecting sections of a split site (e.g. North/South).
    root.traverse(group => {
      const id = siteKey(group);
      if (typeof id !== 'string' || !sites.some(name => id.startsWith(name))) return;
      group.updateWorldMatrix(true,false);
      if (box.setFromObject(group).intersectsBox(area)) near.add(id);
    });
    return near;
  }
  if (isPathEntry(hotel)) {
    const [site]=pathEntries[hotel];
    const sites = new Set<string>([site,...(pathGround[site]?.adjacent ?? [])]);
    const approach = publicApproaches[hotel];
    if (approach) { sites.add(approach.site); sites.add(approach.landmark); }
    return sites;
  }
  const assigned = buildingSites(hotel);
  if (assigned?.length) return new Set(assigned);
  const sites = new Set<string>([hotel]);
  if (hotel in outdoorAreas) {
    const area = outdoorAreas[hotel as keyof typeof outdoorAreas];
    if ('members' in area) return new Set(area.members);
    for (const site of area.adjacent) sites.add('westBund'+site);
  }
  if (hotel==='westBundGate2') {
    sites.add('westRoomsDock');
    sites.add('westEdgeDream');
  }
  if (hotel==='westBundTanks') {
    sites.add('westBundTankOneGlazing');
    sites.add('westBundTankFiveLawn');
    sites.add('westBundPumpLawnEdge');
  }
  if (hotel==='westBundRun') sites.add('westBundPumpLawnEdge');
  if (hotel==='broadway' && eyeHeight < 9) {
    sites.add('broadwayRooms');
    sites.add('broadwayEdge');
  }
  if (hotel==='heroes') {
    sites.add('creekMouth');
    sites.add('waitanyuan');
    sites.add('unionChurch');
    sites.add('waibaiduDetails');
  }
  if (hotel==='regent') {
    sites.add('regentInteriors');
    // Both sides of Huangpu Road, the garden stairs and the terrace
    // form one walking surface. No need to index them on upper floors.
    if (eyeHeight < 9) {
      sites.add('suzhouQuay');
      sites.add('astor');
      sites.add('astorRooms');
      sites.add('astorEdge');
      sites.add('waibaiduDetails');
      sites.add('consulate');
      sites.add('receptionHall');
      sites.add('redHall');
    }
  }
  return sites;
}

// Plants.tree emits fine branch tips as four tapered quads. Keep trunks,
// stakes, timber and incomplete strips solid. Never drop just one side.
const twigIndices=4*6;
function flexibleTwig(points:ArrayLike<number>,index:ArrayLike<number>|undefined,offset:number) {
  const at=(n:number)=>3*(index ? index[offset+n] : offset+n);
  const same=(u:number,v:number)=>points[u]===points[v] && points[u+1]===points[v+1] && points[u+2]===points[v+2];
  const squared=(u:number,v:number)=>(points[u]-points[v])**2+(points[u+1]-points[v+1])**2+(points[u+2]-points[v+2])**2;
  for (let i=0;i<twigIndices;i+=6) {
    const a=at(i), b=at(i+1), c=at(i+2), f=at(i+5);
    const next=(i+6)%twigIndices;
    if (!same(a,at(i+3)) || !same(c,at(i+4)) || !same(b,at(next)) || !same(c,at(next+5))) return false;
    // Up to 31 mm in diameter at the thick end, tapering by at least half.
    const widthSquared=squared(a,b);
    if (squared(a,c)<.25**2 || widthSquared>.022**2 || squared(c,f)>widthSquared*.25) return false;
  }
  return true;
}

type WalkCity = { root: THREE.Object3D; stream?: { readonly geometryRevision: number } };

export class BundWalk {
  private static readonly lastOutdoor = new WeakMap<THREE.Object3D,
    { site: WalkingSite; revision: number; walk: BundWalk }>();

  // Re-entering a park from orbit or the street uses the same copy of its
  // collision mesh. Keep one site per city. Indoor site selection can depend
  // on the arrival height, and an unversioned scene can change at any time.
  static forCity({root,stream}:WalkCity, site:WalkingSite, eyeHeight:number) {
    if (!stream || !(site in outdoorAreas || isBundPath(site) || isPathEntry(site))) {
      this.lastOutdoor.delete(root);
      return new BundWalk(root,site,eyeHeight);
    }
    const revision=stream.geometryRevision;
    const last=this.lastOutdoor.get(root);
    if (last?.site===site && last.revision===revision) {
      last.walk.streetExit=undefined;
      return last.walk;
    }
    const walk=new BundWalk(root,site,eyeHeight);
    this.lastOutdoor.set(root,{site,revision,walk});
    return walk;
  }

  private readonly cells = new Map<number, number[]>();
  private readonly fineCells = new Map<number, number[]>();
  private readonly sources: MeshSource[] = [];
  private readonly parkPavers = new Set<number>();
  private parkVerge?:Set<number>;
  private readonly waveLanding?: { quay:Set<number>; ramp:Set<number> };
  private readonly levels = new Map<number, number>();
  private readonly face = new THREE.Triangle();
  private readonly body = new THREE.Box3();
  private readonly normal = new THREE.Vector3();
  private readonly wall={x:0,z:0};
  private streetExit?:{ x:number; z:number; foot:number; dx:number; dz:number };

  private readonly pathEntry?: { site:PathSite; camera: number[]; finish: string; faces: Set<number>; kerbs: Set<number> };
  private readonly approach?: PublicApproach & {faces:Set<number>};
  private readonly sloped:boolean;
  private readonly gradedStart:boolean;
  private readonly area?: THREE.Box3;
  private readonly seamProbe:number;
  get byStreet() { return !!this.area; }
  get isPathEntry() { return !!this.pathEntry; }
  get hasPublicApproach() { return !!this.approach; }

  constructor(root: THREE.Object3D, hotel: WalkingSite, eyeHeight:number) {
    const sites = walkingSites(hotel,eyeHeight,root);
    if (sites.has('westBundDreamPier')) this.waveLanding={quay:new Set(),ramp:new Set()};
    // The 36 mm recessed slot drains on East Nanjing Road fit under a shoe.
    this.seamProbe = sites.has('nanjingPromenade') ? .04 : .014;
    if (isBundPath(hotel)) this.area = pathBounds(hotel);
    if (isPathEntry(hotel)) {
      this.pathEntry = { site:pathEntries[hotel][0], camera: cameras[hotel].camera, finish: pathEntries[hotel][1], faces: new Set(), kerbs: new Set() };
      const approach = publicApproaches[hotel];
      if (approach) this.approach = {...approach, faces:new Set()};
    }
    this.sloped = hotel in outdoorAreas || !!this.area || !!this.pathEntry;
    // Bridges and the Expo Axis entrance ramp share meshes with level floors.
    // Only the gate starts on the slope above the planted bank.
    this.gradedStart = hotel==='expoAxisGate' ||
      ['bundPostBridge','bundZhapuBridge','bundZhapuNorth','bundZhapuSouth','qichangBridge'].includes(buildingSites(hotel)?.[0] ?? '');
    // Legacy multi-site views combine separate buildings and disconnected
    // room sets. Only those views retain their original camera-height cut.
    const isolated = (hotel==='regent'||hotel==='broadway'||hotel==='heroes') && !isBuildingStart(hotel);
    const bottom = this.sloped ? -1 : isolated ? eyeHeight-9 : -Infinity;
    const top = this.sloped ? 11 : isolated ? eyeHeight+8 : Infinity;
    root.traverse(group => {
      const id = siteKey(group);
      if (!id || !sites.has(id)) return;
      group.updateWorldMatrix(true, true);
      const street = id.startsWith('bundRoadway');
      forEachWalkMesh(group, mesh => this.insert(mesh, bottom, top, street, id));
    });
  }

  private insert(mesh:THREE.Mesh, bottom:number, top:number, street:boolean, site:string) {
    const shader = Array.isArray(mesh.material) ? undefined : mesh.material.userData.spaceShaderKey;
    if (this.sloped && /^xuhui-(tree|flower|reed|shrub|spray)-v1$/.test(shader)) return;
    const geometry:THREE.BufferGeometry = mesh.geometry;
    const position = geometry.getAttribute('position');
    if (!position) return;
    // Skip whole batches outside the walk before copying vertices.
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const bounds = geometry.boundingBox?.clone().applyMatrix4(mesh.matrixWorld);
    if (bounds && (bounds.min.y > top || bounds.max.y < bottom ||
      this.area && !bounds.intersectsBox(this.area))) return;
    const points = new THREE.BufferAttribute(new Float32Array(position.count*3),3);
    for (let i=0;i<position.count;i++) points.setXYZ(i,position.getX(i),position.getY(i),position.getZ(i));
    points.applyMatrix4(mesh.matrixWorld);
    const p = points.array, index = geometry.index?.array;
    const id = this.sources.length;
    const entry=this.pathEntry;
    if (this.approach?.site===site && mesh.name.endsWith(' '+this.approach.finish)) this.approach.faces.add(id);
    if (entry && entry.site===site) {
      if (mesh.name.endsWith(' '+entry.finish)) entry.faces.add(id);
      if (pathGround[entry.site]?.kerbs?.some(name=>mesh.name.endsWith(' '+name))) entry.kerbs.add(id);
    }
    if (this.sloped && site==='westBundTanks' && shader==='xuhui-pavers-v1') this.parkPavers.add(id);
    if (this.sloped && site==='westBundTanks' && shader==='xuhui-verge-v1') (this.parkVerge??=new Set()).add(id);
    if (this.waveLanding) {
      if (site==='westBundDreamPier' && (mesh.userData.spaceName ?? mesh.name)==='Gate M Wave Wharf limestone')
        this.waveLanding.ramp.add(id);
      if ((site==='westBundDreamSquare' || site==='westBundPlayhousePlaza') && shader==='xuhui-pavers-v1')
        this.waveLanding.quay.add(id);
    }
    const water = shader==='xuhui-pool-v1'||shader==='xuhui-basin-v1'||shader==='pudong-glass-pool-v1';
    const finish = [mesh.name, shader, Array.isArray(mesh.material) ? '' : mesh.material.name].join(' ');
    // The detail tile can release its shared BIN while a jump still reads
    // this walk. Retain only the index of each mesh admitted above.
    // An authored rope can stop the body, but its upper triangles cannot
    // support a foot. Keep it in the same index for all clearance checks.
    const rope=/(?:^|\s)rope(?:\.\d+)?$/i.test(mesh.name);
    this.sources.push({ street, rope, points, index: geometry.index?.clone() ?? null, water, finish });
    for (let i=0,n=index?.length ?? position.count;i<n;i+=3) {
      const a = index ? 3*index[i] : 3*i, b = index ? 3*index[i+1] : a+3, c = index ? 3*index[i+2] : a+6;
      if (this.sloped && shader==='xuhui-bark-v1' && i+twigIndices<=n && flexibleTwig(p,index,i)) {
        i+=twigIndices-3;
        continue;
      }
      const low = Math.min(p[a+1],p[b+1],p[c+1]), high = Math.max(p[a+1],p[b+1],p[c+1]);
      if (low>top || high<bottom) continue;
      const west = Math.min(p[a],p[b],p[c]), east = Math.max(p[a],p[b],p[c]);
      const north = Math.min(p[a+2],p[b+2],p[c+2]), south = Math.max(p[a+2],p[b+2],p[c+2]);
      // Tiny stitches, flower petals and the bevels on cutlery are not
      // structural. Keep thin windows, posts and table edges.
      if (Math.max(high-low, east-west, south-north) < .044) continue;
      if (!this.sloped && high-low<.001) {
        // Find large horizontal floor areas, so a camera placed over a
        // sofa, table or bed starts on the adjacent floor instead.
        const area = ((p[b+2]-p[a+2])*(p[c]-p[a]) - (p[c+2]-p[a+2])*(p[b]-p[a]))*.5;
        if (area>.002) {
          const band = Math.round(high*50)/50;
          this.levels.set(band, (this.levels.get(band) ?? 0)+area);
        }
      }
      // Retain only coarse references. Large sloping lawns and plazas can
      // otherwise duplicate the same triangle across thousands of cells.
      // Indoors, include all storeys from which feet or head can touch it.
      const left = Math.floor(cell(Math.max(west-radius,this.area?.min.x ?? -Infinity))/blockSize);
      const near = Math.floor(cell(Math.max(north-radius,this.area?.min.z ?? -Infinity))/blockSize);
      const right = Math.floor(cell(Math.min(east+radius,this.area?.max.x ?? Infinity))/blockSize);
      const far = Math.floor(cell(Math.min(south+radius,this.area?.max.z ?? Infinity))/blockSize);
      if (left>right || near>far) continue;
      const first = this.sloped ? 0 : layer(low-headroom-standingProbe);
      const last = this.sloped ? 0 : layer(high+standingProbe);
      for (let y=first;y<=last;y++) for (let x=left;x<=right;x++) for (let z=near;z<=far;z++) {
        const k = key(x,z,y);
        let bucket = this.cells.get(k);
        if (!bucket) { bucket = []; this.cells.set(k,bucket); }
        bucket.push(id,i);
      }
    }
  }

  private read(id:number, i:number) {
    const { points, index } = this.sources[id];
    this.face.a.fromBufferAttribute(points,index ? index.getX(i) : i);
    this.face.b.fromBufferAttribute(points,index ? index.getX(i+1) : i+1);
    this.face.c.fromBufferAttribute(points,index ? index.getX(i+2) : i+2);
    return this.face;
  }

  // Reproduce the original fine cell only under the player. A path can
  // stop partway across a block, so respect its original fine bounds too.
  private at(x:number,z:number,y:number) {
    const u=cell(x),v=cell(z);
    if (this.area && (u<cell(this.area.min.x) || u>cell(this.area.max.x) ||
        v<cell(this.area.min.z) || v>cell(this.area.max.z))) return;
    const band=this.sloped ? 0 : layer(y), current=key(u,v,band);
    const known=this.fineCells.get(current);
    if (known) return known;
    const hits=this.cells.get(key(Math.floor(u/blockSize),Math.floor(v/blockSize),band));
    if (!hits) return;
    // A street seam can probe another cell before the original clearance
    // check. Evict references, never overwrite a caller's active array.
    const nearby:number[]=[];
    const west=u*pitch-radius, east=(u+1)*pitch+radius;
    const north=v*pitch-radius, south=(v+1)*pitch+radius;
    for (let k=0;k<hits.length;k+=2) {
      const {a,b,c}=this.read(hits[k],hits[k+1]);
      if (this.sloped) {
        if (cell(Math.min(a.x,b.x,c.x)-radius)>u || cell(Math.max(a.x,b.x,c.x)+radius)<u ||
          cell(Math.min(a.z,b.z,c.z)-radius)>v || cell(Math.max(a.z,b.z,c.z)+radius)<v) continue;
      } else if (Math.min(a.x,b.x,c.x)>east || Math.max(a.x,b.x,c.x)<west ||
        Math.min(a.z,b.z,c.z)>south || Math.max(a.z,b.z,c.z)<north) continue;
      nearby.push(hits[k],hits[k+1]);
    }
    if (this.fineCells.size>=16) this.fineCells.delete(this.fineCells.keys().next().value!);
    this.fineCells.set(current,nearby);
    return nearby;
  }

  // Probe only the occupied column, using the collision index. Crossing a
  // doorway changes the room response even without a camera preset change.
  acoustics(eye: THREE.Vector3) {
    const {x,y,z} = eye, foot = y - person;
    const ray = new THREE.Ray(eye.clone(), new THREE.Vector3(0, -1, 0));
    const hit = new THREE.Vector3();
    let finish = '', error = step, ceiling = Infinity;
    const floors = this.at(x,z,foot) ?? [];
    for (let k = 0; k < floors.length; k += 2) {
      const {a,b,c} = this.read(floors[k], floors[k+1]);
      if (!ray.intersectTriangle(a,b,c,false,hit) || Math.abs(hit.y-foot) >= error) continue;
      error = Math.abs(hit.y-foot);
      finish = this.sources[floors[k]].finish;
    }
    ray.direction.y = 1;
    for (let band = 0; band <= 8 && ceiling === Infinity; band += 4) {
      const roof = this.at(x,z,y+band) ?? [];
      for (let k = 0; k < roof.length; k += 2) {
        const {a,b,c} = this.read(roof[k], roof[k+1]);
        if (ray.intersectTriangle(a,b,c,false,hit) && hit.y > y+.1) ceiling = Math.min(ceiling,hit.y-y);
      }
      if (this.sloped) break;
    }
    return { finish, covered: ceiling < 10 };
  }

  private floorAt(hits:number[],x:number,z:number,foot:number,tolerance:number,only?:ReadonlySet<number>,includeStreet=true):number {
    let best = -Infinity, water = -Infinity;
    for (let k=0;k<hits.length;k+=2) {
      const source=this.sources[hits[k]];
      if (source.rope || (only && !only.has(hits[k]))) continue;
      const {a,b,c} = this.read(hits[k],hits[k+1]);
      if (Math.min(a.y,b.y,c.y)>foot+tolerance || Math.max(a.y,b.y,c.y)<foot-tolerance) continue;
      const nx = b.x-a.x, nz = b.z-a.z, sx = c.x-a.x, sz = c.z-a.z;
      const det = nx*sz - nz*sx;
      if (Math.abs(det)<1e-9) continue;
      const u = ((x-a.x)*sz - (z-a.z)*sx) / det;
      const v = (nx*(z-a.z) - nz*(x-a.x)) / det;
      if (u<-.00001 || v<-.00001 || u+v>1.00001) continue;
      const y = a.y + (b.y-a.y)*u + (c.y-a.y)*v;
      // The same ray can hit a bridge, a pond and its concrete liner.
      // Check the highest dry tread after visiting all triangles, in any order.
      if (source.water) {
        if (Math.abs(foot-y)<=tolerance) water = Math.max(y,water);
        continue;
      }
      if (Math.abs(foot-y)>tolerance || y<=best || this.face.getNormal(this.normal).y<.875) continue;
      // In the city scene, ShanghaiTerrain supplies the broad street floor
      // and roadway triangles should only bridge a mapped crossing. Standalone
      // first-person adapters have no terrain fallback, so retain their
      // authored roadway triangles as the walkable surface.
      if (source.street && !includeStreet && !atBundCrossing(x,z)) continue;
      best = y;
    }
    // Distinguish submerged paving from a column outside the detailed tile.
    // Only the latter may borrow a landing from the street underneath.
    if (best > water + .08) return best;
    // Gate M's straight limestone ramp meets a bend in the quay. The
    // inlet shows through a joint up to 27 mm wide. A shoe must straddle
    // both dry finishes at plaza level, even when the centre ray hits water.
    if (!only && this.waveLanding && Number.isFinite(water) && water+.08<plaza && Math.abs(foot-plaza)<=tolerance) {
      const [u,v]=local(x,z);
      if (u>273.4 && u<274.1 && v>=235.13 && v<=245.344) {
        const quay=this.floorAt(hits,x-.03,z,plaza,.005,this.waveLanding.quay);
        const ramp=this.floorAt(hits,x+.03,z,plaza,.005,this.waveLanding.ramp);
        if (Math.abs(quay-ramp)<.005 && Math.min(quay,ramp)>water+.08 && Math.abs(foot-quay)<=tolerance) return quay;
      }
    }
    return Number.isFinite(water) ? NaN : -Infinity;
  }

  // Street and survey heights differ by up to 39 cm at the west edge.
  // Grade the last metre of pavement only opposite an actual path mouth.
  private streetSupport(x:number,z:number,foot:number,terrain?:ShanghaiTerrain) {
    const street=terrain?.footLevel(x,z,foot);
    if (street==null || Math.abs(street-foot)>1.05) return null;
    if (street>=plaza || (!this.parkPavers.size && !this.parkVerge)) return street;
    const [u,v]=local(x,z);
    // The base tile can omit the first half-metre of verge. Hold the
    // apron grade up to the real sample, only where the foot is missing.
    if (u <= -41.3 || u > -39) return street;
    const [px,pz]=world(-39,v);
    const hits=this.at(px,pz,plaza) ?? [];
    let path=this.floorAt(hits,px,pz,plaza,step,this.parkPavers);
    if (!Number.isFinite(path) && this.parkVerge) path=this.floorAt(hits,px,pz,plaza,step,this.parkVerge);
    return Number.isFinite(path) ? THREE.MathUtils.lerp(street,plaza,THREE.MathUtils.smoothstep(u,-41.3,-40.15)) : street;
  }

  private support(x:number,z:number,foot:number,tolerance:number,terrain?:ShanghaiTerrain) {
    if (terrain?.atVehicle(x,z,foot)) return null;
    // Apply the step limit after grading the street seam. The 1.05 m
    // storey-selection window is not a climbable riser.
    const street=()=>{
      const level=this.streetSupport(x,z,foot,terrain);
      const rise=tolerance===step ? STREET_STEP : tolerance;
      return level!==null && Math.abs(level-foot)<=rise ? level : null;
    };
    const hits = this.at(x,z,foot);
    if (!hits?.length) return street();
    let kerbTop:number|undefined;
    let best = this.floorAt(hits,x,z,foot,tolerance,undefined,!terrain);
    if (Number.isNaN(best)) return null;
    // A shoe can straddle a slot drain or a gap between timber planks.
    // Only bridge a narrow seam with coplanar support on BOTH sides.
    // Clearance is still checked over the entire body at its actual centre.
    if (!Number.isFinite(best)) {
      for (const dx of [0,this.seamProbe]) {
        const dz=this.seamProbe-dx;
        const a=this.floorAt(hits,x+dx,z+dz,foot,tolerance,undefined,!terrain);
        const b=this.floorAt(hits,x-dx,z-dz,foot,tolerance,undefined,!terrain);
        if (Math.abs(a-b)<.009) { best=(a+b)*.5; break; }
      }
      // The authored sidewalk may end in the middle of the street. Continue
      // onto the city surface while still checking walls in this column.
      if (!Number.isFinite(best)) {
        const level=street();
        if (level===null) {
          // At an oblique edge a heel can still rest on the platform even
          // after the centre has left it. Start free fall only once the
          // whole sole has cleared the edge. Keep the torso check below.
          if (!this.pathEntry || !terrain || tolerance!==step) return null;
          const lower=terrain.footLevel(x,z,foot);
          if (lower===null || lower>=foot-STREET_STEP) return null;
          this.body.min.set(x-radius,foot-.018,z-radius);
          this.body.max.set(x+radius,foot+.018,z+radius);
          for (let k=0;k<hits.length;k+=2) {
            if (this.sources[hits[k]].rope) continue;
            const f=this.read(hits[k],hits[k+1]);
            if (this.body.intersectsTriangle(f) && f.getNormal(this.normal).y>=.875) { best=foot; break; }
          }
          if (!Number.isFinite(best)) return null;
        } else {
          best=level;
          const kerbs=this.pathEntry?.kerbs;
          if (kerbs?.size) {
            // A shoe overlaps the kerb before its centre reaches the top.
            // Only a dry street can lend support across the exposed edge.
            const paving=this.floorAt(hits,x,z,level,STREET_STEP,kerbs);
            if (paving>level) {
              if (tolerance!==step || Math.abs(paving-foot)>STREET_STEP) return null;
              best=paving;
            } else kerbTop=level+STREET_STEP;
          }
        }
      }
    }
    // Do not descend into a paving skirt below the dry street. There is no
    // street support over open water, inside walls or on a higher bridge.
    if (this.pathEntry && best<WATER_LEVEL) {
      const grade=street();
      if (grade!==null && grade<=WATER_LEVEL) best=Math.max(best,grade);
    }
    // Clearance includes headroom, but the lower riser of a stair may
    // enter the footprint before the camera reaches the next tread.
    // A 12 mm gap can hide a 23 cm kerb above an overlapping lawn.
    const margin=this.sloped && tolerance===step ? .0001 : .012;
    return this.clear(hits,x,z,best+step+margin,best+headroom,kerbTop) ? best : null;
  }

  // Only assist a low outdoor kerb with a solid riser, a flat foothold
  // and a supported landing. Keep feet on the actual surface at the centre.
  private lowTread(x:number,z:number,foot:number,dx:number,dz:number,terrain?:ShanghaiTerrain) {
    const dist=Math.hypot(dx,dz), kerb=.25;
    if (!this.sloped || !dist || terrain?.passThrough || terrain?.atVehicle(x,z,foot)) return null;
    const hits=this.at(x,z,foot);
    if (!hits?.length || !this.clear(hits,x,z,foot+kerb+.012,foot+headroom)) return null;
    const level=(u:number,v:number)=>this.floorAt(this.at(u,v,foot) ?? [],u,v,foot,kerb,undefined,!terrain);
    const next=level(x,z), low=Math.min(next,foot);
    if (!Number.isFinite(next) || terrain?.atVehicle(x,z,next)) return null;
    const tx=x+.46*dx/dist, tz=z+.46*dz/dist, landing=level(tx,tz);
    if (!Number.isFinite(landing) || landing<low-.012 || this.support(tx,tz,landing,.04,terrain)===null) return null;
    for (let k=0;k<hits.length;k+=2) {
      if (this.sources[hits[k]].rope) continue;
      const {a,b,c}=this.read(hits[k],hits[k+1]);
      const top=Math.max(a.y,b.y,c.y);
      if (top-low<=step || top-low>kerb || Math.min(a.y,b.y,c.y)>low+.04) continue;
      if (Math.abs(next-foot)>step && Math.abs(top-Math.max(next,foot))>.004) continue;
      this.body.min.set(x-radius,low+.04,z-radius);
      this.body.max.set(x+radius,top,z+radius);
      if (!this.body.intersectsTriangle(this.face)) continue;
      const {x:nx,y:ny,z:nz}=this.face.getNormal(this.normal);
      const d=(x-a.x)*nx+(z-a.z)*nz;
      if (Math.abs(ny)>.01) continue;
      // Probe a 12 by 11 cm patch behind the riser, perpendicular to it
      // so diagonal approaches do not depend on the frame interval.
      const u=x-(d+.08)*nx, v=z-(d+.08)*nz;
      if (Math.abs(level(u,v)-top)<.004 && [-.06,.06].every(f=>[-.055,.055].every(s=>
        Math.abs(level(u+nx*f-nz*s,v+nz*f+nx*s)-top)<.004)) &&
        this.clear(hits,x,z,top+.012,top+headroom)) return next;
    }
    return null;
  }

  private clear(hits:number[],x:number,z:number,bottom:number,top:number,kerbTop?:number,ledge?:Vec3,wall?:{x:number;z:number}) {
    this.body.min.set(x-radius,bottom,z-radius);
    this.body.max.set(x+radius,top,z+radius);
    for (let k=0;k<hits.length;k+=2) {
      const triangle=this.read(hits[k],hits[k+1]);
      if (!this.body.intersectsTriangle(triangle)) continue;
      if (kerbTop!==undefined && this.pathEntry?.kerbs.has(hits[k]) &&
        Math.max(triangle.a.y,triangle.b.y,triangle.c.y)<=kerbTop) continue;
      // Only forgive contact at the launch height behind the falling player.
      // Walls, lower obstacles and the far side of a gap still block the body.
      if (ledge && Math.abs(Math.max(triangle.a.y,triangle.b.y,triangle.c.y)-ledge[1])<.012) {
        const near=triangle.closestPointToPoint(this.normal.set(x,ledge[1],z),this.normal);
        if ((x-near.x)*(x-ledge[0])+(z-near.z)*(z-ledge[2])>1e-9) continue;
      }
      if (wall) {
        // Double-sided meshes can have either winding. Orient the unit
        // normal toward the body, ignoring floors, soffits and slopes.
        const n=triangle.getNormal(this.normal);
        const d=(x-triangle.a.x)*n.x+(z-triangle.a.z)*n.z;
        const s=Math.abs(n.y)<.01 ? Math.sign(d)/(Math.hypot(n.x,n.z)||1) : 0;
        wall.x=n.x*s; wall.z=n.z*s;
      }
      return false;
    }
    return true;
  }

  // A step vault needs an actual narrow, load-bearing top. Look for one
  // reachable from the takeoff point, with headroom and a clear far side.
  vaultEdge([x,y,z]:Vec3,ux:number,uz:number,terrain?:ShanghaiTerrain) {
    if (!this.sloped) return;
    for (let i=7;i<=84;i++) {
      const distance=i*.02, px=x+ux*distance, pz=z+uz*distance;
      const hits=this.at(px,pz,y);
      if (!hits) continue;
      const top=this.floorAt(hits,px,pz,y+.91,.48);
      if (!Number.isFinite(top)) continue;
      // A cable beneath the handrail is not the top. Keep probing until
      // reaching the outer cap of a raked railing.
      if (!this.clear(hits,px,pz,top+.024,top+headroom)) continue;
      const bx=px+ux*.43,bz=pz+uz*.43;
      if (!this.clear(this.at(bx,bz,y)??[],bx,bz,top-.22,top+headroom)) return;
      return {distance,height:top-y};
    }
    return terrain?.vaultEdge([x,y,z],ux,uz);
  }

  swimClear(x:number,z:number,ledge?:Vec3) {
    // Keep the head clear of the fascia of a low floating dock. The piers
    // of high bridges still collide, while the deck can pass overhead.
    const hits=this.at(x,z,WATER_LEVEL);
    // An airborne heel may still overlap the underside of the departure
    // platform. Until it releases, check the water surface up to the head.
    const bottom=ledge ? WATER_LEVEL+.012 : WATER_LEVEL-.53;
    return !hits?.length || this.clear(hits,x,z,bottom,WATER_LEVEL+1.08,undefined,ledge);
  }

  shoreAt(x:number,z:number) {
    const hits=this.at(x,z,WATER_LEVEL);
    if (!hits?.length) return;
    const top=this.floorAt(hits,x,z,WATER_LEVEL+1.49,1.5);
    if (!Number.isFinite(top)) return;
    const stand=top<=WATER_LEVEL+1.57 && this.clear(hits,x,z,top+step+.012,top+headroom);
    return {top,stand};
  }

  climbClear(x:number,z:number,crest:number) {
    const hits=this.at(x,z,crest);
    return !hits?.length || this.clear(hits,x,z,crest+.08,crest+headroom+.07);
  }

  // The landing under a jumping player may be a lower storey. Search down
  // from the feet, never up through an awning, and sweep the whole body.
  jumpColumn(x:number,z:number,from:number,to:number,launch:number,terrain?:ShanghaiTerrain,footLift=0,ledge?:Vec3,wall?:{x:number;z:number}) {
    // The crossing preference applies to jumps as well as ordinary steps.
    // Treat the current launch plane as a safe continuation so a jump over a
    // wall or water gap cannot unexpectedly enter Swim or collide with the
    // geometry that the user explicitly chose to pass through.
    if (terrain?.passThrough) return {floor:launch,safe:true,water:false};
    const high=Math.max(from,to)+.015, low=this.sloped ? Math.min(-1,launch-6.5) : launch-6.5;
    const mid=(high+low)/2;
    let floor=-Infinity;
    for (let band=layer(high);band>=layer(low);band--) {
      const hits=this.at(x,z,band*4);
      if (hits) floor=this.floorAt(hits,x,z,mid,high-mid,undefined,!terrain);
      if (this.sloped || floor!==-Infinity) break;
    }
    let water=false, safe=true;
    if (floor===-Infinity) {
      const street=this.streetSupport(x,z,launch,terrain);
      if (street!==null) floor=street;
      else if (this.sloped && terrain) {
        const hit=terrain.jumpColumn(x,z,launch,footLift ? Math.min(from,to)+footLift : undefined);
        if (!hit) return null;
        floor=hit.floor;
        water=!!hit.water;
        safe=hit.safe;
      }
    }
    // Recheck the grade at the lower storey. The launch plane may be
    // too high for streetSupport to see the road underneath this ledge.
    if (this.pathEntry && !water && floor<WATER_LEVEL && Number.isFinite(floor)) {
      const lower=this.streetSupport(x,z,floor,terrain);
      if (lower!==null && lower<=WATER_LEVEL) floor=Math.max(floor,lower);
    }
    if (!Number.isFinite(floor) || (!water && floor>high) || terrain?.atVehicle(x,z,floor)) return null;
    const hits=this.at(x,z,from);
    if (!hits?.length) return {floor,safe,water};
    const top=high+headroom;
    const sole=floor+step+.012;
    if (this.clear(hits,x,z,sole,top,undefined,undefined,wall)) return {floor,safe,water};
    // A rail can be below the shoes during flight, but that does not make
    // the pavement directly beneath it a safe place to stop.
    const bottom=Math.min(from,to)+footLift+.012;
    const toes=ledge ? Math.min(bottom, launch-.0001) : bottom;
    return bottom>sole && this.clear(hits,x,z,toes,top,undefined,ledge,wall) ? {floor,safe:false,water} : null;
  }

  // At a planted roof edge the street fallback can be on the buried side
  // of the retaining face. Separate only a body already intersecting that
  // face, onto an exterior near-grade tread, never onto the roof above.
  private apronOutside(x:number,z:number,foot:number,terrain:ShanghaiTerrain):Vec3|undefined {
    const hits=this.at(x,z,foot);
    if (!hits?.length || !this.parkVerge) return;
    const cap=this.floorAt(hits,x,z,foot,8,this.parkVerge);
    if (!Number.isFinite(cap) || cap<foot+headroom) return;
    for (let i=0;i<hits.length;i+=2) {
      const face=this.read(hits[i],hits[i+1]);
      if (Math.abs(Math.max(face.a.y,face.b.y,face.c.y)-cap)>.012 ||
          Math.min(face.a.y,face.b.y,face.c.y)>foot+step) continue;
      this.body.min.set(x-radius,foot+step,z-radius);
      this.body.max.set(x+radius,foot+headroom,z+radius);
      if (!this.body.intersectsTriangle(face)) continue;
      const {x:nx,y:ny,z:nz}=face.getNormal(this.normal);
      const side=(x-face.a.x)*nx+(z-face.a.z)*nz;
      const distance=radius*(Math.abs(nx)+Math.abs(nz))-side+.003;
      if (Math.abs(ny)>.0001 || side>=0 || distance>2*radius) continue;
      const u=x+nx*distance, v=z+nz*distance;
      const tread=(a:number,b:number)=>this.floorAt(this.at(a,b,foot)??[],a,b,foot,standingProbe,undefined,false);
      const y=tread(u,v);
      if (!Number.isFinite(y) || ![-radius,radius].every(dx=>[-radius,radius].every(dz=>
        Math.abs(tread(u+dx,v+dz)-y)<.018))) continue;
      const floor=this.support(u,v,y,step,terrain);
      if (floor!==null && Math.abs(floor-y)<.012) return [u,floor,v];
    }
  }

  // A map landing or an old save can be one recovery step behind the
  // planted retaining wall. Verify the street level even when the buried
  // edge already overlaps the shoe. Never seek the roof above.
  restoreApron(eye:THREE.Vector3,terrain:ShanghaiTerrain):Vec3|undefined {
    if (terrain.passThrough || !this.parkVerge || !this.parkPavers.size) return;
    const {x,z}=eye, foot=eye.y-person, hits=this.at(x,z,foot);
    if (!hits || this.floorAt(hits,x,z,foot,standingProbe)!==-Infinity ||
        !(this.floorAt(hits,x,z,foot,8,this.parkVerge)>foot+headroom)) return;
    const level=this.streetSupport(x,z,foot,terrain);
    if (level===null || Math.abs(level-foot)>.012 || terrain.atVehicle(x,z,foot)) return;
    // The outer probe can clear the buried face entirely on shorter offsets.
    for (const r of [.20,.12]) for (let i=0;i<8;i++) {
      const a=i*Math.PI/4, dx=Math.cos(a), dz=Math.sin(a), u=x+r*dx, v=z+r*dz;
      const tread=this.floorAt(this.at(u,v,foot)??[],u,v,foot,standingProbe);
      if (!(tread>foot+step) || terrain.atVehicle(u,v,foot)) continue;
      const p=this.apronOutside(u,v,foot,terrain);
      if (!p || Math.abs(p[1]-tread)>.012) continue;
      const sx=p[0]-u, sz=p[2]-v;
      if (sx*dx+sz*dz>=Math.hypot(sx,sz)*Math.cos(Math.PI/8)) return p;
    }
  }

  // A TANK street landing can precede its detailed floor. Keep any valid
  // stance or ordinary walking exit before looking for a local foothold.
  recoverStreet(eye:THREE.Vector3,terrain:ShanghaiTerrain):Vec3|undefined {
    this.streetExit=undefined;
    if (terrain.passThrough || !this.parkPavers.size) return;
    const {x,z}=eye, foot=eye.y-person;
    if (this.support(x,z,foot,step,terrain)!==null) return;
    // A free step deeper into the retaining wall is not an exterior exit.
    const apron=this.restoreApron(eye,terrain);
    if (apron) return this.apronOutside(x,z,foot,terrain) ?? apron;
    // Preserve an ordinary walking exit even on short or uneven frames.
    for (let i=0;i<8;i++) {
      const angle=i*Math.PI/4;
      const [u,h,v]=this.move([x,foot,z],departure*Math.cos(angle),departure*Math.sin(angle),terrain);
      if (Math.hypot(u-x,v-z)>.00001) {
        // A late wall may already overlap the body. One legal step away
        // does not make the current pose safe. Separate on the same tread,
        // only towards the near side of a verified vertical face.
        const hits=this.at(x,z,foot),wall=this.wall;
        if (hits && Math.abs(h-foot)<.018 &&
            this.support((x+u)/2,(z+v)/2,foot,step,terrain)===null &&
            Number.isFinite(this.floorAt(hits,x,z,foot,.018,undefined,false)) &&
            !this.clear(hits,x,z,foot+step+.0001,foot+headroom,undefined,undefined,wall) &&
            (u-x)*wall.x+(v-z)*wall.z>0) return [u,h,v];
        this.streetExit={x,z,foot,dx:0,dz:0};
        return;
      }
    }
    for (const r of [0,.06,.12,.18,.20]) {
      for (let i=0;i<(r===0?1:8);i++) {
        const angle=i*Math.PI/4, u=x+r*Math.cos(angle), v=z+r*Math.sin(angle);
        const h=this.support(u,v,foot,standingProbe,terrain);
        if (h===null || Math.abs(h-foot)>standingProbe) continue;
        const floor=this.support(u,v,h,step,terrain);
        if (floor!==null && Math.abs(floor-foot)<=standingProbe) {
          if (this.parkVerge && this.floorAt(this.at(u,v,floor)??[],u,v,floor,.018,undefined,false)===-Infinity &&
              this.floorAt(this.at(u,v,floor)??[],u,v,floor,8,this.parkVerge)>floor+headroom) {
            const outside=this.apronOutside(x,z,foot,terrain);
            if (outside) return outside;
          }
          return [u,floor,v];
        }
      }
    }
    // A late tile can place a street landing inside a solid TANK stair.
    // Only reacquire its top after every same-level exit has failed, and
    // only if its riser or underside actually overlaps the standing shoe.
    if (foot<plaza && !terrain.atVehicle(x,z,foot)) {
      const hits=this.at(x,z,foot) ?? [];
      const paving=this.floorAt(hits,x,z,foot,8,this.parkPavers);
      const floor=paving>foot+step ? this.support(x,z,paving,step,terrain) : null;
      if (floor===null) return;
      this.body.min.set(x-radius,foot,z-radius);
      this.body.max.set(x+radius,foot+step,z+radius);
      for (let i=0;i<hits.length;i+=2) {
        if (!this.parkPavers.has(hits[i])) continue;
        const face=this.read(hits[i],hits[i+1]);
        if (face.getNormal(this.normal).y<=.01 && this.body.intersectsTriangle(face)) return [x,floor,z];
      }
    }
  }

  standOnApproach(direction:THREE.Vector3): Vec3 | undefined {
    if (!this.approach) return;
    const {x,z,faces} = this.approach;
    const y = this.floorAt(this.at(x,z,0) ?? [],x,z,5,6,faces);
    if (!Number.isFinite(y)) return;
    const p = this.stand(new THREE.Vector3(x,y+person,z),direction);
    if (p && Math.hypot(p[0]-x,p[2]-z)<.18 && Math.abs(p[1]-y)<.04) return p;
  }

  // Detail cameras may sit above a nightstand or inside a chair. Find
  // nearby standing room at this storey before allowing the first step.
  stand(eye: THREE.Vector3, heading?:THREE.Vector3, terrain?:ShanghaiTerrain):Vec3 | undefined {
    const forward=heading?.clone().setY(0).normalize();
    let nearest: Vec3 | undefined;
    let expected = eye.y-person;
    // Only resolve the original preset. A resumed walk retains its storey.
    if (this.pathEntry) {
      const {camera:[x,y,z],faces} = this.pathEntry;
      if (Math.hypot(eye.x-x,eye.y-y,eye.z-z)<.01) {
        // Use the same vertical window as the outdoor collision index.
        const ground = this.floorAt(this.at(x,z,0) ?? [],x,z,5,6,faces);
        if (!Number.isFinite(ground)) return;
        expected = ground;
      } else if (terrain) {
        // Retain an already occupied footprint even next to a wall.
        const y=this.support(eye.x,eye.z,expected,step,terrain);
        if (y!==null && Math.abs(y-expected)<.025) return [eye.x,y,eye.z];
      }
    }
    const score = ([y,area]:[number,number]) => Math.min(area,270)/(1+(y-expected)**2*8);
    // A low lens over a banquet table or a bed must start beside it.
    // Do not climb onto furniture to save a few centimetres of searching.
    const levels = this.sloped || this.gradedStart ? [] : [...this.levels].filter(([y,area])=>Math.abs(y-expected)<1.19 && y-expected<.53 && area>=17)
      .sort((a,b)=>score(b)-score(a)).map(([y])=>y);
    const candidates = levels.filter((y,j)=>!levels.slice(0,j).some(h=>Math.abs(h-y)<.105));
    if (!candidates.length) candidates.push(expected);
    for (let r=0;r<=14;r++) {
      if (nearest && .167*r > Math.hypot(eye.x-nearest[0],eye.z-nearest[2])+.55) break;
      const count = Math.max(1,6*r);
      for (let i=0;i<count;i++) {
        const a=i*2*Math.PI/count;
        const x=eye.x+.167*r*Math.cos(a),z=eye.z+.167*r*Math.sin(a);
        for (const level of candidates) {
          const y=this.support(x,z,level,levels.length ? .132 : standingProbe,terrain);
          if (y===null) continue;
          if (!forward) return [x,y,z];
          nearest ??= [x,y,z];
          const dx=x-nearest[0], dz=z-nearest[2];
          if (Math.hypot(dx,dz)>.55 || Math.abs(nearest[1]-y)>.11) continue;
          // Our eyes lean forward when we look down. Leave space for the
          // jacket and both elbows behind them, especially by the mirrors.
          if (![-.196,0,.196].every(side=>this.support(
            x-.312*forward.x+side*forward.z, z-.312*forward.z-side*forward.x, y,.14,terrain,
          )!==null)) continue;
          // A wider stance must still be reachable on this side of the wall.
          const reach=this.move(nearest,dx,dz,terrain);
          if (Math.hypot(reach[0]-x,reach[2]-z)<.001) return [x,y,z];
        }
      }
    }
    return nearest;
  }

  // Called before a new walk, never by an existing walker or a save.
  // Keep every nearby valid lower stance. Only a surveyed TANK tread
  // intersecting the proposed body can rescue an otherwise distant start.
  parkLanding(eye:THREE.Vector3,terrain:ShanghaiTerrain):Vec3|undefined {
    const {x,z}=eye, foot=eye.y-person;
    if (terrain.passThrough || terrain.atVehicle(x,z,foot)) return;
    const point=this.recoverStreet(eye,terrain) ?? this.stand(eye,undefined,terrain);
    if (point && Math.hypot(point[0]-x,point[2]-z)<=.55) return point;
    const hits=this.at(x,z,foot);
    if (!hits || !this.parkPavers.size || this.support(x,z,foot,step,terrain)!==null) return;
    const tread=this.floorAt(hits,x,z,foot,headroom,this.parkPavers);
    if (!(tread>foot+step && tread<foot+headroom)) return;
    const level=this.support(x,z,tread,step,terrain);
    if (level!==null && Math.abs(level-tread)<.012) return [x,level,z];
  }

  // A late wall already overlapping a valid tread may take several small
  // frames to leave. Accept only motion separating from every existing
  // vertical contact on the same floor, with a verified clear stride ahead.
  private leavingWall(x:number,y:number,z:number,dx:number,dz:number,terrain:ShanghaiTerrain) {
    const distance=Math.hypot(dx,dz);
    if (!distance || distance>=departure || terrain.atVehicle(x+dx,z+dz,y)) return null;
    const ahead=this.support(x+departure*dx/distance,z+departure*dz/distance,y,step,terrain);
    if (ahead===null || Math.abs(ahead-y)>.001) return null;
    const hits=this.at(x+dx,z+dz,y);
    if (!hits?.length) return null;
    const floor=this.floorAt(hits,x+dx,z+dz,y,.001,undefined,false);
    if (!Number.isFinite(floor) || Math.abs(floor-y)>.001) return null;
    this.body.min.set(x+dx-radius,floor+step+.0001,z+dz-radius);
    this.body.max.set(x+dx+radius,floor+headroom,z+dz+radius);
    const previous=this.body.clone().translate(new THREE.Vector3(-dx,y-floor,-dz));
    let leaving=false;
    for (let k=0;k<hits.length;k+=2) {
      const triangle=this.read(hits[k],hits[k+1]);
      if (!this.body.intersectsTriangle(triangle)) continue;
      if (!previous.intersectsTriangle(triangle)) return null;
      const n=triangle.getNormal(this.normal);
      const d=(x-triangle.a.x)*n.x+(z-triangle.a.z)*n.z;
      if (Math.abs(n.y)>.0001 || d*(dx*n.x+dz*n.z)<=1e-10) return null;
      leaving=true;
    }
    return leaving ? floor : null;
  }

  move([x,y,z]:Vec3,dx:number,dz:number,terrain?:ShanghaiTerrain,drop?:StepOff):Vec3 {
    if (![dx,dz].every(Number.isFinite) || Math.hypot(dx,dz)>3) return [x,y,z];
    // Substeps keep a frame hitch from skipping a window or riser.
    const n = Math.max(1, Math.ceil(Math.hypot(dx,dz)/.093));
    dx/=n; dz/=n;
    for (let i=0;i<n;i++) {
      const floor=this.support(x+dx,z+dz,y,step,terrain) ?? this.lowTread(x+dx,z+dz,y,dx,dz,terrain);
      if (floor!==null) { x+=dx; y=floor; z+=dz; continue; }
      if (terrain?.passThrough) { x+=dx; z+=dz; continue; }
      if (drop?.([x,y,z],[x+dx,y,z+dz])) return [x+dx,y,z+dz];
      // Axis retries can both point into an oblique wall. Recheck the
      // tangent against the real floor, including an open edge by the wall.
      if (drop) {
        const wall=this.wall;
        wall.x=wall.z=0;
        const hits=this.at(x+dx,z+dz,y);
        if (hits?.length) this.clear(hits,x+dx,z+dz,y+step+.0001,y+headroom,undefined,undefined,wall);
        const vn=dx*wall.x+dz*wall.z;
        if (vn < -1e-8) {
          const u=x+dx-vn*wall.x, v=z+dz-vn*wall.z;
          const next=this.support(u,v,y,step,terrain);
          if (next!==null) { x=u; y=next; z=v; continue; }
          if (drop([x,y,z],[u,y,v])) return [u,y,v];
        }
      }
      const horizontal=dx ? this.support(x+dx,z,y,step,terrain) : null;
      if (horizontal!==null) { x+=dx; y=horizontal; continue; }
      const vertical=dz ? this.support(x,z+dz,y,step,terrain) : null;
      if (vertical!==null) { z+=dz; y=vertical; continue; }
      break;
    }
    // A high refresh rate can split an otherwise legal first stride into
    // two rejected fragments. Save only attempted travel, never add speed.
    const exit=this.streetExit;
    if (exit) {
      if (exit.x!==x || exit.z!==z || Math.abs(exit.foot-y)>.001 || !terrain || terrain.passThrough) {
        this.streetExit=undefined;
      } else if (drop && n===1 && (dx || dz)) {
        const floor=this.leavingWall(x,y,z,dx,dz,terrain);
        if (floor!==null) {
          this.streetExit={x:x+dx,z:z+dz,foot:floor,dx:0,dz:0};
          return [x+dx,floor,z+dz];
        }
        const dist=Math.hypot(dx,dz), last=Math.hypot(exit.dx,exit.dz);
        const credit=exit.dx*dx+exit.dz*dz>.999*dist*last ? last : 0;
        const scale=Math.min(departure,dist+credit)/dist;
        exit.dx=dx*scale;
        exit.dz=dz*scale;
        const next=this.support(x+exit.dx,z+exit.dz,y,step,terrain);
        if (next!==null) {
          this.streetExit=undefined;
          return [x+exit.dx,next,z+exit.dz];
        }
      }
    }
    return [x,y,z];
  }
}
