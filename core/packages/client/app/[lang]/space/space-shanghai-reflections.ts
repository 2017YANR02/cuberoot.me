import * as THREE from 'three';
import { releaseShanghaiBuffer } from './space-shanghai-buffer';
import { bands, bins, projectGlass, type Edge, type SkylineInput } from './space-shanghai-glass-rays';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';

const correction = new Map([
  ['way/1370141322', 6.49],
  ['way/1370141321', 7.42],
  ['way/670670982', 50],
  ['way/1370141325', 12.4],
  ['way/1316877742', 45.5],
  ['way/1206364719', 20.2],
  ['way/1206370536', 26.8],
  ['way/1206370537', 20.3],
  ['way/730921135', 274.95],
  ['way/1546451607', 23.76],
  ['way/1546451606', 110.56],
  ['way/1375762973', 80],
  ['way/1375762972', 80],
  ['way/1540167631', 280],
  ['way/1203106016', 28.64],
  ['way/447994705', 44.94],
  ['way/865171639', 150.21],
  ['way/1376876640', 19.1],
  ['way/745277168', 16.628],
  ['way/865171642', 47],
  ['way/865171643', 47],
  ['way/865171644', 70],
  ['way/865171645', 70],
  ['way/865171646', 40],
  ['way/865171647', 35.64],
  ['way/865171648', 24],
  ['way/865171649', 30],
  ['way/863990748', 26.59],
  ['way/865171656', 16.72],
  ['way/865171657', 15.48],
  ['way/865171652', 14.02],
  ['way/865171653', 14.02],
  ['way/865171654', 14.02],
  ['way/865171655', 14.02],
  ['way/307455604', 14.676],
  ['way/1271909276', 14.73],
  ['way/307448822', 41.35],
  ['way/985832361', 18.2],
  ['way/732026539', 157.5],
  ['way/204303344', 106.72],
  ['relation/19063615', 20.21],
  ['way/301743511', 27.41],
  ['way/593755890', 0],
  ['way/593755889', 30.58],
  ['way/593755888', 30.58],
  ['way/593755886', 30.58],
  ['way/593755883', 30.58],
  ['way/593755868', 5.98],
  ['way/48759637', 5.98],
  ['way/781767763', 16.75],
  ['way/495772385', 12.2155],
  ['way/474384479', 81.28],
  ['way/419825799', 10.1],
  ['way/206159773', 14.99],
  ['way/197403279', 17.49],
  ['way/1286965538', 300],
  ['way/859488900', 56.81],
  ['way/859488902', 40.73],
  ['way/859488901', 60.83],
  ['way/10627378', 92.745],
  ['relation/19600212', 65.25],
  ['way/899205735', 193.71],
  ['way/1429697263', 102.54],
  ['way/899205734', 100.21],
  ['way/899205736', 74.21],
  ['way/1429697292', 11.45],
  ['way/899205733', 100.57],
  ['way/967274376', 5.59],
  ['way/967274361', 11.06],
  ['way/967274421', 14.69],
  ['way/967274377', 22.2],
  ['way/959064097', 31.59],
  ['way/959064096', 22.87],
  ['way/959064095', 40.31],
  ['way/959064094', 31.59],
  ['way/446937835', 34.747],
  ['way/292818817', 22.836],
  ['way/177930863', 20.976],
  ['way/1370140183', 11.72],
  ['way/1208840254', 14.9],
  ['relation/12882160',0],['way/957643179',120.56],['way/957643178',18.06],['way/164972442',100.21],
  // North Bund, including the two high-rise buildings above the podium.
  ['way/499430059',188],['way/442978951',180],['relation/19215204',263],['way/730914401',263],
  ['way/656626158',130],['way/307911305',99.6],['way/1322937148',56],['way/656626157',54],
  ['way/442978949',319.71],['way/442978944',171.56],['way/1318376931',12],
  ['way/1318376929',17.56],['way/1318376930',17.56],['way/520206090',23.56],
  ['way/744266710',45.63],['way/189037696',13.45],['way/446937834',119.62],['way/446937836',119.62],
  ['way/11629370',20.72],['way/130396592',31.12],['way/177714724',144.46],
  ['way/177714739',0],['way/656626139',27.6],['way/10726438',198.46],['way/325216963',87.5],
  ['way/206160228',168.34],['way/447024800',25.9],
  ['relation/19215203',25.5],['way/446939505',22.6],['way/446937832',99.86],
  ['way/656626142',10.4],['way/656626143',10.75],
  ['way/534041279',50.09],['way/310766269',105.51],
  ['way/515758765',8.51],['way/515758786',8.51],
  ['way/850733206',5.09],['way/301872135',39.71],['way/137230485',40.21],['way/206382288',69.90],
  ['way/232498681',50.18],['way/380340032',25.497],['way/369237839',79.86],['way/446933545',76.71],
  ['way/446933520',39.85],['way/1318770895',89.08],['way/1156865543',150.21],
  // Bund Finance Center and the south waterfront.
  ['way/495105937',25.79],['way/142741996',112],['way/520214802',79.35],['way/520214798',28],
  ['way/447024817',180],['way/447024809',180],['way/520214805',24],['way/520214806',24],
  ['way/447024813',58],['way/447024814',65],['way/447024801',60],['way/447024802',70],
  ['way/447024808',20],['way/447024815',43],['way/298132744',49.05],['way/298132743',165],['way/835404105',0],
  ['way/113520430',210],['way/956369929',12.615],['way/1064509399',59.56],
  ['way/1274074066',0],['way/153273252',109],['way/965047351',37],
  ['way/135840678',0],['way/165592610',175.15],['way/165592617',175.15],['way/526195121',16.83],
  ['way/164972436',155.47],['way/164972435',0],['way/525374006',287.56],
  ['way/525374007',35.4],['way/525374008',130.16],['way/525374009',210.56],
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

// Multipolygon members carry the same OSM ID. Their podiums should not
// occlude the tower or fill in the space between buildings in the glass.
// The west marina is one water polygon in the map. Use the buildings' own
// closed outlines, leaving the gap over the water and the quay unobstructed.
function marinaRoof(id:string, height:number, plan:ShanghaiPolygon['points']):ShanghaiPolygon {
  return { id:'marina/'+id, kind:'building', height, points:[...plan, plan[0]] };
}
const marina = [
  marinaRoof('west',34.74,[[423.969,88.615],[452.687,81.866],[460.602,115.549],[431.884,122.297]]),
  marinaRoof('east',45.24,[[460.377,80.059],[488.414,73.471],[498.459,116.216],[470.422,122.805]]),
  marinaRoof('atrium',34.98,[[452.73,82.051],[460.421,80.244],[466.851,107.609],[459.161,109.416]]),
  marinaRoof('6',61.19,[[586.81,102.24],[611.42,100.71],[612.41,116.62],[608.37,116.87],
    [610.55,151.96],[582.99,153.67],[582.16,140.21],[580.58,140.31]]),
  marinaRoof('7',35.87,[[619.38,89.18],[632.37,88.38],[632.51,90.7],[643.81,90],[645.2,112.37],
    [640.95,112.63],[641.68,124.38],[642.45,124.33],[643.29,137.85],[623.27,139.09],
    [622.6,128.21],[623.1,128.18],[621.66,105.02],[620.36,105.1]]),
  marinaRoof('bridge',42.32,[[610.99,93.66],[619.62,93.13],[620.36,105.1],[621.66,105.02],
    [623.1,128.18],[609.13,129.05],[608.37,116.87],[612.41,116.62]]),
  marinaRoof('lock',9.24,[[540.383,213.682],[565.835,211.306],[568.013,234.625],[542.56,237.001]]),
];

// Keep the low north wing and the round east hall out of the tower reflection.
const financeRoofs: ShanghaiPolygon[] = [
  { id:'centuryFinance/spine',kind:'building',height:130.55,points:[[778.443,1379.646],[840.438,1358.818],[842.865,1366.042],[780.87,1386.869],[778.443,1379.646]] },
  { id:'centuryFinance/front',kind:'building',height:120.43,points:[[780.87,1386.869],[834.713,1368.78],[840.25,1385.263],[824.121,1386.866],[816.392,1388.98],[810.803,1391.184],[802.216,1396.272],[795.206,1401.281],[787.652,1407.056],[780.87,1386.869]] },
  { id:'centuryFinance/north',kind:'building',height:21.18,points:[[780.68,1378.894],[773.055,1359.493],[844.265,1335.949],[848.752,1350.814],[841.048,1353.318],[842.609,1358.089],[780.68,1378.894]] },
  { id:'centuryFinance/east',kind:'building',height:10.69,points:[[834.713,1368.78],[842.865,1366.042],[840.486,1358.961],[849.404,1355.173],[856.124,1356.587],[858.653,1358.87],[862.265,1368.301],[861.475,1374.052],[856.486,1378.387],[839.506,1383.047],[834.713,1368.78]] },
];

function roofHeight(p: ShanghaiPolygon) {
  if (p.id === 'relation/12894549') return p.points.some(([x]) => x < 645) ? 26.03 : 109.56;
  if (p.id === 'relation/12876241') return p.points.length === 9 ? 158.6 : p.points.length === 13 ? 16.58 : 16.7;
  if (p.id === 'relation/5496035') {
    const xs = p.points.map(([x]) => x);
    return Math.max(...xs) - Math.min(...xs) > 70 ? 26.5 : 176.5;
  }
  if (p.id === 'relation/12981307') return p.points.length === 9 ? 203.35 : 12;
  if (p.id === 'relation/12981302') return p.points.length === 9 ? 22.8 : 187.35;
  if (p.id === 'relation/12981303') return p.points.some(([x]) => x > 500) ? 20.56 : 179.56;
  if (p.id === 'relation/12981304') return p.points.some(([x]) => x < 535) ? 32.17 : 167.56;
  return correction.get(p.id) ?? p.height!;
}
// The three modelled entrance faces have a stone lining up to local Y=14.3.
// A CCW edge's outward X component is dz/width. Keep the facade probes
// on the mapped heights and leave the two moving mirror paths unchanged.
const crystalEntranceX = new Map([
  ['way/862246964', -1], ['way/862246966', 1], ['way/862246965', -1],
]);

// Include the southern waterfront and Huabin in the fixed probe bake.
// A driving mirror already bounds its input around the vehicle.
function nearBuildings(x: number, z: number) {
  return (x >= -3050 && x <= 2850 && z >= -1400 && z <= 4840)
    || (x >= -2500 && x <= 1500 && z > 4840 && z <= 7500)
    || (x >= -5780 && x <= -4360 && z >= 11650 && z <= 13000);
}

export function edges(polygons: ShanghaiPolygon[], scope: 'facade' | 'vehicle' = 'facade') {
  const result: Edge[] = [];
  for (const p of polygons) {
    if (p.kind !== 'building') continue;
    const height = roofHeight(p);
    const [px, pz] = p.points[0];
    if (!(height > 0)) continue;
    const outside = scope === 'facade' && !nearBuildings(px, pz);
    const entranceX = scope === 'facade' ? crystalEntranceX.get(p.id) : undefined;
    if ((height < 9 || (outside && !entranceX)) && !correction.has(p.id)) continue;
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
      // The float texture stores positive shade. Its sign flags an opaque lobby.
      const lined = entranceX && entranceX * dz > .8 * width;
      result.push({ x, z, dx, dz, width, height, shade: lined ? -shade : shade, phase: seed % 103 });
    }
  }
  return result;
}

// XZ origin, texel size and texture rectangle. Generate the sampling
// transform from exactly the same registration as the ground render.
const groundRegions = [
  { x: -1874, z: 58, metres: 2, left: 0, top: 0, width: 1536, height: 1536 },
  { x: -2520, z: 2770, metres: 8, left: 1536, top: 0, width: 512, height: 1024 },
  { x: -5560, z: 11820, metres: 2, left: 1536, top: 1024, width: 512, height: 512 },
];
const groundUv = groundRegions.map(({ x, z, metres, left, top, width, height }) =>
  `coords = (hit - vec2(${x}., ${z}.)) / vec2(${width * metres}., ${height * metres}.);
   atlasUv = (vec2(${left}., ${top}.) + clamp(coords, .002, .998) * vec2(${width}., ${height}.)) / vec2(2048., 1536.);`);

// A coarse plan is enough for the diffuse ground reflection. Sample it at
// the intersection of the reflected ray with the street level. The same
// small mipmapped map is shared by all glass, regardless of probe count.
function groundPlan(polygons: ShanghaiPolygon[], roads: ShanghaiRoad[]) {
  const paper = document.createElement('canvas');
  // Glass with different anchors may share a draw call. Keep a single
  // texture and the original central district at 2 metres per texel.
  paper.width = 2048;
  paper.height = 1536;
  const ctx = paper.getContext('2d', { alpha: false })!;
  ctx.fillStyle = '#891400';
  ctx.fillRect(0, 0, paper.width, paper.height);
  function path(points: Point[]) {
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  }
  for (const { left, top, width, height, metres, x, z } of groundRegions) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    ctx.setTransform(1 / metres, 0, 0, 1 / metres, left - x / metres, top - z / metres);
    const endX = x + width * metres + 48, endZ = z + height * metres + 48;
    const inside = ([u,v]: Point) => u > x - 48 && u < endX && v > z - 48 && v < endZ;
    // Red stores ground brightness, green road light and blue water coverage.
    for (const p of polygons) {
      if (!p.points.some(inside)) continue;
      ctx.beginPath(); path(p.points); ctx.closePath();
      for (const hole of p.holes ?? []) { path(hole); ctx.closePath(); }
      ctx.fillStyle = p.kind === 'green' ? '#491000' : p.kind === 'water' ? '#be02ff' : '#741a00';
      ctx.fill('evenodd');
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#49bb00';
    for (const r of roads) {
      if (r.width < 3 || !r.points.some(inside)) continue;
      ctx.beginPath(); path(r.points);
      ctx.lineWidth = r.width;
      ctx.stroke();
    }
    ctx.restore();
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

// Overlap the facade probe projection with spatial batching, vegetation
// and water preparation. The same rays run locally on a worker failure or
// in the authoring renderer, which has no worker bundle.
function bakeRows(input: SkylineInput, signal?: AbortSignal): Promise<Float32Array<ArrayBuffer> | null> {
  if (signal?.aborted) return Promise.resolve(null);
  if (!signal || typeof Worker === 'undefined') return Promise.resolve(projectGlass(input));
  return new Promise(resolve => {
    let worker: Worker | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let finished = false;
    function finish(pixels: Float32Array<ArrayBuffer> | null) {
      if (finished) return;
      finished = true;
      worker?.terminate();
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
      resolve(signal?.aborted ? null : pixels ?? projectGlass(input));
    }
    const cancel = () => finish(null);
    signal.addEventListener('abort', cancel, { once: true });
    try {
      worker = new Worker(new URL('./space-shanghai-glass.worker.ts',import.meta.url), {type: 'module'});
      worker.onmessage = ({ data }: MessageEvent<ReturnType<typeof projectGlass>>) => {
        finish(data instanceof Float32Array && data.length === input.centres.length * bands * bins * 4 ? data : null);
      };
      worker.onmessageerror = cancel;
      worker.onerror = event => { event.preventDefault(); cancel(); };
      timeout = setTimeout(cancel, 3000);
      worker.postMessage(input);
    } catch { cancel(); }
  });
}

// Each anchor occupies independent, contiguous rows. On larger Macs one
// worker used to leave scene preparation waiting after the last mesh had
// been batched. Bound parallelism and keep the same ray order per anchor.
async function bake(input: SkylineInput, signal?: AbortSignal) {
  if (!signal || signal.aborted || typeof Worker === 'undefined' ||
      typeof navigator === 'undefined' || !(navigator.hardwareConcurrency >= 8) ||
      input.centres.length < 64) return bakeRows(input, signal);
  const { centres, walls } = input;
  const split = Math.ceil(centres.length / 2);
  const [first, second] = await Promise.all([
    bakeRows({ walls, centres: centres.slice(0, split) }, signal),
    bakeRows({ walls, centres: centres.slice(split) }, signal),
  ]);
  try {
    if (!first || !second || signal.aborted) return null;
    const pixels = new Float32Array(first.length + second.length);
    pixels.set(first);
    pixels.set(second, first.length);
    return pixels;
  } finally {
    // Both workers transfer private rows. The atlas owns the joined copy.
    if (first) releaseShanghaiBuffer(first.buffer);
    if (second) releaseShanghaiBuffer(second.buffer);
  }
}

export function reflectCity(root: THREE.Object3D, polygons: ShanghaiPolygon[], roads: ShanghaiRoad[], signal?: AbortSignal) {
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
  if (!entries.size) return { textures: [], ready: Promise.resolve() };
  const plan = polygons.filter(p => p.id !== 'relation/12894550').concat(marina,financeRoofs);
  const walls = edges(plan);
  const pending = bake({ walls, centres: Array.from(entries.values(), entry => entry.centre) }, signal);
  const ground = groundPlan(plan, roads);
  const rows = entries.size * bands;
  const map = new THREE.DataTexture(null, bins, rows, THREE.RGBAFormat, THREE.FloatType);
  map.name = 'Shanghai reflected skyline';
  map.wrapS = THREE.RepeatWrapping;
  const ready = pending.then(data => {
    if (!data) return;
    if (signal?.aborted) { releaseShanghaiBuffer(data.buffer); return; }
    // Keep the source intact for every upload until this city is retired.
    signal?.addEventListener('abort', () => releaseShanghaiBuffer(data.buffer), { once: true });
    map.image.data = data;
    map.needsUpdate = true;
  });
  let row = 0;
  for (const { centre, materials } of entries.values()) {
    const anchor = new THREE.Vector4(centre[0], centre[1], (row + .5) / rows, 1 / rows);
    for (const m of materials) probes.set(m, { map, ground, anchor });
    row += bands;
  }
  return { textures: [map, ground], ready };
}

export function cityReflectionUniforms(m: THREE.Material) {
  const probe = probes.get(m);
  return { pdCity: { value: probe?.map ?? null }, pdGround: { value: probe?.ground ?? null }, pdAnchor: { value: probe?.anchor ?? new THREE.Vector4() } };
}

export const skylineShader = /* glsl */ `
  uniform sampler2D pdCity, pdGround;
  #ifdef PD_VERTEX_ANCHOR
    flat varying vec4 pdAnchor;
  #else
    uniform vec4 pdAnchor;
  #endif
  float pdWindowHash(vec2 p) {
    return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);
  }
  vec4 pdBand(vec2 rel,vec2 ray,float rise,float depth,float row,float pixel,out float wallDepth) {
    // Shift a lookup from the building's centre to this particular pane.
    // The sampled depth supplies a more precise vertical intersection.
    vec2 pos=ray*depth+rel-ray*dot(ray,rel);
    float angle=atan(pos.y,pos.x)*.159154943+.000244140625;
    vec4 wall=texture2D(pdCity,vec2(angle,pdAnchor.z+row*pdAnchor.w));
    float t=wall.x-dot(rel,ray);
    // Driving mirrors need the reprojected distance for fog and occlusion.
    // A missing sample must stay empty even when the lens is off the anchor.
    wallDepth=wall.x>0. ? t : 0.;
    float y=pdPoint.y+.65+t*rise;
    float blur=.36+wall.x*(pixel*.65+.002);
    float mask=step(.5,t)*smoothstep(-blur,blur,y)*(1.-smoothstep(wall.y-blur,wall.y+blur,y));
    // Every consumer composites the window colours with mask. Keep the
    // sampled wall depth and every partially covered edge for mirrors.
    if (mask == 0.) return vec4(0.);
    bool lined=wall.z<0.;
    float windows=lined ? smoothstep(14.3,14.9,y) : 1.;
    wall.z=abs(wall.z);
    float h=y/3.95;
    float s=wall.w/2.3;
    float resolve=1.-smoothstep(.45,4.5,pixel*wall.x);
    float floorIndex=floor(max(0.,h));
    float rowHash=pdWindowHash(vec2(floorIndex+wall.w*.11,wall.x*.013));
    float bayHash=pdWindowHash(vec2(floor(s)+wall.w*.037,floorIndex*1.37+wall.x*.007));
    float strip=1.-smoothstep(.29+.05*rowHash,.47+.04*rowHash,abs(fract(h)-.5));
    float pane=strip*(1.-smoothstep(.34+.05*bayHash,.49+.03*bayHash,abs(fract(s)-.5)));
    float warm=pdNoise(floor(vec2(s*.5+wall.z*3.,h+rowHash*.37)));
    float tone=mix(.88,1.08,pdWindowHash(vec2(wall.z*17.+wall.w*.013,floorIndex*.71)));
    float day=wall.z*tone*(.72-.22*resolve*(pane-.39)+.095*(warm-.5)*resolve);
    float lamp=.63*step(.73,warm)*pane*mix(.72,1.08,rowHash);
    if(lined && y>14.3) {
      // The marked face belongs to the building in the reflection.
      // T3 is 75.8 m high. T1 and T2 both have the lower retail podium.
      float podium=abs(wall.y-75.8)<.01 ? 23.93 : 16.8;
      if(y<podium) {
        // Broad shop lighting meets the offices across the .62 m fascia.
        float shop=.068+.031*cos(.47*wall.w)+.021*cos(.87*wall.w+.21*y);
        lamp=mix(shop,lamp,smoothstep(podium-.62,podium,y));
      }
    }
    float night=mix(.06,.015+windows*lamp,resolve);
    float depthFade=1.-.61*smoothstep(140.,2070.,wall.x);
    return vec4(day,night,depthFade,mask);
  }
  vec4 pdBand(vec2 rel,vec2 ray,float rise,float depth,float row,float pixel) {
    float unusedDepth;
    return pdBand(rel,ray,rise,depth,row,pixel,unusedDepth);
  }
  vec3 pdBuildings(vec3 reflected) {
    vec2 rel=pdPoint.xz-pdAnchor.xy;
    float ground=max(length(reflected.xz),.01);
    vec2 ray=reflected.xz/ground;
    float rise=reflected.y/ground;
    float pixel=max(.0001,length(fwidth(reflected)));
    float range=(pdPoint.y+.65)/max(-rise,.001);
    vec2 hit=pdPoint.xz+ray*range;
    vec2 coords, atlasUv;
    if (pdAnchor.y>11500. && pdAnchor.x < -4200.) {
      ${groundUv[2]}
    } else if (pdAnchor.y>3000.) {
      ${groundUv[1]}
    } else {
      ${groundUv[0]}
    }
    vec3 site=texture2D(pdGround,atlasUv).rgb;
    vec2 edge=min(coords,1.-coords);
    float visible=smoothstep(.0,.05,min(edge.x,edge.y));
    float streetFade=(1.-smoothstep(1800.,3200.,range))*(1.-smoothstep(-.065,.0,rise));
    vec3 groundColour=vec3(.34+visible*(.52*site.r-.026*site.b),visible*site.g*.38,.84*streetFade);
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
