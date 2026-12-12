import * as THREE from 'three';
import type { bindSkeletonEnvelope } from './handSkeletonEnvelope';
import type { FingerJoints } from './handModel';

type SurfaceSample = { vertex: number; weight: number };

/** Follow the same material cross-section as the hand flexes. Each pair of
 * opposite ray hits interpolates exactly to the joint in the bind pose. */
function bindCenter(faces: THREE.BufferAttribute, pos: THREE.BufferAttribute, center: THREE.Vector3, axis: THREE.Vector3) {
  const transverse = new THREE.Vector3(0, 0, 1);
  if (Math.abs(axis.z) > .9) transverse.set(0, 1, 0);
  transverse.cross(axis).normalize();
  const ray = new THREE.Ray(center), a = new THREE.Vector3(), b = a.clone(), c = a.clone();
  const hit = a.clone(), bary = a.clone(), samples = new Map<number, number>();
  let totalWeight = 0;
  for (let i = 0; i < 4; i++) {
    ray.direction.copy(transverse).applyAxisAngle(axis, i * Math.PI / 4);
    const pair: { distance: number; samples: SurfaceSample[] }[] = [];
    for (let side = 0; side < 2; side++, ray.direction.negate()) {
      let nearest = Infinity, first = -1;
      for (let j = 0; j < faces.count; j += 3) {
        a.fromBufferAttribute(pos, faces.getX(j));
        b.fromBufferAttribute(pos, faces.getX(j + 1));
        c.fromBufferAttribute(pos, faces.getX(j + 2));
        if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
        const d = center.distanceTo(hit);
        if (d >= nearest) continue;
        nearest = d;
        first = j;
        THREE.Triangle.getBarycoord(hit, a, b, c, bary);
      }
      if (first >= 0) pair.push({ distance: nearest, samples: [0, 1, 2].map(k =>
        ({ vertex: faces.getX(first + k), weight: bary.getComponent(k) })) });
    }
    if (pair.length !== 2) continue;
    const sum = pair[0].distance + pair[1].distance;
    if (sum <= 0) continue;
    const pairWeight = 1 / (sum * sum);
    for (const [j, end] of pair.entries()) for (const { vertex, weight } of end.samples)
      samples.set(vertex, (samples.get(vertex) ?? 0) + pairWeight * weight * pair[1 - j].distance / sum);
    totalWeight += pairWeight;
  }
  return [...samples].map(([vertex, total]) => ({ vertex, weight: total / totalWeight }));
}

const v = new THREE.Vector3();
function readCenter(skin: THREE.SkinnedMesh, samples: SurfaceSample[], toHand: THREE.Matrix4, out: THREE.Vector3) {
  out.setScalar(0);
  for (const sample of samples) out.addScaledVector(skin.getVertexPosition(sample.vertex, v), sample.weight);
  return out.applyMatrix4(toHand);
}

// Solve the damped normal equations in place. Damping makes each pivot
// positive, including when several almost straight links share an axis.
const variables = 4 * 3;
// Position weights for MCP, PIP, DIP and the fixed fingertip contact.
const hingeGuideWeights = [.32, .65, .08, 12];
function solveStep(matrix: Float64Array, rhs: Float64Array) {
  for (let i = 0; i < variables; i++) {
    const pivot = matrix[i * variables + i];
    for (let j = i + 1; j < variables; j++) {
      const factor = matrix[j * variables + i] / pivot;
      for (let k = j; k < variables; k++) matrix[k * variables + j] -= factor * matrix[k * variables + i];
      rhs[j] -= factor * rhs[i];
    }
  }
  for (let i = variables - 1; i >= 0; i--) {
    for (let j = i + 1; j < variables; j++) rhs[i] -= matrix[j * variables + i] * rhs[j];
    rhs[i] /= matrix[i * variables + i];
  }
}

/** Fit a fixed-length metacarpal and three phalanges to the posed skin.
 * The unknowns turn the links independently about their proximal endpoints.
 * The motor pose, skin and contact anchors are read-only. */
export function bindFingerSkeleton(skin: THREE.SkinnedMesh, rest: THREE.BufferAttribute, finger: FingerJoints, radii: number[], jointRadius = 0) {
  const local = (node: THREE.Object3D) => skin.worldToLocal(node.getWorldPosition(new THREE.Vector3()));
  const mcp = local(finger.root), pip = local(finger.mid), dip = local(finger.tip);
  let sections: SurfaceSample[][] | undefined;
  const pointsOf = (n: number) => Array.from({ length: n }, () => new THREE.Vector3());
  const driver = pointsOf(5), best = pointsOf(5), directions = pointsOf(4);
  const axes = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  const sample = new THREE.Vector3(), inward = sample.clone(), projected = sample.clone(), target = sample.clone();
  const witness = new THREE.Vector3();
  const guides = pointsOf(4), driverBends = pointsOf(2);
  const matrix = new Float64Array(variables ** 2), rhs = new Float64Array(variables), row = new Float64Array(variables);
  const lengths = [finger.root.position.length(), finger.segLens[0], finger.segLens[1], 0];
  const copy = (from: THREE.Vector3[], to: THREE.Vector3[]) => from.forEach((p, i) => to[i].copy(p));

  return (points: THREE.Vector3[], toHand: THREE.Matrix4, envelope: ReturnType<typeof bindSkeletonEnvelope>, followHinge = false, preserveShaft = false) => {
    // A large marker can touch a crease while its driving chain is inside.
    // Trim the graphic first. The F2 relay reserves its full shaft width.
    if (!followHinge && (preserveShaft || jointRadius > 0) && radii.every((r, i) => {
      const margin = preserveShaft ? r / .92 : .02 * r;
      sample.copy(points[i]).lerp(points[i + 1], .5);
      return envelope.clearance(points[i], points[i + 1], margin) >= margin - 1e-6
        && envelope.correction(sample, 0, inward).lengthSq() === 0;
    })) return;
    const jointMargin = jointRadius / .92;
    if (!followHinge && radii.every((r, i) => envelope.clearance(points[i], points[i + 1], r * 1.12) >= r * 1.12 - 1e-6
      && (!jointMargin || envelope.correction(points[i + 1], jointMargin, inward).lengthSq() < 1e-8))) return;
    copy(points, driver);
    lengths[3] = points[3].distanceTo(points[4]);
    copy(driver, best);
    let bestCost = Infinity;
    // A turn moves the end of a rigid link only perpendicular to its axis.
    // A point along a shaft inherits the full displacement of upstream links
    // and a fraction of its own link's displacement.
    function addRow(start: number, end: number, distance: number, weight: number) {
      for (let j = start; j < end; j++) {
        const coefficient = weight * row[j];
        rhs[j] += coefficient * distance;
        for (let k = start; k <= j; k++) matrix[j * variables + k] += coefficient * row[k];
      }
    }
    function constraint(link: number, fraction: number, normal: THREE.Vector3, distance: number, weight: number) {
      for (let j = 0; j <= link; j++) {
        projected.copy(normal).addScaledVector(directions[j], -normal.dot(directions[j]));
        projected.multiplyScalar(j === link ? fraction : 1).toArray(row, 3 * j);
      }
      addRow(0, 3 * (link + 1), distance, weight);
    }
    // The angular residual depends only on the two shafts meeting at the hinge.
    function hingeResidual(link: number) {
      const left = directions[link], right = directions[link + 1];
      // Track both components of the bend. The difference of unit tangents
      // stays well defined when the nail and intermediate shaft straighten.
      const scale = lengths[link + 1];
      target.copy(driverBends[link - 1]).sub(right).add(left).multiplyScalar(scale);
      for (let k = 0; k < 3; k++) {
        const axis = axes[k];
        projected.copy(axis).addScaledVector(left, -axis.dot(left))
          .multiplyScalar(-scale / lengths[link]).toArray(row, 3 * link);
        projected.copy(axis).addScaledVector(right, -axis.dot(right)).toArray(row, 3 * (link + 1));
        addRow(3 * link, 3 * (link + 2), target.getComponent(k), 2.2);
      }
      return 2.2 * target.lengthSq();
    }
    const tipBudget = .15 * finger.segLens[2];
    function getSections() {
      return sections ??= [
        bindCenter(skin.geometry.index!, rest, mcp, pip.clone().sub(mcp).normalize()),
        bindCenter(skin.geometry.index!, rest, pip, dip.clone().sub(pip).normalize()),
      ];
    }
    function fitFromSkin() {
      copy(driver, points);
      getSections().forEach((section, i) => {
        if (section.length) readCenter(skin, section, toHand, points[i + 1]);
      });
      // During the ring-to-pinky handoff the motor can start outside the web.
      // Bring the sampled joint centers onto a rigid chain with both anchors
      // before using local surface normals to choose the final bend.
      for (let pass = 0; pass < 24; pass++) {
        points[4].copy(driver[4]);
        for (let i = 3; i > 0; i--)
          points[i].sub(points[i + 1]).setLength(lengths[i]).add(points[i + 1]);
        for (let i = 0; i < 4; i++)
          points[i + 1].sub(points[i]).setLength(lengths[i]).add(points[i]);
      }
    }
    function internal(chain: THREE.Vector3[]) {
      return radii.every((radius, i) => {
        sample.copy(chain[i]).lerp(chain[i + 1], .5);
        return envelope.clearance(chain[i], chain[i + 1], radius) > .01 * radius
          && envelope.correction(sample, 0, inward).lengthSq() === 0;
      });
    }
    if (followHinge) {
      for (let i = 1; i <= 2; i++) {
        target.subVectors(driver[i + 1], driver[i]);
        inward.subVectors(driver[i + 2], driver[i + 1]);
        driverBends[i - 1].copy(inward.normalize()).sub(target.normalize());
      }
      const sections = getSections();
      for (let i = 0; i < 4; i++) {
        const section = sections[i];
        if (section?.length) readCenter(skin, section, toHand, guides[i]);
        else guides[i].copy(driver[i + 1]);
      }
    }
    function optimize(width = 1.12, followSkin = false, requireInternal = false) {
      let previous = Infinity, damping = .08;
      for (let pass = 0; pass < 32; pass++) {
        matrix.fill(0);
        rhs.fill(0);
        directions.forEach((dir, i) => dir.subVectors(points[i + 1], points[i]).normalize());
        let deficit = 0, penalty = 0;
        for (let i = 0; i < radii.length; i++) {
          // A shaft can fit while the larger marker at its end still collapses.
          // Move that joint inward by rotating fixed-length links.
          if (jointMargin) {
            const margin = followHinge && i === 1 ? 1.15 * jointMargin : jointMargin;
            const depth = envelope.correction(points[i + 1], margin, inward).length();
            if (depth > .001) {
              const weight = followHinge && i === 1 ? 36 : 8;
              deficit += weight * depth * depth;
              constraint(i, 1, inward.divideScalar(depth), depth, weight);
            }
          }
          const margin = radii[i] * width;
          const clearance = envelope.clearance(points[i], points[i + 1], margin, witness);
          if (clearance >= margin - 1e-6) {
            sample.copy(points[i]).lerp(points[i + 1], .5);
            if (!requireInternal || envelope.correction(sample, 0, inward).lengthSq() === 0) continue;
          }
          const nearest = THREE.MathUtils.clamp(witness.sub(points[i]).dot(directions[i]) / lengths[i], 0, 1);
          const divisions = i === 0 ? 16 : 8;
          for (let j = 0; j <= divisions + 1; j++) {
            const t = j > divisions ? nearest : j / divisions;
            sample.copy(points[i]).lerp(points[i + 1], t);
            const depth = envelope.correction(sample, margin, inward).length();
            if (depth < .001) continue;
            const weight = followHinge ? 40 : 1;
            deficit += weight * depth * depth;
            constraint(i, t, inward.divideScalar(depth), depth, weight);
          }
        }
        for (let i = 1; i <= 4; i++) {
          target.copy(followHinge ? guides[i - 1] : driver[i]);
          const section = followSkin && pass < 4 ? getSections()[i - 1] : undefined;
          if (section?.length) readCenter(skin, section, toHand, target);
          const weight = followHinge ? hingeGuideWeights[i - 1] : section ? 2 : i === 4 ? .25 : .002;
          inward.subVectors(target, points[i]);
          for (let k = 0; k < 3; k++) constraint(i - 1, 1, axes[k], inward.getComponent(k), weight);
          const deviation = points[i].distanceToSquared(followHinge ? guides[i - 1] : driver[i]);
          penalty += deviation * (followHinge ? weight : i === 4 ? .015 : .00025);
        }
        // During a loaded relay, keep the joints inside their moving skin
        // sections without trading a nearly straight DIP for a sharply bent PIP.
        if (followHinge) penalty += hingeResidual(1) + hingeResidual(2);
        const tipOffset = points[4].distanceTo(driver[4]);
        if (tipOffset <= tipBudget && deficit + penalty < bestCost && (!requireInternal || internal(points))) {
          bestCost = deficit + penalty;
          copy(points, best);
        }
        if (!followHinge && deficit < .0001 && tipOffset <= tipBudget) break;
        if (tipOffset > tipBudget * .8) {
          inward.subVectors(driver[4], points[4]).normalize();
          constraint(3, 1, inward, tipOffset - tipBudget * .8, 25);
        }
        if (!followHinge && Math.abs(previous - deficit) < 1e-6) break;
        damping = deficit > previous ? Math.min(8, damping * 2) : Math.max(.012, damping * .72);
        previous = deficit;
        for (let i = 0; i < variables; i++) matrix[i * variables + i] += damping;
        solveStep(matrix, rhs);
        for (let i = 0; i < 4; i++) {
          projected.fromArray(rhs, 3 * i).clampLength(0, .14 * lengths[i]);
          directions[i].multiplyScalar(lengths[i]).add(projected).setLength(lengths[i]);
          points[i + 1].copy(points[i]).add(directions[i]);
        }
      }
    }
    // When the middle finger takes the second flick, a lower-cost chain
    // can place the hinge too close to the crease. Compare contained chains
    // throughout the solve, before trying the ordinary skin fit.
    optimize(1.12, false, followHinge);
    if (followHinge && internal(best) && Number.isFinite(bestCost)) {
      copy(best, points);
      return;
    }
    if (bestCost > 2) {
      copy(driver, points);
      optimize(1.12, true);
    }
    if (jointMargin && bestCost > 1) {
      fitFromSkin();
      optimize(1.12);
    }
    if (!Number.isFinite(bestCost) || !internal(best)) {
      // Preserve the ordinary fit unless the alternate pose clears every
      // shaft. Retain full width where possible, with room for a narrower
      // stroke in a deep web crease.
      bestCost = Infinity;
      fitFromSkin();
      optimize(1.12, false, true);
      if (!Number.isFinite(bestCost)) {
        copy(best, points);
        optimize(.45, false, true);
      }
    }
    copy(best, points);
  };
}
