import { applySq1Move, isSlashValid, parseSq1Scramble, solvedSq1 } from '@cuberoot/puzzle-render-core/engine/sq1/sq1State';
import companyPlan from './space-company-plan.json' with { type: 'json' };

export { SPACE_KEY, SPACE_QUALITY_KEY, SPACE_SESSION_KEY } from './space-storage';
export const MAX_OBJECTS = 64;
export const MAX_OBJECT_MOVES = 2000;
// Includes the indented export of 64 puzzles with their complete turn histories.
export const MAX_LAYOUT_BYTES = 4_000_000;
export const SPACE_LIMIT = 32;
export const SCALE_MIN = 0.04;
export const SCALE_MAX = 2.5;
export const ROOMS = {
  minimal: { zh: '魔方庭院', en: 'Cube Courtyard' },
  cyberpunk: { zh: '赛博朋克', en: 'Cyberpunk' },
  modern: { zh: '现代住宅', en: 'Modern residence' },
  vintage: { zh: '复古宅邸', en: 'Vintage residence' },
  italian: { zh: '意大利别墅', en: 'Italian villa' },
  penthouse: { zh: '纽约顶层公寓', en: 'New York penthouse' },
  japanese: { zh: '日式庭院', en: 'Japanese courtyard' },
  company: { zh: '我的公司', en: 'My company' },
} as const;
export type RoomStyle = keyof typeof ROOMS;
export const ENVIRONMENTS = { original: { zh: '原有环境', en: 'Original setting' }, island: { zh: '孤岛大海', en: 'Ocean island' }, shanghai: { zh: '上海黄浦江', en: 'Shanghai Huangpu' } } as const;
export type Environment = keyof typeof ENVIRONMENTS;
// Linear RGB at the lower and upper chords of Waibaidu Bridge.
export const BRIDGE_LIGHTS = {
  amber: { zh: '琥珀暖白', en: 'Amber and warm white', lower: [1,.393,.096], upper: [1,.697,.362] },
  blue: { zh: '湛蓝', en: 'Deep blue', lower: [.021,.076,1], upper: [.009,.39,1] },
  red: { zh: '节日红', en: 'Festive red', lower: [1,.007,.012], upper: [1,.057,.018] },
} as const;
export type BridgeLight = keyof typeof BRIDGE_LIGHTS;
export const DEFAULT_BRIDGE_LIGHT: BridgeLight = 'amber';
export const RIVER_COLORS = {
  huangpu: { zh: '黄浦江原色', en: 'Huangpu natural', color: 0x4d5746 },
  yellow: { zh: '黄褐色', en: 'Yellow brown', color: 0x997438 },
  sanya: { zh: '三亚浅蓝', en: 'Sanya light blue', color: 0x29b6cf },
  tahiti: { zh: '大溪地碧蓝', en: 'Tahiti turquoise', color: 0x08c9b8 },
  lightBlue: { zh: '浅蓝', en: 'Light blue', color: 0x63a9de },
  blue: { zh: '蔚蓝', en: 'Azure blue', color: 0x157fca },
  deepBlue: { zh: '深蓝', en: 'Deep blue', color: 0x103969 },
} as const;
export type RiverColor = keyof typeof RIVER_COLORS;
export const WEATHER = {
  sunny: { zh: '晴天', en: 'Sunny' },
  cloudy: { zh: '多云', en: 'Cloudy' },
  overcast: { zh: '阴天', en: 'Overcast' },
  windy: { zh: '大风', en: 'Windy' },
  drizzle: { zh: '毛毛雨', en: 'Drizzle' },
  rain: { zh: '下雨', en: 'Rain' },
  downpour: { zh: '暴雨', en: 'Downpour' },
  lightning: { zh: '闪电', en: 'Lightning' },
  thunderstorm: { zh: '雷暴', en: 'Thunderstorm' },
  fog: { zh: '浓雾', en: 'Fog' },
  snow: { zh: '下雪', en: 'Snow' },
  blizzard: { zh: '暴风雪', en: 'Blizzard' },
  sleet: { zh: '雨夹雪', en: 'Sleet' },
  hail: { zh: '冰雹', en: 'Hail' },
  sandstorm: { zh: '沙尘暴', en: 'Sandstorm' },
  typhoon: { zh: '台风', en: 'Typhoon' },
  tornado: { zh: '龙卷风', en: 'Tornado' },
  mudslide: { zh: '泥石流', en: 'Mudslide' },
  rainbow: { zh: '彩虹', en: 'Rainbow' },
} as const;
export type Weather = keyof typeof WEATHER;
export const DESTINATIONS = {
  exterior: { zh: '建筑外观', en: 'Exterior' },
  interior: { zh: '客厅', en: 'Living room' },
  study: { zh: '书房', en: 'Study' },
  bedroom: { zh: '卧室', en: 'Bedroom' },
  bathroom: { zh: '卫生间', en: 'Bathroom' },
  courtyard: { zh: '庭院', en: 'Courtyard' },
  garage: { zh: '车库', en: 'Garage' },
  cinema: { zh: '影音室', en: 'Cinema' },
  gym: { zh: '健身房', en: 'Gym' },
} as const;
export type Destination = keyof typeof DESTINATIONS;
export type Level = 0 | 1;
export const UPPER_FLOOR = 5;

// Architectural envelope only: saved puzzle positions and walkable levels stay unchanged.
export const RUBIK_ATRIUM = {
  width: 20.4, depth: 18.4, height: 6.05, twist: Math.PI / 12,
  suiteScale: .8, suiteWidth: 9.6, suiteDepth: 11.2, suiteX: -23, suiteZ: 1.6,
} as const;
// These same roof rectangles generate the meshes and the CPU/GPU weather masks.
// The reduced suite leaves a usable terrace on its original y=5 floor plate.
export const RUBIK_RESIDENCE_ROOFS = [
  { name: 'Living west', x: -5.1, z: -.4, width: 10.2, depth: 19.6, height: 5.55, angle: 0 },
  { name: 'Living east', x: 5.1, z: .4, width: 10.2, depth: 19.6, height: RUBIK_ATRIUM.height, angle: 0 },
  { name: 'Study', x: -23, z: 2, width: 12.3, depth: 16.3, height: 4.85, angle: 0 },
  { name: 'Bedroom', x: RUBIK_ATRIUM.suiteX, z: RUBIK_ATRIUM.suiteZ, width: RUBIK_ATRIUM.suiteWidth, depth: RUBIK_ATRIUM.suiteDepth, height: 9.55, angle: RUBIK_ATRIUM.twist },
  // The bath roof also closes the short wedge behind the turning suite.
  { name: 'Bathroom', x: -23, z: -9.3, width: 12.3, depth: 13.8, height: 9.55, angle: 0 },
  { name: 'Gallery', x: -9.5, z: -12.5, width: 39.3, depth: 7.3, height: 4.9, angle: 0 },
  { name: 'Bridge', x: -9.5, z: -12.5, width: 15.3, depth: 7.3, height: 9.55, angle: 0 },
  { name: 'Passage', x: 11, z: 4, width: 2.3, depth: 40.3, height: 4.35, angle: 0 },
  { name: 'Garage', x: 21, z: -10, width: 18.55, depth: 12.45, height: 4.35, angle: 0 },
  { name: 'Cinema', x: 21, z: 3, width: 18.55, depth: 14.45, height: 5.0, angle: 0 },
  { name: 'Gym', x: 21, z: 17, width: 18.55, depth: 14.45, height: 4.6, angle: 0 },
] as const;
export function rubikAtriumRoofHeight(x: number, z: number) {
  return RUBIK_RESIDENCE_ROOFS.reduce((height, roof) => {
    const dx = x - roof.x, dz = z - roof.z;
    const rx = Math.cos(roof.angle) * dx - Math.sin(roof.angle) * dz;
    const rz = Math.sin(roof.angle) * dx + Math.cos(roof.angle) * dz;
    return Math.abs(rx) <= roof.width / 2 && Math.abs(rz) <= roof.depth / 2 ? Math.max(height, roof.height) : height;
  }, -120);
}
// One physical plan drives floor geometry, placement and camera limits in the villas.
export const VILLA_ROOMS = {
  interior: { x: 0, z: 0, width: 20, depth: 18, level: 0, ceiling: 7.8 },
  study: { x: -23, z: 2, width: 12, depth: 16, level: 0, ceiling: 4.75 },
  bedroom: { x: -23, z: 3, width: 12, depth: 14, level: 1, ceiling: 9.4 },
  bathroom: { x: -23, z: -10, width: 12, depth: 12, level: 1, ceiling: 9.4 },
  gallery: { x: -9.5, z: -12.5, width: 39, depth: 7, level: 0, ceiling: 4.75 },
  bridge: { x: -9.5, z: -12.5, width: 15, depth: 7, level: 1, ceiling: 9.4 },
  passage: { x: 11, z: 4, width: 2, depth: 40, level: 0, ceiling: 4.2 },
  garage: { x: 21, z: -10, width: 18, depth: 12, level: 0, ceiling: 4.2 },
  cinema: { x: 21, z: 3, width: 18, depth: 14, level: 0, ceiling: 4.2 },
  gym: { x: 21, z: 17, width: 18, depth: 14, level: 0, ceiling: 4.2 },
} as const;

// The Blender shell, walking bounds and precipitation use the same X5 plan.
// Split concave outlines into horizontal trapezoids for CPU and shader queries.
type PlanPoint = readonly [number, number];
type PlanEdge = readonly [PlanPoint, PlanPoint];
const worldPoint = ([x, z]: number[]): PlanPoint => [
  Math.round((x - 23) * 1e6) / 1e6, Math.round((z - 1.3) * 1e6) / 1e6,
];
function companyZone(name: string, { loop, ceiling }: { loop: number[][]; ceiling: number }) {
  const points = loop.map(worldPoint);
  const edges = points.map((a, i): PlanEdge => [a, points[(i + 1) % points.length]]);
  const xs = points.map(p => p[0]);
  const zs = [...new Set(points.map(p => p[1]))].sort((a, b) => a - b);
  const strips: { lo: number; hi: number; left: number; right: number; endLeft: number; endRight: number }[] = [];
  for (let i = 1; i < zs.length; i++) {
    const lo = zs[i - 1], hi = zs[i], mid = (lo + hi) / 2;
    const sides = edges.filter(([a, b]) => (a[1] > mid) !== (b[1] > mid)).map(([a, b]) => {
      const slope = (b[0] - a[0]) / (b[1] - a[1]);
      return [a[0] + (lo - a[1]) * slope, a[0] + (hi - a[1]) * slope];
    }).sort(([a, b], [c, d]) => a + b - c - d);
    for (let j = 0; j < sides.length; j += 2) {
      const [left, endLeft] = sides[j], [right, endRight] = sides[j + 1];
      strips.push({ lo, hi, left, right, endLeft, endRight });
    }
  }
  const finish = name === 'lounge' ? 'parquet' : name === 'foyer' ? 'stone' : 'carpet';
  return { finish, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: zs[0], maxZ: zs[zs.length - 1], ceiling, edges, strips };
}
type CompanyZone = ReturnType<typeof companyZone>;
export const COMPANY_ROOMS = Object.fromEntries(Object.entries(companyPlan).map(([name, room]) =>
  [name, companyZone(name, room)])) as Record<keyof typeof companyPlan, CompanyZone>;
function contains(r: CompanyZone, x: number, z: number) {
  // Subtracting the world origin can put a point on the far side of a
  // shared edge by a few ulps. Apply the same tolerance to both axes.
  const eps = 1e-7;
  if (x < r.minX - eps || x > r.maxX + eps || z < r.minZ - eps || z > r.maxZ + eps) return false;
  return r.strips.some(s => {
    if (z < s.lo - eps || z > s.hi + eps) return false;
    const t = Math.max(0, Math.min(1, (z - s.lo) / (s.hi - s.lo)));
    return x >= s.left + t * (s.endLeft - s.left) - eps && x <= s.right + t * (s.endRight - s.right) + eps;
  });
}
// At a shared edge the taller ceiling shelters both sides.
const companyRooms = Object.values(COMPANY_ROOMS).sort((a, b) => b.ceiling - a.ceiling);
export function companyRoomAt(x: number, z: number) {
  return companyRooms.find(r => contains(r, x, z));
}

const WALK_RADIUS = .22;
const [doorLeft, doorRight] = companyPlan.office.door.map(worldPoint);
// Shared edges are open. The 406 glass shares only part of the corridor
// edge, so cut the door into both outlines even before the GLB loads.
const walls = new Map<string, PlanEdge>();
for (const room of companyRooms) {
  for (const [a, b] of room.edges) {
    if (a[1] === doorLeft[1] && b[1] === doorLeft[1] &&
        Math.min(a[0], b[0]) <= doorLeft[0] && Math.max(a[0], b[0]) >= doorRight[0]) continue;
    const key = [a.join(','), b.join(',')].sort().join('/');
    if (walls.has(key)) walls.delete(key);
    else walls.set(key, [a, b]);
  }
}
const { minX, maxX } = COMPANY_ROOMS.corridor;
walls.set('left', [[minX, doorLeft[1]], doorLeft]);
walls.set('right', [doorRight, [maxX, doorRight[1]]]);
const companyWalls = [...walls.values()].map(([[x, z], [x1, z1]]) => {
  const dx = x1 - x, dz = z1 - z;
  return { x, z, dx, dz, lengthSq: dx * dx + dz * dz };
});
function companyFloor(x: number, z: number) {
  if (!companyRoomAt(x, z)) return null;
  for (const edge of companyWalls) {
    const u = x - edge.x, v = z - edge.z;
    const t = Math.max(0, Math.min(1, (u * edge.dx + v * edge.dz) / edge.lengthSq));
    if ((u - edge.dx * t) ** 2 + (v - edge.dz * t) ** 2 < WALK_RADIUS ** 2) return null;
  }
  return 0;
}
export const PUZZLES = {
  '222': { zh: '二阶魔方', en: '2×2 Cube', icon: 'event-222' },
  '333': { zh: '三阶魔方', en: '3×3 Cube', icon: 'event-333' },
  '444': { zh: '四阶魔方', en: '4×4 Cube', icon: 'event-444' },
  '555': { zh: '五阶魔方', en: '5×5 Cube', icon: 'event-555' },
  mirror: { zh: '镜面魔方', en: 'Mirror Cube', icon: 'event-333' },
  sq1: { zh: 'Square-1', en: 'Square-1', icon: 'event-sq1' },
  pyram: { zh: '金字塔', en: 'Pyraminx', icon: 'event-pyram' },
  minx: { zh: '五魔方', en: 'Megaminx', icon: 'event-minx' },
  skewb: { zh: '斜转', en: 'Skewb', icon: 'event-skewb' },
} as const;
export type PuzzleKind = keyof typeof PUZZLES;
export type Vec3 = [number, number, number];
export type SpaceObject = {
  id: string;
  kind: PuzzleKind;
  position: [number, number];
  rotation: Vec3;
  scale: number;
  level?: Level;
  moves?: string[];
};
export type Layout = { version: 1; room?: RoomStyle; environment?: Environment; weather?: Weather; weatherMotion?: boolean; timeOfDay?: string; riverColor?: RiverColor; bridgeLight?: BridgeLight; objects: SpaceObject[] };
export type History = { past: Layout[]; current: Layout; future: Layout[] };

export function validSceneTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);
}

export type SceneTimePhase = 'night' | 'dawn' | 'day' | 'dusk';

export function sceneMinutes(timeOfDay: string) {
  if (!validSceneTime(timeOfDay)) throw new Error('timeOfDay');
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  return hours * 60 + minutes;
}

// These bands are stable across room styles and environments so lighting,
// weather effects and sound can agree on the same human-facing time.
export function sceneTimePhase(timeOfDay: string): SceneTimePhase {
  const minutes = sceneMinutes(timeOfDay);
  if (minutes < 5 * 60 + 30 || minutes >= 18 * 60 + 30) return 'night';
  if (minutes < 7 * 60) return 'dawn';
  if (minutes < 17 * 60) return 'day';
  return 'dusk';
}

export function advanceSceneTime(timeOfDay: string, deltaMinutes: number) {
  const minutes = sceneMinutes(timeOfDay);
  if (!Number.isFinite(deltaMinutes)) throw new Error('deltaMinutes');
  const wrapped = ((minutes + Math.trunc(deltaMinutes)) % 1440 + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

export function layoutTime(layout: Layout) {
  return layout.timeOfDay ?? (layout.room === 'cyberpunk' ? '21:00' : '09:00');
}

// Layouts contain data only. Models, GPU resources and selection never enter history.
export const INITIAL_LAYOUT: Layout = {
  version: 1,
  objects: [
    { id: 'initial-333', kind: '333', position: [0, 0], rotation: [0, 0.2, 0], scale: 1.15 },
    { id: 'initial-222', kind: '222', position: [-3.4, 1.8], rotation: [0, -0.2, 0], scale: 0.85 },
    { id: 'initial-mirror', kind: 'mirror', position: [-3.5, -2], rotation: [0, 0.3, 0], scale: 0.85 },
    { id: 'initial-minx', kind: 'minx', position: [3.6, -1.4], rotation: [0, 0.2, 0], scale: 1 },
    { id: 'initial-444', kind: '444', position: [3.6, 2.1], rotation: [0, -0.2, 0], scale: 0.85 },
    { id: 'initial-pyram', kind: 'pyram', position: [0, -3.7], rotation: [0, 0, 0], scale: 1 },
  ],
};

export const PEDESTALS = [
  { x: 0, z: 0, width: 3.1, depth: 3.1, height: 0.55, level: 0 },
  { x: -3.5, z: -2, width: 2.5, depth: 2.5, height: 1.1, level: 0 },
  { x: 3.6, z: -1.4, width: 2.6, depth: 2.6, height: 0.3, level: 0 },
] as const;

export function floorHeight(x: number, z: number, level: Level, style?: RoomStyle) {
  if (style === 'company') return level === 0 && companyRoomAt(x, z) ? 0 : -.32;
  return Object.values(VILLA_ROOMS).some(r => r.level === level && Math.abs(x - r.x) <= r.width / 2 && Math.abs(z - r.z) <= r.depth / 2)
    ? level * UPPER_FLOOR : -0.32;
}

export type WalkObstacle = { yaw?: number; minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };

export function walkFloor(x: number, z: number, previous: number, style: RoomStyle): number | null {
  if (![x, z, previous].every(Number.isFinite)) return null;
  if (style === 'company') return Math.abs(previous) <= .32 ? companyFloor(x, z) : null;
  // The physical stair treads rise 20 cm. A step cannot jump to the floor above.
  if (z > -13.6 && z < -11.1 && x > -2.25 && x < 9.5) {
    const stair = Math.min(5, Math.max(0, 0.27 + Math.floor((9.25 - x) / 0.44) * 0.2));
    if (Math.abs(stair - previous) <= 0.32) return stair;
  }
  const levels = Object.values(VILLA_ROOMS).filter(r => Math.abs(x - r.x) < r.width / 2 && Math.abs(z - r.z) < r.depth / 2).map(r => r.level * 5);
  const terrace = x > -30.2 && x < 12.2 && z > -17.7 && z < 12.7;
  const forecourt = style !== 'penthouse' && style !== 'cyberpunk' && x > -29 && x < 11 && z >= 12.7 && z < 25;
  const pool = x > -16.7 && x < -10.3 && z > -9.2 && z < 9.2 && Math.abs(z - 5) > 0.4;
  if ((terrace && !pool) || forecourt) levels.push(0);
  return levels.filter(y => Math.abs(y - previous) <= 0.32).sort((a, b) => b - a)[0] ?? null;
}

// Use the same 22 cm body radius for walking and jumping in a residence.
export function walkObstacleAt(o: WalkObstacle, x: number, z: number, bottom: number, top: number, radius = WALK_RADIUS) {
  if (o.maxY <= bottom || o.minY >= top) return false;
  // yaw rotates around the box centre in Three.js. Undo it before the
  // circle / rectangle test so oblique gallery walls leave the doorway open.
  if (o.yaw) {
    const cx = (o.minX + o.maxX) / 2, cz = (o.minZ + o.maxZ) / 2;
    const dx = x - cx, dz = z - cz, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
    x = cx + c * dx - s * dz;
    z = cz + s * dx + c * dz;
  }
  const dx = Math.max(o.minX - x, 0, x - o.maxX);
  const dz = Math.max(o.minZ - z, 0, z - o.maxZ);
  return dx * dx + dz * dz < radius * radius;
}

// Old room cameras and snapshots can be outside X5 or inside new furniture.
// Only re-anchor the player. Saved puzzle poses remain shared with other styles.
export function companyWalkStart(x: number, z: number, obstacles: readonly WalkObstacle[]): Vec3 | null {
  const clear = (px: number, pz: number, radius = WALK_RADIUS) => walkFloor(px, pz, 0, 'company') === 0 &&
    !obstacles.some(o => walkObstacleAt(o, px, pz, .3, 1.8, radius));
  if (clear(x, z)) return [x, 0, z];
  // A seated camera can be centred over a chair. First try the adjacent
  // aisle, allowing space for a small step between adjacent chair backs.
  const room = companyRoomAt(x, z);
  if (room) {
    for (let d = .25; d <= 1; d += .25) {
      for (const [px, pz] of [[x, z + d], [x + d, z], [x - d, z], [x, z - d]]) {
        if (contains(room, px, pz) && clear(px, pz, WALK_RADIUS + .08)) return [px, 0, pz];
      }
    }
  }
  const doorX = (doorLeft[0] + doorRight[0]) / 2;
  const corridorZ = (COMPANY_ROOMS.corridor.minZ + COMPANY_ROOMS.corridor.maxZ) / 2;
  for (const [px, pz] of [[doorX, doorLeft[1] - .45], [doorX, corridorZ], [COMPANY_ROOMS.office.minX + 1, corridorZ]]) {
    if (clear(px, pz)) return [px, 0, pz];
  }
  return null;
}

// Only live first-person motion may leave a ledge. Path probes and spawn
// searches keep their strict requirement for continuous ground.
export type StepOff = (last:Vec3, edge:Vec3) => boolean;
export function walkStep(position: Vec3, dx: number, dz: number, style: RoomStyle, obstacles: readonly WalkObstacle[], drop?:StepOff): Vec3 {
  if (![...position, dx, dz].every(Number.isFinite)) return position;
  const next: Vec3 = [...position];
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.1);
  if (steps > 100) return position;
  const move = (x: number, z: number) => {
    const floor = walkFloor(x, z, next[1], style);
    if (floor === null) return;
    if (obstacles.some(o => walkObstacleAt(o,x,z,floor+.3,floor+1.8))) return;
    next[0] = x; next[1] = floor; next[2] = z;
  };
  for (let i = 0; i < steps; i++) {
    const x=next[0]+dx/steps,z=next[2]+dz/steps;
    if (drop && style !== 'company' && next[1]>.32 && walkFloor(x,z,next[1],style)===null && drop(next,[x,next[1],z])) return [x,next[1],z];
    move(x,next[2]); move(next[0],z);
  }
  return next;
}

export function isPuzzleKind(value: unknown): value is PuzzleKind {
  return typeof value === 'string' && Object.hasOwn(PUZZLES, value);
}

export function validSpaceMove(kind: PuzzleKind, move: string) {
  if (move.length > 12) return false;
  if (kind === 'sq1') return /^(\/|\(-?[0-6],-?[0-6]\))$/.test(move);
  if (kind === 'pyram') return /^(?:[ULRBulrb]|[DLRF]w)'?$/.test(move);
  if (kind === 'minx') return /^(?:BL|BR|BF|[UFLRCAIED])'?$/.test(move);
  if (kind === 'skewb') return /^(?:UL|UR|[RULBFD])'?$/.test(move);
  return /^(?:[2-5]?[RLUDFB]w?)'?$/.test(move) && (!/^[2-5]/.test(move) || Number(move[0]) <= (kind === 'mirror' ? 3 : Number(kind[0])));
}

export function parseLayout(text: string): Layout {
  if (text.length > MAX_LAYOUT_BYTES) throw new Error('size');
  const data: unknown = JSON.parse(text);
  if (!data || typeof data !== 'object' || !('version' in data) || data.version !== 1 ||
    !('objects' in data) || !Array.isArray(data.objects) || data.objects.length > MAX_OBJECTS) throw new Error('layout');
  if ('room' in data && (typeof data.room !== 'string' || !Object.hasOwn(ROOMS, data.room))) throw new Error('room');
  if ('environment' in data && (typeof data.environment !== 'string' || !Object.hasOwn(ENVIRONMENTS, data.environment))) throw new Error('environment');
  if ('weather' in data && (typeof data.weather !== 'string' || !Object.hasOwn(WEATHER, data.weather))) throw new Error('weather');
  if ('bridgeLight' in data && (typeof data.bridgeLight !== 'string' || !Object.hasOwn(BRIDGE_LIGHTS, data.bridgeLight))) throw new Error('bridgeLight');
  if ('riverColor' in data && (typeof data.riverColor !== 'string' || !Object.hasOwn(RIVER_COLORS, data.riverColor))) throw new Error('riverColor');
  if ('weatherMotion' in data && typeof data.weatherMotion !== 'boolean') throw new Error('weatherMotion');
  if ('timeOfDay' in data && !validSceneTime(data.timeOfDay)) throw new Error('timeOfDay');
  const ids = new Set<string>();
  const vector = (v: unknown, n: number, max: number): v is number[] =>
    Array.isArray(v) && v.length === n && v.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= max);
  const objects = data.objects.map((o: unknown): SpaceObject => {
    if (!o || typeof o !== 'object') throw new Error('object');
    const v = o as Record<string, unknown>;
    if (typeof v.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(v.id) || ids.has(v.id) ||
      !isPuzzleKind(v.kind) || !vector(v.position, 2, SPACE_LIMIT) || !vector(v.rotation, 3, Math.PI * 2) ||
      typeof v.scale !== 'number' || !Number.isFinite(v.scale) || v.scale < SCALE_MIN || v.scale > SCALE_MAX) throw new Error('object');
    if ('level' in v && v.level !== 0 && v.level !== 1) throw new Error('level');
    if ('moves' in v && (!Array.isArray(v.moves) || v.moves.length > MAX_OBJECT_MOVES || v.moves.some(m => typeof m !== 'string' || !validSpaceMove(v.kind as PuzzleKind, m)))) throw new Error('moves');
    if (v.kind === 'sq1' && Array.isArray(v.moves)) {
      let state = solvedSq1();
      for (const move of parseSq1Scramble(v.moves.join(' '))) {
        if (move.kind === 'slice' && !isSlashValid(state)) throw new Error('moves');
        state = applySq1Move(state, move);
      }
    }
    ids.add(v.id);
    return { id: v.id, kind: v.kind, position: [...v.position] as [number, number], rotation: [...v.rotation] as Vec3, scale: v.scale, ...('level' in v ? { level: v.level as Level } : {}), ...('moves' in v ? { moves: [...v.moves as string[]] } : {}) };
  });
  return { version: 1, ...('environment' in data ? { environment: data.environment as Environment } : {}), ...('room' in data ? { room: data.room as RoomStyle } : {}), ...('weather' in data ? { weather: data.weather as Weather } : {}), ...('weatherMotion' in data ? { weatherMotion: data.weatherMotion as boolean } : {}), ...('timeOfDay' in data ? { timeOfDay: data.timeOfDay as string } : {}), ...('bridgeLight' in data ? { bridgeLight: data.bridgeLight as BridgeLight } : {}), ...('riverColor' in data ? { riverColor: data.riverColor as RiverColor } : {}), objects };
}

export function commitLayout(history: History, next: Layout): History {
  if (JSON.stringify(history.current) === JSON.stringify(next)) return history;
  return { past: [...history.past.slice(-99), history.current], current: next, future: [] };
}

export function travelHistory(history: History, direction: 'undo' | 'redo'): History {
  if (direction === 'undo') {
    const previous = history.past.at(-1);
    return previous ? { past: history.past.slice(0, -1), current: previous, future: [history.current, ...history.future] } : history;
  }
  const next = history.future[0];
  return next ? { past: [...history.past, history.current], current: next, future: history.future.slice(1) } : history;
}

export function movePosition(position: [number, number], snap: boolean): [number, number] {
  return position.map(v => Math.max(-SPACE_LIMIT, Math.min(SPACE_LIMIT, snap ? Math.round(v * 2) / 2 : v))) as [number, number];
}
