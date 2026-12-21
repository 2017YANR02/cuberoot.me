import * as THREE from 'three';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';

// The silhouette seen in a pane changes as the observer moves. Store
// intersections with real plan edges, in four distance bands around each
// building. No per-frame cube cameras or extra draw of the entire city.
const bins = 2048, bands = 4;
const orbit = Math.PI * 2;
const correction = new Map([
  ['way/964420112',0],['way/964452001',12.92],['way/964452012',4.39],['way/810390875',3.61],
  ['way/836643387',6.59],['way/948059115',4.43],['way/948059114',4.43],
  ['relation/12980924',168.8],['relation/12981309',220],['way/164903482',206],['relation/12981053',239.1],
  ['way/40778736',12.45],['way/965004722',100.6],['way/959022834',18.81],['way/959649120',5.94],
  ['way/525709287',146.6],['way/164972437',146.6],['way/166127740',30],
  ['way/164958064',203],['way/164958063',36],['way/164958065',36],['way/164958066',36],['way/165170316',203],
  ['way/520990201',36],['way/166602811',230],['way/166602829',66],['relation/12980923',24],
  ['way/446935274',197.7],['way/525374010',156.3],['way/525374011',197.7],['way/964446750',25.05],
  ['way/135635393',208],['way/375966620',199],['way/964446742',12],
  ['relation/19600209',77.8],['relation/19600210',79.18],['relation/19600211',79.8],
  ['way/1429697369',18.01],['way/1429697370',18.01],['way/1429697371',18.01],
  ['way/1429697372',18.01],['way/1429697354',79.45],['way/1429697373',15.88],
  ['relation/12967007',24],['way/964420121',24],['way/964420122',24],['way/964420123',24],['way/964420126',24],['way/964420127',24],['way/964420128',24],
  ['way/964420124',12],['way/964420135',18.65],
  ['way/952180429',126.555],['way/952180430',129.93],['way/952180431',129.93],
  ['way/964451996',129.93],['relation/12967308',102.15],['way/964452000',77.77],
  ['way/837781307',113.23],['way/673517953',87.7],['way/673517954',85.0],['way/673517955',84.5],
  ['way/673517956',95.9],['way/804795623',34.36],['way/754767164',34.36],['way/804795622',34.36],
  ['way/804795621',34.36],['way/804795620',37.15],['way/764096052',57.19],['way/754767796',105.74],
  ['way/804795624',105.74],['way/754763863',105.74],['way/673517961',13.88],['way/673517957',11.05],
  ['way/673517958',11.05],['way/837781308',97.34],['way/165168180',9.89],['way/166544770',28],
  ['way/167049144',5.8],['way/165168178',5.44],['way/165168179',5.44],['way/166545281',5.44],
  ['way/404676268',43.03],['way/1533181378',17],
  ['way/164957792',226.1],['way/164957811',26],['way/447130387',230.4],['way/447130389',197.4],['way/164971470',24],
  ['way/166126953',215.8],['way/166126958',215.8],['way/164971463',208],['way/165985308',58.64],['way/165985306',43.4],
  ['way/165985305',95],['way/164905211',90],['way/965004738',99.4],['way/967281056',127.64],
  ['relation/12898502',81.51],['way/965030432',10.76],['way/965004728',4.2],['way/165166866',9.13],['way/165166867',9.6],
  ['way/965004730',9.33],['way/165168430',7.37],['way/965004734',4.5],['way/965004725',9.48],['way/965004727',8.4],
  ['way/803305610',5.76],['way/164959120',5.05],['way/164959124',6.51],
  ['relation/12918192',130.54],['relation/12918190',139.73],['relation/12918191',122.51],['way/961322834',10.72],
  ['way/961322843',135.45],['way/961322841',109.8],['way/961322842',125.52],['way/961322844',124.02],
  ['way/961322837',6.39],['way/961322838',6.62],['way/961322860',6.74],
  ['way/961634158',10.95],['way/967281057',36.94],['way/967281058',32.72],
  ['way/964405396',7.44],['way/964405397',4.97],['way/964405398',8.61],
  ['way/964405399',6.72],['way/964405400',3.72],
  ['relation/12966760', 142], ['relation/12966761', 142],
  ['way/964405391', 153], ['way/964405392', 153],
  ['way/165168438', 4.11], ['way/1467947085', 6.21], ['way/1467947086', 6.21],
  ['way/165168090', 6.72], ['way/965030475', 2.53],
  ['way/40778072', 40], ['way/164972685', 51], ['way/164972678', 46.5],
  ['way/803292747', 27.12], ['way/165166855', 10.83], ['way/165166868', 57],
  ['way/165166858', 38.4], ['way/165166871', 38.4],
  ['way/165166856', 0], ['way/520990203', 14.37], ['way/520990204', 79],
  ['way/165166879', 0], ['way/520990205', 93.7], ['way/520990206', 15.83], ['way/520990207', 15.83],
  ['way/553680683', 108.37], ['way/165166861', 121.29], ['way/965081037', 4.6],
  ['relation/6651434', 5], ['way/160165834', 14.35], ['way/427786590', 9.49], ['way/484295018', 0],
  ['way/40779113', 0], ['way/520958000', 43], ['way/520958001', 37.3],
  ['way/165166873', 45], ['way/165166875', 49.94], ['way/165166872', 41], ['way/165166863', 46],
  ['way/255624910', 0], ['way/165166878', 85],
  ['way/164968799', 180], ['way/164968798', 23], ['way/448242492', 0],
  ['way/281580982', 105], ['way/281583582', 170], ['way/964446762', 24],
  ['way/524099461', 0], ['way/524099462', 0],
  ['way/164970992', 11.6], ['way/520990200', 180],
  ['way/520990202', 12.8], ['way/164970991', 12.8],
]);

type Edge = {
  x: number; z: number; dx: number; dz: number; width: number;
  height: number; shade: number; phase: number;
};
function edges(polygons: ShanghaiPolygon[]) {
  const result: Edge[] = [];
  for (const p of polygons) {
    if (p.kind !== 'building') continue;
    const height = correction.get(p.id) ?? p.height!;
    const [px, pz] = p.points[0];
    if (height < 9 || px < -3050 || px > 2850 || pz < -1400 || pz > 4840) continue;
    let area = 0;
    for (let i = 1; i < p.points.length; i++) {
      const [x, z] = p.points[i-1], [a, b] = p.points[i];
      area += x * b - z * a;
    }
    const order = area >= 0 ? p.points : p.points.slice().reverse();
    const seed = [...p.id].reduce((a, b) => (a * 31 + b.charCodeAt(0)) % 9973, 0);
    for (let j = 1; j < order.length; j++) {
      const [x, z] = order[j-1], dx = order[j][0] - x, dz = order[j][1] - z;
      const width = Math.hypot(dx,dz);
      if (width < .1) continue;
      // One tone per building and a continuous facing term on curved roofs.
      const shade = .52 + .32 * ((seed % 19) / 18) + .19 * (.86 * dz - .5 * dx) / width;
      result.push({ x, z, dx, dz, width, height, shade, phase: seed % 103 });
    }
  }
  return result;
}

function project(data: Float32Array, offset: number, [cx, cz]: Point, walls: Edge[], wave: Float32Array) {
  for (const e of walls) {
    const x = e.x - cx, z = e.z - cz, det = x * e.dz - z * e.dx;
    if (det >= 0 || Math.abs(x) > 2300 || Math.abs(z) > 2300) continue;
    // CCW edges facing the origin cover a decreasing, possibly wrapped arc.
    const last = Math.atan2(z, x) * bins / orbit;
    let first = Math.atan2(z + e.dz, x + e.dx) * bins / orbit;
    if (first > last) first -= bins;
    for (let k = Math.ceil(first); k <= last; k++) {
      const i = k & (bins - 1), ux = wave[i * 2], uz = wave[i * 2 + 1];
      const denominator = ux * e.dz - uz * e.dx;
      const distance = det / denominator;
      if (!(distance > 22 && distance < 2200)) continue;
      const band = distance < 141 ? 0 : distance < 345 ? 1 : distance < 782 ? 2 : 3;
      const j = offset + 4 * (band * bins + i);
      // Keep a backdrop visible above the lower street wall. A small depth
      // bias favours the nearer facade of buildings with comparable height.
      if (data[j] && data[j + 1] * (distance + 330) >= e.height * (data[j] + 330)) continue;
      data[j] = distance;
      data[j + 1] = e.height;
      data[j + 2] = e.shade;
      data[j + 3] = e.phase + (x * uz - z * ux) * e.width / denominator;
    }
  }
}

// A coarse plan is enough for the diffuse ground reflection. Sample it at
// the intersection of the reflected ray with the street level. The same
// small mipmapped map is shared by all glass, regardless of probe count.
function groundPlan(polygons: ShanghaiPolygon[], roads: ShanghaiRoad[]) {
  const paper = document.createElement('canvas');
  paper.width = paper.height = 1536;
  const ctx = paper.getContext('2d', { alpha: false })!;
  ctx.fillStyle = '#891400';
  ctx.fillRect(0, 0, 1536, 1536);
  ctx.setTransform(.5, 0, 0, .5, 937, -29);
  function path(points: Point[]) {
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  }
  // Red stores ground brightness, green road light and blue water coverage.
  for (const p of polygons) {
    if (!p.points.some(([x,z]) => x > -1920 && x < 1240 && z > 24 && z < 3170)) continue;
    ctx.beginPath(); path(p.points); ctx.closePath();
    for (const hole of p.holes ?? []) { path(hole); ctx.closePath(); }
    ctx.fillStyle = p.kind === 'green' ? '#491000' : p.kind === 'water' ? '#be02ff' : '#741a00';
    ctx.fill('evenodd');
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#49bb00';
  for (const r of roads) {
    if (r.width < 3 || !r.points.some(([x,z]) => x > -1920 && x < 1240 && z > 24 && z < 3170)) continue;
    ctx.beginPath(); path(r.points);
    ctx.lineWidth = r.width;
    ctx.stroke();
  }
  const result = new THREE.CanvasTexture(paper);
  result.name = 'Shanghai reflected ground';
  result.flipY = false;
  return result;
}

// Material references stay out of serialised userData. The same bindings
// serve the original Three.js geometry and meshes restored from Blender.
type Probe = { map: THREE.Texture; ground: THREE.Texture; anchor: THREE.Vector4 };
const probes = new WeakMap<THREE.Material, Probe>();

export function reflectCity(root: THREE.Object3D, polygons: ShanghaiPolygon[], roads: ShanghaiRoad[]) {
  const entries = new Map<string, { centre: Point; materials: Set<THREE.Material> }>();
  root.updateWorldMatrix(true, true);
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const m of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!String(m.userData.spaceShaderKey).startsWith('pudong-glass-')) continue;
      const { x, z } = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld);
      const key = Math.round(x) + '/' + Math.round(z);
      let entry = entries.get(key);
      if (!entry) entries.set(key, entry = { centre: [x, z], materials: new Set() });
      entry.materials.add(m);
    }
  });
  if (!entries.size) return [];
  const walls = edges(polygons);
  const ground = groundPlan(polygons, roads);
  const wave = new Float32Array(bins * 2);
  for (let i = 0; i < bins; i++) {
    wave[i * 2] = Math.cos(i * orbit / bins);
    wave[i * 2 + 1] = Math.sin(i * orbit / bins);
  }
  const rows = entries.size * bands, data = new Float32Array(bins * rows * 4);
  const map = new THREE.DataTexture(data, bins, rows, THREE.RGBAFormat, THREE.FloatType);
  map.name = 'Shanghai reflected skyline';
  map.wrapS = THREE.RepeatWrapping;
  map.needsUpdate = true;
  let row = 0;
  for (const { centre, materials } of entries.values()) {
    project(data, row * bins * 4, centre, walls, wave);
    const anchor = new THREE.Vector4(centre[0], centre[1], (row + .5) / rows, 1 / rows);
    for (const m of materials) probes.set(m, { map, ground, anchor });
    row += bands;
  }
  return [map, ground];
}

export function cityReflectionUniforms(m: THREE.Material) {
  const probe = probes.get(m);
  return { pdCity: { value: probe?.map ?? null }, pdGround: { value: probe?.ground ?? null }, pdAnchor: { value: probe?.anchor ?? new THREE.Vector4() } };
}

export const skylineShader = /* glsl */ `
  uniform sampler2D pdCity, pdGround;
  uniform vec4 pdAnchor;
  vec4 pdBand(vec2 rel,vec2 ray,float rise,float depth,float row,float pixel) {
    // Shift a lookup from the building's centre to this particular pane.
    // The sampled depth supplies a more precise vertical intersection.
    vec2 pos=ray*depth+rel-ray*dot(ray,rel);
    float angle=atan(pos.y,pos.x)*.159154943+.000244140625;
    vec4 wall=texture2D(pdCity,vec2(angle,pdAnchor.z+row*pdAnchor.w));
    float t=wall.x-dot(rel,ray);
    float y=pdPoint.y+.65+t*rise;
    float blur=.36+wall.x*(pixel*.65+.002);
    float mask=step(.5,t)*smoothstep(-blur,blur,y)*(1.-smoothstep(wall.y-blur,wall.y+blur,y));
    float h=y/3.95;
    float s=wall.w/2.3;
    float resolve=1.-smoothstep(.45,4.5,pixel*wall.x);
    float strip=1.-smoothstep(.32,.47,abs(fract(h)-.5));
    float pane=strip*(1.-smoothstep(.36,.49,abs(fract(s)-.5)));
    float warm=pdNoise(floor(vec2(s*.5,h)));
    float day=wall.z*(.72-.22*resolve*(pane-.39)+.095*(warm-.5)*resolve);
    float night=mix(.06,.015+.63*step(.73,warm)*pane,resolve);
    float depthFade=1.-.61*smoothstep(140.,2070.,wall.x);
    return vec4(day,night,depthFade,mask);
  }
  vec3 pdBuildings(vec3 reflected) {
    vec2 rel=pdPoint.xz-pdAnchor.xy;
    float ground=max(length(reflected.xz),.01);
    vec2 ray=reflected.xz/ground;
    float rise=reflected.y/ground;
    float pixel=max(.0001,length(fwidth(reflected)));
    float range=(pdPoint.y+.65)/max(-rise,.001);
    vec2 coords=(pdPoint.xz+ray*range+vec2(1874.,-58.))/3072.;
    vec3 site=texture2D(pdGround,coords).rgb;
    vec2 edge=min(coords,1.-coords);
    float visible=smoothstep(.0,.05,min(edge.x,edge.y));
    float streetFade=(1.-smoothstep(1800.,3200.,range))*(1.-smoothstep(-.065,.0,rise));
    vec3 groundColour=vec3(.34+visible*(.52*site.r-.026*site.b),site.g*.38,.84*streetFade);
    vec3 result=groundColour;
    vec4 remote=pdBand(rel,ray,rise,1270.,3.,pixel);
    vec4 district=pdBand(rel,ray,rise,507.,2.,pixel);
    vec4 street=pdBand(rel,ray,rise,225.,1.,pixel);
    vec4 nextDoor=pdBand(rel,ray,rise,94.,0.,pixel);
    result=mix(result,remote.rgb,remote.a);
    result=mix(result,district.rgb,district.a);
    result=mix(result,street.rgb,street.a);
    return mix(result,nextDoor.rgb,nextDoor.a);
  }
`;
