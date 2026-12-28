import * as THREE from 'three';
import type { SHANGHAI_VIEWS, ShanghaiView } from './space-shanghai';
import type { Vec3 } from './space-state';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import cameras from './space-shanghai-cameras.json';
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
const blockSize = 6; // Fine cells per side of an indoor block.
const standingProbe = .42;
const person = 1.65;
const headroom = person + .086;
type MeshSource = { street:boolean; water: boolean; finish: string; points: THREE.BufferAttribute; index: THREE.BufferAttribute | null };
// Pin only connected areas. In particular, the individual flower clusters
// are excluded, while retaining structural stems, fences and tree trunks.
const outdoorAreas={
  westBundTanks:{anchor:'tankMeadow', adjacent:['Tank1','Tank2','Tank3','Tank4','Tank5','Square','Garden','Pump','Lawn','Grove','Run','QuayBeds']},
  westBundRun:{anchor:'westBundRun',adjacent:['Pump','Lawn','QuayBeds','Pier','PlayhousePlaza']},
  westBundAirfield:{anchor:'westBundApronWalk',adjacent:['AirRotor','AirLane','AirTower','AirPlaza','AirCars','AirDepot']},
  westBundDome:{anchor:'westBundDomeEntry',adjacent:['DomePlaza','DomeTower','PlayhousePlaza','Theatre','Pier']},
  westBundTheatre:{anchor:'westBundTheatreEntry',adjacent:['Dome','DomePlaza','PlayhousePlaza','Pier','DreamSquare','Gate2']},
  westBundAIPlaza:{anchor:'westBundAICourt',adjacent:['TwinEast','TwinWest']},
  westBundLumina:{anchor:'westBundLuminaDoor',adjacent:['LuminaPodium','MediaNobu','MediaArcade','MediaTencent']},
  westBundMediaNobu:{anchor:'westBundMediaSpiral',adjacent:['MediaTencent','MediaArcade','Lumina','LuminaPodium']},
  westBundGate2:{anchor:'westBundDreamWalk',adjacent:['Theatre','PlayhousePlaza','Pier','Gate1','Gate3','Gate4','GatePlaza','DreamSquare','DreamPier','DockStage']},
} satisfies Record<string,{anchor:ShanghaiView;adjacent:string[]}>;
type BuildingStart = {
  [K in ShanghaiView]: typeof cameras[K] extends {walkSites:string[]} ? K : never
}[ShanghaiView];
type WalkingSite = 'regent' | 'broadway' | 'heroes' | keyof typeof outdoorAreas | BundPathKey | BuildingStart;

// Read the same metadata as the menu without importing the scene renderer.
// Different floors of one building can require different sets of meshes.
function buildingSites(view:string) {
  return (cameras as typeof SHANGHAI_VIEWS)[view as ShanghaiView]?.walkSites;
}
function isBuildingStart(view:string): view is BuildingStart {
  return !!buildingSites(view)?.length;
}
export const buildingStarts = Object.keys(cameras).filter(isBuildingStart);

function siteKey(group:THREE.Object3D): string | undefined {
  return group.userData.spaceBundSite ?? group.userData.spacePudongSite;
}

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
  if (site==='regent'||site==='broadway'||site==='heroes'||isBuildingStart(site)) return;
  if (isBundPath(site)) return site;
  if (view==='tankTulips'||view==='tankPerennials') return 'tankPoppies';
  if (view==='tankPlumes') return 'tankGrasses';
  if (view==='tankReflection') return 'tankMist';
  if (view==='westBundMedia') return 'westBundMediaSteps';
  if (view==='westBundMediaStair'||view==='westBundMediaGalleries') return 'westBundMediaSpiral';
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
  if (isBundPath(view) || isBuildingStart(view)) return view;
  // An unassigned Pudong camera cannot use the Regent on the other bank.
  if (view.startsWith('regentPudong')) return;
  if (view.startsWith('tank') || view==='alibabaTanks') return 'westBundTanks';
  if (/^westBund(Run|Skywalk|FromRiver|Promenade|Bend)/.test(view)) return 'westBundRun';
  if (/^westBund(Air|Heliport|Apron)/.test(view)) return 'westBundAirfield';
  if (view.startsWith('westBundAI')) return 'westBundAIPlaza';
  if (view.startsWith('westBundLumina')) return 'westBundLumina';
  if (view.startsWith('westBundMedia')) return 'westBundMediaNobu';
  if (view.startsWith('westBundDome')) return 'westBundDome';
  if (view.startsWith('westBundTheatre')) return 'westBundTheatre';
  if (/^westBund(Gate|Dream|Dock|Waves)/.test(view)) return 'westBundGate2';
  if (riverWalk.has(view) || inside && (view.startsWith('astor') || view.startsWith('reception'))) return 'regent';
  if (parkWalk.has(view)) return 'heroes';
  if (view.startsWith('regent') && (inside || view==='regentDoor' || view==='regentCafe' || view==='regentTerrace')) return 'regent';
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
  const assigned = buildingSites(hotel);
  if (assigned?.length) return new Set(assigned);
  const sites = new Set<string>([hotel]);
  if (hotel in outdoorAreas) {
    for (const site of outdoorAreas[hotel as keyof typeof outdoorAreas].adjacent) sites.add('westBund'+site);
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
      sites.add('waibaiduDetails');
      sites.add('consulate');
      sites.add('receptionHall');
      sites.add('redHall');
    }
  }
  return sites;
}

export class BundWalk {
  private readonly cells = new Map<number, number[]>();
  private lastCell?: number;
  private readonly nearby: number[] = [];
  private readonly sources: MeshSource[] = [];
  private readonly levels = new Map<number, number>();
  private readonly face = new THREE.Triangle();
  private readonly body = new THREE.Box3();
  private readonly normal = new THREE.Vector3();

  private readonly sloped:boolean;
  private readonly gradedStart:boolean;
  private readonly area?: THREE.Box3;
  private readonly seamProbe:number;
  get byStreet() { return !!this.area; }

  constructor(root: THREE.Object3D, hotel: WalkingSite, eyeHeight:number) {
    const sites = walkingSites(hotel,eyeHeight,root);
    // The 36 mm recessed slot drains on East Nanjing Road fit under a shoe.
    this.seamProbe = sites.has('nanjingPromenade') ? .04 : .014;
    if (isBundPath(hotel)) this.area = pathBounds(hotel);
    this.sloped = hotel in outdoorAreas || !!this.area;
    // A sloping bridge can share its collision set with a museum. Its
    // landing is on the grade, independent of the museum's storey heights.
    this.gradedStart = ['bundPostBridge','bundZhapuBridge','bundZhapuNorth','bundZhapuSouth','qichangBridge'].includes(buildingSites(hotel)?.[0] ?? '');
    // Legacy multi-site views combine separate buildings and disconnected
    // room sets. Only those views retain their original camera-height cut.
    const isolated = (hotel==='regent'||hotel==='broadway'||hotel==='heroes') && !isBuildingStart(hotel);
    const bottom = this.sloped ? -1 : isolated ? eyeHeight-9 : -Infinity;
    const top = this.sloped ? 11 : isolated ? eyeHeight+8 : Infinity;
    root.traverse(group => {
      const id = siteKey(group);
      if (!id || !sites.has(id)) return;
      group.updateWorldMatrix(true, true);
      // GLTFLoader wraps multi-material meshes (e.g. Shipyard 1862) in
      // one group. Index its primitives without following runtime mirrors.
      const street = id.startsWith('bundRoadway');
      for (const child of group.children) {
        if (child instanceof THREE.Mesh) this.insert(child, bottom, top, street);
        else if (child instanceof THREE.Group && child.userData.spaceId && !siteKey(child)) {
          for (const primitive of child.children)
            if (primitive instanceof THREE.Mesh) this.insert(primitive, bottom, top, street);
        }
      }
    });
  }

  private insert(mesh:THREE.Mesh, bottom:number, top:number, street:boolean) {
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
    const water = shader==='xuhui-pool-v1'||shader==='xuhui-basin-v1'||shader==='pudong-glass-pool-v1';
    const finish = [mesh.name, shader, Array.isArray(mesh.material) ? '' : mesh.material.name].join(' ');
    this.sources.push({ street, points, index: geometry.index, water, finish });
    const stride = this.sloped ? 1 : blockSize;
    for (let i=0,n=index?.length ?? position.count;i<n;i+=3) {
      const a = index ? 3*index[i] : 3*i, b = index ? 3*index[i+1] : a+3, c = index ? 3*index[i+2] : a+6;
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
      // Index each indoor triangle in every height band from which a
      // foot or head can touch it. Stairs may cross a band in either
      // direction. No rebuilding or geometry scans when changing floors.
      const left = Math.floor(cell(Math.max(west-radius,this.area?.min.x ?? -Infinity))/stride);
      const near = Math.floor(cell(Math.max(north-radius,this.area?.min.z ?? -Infinity))/stride);
      const right = Math.floor(cell(Math.min(east+radius,this.area?.max.x ?? Infinity))/stride);
      const far = Math.floor(cell(Math.min(south+radius,this.area?.max.z ?? Infinity))/stride);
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

  // Broad indoor blocks keep long walls and large slabs from allocating
  // thousands of fine cells. Narrow only the one cell currently occupied.
  private at(x:number,z:number,y:number) {
    const u=cell(x),v=cell(z);
    if (this.sloped) return this.cells.get(key(u,v,0));
    const band=layer(y), current=key(u,v,band);
    if (this.lastCell===current) return this.nearby;
    this.lastCell=current;
    this.nearby.length=0;
    const hits=this.cells.get(key(Math.floor(u/blockSize),Math.floor(v/blockSize),band));
    if (!hits) return this.nearby;
    const west=u*pitch-radius, east=(u+1)*pitch+radius;
    const north=v*pitch-radius, south=(v+1)*pitch+radius;
    for (let k=0;k<hits.length;k+=2) {
      const {a,b,c}=this.read(hits[k],hits[k+1]);
      if (Math.min(a.x,b.x,c.x)>east || Math.max(a.x,b.x,c.x)<west ||
        Math.min(a.z,b.z,c.z)>south || Math.max(a.z,b.z,c.z)<north) continue;
      this.nearby.push(hits[k],hits[k+1]);
    }
    return this.nearby;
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

  private floorAt(hits:number[],x:number,z:number,foot:number,tolerance:number) {
    let best = -Infinity, water = -Infinity;
    for (let k=0;k<hits.length;k+=2) {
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
      if (this.sources[hits[k]].water) {
        if (Math.abs(foot-y)<=tolerance) water = Math.max(y,water);
        continue;
      }
      if (Math.abs(foot-y)>tolerance || y<=best || this.face.getNormal(this.normal).y<.875) continue;
      if (this.sources[hits[k]].street && !atBundCrossing(x,z)) continue;
      best = y;
    }
    return best > water + .08 ? best : -Infinity;
  }

  private support(x:number,z:number,foot:number,tolerance:number,terrain?:ShanghaiTerrain) {
    const hits = this.at(x,z,foot);
    if (!hits?.length) {
      const street=terrain?.floor(x,z,foot);
      return street!=null && Math.abs(street-foot)<=1.05 ? street : null;
    }
    let best = this.floorAt(hits,x,z,foot,tolerance);
    // A shoe can straddle a slot drain or a gap between timber planks.
    // Only bridge a narrow seam with coplanar support on BOTH sides.
    // Clearance is still checked over the entire body at its actual centre.
    if (!Number.isFinite(best)) {
      for (const dx of [0,this.seamProbe]) {
        const dz=this.seamProbe-dx;
        const a=this.floorAt(hits,x+dx,z+dz,foot,tolerance);
        const b=this.floorAt(hits,x-dx,z-dz,foot,tolerance);
        if (Math.abs(a-b)<.009) { best=(a+b)*.5; break; }
      }
      // The authored sidewalk may end in the middle of the street. Continue
      // onto the city surface while still checking walls in this column.
      if (!Number.isFinite(best)) {
        const street=terrain?.floor(x,z,foot);
        if (street == null || Math.abs(street-foot)>1.05) return null;
        best=street;
      }
    }
    // Clearance includes headroom, but the lower riser of a stair may
    // enter the footprint before the camera reaches the next tread.
    this.body.min.set(x-radius,best+step+.012,z-radius);
    this.body.max.set(x+radius,best+headroom,z+radius);
    for (let k=0;k<hits.length;k+=2) {
      const triangle=this.read(hits[k],hits[k+1]);
      if (this.body.intersectsTriangle(triangle)) return null;
    }
    return best;
  }

  // Detail cameras may sit above a nightstand or inside a chair. Find
  // nearby standing room at this storey before allowing the first step.
  stand(eye: THREE.Vector3, heading?:THREE.Vector3):Vec3 | undefined {
    const forward=heading?.clone().setY(0).normalize();
    let nearest: Vec3 | undefined;
    const expected = eye.y-person;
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
          const y=this.support(x,z,level,levels.length ? .132 : standingProbe);
          if (y===null) continue;
          if (!forward) return [x,y,z];
          nearest ??= [x,y,z];
          const dx=x-nearest[0], dz=z-nearest[2];
          if (Math.hypot(dx,dz)>.55 || Math.abs(nearest[1]-y)>.11) continue;
          // Our eyes lean forward when we look down. Leave space for the
          // jacket and both elbows behind them, especially by the mirrors.
          if (![-.196,0,.196].every(side=>this.support(
            x-.312*forward.x+side*forward.z, z-.312*forward.z-side*forward.x, y,.14,
          )!==null)) continue;
          // A wider stance must still be reachable on this side of the wall.
          const reach=this.move(nearest,dx,dz);
          if (Math.hypot(reach[0]-x,reach[2]-z)<.001) return [x,y,z];
        }
      }
    }
    return nearest;
  }

  move([x,y,z]:Vec3,dx:number,dz:number,terrain?:ShanghaiTerrain):Vec3 {
    if (![dx,dz].every(Number.isFinite) || Math.hypot(dx,dz)>3) return [x,y,z];
    // Substeps keep a frame hitch from skipping a window or riser.
    const n = Math.max(1, Math.ceil(Math.hypot(dx,dz)/.093));
    dx/=n; dz/=n;
    for (let i=0;i<n;i++) {
      const floor=this.support(x+dx,z+dz,y,step,terrain);
      if (floor!==null) { x+=dx; y=floor; z+=dz; continue; }
      if (terrain?.passThrough) { x+=dx; z+=dz; continue; }
      const horizontal=dx ? this.support(x+dx,z,y,step,terrain) : null;
      if (horizontal!==null) { x+=dx; y=horizontal; continue; }
      const vertical=dz ? this.support(x,z+dz,y,step,terrain) : null;
      if (vertical!==null) { z+=dz; y=vertical; continue; }
      break;
    }
    return [x,y,z];
  }
}
