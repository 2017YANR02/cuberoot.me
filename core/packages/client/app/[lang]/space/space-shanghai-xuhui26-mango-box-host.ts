import { BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three';
import type { Lot } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { boxCorners, boxId, boxOrigin, mangoBoxPass } from './space-shanghai-xuhui26-mango-box-plan';

type Activate = (host: ShanghaiPolygon, canPass: typeof mangoBoxPass) => boolean;
const identity = new Matrix4();
const centre = new Vector3(boxOrigin[0], 5.35, boxOrigin[1]);
const seed = [...boxId].reduce((value,c) => (value * 31 + c.charCodeAt(0)) % 9973, 0);

function untransformed(node: Object3D) {
  if (node.matrixAutoUpdate) node.updateMatrix();
  return node.matrix.equals(identity);
}

// 0..3 are the four base corners in survey order, 4..7 their roof
// counterparts. A cyclic change of the first vertex preserves winding.
function triangle(a: number, b: number, c: number) {
  if (b < a && b < c) return '' + b + c + a;
  if (c < a && c < b) return '' + c + a + b;
  return '' + a + b + c;
}

function withoutBox(g: BufferGeometry, blender: boolean) {
  const p = g.getAttribute('position'), data = g.getAttribute('buildingData');
  if (!p || !data || p.itemSize !== 3 || data.itemSize !== 3 || data.count !== p.count ||
      g.groups.length || g.drawRange.start || g.drawRange.count !== Infinity ||
      (g.boundingSphere && !g.boundingSphere.containsPoint(centre))) return;
  const ix = g.index, count = ix?.count ?? p.count;
  if (count % 3 || !!ix !== blender) return;
  const vertex = (i: number) => ix ? ix.getX(i) : i;
  const corner = (i: number) => {
    if (data.getX(i) !== seed || data.getY(i) !== 12 || Math.abs(data.getZ(i) + .65) > .001) return -1;
    const j = boxCorners.findIndex(([x,z]) => Math.abs(p.getX(i)-x) < .001 && Math.abs(p.getZ(i)-z) < .001);
    if (j < 0) return -1;
    if (Math.abs(p.getY(i) + .65) < .001) return j;
    return Math.abs(p.getY(i) - 11.35) < .001 ? j + 4 : -1;
  };
  // Footprints emits four walls and the roof. The saved Blender mesh
  // adds the two bottom triangles. Reject even one missing or extra face.
  const faces = new Set(['045','051','156','162','267','273','374','034','465','476']);
  if (blender) { faces.add('012'); faces.add('023'); }
  const omit = new Set<number>();
  for (let i=0; i<count; i+=3) {
    const a = vertex(i), b = vertex(i+1), c = vertex(i+2);
    if (data.getX(a) !== seed && data.getX(b) !== seed && data.getX(c) !== seed) continue;
    if (!faces.delete(triangle(corner(a), corner(b), corner(c)))) return;
    omit.add(i);
  }
  if (faces.size) return;
  const ArrayType = p.count > 65535 ? Uint32Array : Uint16Array;
  const remaining = new ArrayType(count - omit.size * 3);
  for (let i=0, j=0; i<count; i+=3) {
    if (omit.has(i)) continue;
    remaining[j++] = vertex(i);
    remaining[j++] = vertex(i+1);
    remaining[j++] = vertex(i+2);
  }
  return new BufferAttribute(remaining, 1);
}

// Called only once the complete, always-visible replacement has geometry.
// Nothing is removed when the map, the carrier or this terrain instance
// cannot confirm the substitution. The two optional detail levels share
// no mutable state with a second scene.
export function commitMangoBox(parent: Group, lots: Lot, source: 'bootstrap' | 'blender', activate?: Activate) {
  const host = lots.get(boxId);
  if (!activate || !host || host.id !== boxId || host.kind !== 'building' ||
      host.height !== 12 || host.minHeight !== 0 || host.holes?.length || host.points.length !== 5 ||
      !host.points.every(([x,z], i) => x === boxCorners[i%4][0] && z === boxCorners[i%4][1])) return false;
  const blender = source === 'blender';
  const roots = blender ? parent.children.filter(o => o.userData.spaceId === 'root') : [parent];
  if (roots.length !== 1 || (blender && !untransformed(roots[0]))) return false;
  let target: { geometry: BufferGeometry; index: BufferAttribute } | undefined;
  for (const mesh of roots[0].children) {
    if (blender && mesh.userData.spaceId !== 'root/70') continue;
    if (!(mesh instanceof Mesh) || mesh instanceof InstancedMesh || !mesh.visible || !untransformed(mesh)) continue;
    const index = withoutBox(mesh.geometry, blender);
    if (!index) continue;
    if (target) return false;
    target = { geometry: mesh.geometry, index };
  }
  if (!target || !activate(host, mangoBoxPass)) return false;
  target.geometry.setIndex(target.index);
  return true;
}
