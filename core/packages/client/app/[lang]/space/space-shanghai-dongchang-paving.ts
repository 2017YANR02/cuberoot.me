import { BufferGeometry, Float32BufferAttribute, Group, Mesh, ShapeUtils, Vector2 } from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory } from './space-shanghai-geometry';
import { shanghaiRoadWidth, shanghaiStreetMaterial } from './space-shanghai-streets';

// Infill confined to the two gaps in the existing road mesh. These are
// finishes for the walkable terrain, not surveyed planting or new lanes.
const loops = [
  [[1192341097,1,0],[961322851,1,0],[961322852,0,1],[961322853,2,0],[1192341096,2,0]],
  [[12655537,3,1],[961323188,1,2],[1255166880,2,0],[1126658994,0,1]],
];

export function dongchangPaving(roads: ShanghaiRoad[], material: MaterialFactory) {
  const group = new Group(), paving: number[] = [], trim: number[] = [];
  const level = -.64, base = -.73, verge = 2.3; // ShanghaiTerrain.floor
  for (const loop of loops) {
    const lines = loop.flatMap(([id, from, to]) => {
      const road = roads.find(r => r.id === id);
      if (!road || road.bridge || !road.points[from] || !road.points[to]) return [];
      const step = Math.sign(to - from), half = shanghaiRoadWidth(road) / 2;
      return Array.from({ length: Math.abs(to - from) }, (_, i) => {
        const a = new Vector2(...road.points[from + step*i]), b = new Vector2(...road.points[from + step*(i+1)]);
        const d = b.clone().sub(a).normalize();
        return { a, b, d, half, side: new Vector2(-d.y,d.x) };
      });
    });
    const prev = (i: number) => lines[(i+lines.length-1)%lines.length];
    if (!lines.length || lines.some((l,i) => !prev(i).b.equals(l.a) || Math.abs(l.d.cross(prev(i).d)) < .001)) continue;
    const inset = (width: number) => lines.map((line,i) => {
      const last = prev(i), p = line.a.clone().addScaledVector(line.side,line.half+width);
      const q = line.a.clone().addScaledVector(last.side,last.half+width);
      // End the Fucheng verge on its long edge. The adjacent 4.3 m
      // approach is shorter than the two inside mitres combined.
      if (width === verge && loop === loops[0] && (i === 0 || i === lines.length-1)) {
        const north = lines[0], west = lines[lines.length-2];
        const a = north.a.clone().addScaledVector(north.side,north.half+width);
        const b = west.a.clone().addScaledVector(west.side,west.half+width);
        return a.addScaledVector(north.d,b.sub(a).cross(west.d)/north.d.cross(west.d));
      }
      return p.addScaledVector(line.d,q.sub(p).cross(last.d)/line.d.cross(last.d));
    });
    const band = (out: number[], a: Vector2[], b: Vector2[], y: number, h: number) => {
      for (let i = 0; i < a.length; i++) {
        const j = (i+1)%a.length;
        if (!b[i].equals(b[j])) out.push(a[i].x,y,a[i].y,b[i].x,h,b[i].y,b[j].x,h,b[j].y);
        if (!a[i].equals(a[j])) out.push(a[i].x,y,a[i].y,b[j].x,h,b[j].y,a[j].x,y,a[j].y);
      }
    };
    const edge = inset(.015), seam = inset(.27), lip = inset(verge), centre = lip.slice();
    band(trim,edge,seam,level,level);
    band(paving,seam,lip,level,level);
    band(trim,lip,centre,level,base);
    for (const [a,b,c] of ShapeUtils.triangulateShape(centre,[])) {
      for (const i of [c,b,a]) paving.push(centre[i].x,base,centre[i].y);
    }
  }
  if (!paving.length) return group;
  const stone = shanghaiStreetMaterial(material,true);
  for (const [positions, finish] of [[paving,stone],[trim,material(0x666860,.025,.93)]] as const) {
    const g = new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
    g.computeVertexNormals();
    const m = new Mesh(g,finish);
    m.receiveShadow = true;
    group.add(m);
  }
  // The road export ends each quad normal to its own centreline.
  // At road bends close only the outer triangle between end caps.
  const gaps: number[] = [], uv: number[] = [];
  const joints: [ShanghaiRoad, number, ShanghaiRoad, number, boolean][] = [];
  for (const [left, i, right, j, direction] of [
    [12655537,2,12655537,2,1], [961322851,1,1192341097,0,1],
    // Node 4 already has continuous asphalt from the crossing road.
    ...[1,2,3].map(i => [1126658976,i,1126658976,i,0]), [1126658976,5,1298335698,0,0],
  ]) {
    const a = roads.find(r => r.id === left), b = roads.find(r => r.id === right);
    if (!a || !b || [a,b].some(r => r.bridge || r.layer || r.oneway !== direction || r.width !== 4.5 || r.lanes !== 1)) continue;
    joints.push([a,i,b,j,true]);
  }
  // Only level carriageways verified against the authored asphalt. The
  // service loop continues across two ways, with a spur at either end.
  const way = (id: number, kind: string, width: number, count: number, direction = 0) =>
    roads.find(r => r.id === id && r.kind === kind && !r.bridge && !r.layer &&
      r.width === width && r.points.length === count && r.oneway === direction);
  const bends = (r: ShanghaiRoad | undefined, skip: number[] = []) => {
    if (r) for (let i=1; i+1<r.points.length; i++) {
      if (!skip.includes(i)) joints.push([r,i,r,i,false]);
    }
  };
  const shibu = way(10211620,'residential',6,4);
  const east = way(961322848,'service',4,22), west = way(961322847,'service',4,17);
  const ring = way(1211164736,'secondary',11.5,2,1);
  const yincheng = way(164957801,'secondary',11.5,9,1);
  // Preserve the original five bends first, then complete the other arcs.
  if (shibu) joints.push([shibu,1,shibu,1,false]);
  if (east) for (const i of [11,12,13,14]) joints.push([east,i,east,i,false]);
  bends(shibu,[1]);
  bends(east,[11,12,13,14]);
  bends(west,[1,14]); // both are already covered by adjoining branches
  if (east && west) joints.push([east,east.points.length-1,west,0,false]);
  bends(way(961322846,'service',4,4,1));
  bends(way(964446744,'service',4,5));
  const outgoing = way(1192341094,'secondary',11.5,5,1);
  const incoming = way(1211164735,'secondary',11.5,6,1);
  bends(outgoing);
  bends(incoming,[1,2,3]);
  bends(way(10639415,'secondary',11.5,9,1));
  bends(yincheng,[3]); // service spur
  bends(way(961322853,'residential',6,3,1));

  if (incoming && outgoing) joints.push([incoming,5,outgoing,0,false]);
  const opposite = way(1192341095,'secondary',11.5,4,1);
  if (opposite && ring) joints.push([opposite,3,ring,0,false]);
  const approach = way(961322832,'service',4,31);
  if (approach) for (const i of [1,3,4,5,6,7,8,9]) joints.push([approach,i,approach,i,false]);

  for (const [a,i,b,j,narrow] of joints) {
    if (!a.points[i-1] || !a.points[i] || !b.points[j] || !b.points[j+1]) continue;
    const at = new Vector2(...a.points[i]);
    if (!at.equals(new Vector2(...b.points[j]))) continue;
    const u = at.clone().sub(new Vector2(...a.points[i-1])).normalize();
    const v = new Vector2(...b.points[j+1]).sub(at).normalize();
    const side = Math.sign(u.cross(v));
    if (!side) continue;
    const edge = (d: Vector2) => new Vector2(at.x+side*d.y*a.width/2,at.y-side*d.x*a.width/2);
    const p = edge(side > 0 ? v : u), q = edge(side > 0 ? u : v);
    if (a === incoming && b === outgoing) {
      // Shibu already covers most of this turn. Clip the outer chord to
      // the edge of its first segment and continue the outgoing lamp UV.
      if (!shibu || !at.equals(new Vector2(...shibu.points[0]))) continue;
      const branch = new Vector2(...shibu.points[1]).sub(at).normalize();
      const outside = (pt: Vector2) => pt.clone().sub(at).cross(branch) - shibu.width/2;
      const tip = outside(q);
      if (tip <= 0 || outside(p) >= 0) continue;
      const cut = (pt: Vector2) => q.clone().lerp(pt,tip/(tip-outside(pt)));
      for (const pt of [cut(p),q,cut(at)]) {
        gaps.push(pt.x,level,pt.y);
        const radius = pt.clone().sub(at);
        uv.push(v.dot(radius)/34,2*v.cross(radius)/b.width);
      }
      continue;
    }
    // Two tips meet a neighbouring carriageway. Clip each radius and
    // its light coordinates at the actual edge to avoid coplanar faces.
    let tp = 1, tq = 1;
    if ((a.id === 964446744 && i === 3) || (a.id === 10639415 && i === 2)) {
      const crossing = a.id === 964446744 ? ring : yincheng;
      if (!crossing) continue;
      const k = crossing === ring ? 0 : 5;
      const start = new Vector2(...crossing.points[k]);
      const dir = new Vector2(...crossing.points[k+1]).sub(start).normalize();
      const offset = (pt: Vector2) => Math.abs(dir.cross(pt.clone().sub(start))) - crossing.width/2;
      const gap = offset(at);
      if (gap <= 0 || offset(p) >= 0 || offset(q) >= 0) continue;
      tp = gap/(gap-offset(p));
      tq = gap/(gap-offset(q));
      p.lerp(at,1-tp);
      q.lerp(at,1-tq);
    }
    gaps.push(at.x,level,at.y,p.x,level,p.y,q.x,level,q.y);
    const lit = a.width >= 5;
    let along = lit ? 0 : -1000;
    if (lit && a === b) for (let k=1; k<=i; k++) {
      along += new Vector2(...a.points[k]).distanceTo(new Vector2(...a.points[k-1])) / 34;
    }
    // The bisector preserves the longitudinal derivative for wet reflections.
    const shift = lit ? side * u.distanceTo(v) * a.width / (4 * 34) : 0;
    const lateral = narrow ? 0 : -side;
    uv.push(along,0,along+shift*tp,lateral*tp,along-shift*tq,lateral*tq);
  }
  if (gaps.length) {
    const g = new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(gaps,3));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    const mesh = new Mesh(g,shanghaiStreetMaterial(material,false,true));
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
