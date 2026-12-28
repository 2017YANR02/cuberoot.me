import * as THREE from 'three';
import { CityGeometry, type MaterialFactory, type ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Vec3 } from './space-state';

type Point = [number, number];
const WEST_WALK = 178412507;
const BUND_PROMENADE = 909213000;
const CROSSINGS = new Set([178412509, 226657312, 745201528, 745201529, 745201530, 745201536]);
export const isShanghaiWalkway = (r: ShanghaiRoad) => ['footway', 'pedestrian', 'steps', 'path', 'cycleway'].includes(r.kind ?? '');
const inBund = ([x, z]: Point) => x > -1400 && x < -1100 && z >= 1200 && z <= 1840;
const bundRoad = (r: ShanghaiRoad) => !r.bridge && r.name === '中山东一路' && r.points.some(inBund);

// The asset's 11.5 m class fallback makes the two mapped carriageways overlap.
// Four surface lanes are documented by the city; 3.5 m lane widths are estimates.
export function shanghaiRoadWidth(r: ShanghaiRoad) { return bundRoad(r) ? 7 : r.width; }

function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = THREE.MathUtils.clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

// Meter-scale paving, with subpixel joints and aggregate fading out during flight.
// Materials stay owned by ShanghaiScene's factory and use its day/night uniform.
export function shanghaiStreetMaterial(material: MaterialFactory, paving: boolean, lit = false) {
  const m = material(paving ? 0xa7a69a : 0x414746, .025, .93, lit ? .001 : 0);
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.vertexShader = 'varying vec2 streetPosition,streetLightUV;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstreetPosition=position.xz; streetLightUV=uv;');
    shader.fragmentShader = 'varying vec2 streetPosition,streetLightUV;\nfloat streetHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 stoneUV=vec2(streetPosition.x*.992+streetPosition.y*.126,-streetPosition.x*.126+streetPosition.y*.992);
      vec2 cell=stoneUV/vec2(.6,1.2);
      vec2 footprint=max(fwidth(cell),vec2(.0001));
      float detail=1.-smoothstep(.15,.65,max(footprint.x,footprint.y));
      vec2 seam=min(fract(cell),1.-fract(cell));
      float joint=1.-smoothstep(.005,.005+max(footprint.x,footprint.y),min(seam.x,seam.y));
      float grainDetail=1.-smoothstep(.1,.6,max(fwidth(stoneUV.x*55.),fwidth(stoneUV.y*55.)));
      float grain=(streetHash(floor(stoneUV*55.))-.5)*grainDetail;
      diffuseColor.rgb*= ${paving ? '(1.-joint*.22*detail)*(1.+(streetHash(floor(cell))-.5)*.08*detail)' : '1.'} *(1.+grain*.12);
    `);
    if (lit) shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // Analytic irradiance confined to mapped road and walk surfaces. Shared
      // path distance prevents a new bright spot at every vertex.
      float along=streetLightUV.x;
      float a=fract(along+.5)-.5, b=fract(along)-.5;
      float pools=exp(-a*a*30.-pow(streetLightUV.y-.85,2.)*1.8)+exp(-b*b*30.-pow(streetLightUV.y+.85,2.)*1.8);
      float resolved=1.-smoothstep(.25,1.3,fwidth(along));
      pools=mix(.22,pools,resolved)*step(-999.,along);
      totalEmissiveRadiance+=(vec3(.014,.02,.03)+vec3(1.,.67,.38)*pools*${paving ? '.1' : '.14'})*cityNight;
    `);
  };
  m.customProgramCacheKey = () => `${key}-bund-street-${paving}-${lit}`;
  return m;
}

export function createShanghaiQuays(polygons: ShanghaiPolygon[], material: MaterialFactory,
  selection: 'bank' | 'retired-channel' | 'retired-shiliupu' | ReadonlySet<string> = 'bank') {
  const g = new CityGeometry(); g.group.name = 'Central Huangpu illuminated quays';
  // Only the acquired Huangpu ring, inside the photographed central waterfront.
  // Exclude cut edges outside this reach; never illuminate ponds or draw a line
  // across the river. Wall section and concealed warm fixtures are estimates.
  const river = polygons.find(p => p.id === 'way/71118583' && p.kind === 'water');
  const within = ([x, z]: Point) => x > -1500 && x < 450 && z > 700 && z < 2600;
  if (!river) return g.group;
  // Suzhou Creek shares two edges with the Huangpu. They delimit map
  // polygons, not land. Match full edges in either direction, so real
  // corners shared only at an endpoint still receive their quay.
  const waterEdges = new Set<string>();
  const edgeKey = (a: Point, b: Point) => [a.join(','), b.join(',')].sort().join('|');
  for (const p of polygons) if (p.kind === 'water' && p !== river) {
    p.points.forEach((v, i, ring) => waterEdges.add(edgeKey(v, ring[(i + 1) % ring.length])));
  }
  // Clear the landing stairs and the six southern gangways in both the
  // granite and the light channel. Distances start at the OSM node, in
  // metres. Two Dongchang ramps cross multiple short bends in the shore.
  const gaps = new Map([
    [41,1.325], [66,1.885], [67,1.885],
    [129,2.096], [130,2.85], [131,2.012], [135,2.065],
    [139,.46], [141,.46], [142,.497], [144,.497],
  ]);
  const segments = river.points.flatMap((end, i) => {
    const start = river.points[(i + river.points.length - 1) % river.points.length];
    const span = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const lo = gaps.get(i-1) ?? 0, hi = span - (gaps.get(i) ?? 0);
    // The Shiliupu gangways and the Bund promenade carry their own walls.
    // Use the identical interval for Blender's one-time subtraction.
    const shiliupu = i >= 283 && i <= 331;
    if (selection === 'retired-shiliupu' && !shiliupu) return [];
    if (typeof selection !== 'string' && ((shiliupu && selection.has('bundShiliupu')) ||
      (i >= 332 && i <= 358 && selection.has('bundPromenade')))) return [];
    if (waterEdges.has(edgeKey(start, end)) !== (selection === 'retired-channel')) return [];
    if (!within(start) || !within(end) || hi-lo <= .01 || span >= 120 ||
        (i>=140 && i<=141) || (i>=143 && i<=144)) return [];
    const at = (s:number):Point => [start[0]+(end[0]-start[0])*s/span, start[1]+(end[1]-start[1])*s/span];
    const top = i > 34 && i <= 78 ? .46 : .95;
    return [{ a: lo ? at(lo) : start, b: hi<span ? at(hi) : end, length: hi-lo, top }];
  });
  if (!segments.length) return g.group;
  const stone = material(0xb6ac96, .03, .84, .07), light = material(0xffbe68, .05, .55, 2.4);
  for (const { a, b, length, top } of segments) {
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(b[0] - a[0], b[1] - a[1]));
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    g.add(new THREE.BoxGeometry(.75, top+.65, length), stone, [x, (top-.65)/2, z], rotation);
    g.add(new THREE.BoxGeometry(.78, .12, length), light, [x, top-.17, z], rotation);
  }
  g.group.userData.segments = segments.length;
  return g.finish();
}

export function createBundStreets(roads: ShanghaiRoad[], polygons: ShanghaiPolygon[], material: MaterialFactory) {
  const g = new CityGeometry(); g.group.name = 'Bund streetscape';
  g.group.userData.reconstruction = 'OSM road and footway positions; four surface lanes from Shanghai 2010 project report. Lane widths, paving, curb heights and lighting furniture are estimates, not a current street survey.';
  // No roads, invalid/zero-length segments, bridges and out-of-area paths must not
  // allocate street furniture. Input geometry is validated by ShanghaiScene first.
  const main = roads.filter(bundRoad);
  if (!main.length) return g.group;
  const nearby = roads.filter(r => !r.bridge && !isShanghaiWalkway(r) && r.points.some(p => p[0] > -1460 && p[0] < -1000 && p[1] > 1100 && p[1] < 1940));
  const crossings = roads.filter(r => CROSSINGS.has(r.id ?? 0) && !r.bridge);
  const atCrossing = (p: Point) => crossings.some(r => r.points.slice(1).some((b, i) => segmentDistance(p, r.points[i], b) < 2));
  const barriers = polygons.filter(p => p.kind !== 'green' && p.points.some(p => p[0] > -1470 && p[0] < -1000 && p[1] > 1100 && p[1] < 1940));
  const onRoad = (p: Point, margin = 0, except?: ShanghaiRoad) => nearby.some(r => r !== except && r.points.slice(1).some((b, i) => segmentDistance(p, r.points[i], b) < shanghaiRoadWidth(r) / 2 + margin));
  const onBarrier = (point: Point, margin: number) => barriers.some(p => {
    let inside = false;
    for (let i = 0, j = p.points.length - 1; i < p.points.length; j = i++) {
      const a = p.points[j], b = p.points[i];
      if (segmentDistance(point, a, b) < margin) return true;
      if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  });
  const paving = shanghaiStreetMaterial(material, true, true);
  const curb = material(0xc2c1b5, .015, .85), paint = material(0xdad8c6, .01, .87), yellow = material(0xb8a55f, .01, .87);
  // Road markings are decals. Depth bias keeps a shallow camera from resolving
  // the asphalt and paint as the same depth; retain depth testing for occlusion.
  for (const m of [paint, yellow]) {
    applyShanghaiMarking(m);
  }
  const metal = material(0x535c58, .6, .48), lamp = material(0xffecd0, .1, .55, 18);
  const walks: number[] = [], whiteLines: number[] = [], yellowLines: number[] = [];
  const whiteUV: number[] = [], yellowUV: number[] = [], walkUV: number[] = [];
  const quad = (out: number[], a: Point, b: Point, c: Point, d: Point, y: number) => out.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]);
  const stripe = (a: Point, b: Point, width: number, out: number[]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < .01) return;
    // Expanded transparent edges integrate subpixel lane markings during flight.
    const half = width / 2 + .45;
    const nx = -dz / length * half, nz = dx / length * half;
    quad(out, [a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], -.61);
    (out === whiteLines ? whiteUV : yellowUV).push(-half, width / 2, half, width / 2, half, width / 2, -half, width / 2, half, width / 2, -half, width / 2);
  };
  let pavingSections = 0, lamps = 0, crossingStripes = 0;
  const addLamp = (p: Point, nx: number, nz: number) => {
    lamps++;
    g.add(new THREE.CylinderGeometry(.15, .23, .8, 10), metal, [p[0], -.04, p[1]]);
    g.add(new THREE.CylinderGeometry(.075, .13, 7.3, 10), metal, [p[0], 3.5, p[1]]);
    for (const side of [-1, 1]) {
      let previous: Vec3 = [p[0], 6.8, p[1]];
      for (let i = 1; i <= 8; i++) {
        const t = i / 8, reach = side * 1.45 * t;
        const next: Vec3 = [p[0] + nx * reach, 6.8 + .7 * Math.sin(t * Math.PI / 2), p[1] + nz * reach];
        g.beam(previous, next, .065, metal, .065, true); previous = next;
      }
      const housing = new THREE.SphereGeometry(.25, 10, 6); housing.scale(1.5, .4, .8);
      g.add(housing, metal, previous);
      const lens = new THREE.SphereGeometry(.2, 10, 6); lens.scale(1.5, .22, .8);
      g.add(lens, lamp, [previous[0], previous[1] - .07, previous[2]]);
    }
  };
  const pavingUV = (distance: number, length: number, left = -1, right = 1) => {
    const a = distance / 32, b = (distance + length) / 32;
    walkUV.push(a,left,a,right,b,right,a,left,b,right,b,left);
  };
  // Straight subsegments retain the OSM bends. Cumulative stations keep dashes
  // and lamp spacing independent of how densely OSM has sampled each polyline.
  const walkSegments = (r: ShanghaiRoad, visit: (a: Point, b: Point, nx: number, nz: number, distance: number) => void) => {
    let distance = 0;
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1], b = r.points[i], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (length < .01) continue;
      const steps = Math.ceil(length / 1.5);
      for (let j = 0; j < steps; j++) {
        const start: Point = [a[0] + dx * j / steps, a[1] + dz * j / steps];
        const end: Point = [a[0] + dx * (j + 1) / steps, a[1] + dz * (j + 1) / steps];
        if (inBund(start) && inBund(end)) visit(start, end, -dz / length, dx / length, distance + length * j / steps);
      }
      distance += length;
    }
  };
  for (const r of main) walkSegments(r, (a, b, nx, nz, distance) => {
    const at = (p: Point, offset: number): Point => [p[0] + nx * offset, p[1] + nz * offset];
    const center: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const junction = nearby.some(other => other !== r && !bundRoad(other) && other.points.slice(1).some((end, i) => segmentDistance(center, other.points[i], end) < other.width / 2 + 2));
    if (junction || atCrossing(center)) return;
    const line = (offset: number, out: number[]) => stripe(at(a, offset), at(b, offset), .12, out);
    if (distance % 9 < 3) line(0, whiteLines);
    for (const side of [-1, 1]) {
      const adjacent = main.some(other => other !== r && other.points.slice(1).some((end, i) => segmentDistance(at(center, side * 7.5), other.points[i], end) < 2));
      line(side * 3.25, adjacent ? yellowLines : whiteLines);
    }
  });
  for (const r of roads.filter(r => r.id === WEST_WALK && !r.bridge)) {
    let lastLamp = -Infinity;
    walkSegments(r, (a, b, nx, nz, distance) => {
      const at = (p: Point, offset: number): Point => [p[0] + nx * offset, p[1] + nz * offset];
      const corners = [at(a, -4.6), at(a, 4.6), at(b, 4.6), at(b, -4.6)];
      const center: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const halfLength = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
      // A narrow obstacle can lie entirely between slab corners. Its vertices
      // and the slab center must also be checked before accepting the section.
      const containsBarrier = barriers.some(p => p.points.some(([x, z]) =>
        Math.abs((x - center[0]) * nx + (z - center[1]) * nz) <= 4.8 &&
        Math.abs((x - center[0]) * nz - (z - center[1]) * nx) <= halfLength + .2));
      // Leave cross streets and building/water boundaries open, including corners
      // of the proposed slab, rather than only checking its center point.
      if (containsBarrier || [...corners, center].some(p => onRoad(p, .3) || onBarrier(p, .2))) return;
      quad(walks, corners[0], corners[1], corners[2], corners[3], -.44); pavingSections++;
      pavingUV(distance, halfLength * 2);
      for (const side of [-1, 1]) {
        const p = at(a, side * 4.6), q = at(b, side * 4.6);
        if (atCrossing(p) || atCrossing(q)) continue;
        g.add(new THREE.BoxGeometry(.24, .2, Math.hypot(q[0] - p[0], q[1] - p[1])), curb, [(p[0] + q[0]) / 2, -.54, (p[1] + q[1]) / 2], new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(q[0] - p[0], q[1] - p[1])));
      }
      if (distance - lastLamp < 32) return;
      // Place poles on the road side of the walk, away from cross streets. No
      // per-pole shadow maps or point lights: lenses share the city night state.
      const p = at(a, nx < 0 ? -3.7 : 3.7);
      if (onRoad(p, 1.2) || onBarrier(p, 1.2) || atCrossing(p)) return;
      lastLamp = distance; addLamp(p, nx, nz);
    });
  }
  // The acquired waterfront footway fixes alignment; pavement width and furniture
  // are photo-guided estimates. Never fill across the water, buildings or streets.
  let promenadeSections = 0, benches = 0;
  for (const r of roads.filter(r => r.id === BUND_PROMENADE && !r.bridge)) {
    const wood = material(0x65523d,.02,.83,.12);
    let lastLamp = -32, lastBench = -46;
    walkSegments(r, (a,b,nx,nz,distance) => {
      const at = (p:Point, offset:number):Point => [p[0]+nx*offset,p[1]+nz*offset];
      const center:Point = [(a[0]+b[0])/2,(a[1]+b[1])/2];
      const length = Math.hypot(b[0]-a[0],b[1]-a[1]);
      // This OSM line follows the river edge, not the plaza centre. Extend towards
      // the road in small strips so obstacles clip only their own portion.
      for (let offset=-4; offset<56; offset+=2) {
        const reachesRoad=[a,b,center].some(p=>onRoad(at(p,offset+2),.5));
        if ([a,b,center].some(p=>onRoad(at(p,offset),.5))) break;
        // Finish at the actual road margin instead of dropping the whole final
        // strip, which leaves a visible two-metre staircase along the curb.
        const edge=(p:Point)=>{
          let low=offset,high=offset+2;
          if(!onRoad(at(p,high),.5)) return high;
          for(let i=0;i<12;i++){const mid=(low+high)/2;if(onRoad(at(p,mid),.5))high=mid;else low=mid;}
          return low;
        };
        const endA=reachesRoad?edge(a):offset+2,endB=reachesRoad?edge(b):offset+2;
        const corners=[at(a,offset),at(a,endA),at(b,endB),at(b,offset)];
        const middle=at(center,(offset+(endA+endB)/2)/2);
        const containsBarrier=barriers.some(p=>p.points.some(([x,z])=>
          Math.abs((x-middle[0])*nx+(z-middle[1])*nz)<=1.5 &&
          Math.abs((x-middle[0])*nz-(z-middle[1])*nx)<=length/2+.5));
        if([...corners,middle,at(center,(endA+endB)/2)].some(p=>onRoad(p,.499))) break;
        if(containsBarrier || [...corners,middle].some(p=>onBarrier(p,.5))) continue;
        quad(walks,corners[0],corners[1],corners[2],corners[3],-.44);
        const u=distance/32,v=(distance+length)/32;
        walkUV.push(u,offset/6,u,endA/6,v,endB/6,u,offset/6,v,endB/6,v,offset/6); promenadeSections++;
        if(reachesRoad) break;
      }
      const lampPoint=at(a,1.5);
      if (distance-lastLamp>=32 && !onRoad(lampPoint,1.5) && !onBarrier(lampPoint,1.5)) { addLamp(lampPoint,nx,nz); lastLamp=distance; }
      if (distance-lastBench<46) return;
      const p=at(a,4.5), rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(nx,nz));
      if(onRoad(p,2)||onBarrier(p,2)) return;
      lastBench=distance; benches++;
      for(const offset of [-.7,.7]) g.add(new THREE.BoxGeometry(.18,.43,.58),metal,[p[0]-nz*offset,-.225,p[1]+nx*offset],rotation);
      for(let slat=0;slat<5;slat++) g.add(new THREE.BoxGeometry(2,.055,.095),wood,[p[0]+nx*(slat-2)*.11,.01,p[1]+nz*(slat-2)*.11],rotation);
    });
  }
  for (const r of crossings) walkSegments(r, (a, b, nx, nz, distance) => {
    if (distance % 2 >= 1) return;
    const p: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!onRoad(p, -.7) || onBarrier(p, .2)) return;
    stripe([p[0] - nx * 1.35, p[1] - nz * 1.35], [p[0] + nx * 1.35, p[1] + nz * 1.35], .48, whiteLines);
    crossingStripes++;
  });
  for (const [vertices, m] of [[whiteLines, paint], [yellowLines, yellow], [walks, paving]] as const) if (vertices.length) {
    const geom = new THREE.BufferGeometry(); geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geom.computeVertexNormals();
    const uv = vertices === whiteLines ? whiteUV : vertices === yellowLines ? yellowUV : walkUV;
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.add(geom, m);
  }
  Object.assign(g.group.userData, { pavingSections, promenadeSections, benches, lamps, crossingStripes });
  const root = g.finish();
  root.traverse(o => { if (o instanceof THREE.Mesh && (o.material === paint || o.material === yellow || o.material === paving)) o.castShadow = false; });
  return root;
}

export function applyShanghaiMarking(m: THREE.Material) {
  m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  m.transparent = true; m.depthWrite = false;
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.vertexShader = 'varying vec2 roadMark;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroadMark=uv;');
    shader.fragmentShader = 'varying vec2 roadMark;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float pixel=max(fwidth(roadMark.x),.001);
      diffuseColor.a*=min(2.*roadMark.y/pixel,clamp((roadMark.y+pixel*.5-abs(roadMark.x))/pixel,0.,1.));
    `);
  };
  m.customProgramCacheKey = () => `${key}-bund-marking-aa`;
}
