import { MathUtils, Quaternion, Vector3, type SkinnedMesh } from 'three';
import type { HandModel } from './handModel';

const ease = MathUtils.smoothstep;

interface Link {
  a: number;
  b: number;
  limit: number;
}

// Project both endpoints symmetrically. Moving only the web side would
// transfer the crease to the first row of vertices on the proximal shaft.
function limitStretch(p: Float32Array, links: Link[], strength: number) {
  for (const { a, b, limit } of links) {
    const x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2];
    const d2 = x * x + y * y + z * z;
    if (d2 <= limit * limit) continue;
    const w = strength * (1 - limit / Math.sqrt(d2));
    p[a] -= w * x; p[a + 1] -= w * y; p[a + 2] -= w * z;
    p[b] += w * x; p[b + 1] += w * y; p[b + 2] += w * z;
  }
}

/** Capture the seated hand once. All lengths and rotations below are in
 * posed mesh space, including when the camera or the whole hand moves. */
export function bindFrontIndexPressSkin(
  model: HandModel, mesh: SkinnedMesh, welded: number[], adjacency: number[][],
  point: (offset: number) => Vector3,
) {
  const { index, thumb } = model.fingers;
  const meta = index.meta;
  if (!meta) return;
  const inverse = mesh.getWorldQuaternion(new Quaternion()).invert();
  const bindRotation = (joint: typeof index.root) => joint.getWorldQuaternion(new Quaternion()).premultiply(inverse).invert();
  const palmBind = bindRotation(meta), rootBind = bindRotation(index.root), midBind = bindRotation(index.mid);
  const root = mesh.worldToLocal(index.root.getWorldPosition(new Vector3()));
  const hinge = mesh.worldToLocal(index.mid.getWorldPosition(new Vector3()));
  const axis = hinge.clone().sub(root), length = axis.length();
  axis.normalize();
  const next = mesh.worldToLocal(index.tip.getWorldPosition(new Vector3())).sub(hinge).normalize();
  const thumbBase = mesh.worldToLocal(thumb.mid.getWorldPosition(new Vector3()));
  const span = root.clone().sub(thumbBase);
  const knuckleSpan = mesh.worldToLocal(model.fingers.middle.root.getWorldPosition(new Vector3())).sub(root);
  const { skinIndex, skinWeight } = mesh.geometry.attributes;

  function bind(i: number) {
    if (welded[i] !== i || !adjacency[i].length) return;
    const offset = 3 * i, rest = point(offset);
    const radial = rest.clone().sub(root), radius = radial.length() / length;
    if (radius > 2.2) return;
    const x = radial.dot(axis) / length, fromHinge = rest.clone().sub(hinge);
    const y = fromHinge.dot(next) / length;
    // End the correction before the contact pad and nail.
    const fade = x > .56 ? 1 - ease(y, .26, .59) : 1;
    if (!fade) return;
    let finger = 0, middle = 0, thenar = 0;
    for (let k = 0; k < 4; k++) {
      const name = mesh.skeleton.bones[skinIndex.getComponent(i, k)].name;
      const w = skinWeight.getComponent(i, k);
      if (name.startsWith('index-')) finger += w;
      if (name.startsWith('middle-')) middle += w;
      if (name.startsWith('thumb-')) thenar += w;
    }

    // The first web closes about the line from thumb MCP to index MCP.
    // Keep the transverse section as the span shortens, so the saddle
    // doesn't disappear into the thumb when the index reaches forward.
    const ray = rest.clone().sub(thumbBase), t = ray.dot(span) / span.lengthSq();
    ray.addScaledVector(span, -t);
    const saddle = ease(t, -.24, .17) * (1 - ease(t, .6, .93))
      * (1 - ease(ray.length() / length, .5, 1.18)) * (1 - ease(middle, .01, .45));
    const fixed = Math.max(ease(thenar, .08, .96), ease(middle, .3, .995),
      ease(radius, 1.02, 1.65) * (1 - ease(finger, .1, .9)));
    // Leave the middle shaft on its own bones, but let the skin shared
    // by the two knuckles slide. Pinning it at the ownership boundary
    // concentrates the whole change in finger spacing in one triangle row.
    const webSlide = ease(middle, .02, .37) * (1 - ease(radius, .54, 1.3));
    const weight = Math.max(1 - fixed, saddle, webSlide) * fade;
    if (!weight) return;
    const shaft = ease(finger, .34, .93) * ease(x, -.39, .25);
    const grip = ease(finger, .12, .74) * (1 - ease(radius, .42, .92));
    const follow = Math.max(1 - ease(radius, .29, .94), shaft) * (1 - fixed) * fade;
    const mobile = (1 - fixed) * (1 - shaft);
    const stiffness = Math.max(.6 * grip, .08 * (1 - mobile), .15 * saddle);
    const core = radius < .56 && finger > .065;
    const smooth = core ? .43 * weight * (1 - .73 * saddle)
      : Math.max(1.5 * webSlide * fade, weight * (1 - .73 * saddle) * ease(radius, .20, .72));
    // On the far side of the middle MCP, retain thickness as the web opens.
    const acrossKnuckles = radial.dot(knuckleSpan) / knuckleSpan.lengthSq();
    const middleDistance = radial.distanceTo(knuckleSpan) / length;
    const brace = .18 * ease(acrossKnuckles, .78, 1.2) * (1 - ease(middleDistance, .24, .95));

    // Store a rotation-relative Laplacian, not just an average position.
    // This preserves the knuckle's crown when strain spreads into the palm.
    const neighbors = adjacency[i].map(j => ({
      offset: j * 3, w: 1 / Math.max(1e-9, rest.distanceTo(point(j * 3))),
    }));
    const total = neighbors.reduce((sum, n) => sum + n.w, 0);
    const detail = rest.clone();
    for (const n of neighbors) {
      n.w /= total;
      detail.addScaledVector(point(n.offset), -n.w);
    }

    const distal = x > .52 && finger > .18;
    const bend = distal ? ease((x - 1 + y) / 2, -.32, .32) : ease(x, -.68, .18);
    // Reserve volume around the joint before the edge constraints pull it in.
    radial.multiplyScalar(1 + .17 * (1 - ease(Math.abs(x + .06), 0, .45)) * grip);
    return {
      offset, radius, middle, core, neighbors, detail, distal, bend,
      local: distal ? fromHinge : radial, follow, t, ray, saddle, swing: ease(t, -.11, .75),
      mobile, stiffness, smooth, brace, posed: new Vector3(), goal: new Vector3(), relief: new Vector3(),
    };
  }

  const vertices = welded.map((_, i) => bind(i));
  const patch = vertices.filter(v => v !== undefined);
  const knuckle: Link[] = [], web: Link[] = [];
  const halo = new Set<number>();
  for (const v of patch) {
    const a = v.offset;
    halo.add(a);
    for (const { offset: b } of v.neighbors) {
      halo.add(b);
      const other = vertices[b / 3];
      if (b <= a || !other) continue;
      const d = point(a).distanceTo(point(b));
      if (v.core && other.core) knuckle.push({ a, b, limit: 1.325 * d });
      else if (Math.max(v.radius, other.radius) < 1.25) {
        const across = ease(Math.max(v.middle, other.middle), .1, .75);
        web.push({ a, b, limit: (1.45 + .72 * across) * d });
      }
    }
  }
  const offsets: number[] = [], normals: number[] = [];
  welded.forEach((source, i) => {
    if (vertices[source]) offsets.push(3 * i);
    if (halo.has(3 * source)) normals.push(3 * i);
  });

  const palm = new Quaternion(), proximal = new Quaternion(), intermediate = new Quaternion();
  const rotation = new Quaternion(), swing = new Quaternion(), webRotation = new Quaternion();
  const across = new Vector3(), avg = new Vector3(), tmp = new Vector3();
  const spanAxis = span.clone().normalize();

  function relax(p: Float32Array, load: number, passes: number, fit: boolean) {
    for (let pass = 0; pass < passes; pass++) for (const v of patch) {
      if (fit ? !v.mobile : v.core && pass >= 2) continue;
      const i = v.offset;
      avg.copy(v.relief).multiplyScalar(fit ? 1 : .7);
      for (const { offset, w } of v.neighbors) {
        avg.x += p[offset] * w;
        avg.y += p[offset + 1] * w;
        avg.z += p[offset + 2] * w;
      }
      if (fit) avg.lerp(v.goal, v.stiffness);
      // Successive over-relaxation for the initial fit, then a much
      // gentler pass across the boundary of the constrained knuckle.
      const t = fit ? 1.37 : v.smooth * load;
      p[i] += (avg.x - p[i]) * t;
      p[i + 1] += (avg.y - p[i + 1]) * t;
      p[i + 2] += (avg.z - p[i + 2]) * t;
    }
  }

  function apply(p: Float32Array, load: number) {
    mesh.getWorldQuaternion(inverse).invert();
    meta!.getWorldQuaternion(palm).premultiply(inverse).multiply(palmBind);
    index.root.getWorldQuaternion(proximal).premultiply(inverse).multiply(rootBind);
    index.mid.getWorldQuaternion(intermediate).premultiply(inverse).multiply(midBind);
    mesh.worldToLocal(index.root.getWorldPosition(root));
    mesh.worldToLocal(index.mid.getWorldPosition(hinge));
    mesh.worldToLocal(thumb.mid.getWorldPosition(thumbBase));
    across.subVectors(root, thumbBase);
    webRotation.setFromUnitVectors(spanAxis, tmp.copy(across).normalize());
    across.lerpVectors(span, across, .74);
    for (const v of patch) {
      if (v.distal) rotation.slerpQuaternions(proximal, intermediate, v.bend);
      else rotation.slerpQuaternions(palm, proximal, v.bend);
      tmp.copy(v.local).applyQuaternion(rotation).add(v.distal ? hinge : root);
      v.posed.fromArray(p, v.offset);
      v.goal.lerpVectors(v.posed, tmp, v.follow);
      swing.identity().slerp(webRotation, v.swing);
      tmp.copy(v.ray).applyQuaternion(swing).add(thumbBase).addScaledVector(across, v.t);
      v.goal.lerp(tmp, v.saddle).toArray(p, v.offset);
      v.relief.copy(v.detail).applyQuaternion(rotation.slerp(swing, v.saddle));
    }
    // Start from this frame every time, including on backwards scrubs.
    relax(p, load, 12, true);
    if (load < 1) for (const v of patch) tmp.fromArray(p, v.offset).lerp(v.posed, 1 - load).toArray(p, v.offset);
    const tension = Math.min(1, load * 5);
    for (let pass = 0; pass < 17; pass++) {
      if (pass < 7) limitStretch(p, web, .07 * tension);
      limitStretch(p, knuckle, .66 * tension);
    }
    relax(p, load, 7, false);
    mesh.worldToLocal(model.fingers.middle.root.getWorldPosition(across)).sub(root).sub(knuckleSpan);
    for (const v of patch) if (v.brace)
      tmp.fromArray(p, v.offset).addScaledVector(across, v.brace * load).toArray(p, v.offset);
    for (let pass = 0; pass < 7; pass++) limitStretch(p, knuckle, .6 * Math.min(1, load * 4));
  }
  return { apply, offsets, normals };
}
