import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, registerGrade, type GradeCorner } from './space-shanghai-huabin-street-grade';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Baise Road, west of Huabin. The map has the two school grounds but no
// individual buildings. These are simplified exterior volumes based on
// OSM ways 543913616 and 544164096 and 3D-GloBFP grid 2435 (CC BY 4.0).
// Source views and approximations: design/space/references/huabin-homes.md.
type Form = 'class' | 'hall' | 'gym' | 'tower' | 'wing' | 'north' | 'terrace' | 'curve' | 'tile' | 'stair';
export type CampusBuilding = {
  form: Form; x: number; z: number; w: number; d: number;
  floors: number; height: number; turn: number;
  court?: [number,number];
};
export type CampusEntry = {
  form: 'lodge' | 'barrier' | 'sign'; x: number; z: number; w: number; d: number; height: number;
};
export type HuabinCampus = {
  key: string; name: string; anchor: Point; angle: number; grounds: Plan; buildings: CampusBuilding[];
  track: { center: Point; radius: number; run: number; lanes: number; football: boolean };
  walls: Plan[];
  entry?: CampusEntry[];
};
const degrees = Math.PI / 180;
function mass(form: Form, x: number, z: number, w: number, d: number, floors: number,
  height: number, turn = 0): CampusBuilding {
  return { form, x, z, w, d, floors, height, turn: turn * degrees };
}

const north = mass('class', -8.8, -15.8, 27.2, 12.4, 5, 18.35);
const south = mass('class', -8.8, 9.7, 27.2, 10.6, 4, 15.23);
const linkWidth = 9;
const link = mass('hall', north.x-(north.w+linkWidth)/2, -7.9, linkWidth, 38.1, 5, 19.18);
// Measured left to right on the east face of the connecting wing.
link.court = [link.z-south.z+south.d/2,link.z-north.z-north.d/2];

// Local coordinates follow the long side of each playing field. Keep
// the grounds inside the kerbs on Pingfu Road and Baise Branch Road.
export const huabinCampuses: HuabinCampus[] = [
  {
    key: 'huabinYuannanSchool', name: 'Yuannan Middle School', anchor: [-5577, 12160], angle: -28 * degrees,
    grounds: [[11,-83],[-6,-33],[-51,-49],[-63,-19],[-68,14],[-68,41],[-64,53],[61,55],
      [60,-27],[49,-52],[27,-77]],
    walls: [
      [[11,-83],[-6,-33]],
      [[27,-77],[49,-52],[60,-27],[61,55]],
    ],
    track: { center: [32, 1], radius: 17.5, run: 45, lanes: 4, football: true },
    buildings: [
      // The two teaching wings and their west link enclose a narrow court.
      north, south, link,
      mass('class', -40.3, -18.94, 17.8, 15.92, 4, 15.86),
      mass('hall', -17.63, -24.47, 9.54, 4.94, 5, 19.04),
      mass('hall', -40.9, 29.23, 36.28, 8.16, 3, 11.23),
      mass('gym', -40.9, 42.53, 36.28, 18.44, 2, 12.34),
    ],
  },
  {
    key: 'huabinForeignSchool', name: 'Shanghai I&C Foreign Languages School',
    anchor: [-5434, 12135], angle: -23 * degrees,
    grounds: [[53,-77],[60,-35],[57,82],[-54,83],[-63,-95],[-23,-89]],
    walls: [
      [[-52,82.45],[-45,82.33]],
      [[-34,82.15],[46,80.82],[49.13,80.32],[51.96,78.92],[54.16,76.68],[55.53,73.91],
        [56,70.82],[57.071,-20.04]],
    ],
    // The entrance faces Baise Branch Road. Width follows the fence
    // along Z, depth is measured from the street towards the field.
    entry: [
      { form:'lodge', x:54.725, z:-22.65, w:5.22, d:5.43, height:3.28 },
      { form:'barrier', x:56.68, z:-26.25, w:1.98, d:.685, height:1.68 },
      { form:'sign', x:57.425, z:-38.31, w:7.02, d:2.41, height:3.24 },
    ],
    track: { center: [25, 14.7], radius: 19.3, run: 46.4, lanes: 5, football: false },
    buildings: [
      // The taller western block is rotated a little further north than
      // the courts. A lower L-shaped wing screens it from Shangzhong Road.
      mass('tower', -32.6, 16.7, 40.1, 50.2, 10, 42.8, -5.6),
      mass('terrace', -25.9, 60.4, 43.3, 16.9, 4, 16.54, -5.5),
      mass('wing', -41.86, 74.23, 8.56, 7.65, 4, 16.51, -5.5),
      mass('curve', 11.4, 74.06, 83.12, 11.3, 2, 8.79, -2.6),
      mass('wing', -32.4, -34.96, 44.6, 16.3, 6, 23.5, -4.5),
      mass('wing', -52.9, -49.93, 8.24, 10.56, 6, 23.1, -5.2),
      // The low red stair return steps out from the west corner of
      // the broad north block, under the white roof lattice.
      mass('stair', -.56, -45.15, 6.06, 17.98, 6, 23.68),
      mass('north', 23.59, -45.72, 42.24, 16.88, 9, 34.9),
      mass('wing', 49.18, -50.3, 8.98, 26.7, 6, 23.75),
      mass('north', 25.82, -68.1, 35.53, 16.6, 9, 31.5),
      mass('tile', -24.75, -79.91, 55.8, 12.82, 5, 17.1, 10.8),
    ],
  },
];

function place([u, v]: Point, x: number, z: number, angle: number): Point {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x + c * u - s * v, z + s * u + c * v];
}
export function campusPoint({ anchor, angle }: HuabinCampus, p: Point): Point {
  return place(p, anchor[0], anchor[1], angle);
}

// Top surfaces in the local model. Paint sits slightly above these
// levels to stop flicker, but a foot crossing a painted line stays level.
export const campusGrade = { yard: -.057, field: -.041, bed: .0515 } as const;

export function campusRing(r: number, half: number, u = 0, v = 0, steps = 24): Plan {
  const p: Plan = [];
  for (const s of [1,-1]) for (let i = 0; i <= steps - (half ? 0 : 1); i++) {
    const t = Math.PI * i / steps;
    p.push([u+s*r*Math.cos(t), v+s*(half+r*Math.sin(t))]);
  }
  return p;
}

export function campusCourt(u: number, v: number): Plan {
  return [[u-7.25,v-13.25],[u+7.25,v-13.25],[u+7.25,v+13.25],[u-7.25,v+13.25]];
}

export function campusTrack({ center: [x,z], football, lanes, radius, run }: HuabinCampus['track']) {
  const inner = campusRing(radius,run/2), outer = campusRing(radius+lanes*1.05+.36,run/2);
  const courts: Point[] = [];
  if (football) courts.push([-x-10.7,33.6-z]);
  else for (const a of [-1,1]) for (const b of [-1,1]) courts.push([a*8.63,b*15.9]);
  return { inner, outer, courts };
}

// Keep the planted strips and the tree rows together, including the
// short return across the southern edge of each playing field.
export function campusBeds(football: boolean) {
  const rows = football ? [
    [57.9,-24,.61,63,13,3.96], [54,43,-14,8.41,4,3.28],
    [47.6,-49.4,9.67,20,5,3.57], [24.2,-73,18.69,19.53,6,4.19],
    [11.9,-69.3,-8.22,32.71,7,4.35], [15,-48,12,-10,4,4.31],
    [-58.8,-19.9,-4.08,36.61,8,3.22], [-52.5,21.66,21.67,.19,5,2.27],
    [-.39,49.55,16.1,.15,4,2.95],
  ] : [
    [54.17,-17.6,-.95,51.86,9,2.33], [51.04,42.04,-5.22,14.31,4,2.54],
    [-46.8,-64.3,25.4,5.28,6,3.64], [-57.02,-19.3,2.54,46,7,2.55],
    [-3.74,-8.14,.15,36.63,7,1.782], [4.93,-34.68,8.53,.114,3,1.44],
  ];
  return rows.map(([x,z,dx,dz,count,r]) => {
    const span = Math.hypot(dx,dz), turn = Math.atan2(dz,dx);
    const point = (u: number, v: number) => place([u,v],x+dx/2,z+dz/2,turn);
    return { span, count, r, point, width: span+2.74, depth: r*.935 };
  });
}

// Baise Road, way 667543958. The short driveway and two flanking
// sidewalks meet the same edge of the eight-metre carriageway.
export function yuannanGate(c: HuabinCampus) {
  if (c.key!=='huabinYuannanSchool') return;
  const [x,z] = c.grounds[0], [u,v] = c.grounds[c.grounds.length-1];
  const w = Math.hypot(x-u,z-v), tx = (x-u)/w, tz = (z-v)/w;
  const point = (a: number, d: number): Point =>
    [(x+u)/2+tx*a-tz*d,(z+v)/2+tz*a+tx*d];
  const world = (a: number, d: number) => campusPoint(c,point(a,d));
  const axis = ([x,z]: Point) => ((z-12089.8)*180.3 + (x+5752.1)*23.3) / Math.hypot(180.3,23.3);
  const slope = axis(world(0,0)) - axis(world(0,1));
  const kerb = (a: number): GradeCorner => [world(a,(axis(world(a,0))-3.976)/slope),-.637];
  const wall = (a: number): GradeCorner => [world(a,0),campusGrade.yard-.65];
  const half = 2.336, pillar = .752, outside = half+pillar;
  const strips = [wall(-w/2),wall(-half),wall(half),wall(w/2)];
  const edge = [kerb(-w/2),kerb(-3.37),kerb(3.37),kerb(w/2)];
  const paving = [0,1,2].map(i => grades(strips[i],edge[i],edge[i+1],strips[i+1]));
  const panels = [
    { l:-w/2, r:-outside, back:-.66, front:.466, height:2.78 },
    { l:outside, r:w/2, back:-3.73, front:.466, height:3.06 },
    { l:-outside, r:-half, back:-2.46, front:.355, height:3.125 },
    { l:half, r:outside, back:-2.46, front:.355, height:3.125 },
  ];
  return { point, world, paving, panels, strips, edge };
}

export function huabinCampusPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>, keys: ReadonlySet<string>) {
  for (const c of huabinCampuses) {
    if (!keys.has(c.key)) continue;
    const lay = (shape: Plan, y: number) => terrain.addPaving(shape.map(p => campusPoint(c,p)), () => y-.65);
    lay(c.grounds,campusGrade.yard);
    const [x,z] = c.track.center;
    const { outer, courts } = campusTrack(c.track);
    const field = (p: Plan) => lay(p.map(([u,v]) => [x+u,z+v]),campusGrade.field);
    field(outer);
    // The four blue courts lie inside the track. Yuannan has one
    // detached court at the south end of the teaching block.
    if (c.track.football) for (const [u,v] of courts) field(campusCourt(u,v));
    for (const {point,width,depth} of campusBeds(c.track.football)) {
      const a = width/2, b = depth/2;
      lay([point(-a,-b),point(a,-b),point(a,b),point(-a,b)],campusGrade.bed);
    }
    const gate = yuannanGate(c);
    if (gate) for (const strip of gate.paving) for (const tri of strip) registerGrade(terrain,tri);
  }
}

export function campusOutline(campus: HuabinCampus, b: CampusBuilding): Plan {
  const x = b.w / 2, z = b.d / 2;
  const plan: Plan = [[-x, -z], [x, -z]];
  if (b.form === 'curve') {
    // The white street building rounds off at the south-east corner.
    const radius = z * 1.71;
    for (let i = 0; i <= 8; i++) {
      const t = Math.PI * i / 16;
      plan.push([x - radius * (1 - Math.cos(t)), z - radius * (1 - Math.sin(t))]);
    }
  } else plan.push([x, z]);
  plan.push([-x, z]);
  return plan.map(p => campusPoint(campus, place(p, b.x, b.z, b.turn)));
}

// These are extra exterior volumes, not replacements for residential lots.
export function huabinCampusFootprints(keys: ReadonlySet<string>): ShanghaiPolygon[] {
  const records: ShanghaiPolygon[] = [];
  for (const c of huabinCampuses) {
    if (!keys.has(c.key)) continue;
    const add = (id: string, points: Plan, height: number) =>
      records.push({id:c.key+'/'+id, kind:'building', height, points:[...points,points[0]]});
    c.buildings.forEach((b,i) => add(String(i),campusOutline(c,b),b.height));
    c.walls.forEach((wall,i) => {
      const edge = (d: number) => wall.map((_,j) => campusPoint(c,offsetPoint(wall,j,d)));
      add('wall/'+i,[...edge(-.228),...edge(.228).reverse()],2.21);
    });
    for (const {form,x,z,w,d,height} of c.entry ?? []) {
      const corner = (a: number, b: number) => campusPoint(c,[x+a*d/2,z+b*w/2]);
      add(form,[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],height);
    }
    const gate = yuannanGate(c);
    if (gate) gate.panels.forEach(({l,r,back,front,height},i) => {
      const at = gate.world;
      add('gate/'+i,[at(l,back),at(r,back),at(r,front),at(l,front)],height);
    });
  }
  return records;
}
