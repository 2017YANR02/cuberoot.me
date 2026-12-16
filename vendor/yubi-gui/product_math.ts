import type { Matrix4 } from 'three';
import type { Three, Transform, Pose, Rig } from './motion-types.ts';
// Product matrix_basis contract; all matrices in this module are Blender-space.
export function productMath(T: Three) {
  const matrix = (rows: number[][]) => new T.Matrix4().fromArray(rows.flat()).transpose();
  const trs = (n: Transform) =>
    new T.Matrix4().compose(
      new T.Vector3(...n.position),
      new T.Quaternion(...n.quaternion),
      new T.Vector3(...n.scale)
    );
  function rigInfo(rig: Rig) {
    const rest = Object.fromEntries(Object.entries(rig.bones).map(([n, b]) => [n, matrix(b.rest_matrix)]));
    return {
      rig,
      rest,
      inverse: Object.fromEntries(Object.entries(rest).map(([n, m]) => [n, m.clone().invert()])),
      local: Object.fromEntries(
        Object.entries(rig.bones).map(([n, b]) => [
          n,
          b.parent ? rest[b.parent].clone().invert().multiply(rest[n]) : rest[n].clone(),
        ])
      ),
      parent: (rig.parent_world ? matrix(rig.parent_world) : new T.Matrix4()).multiply(
        matrix(rig.matrix_parent_inverse)
      ),
    };
  }
  function forward(pose: Pose, info: ReturnType<typeof rigInfo>) {
    const root = info.parent.clone().multiply(trs(pose.wrist)),
      bones: Record<string, Matrix4> = {};
    for (const [name, b] of Object.entries(info.rig.bones))
      bones[name] = (b.parent ? bones[b.parent].clone() : new T.Matrix4())
        .multiply(info.local[name])
        .multiply(trs(pose.joints[name]));
    return { root, bones };
  }
  function dual(m: Matrix4) {
    // Polar rotation supports non-uniform scale/shear in pose-bone matrices.
    const linear = new T.Matrix3().setFromMatrix4(m);
    let rot = linear.clone();
    for (let step = 0; step < 12; step++) {
      const inv = rot.clone().invert().transpose(),
        a = rot.elements,
        b = inv.elements;
      let error = 0;
      for (let j = 0; j < 9; j++) {
        const v = 0.5 * (a[j] + b[j]);
        error = Math.max(error, Math.abs(v - a[j]));
        a[j] = v;
      }
      if (error < 1e-10) break;
    }
    const r = rot.elements,
      rm = new T.Matrix4().set(r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0, 0, 0, 0, 1);
    const q = new T.Quaternion().setFromRotationMatrix(rm).normalize();
    const e = m.elements,
      d = new T.Quaternion(e[12], e[13], e[14], 0).multiply(q);
    return {
      q: q.toArray(),
      d: d.toArray().map((x) => x * 0.5),
      scale: rot.clone().transpose().multiply(linear),
    };
  }
  return { matrix, trs, rigInfo, forward, dual };
}
