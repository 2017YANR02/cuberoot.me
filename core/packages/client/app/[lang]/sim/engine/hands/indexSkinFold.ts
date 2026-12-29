import { BufferAttribute, MathUtils, Vector3 } from 'three';

type Hinge = { offsets: number[]; mobility: number[]; limit: number; cosine: number };

/** Bound the bend between neighbouring faces around the index knuckle and PIP. The
 * reference is the actual flexed grip, including its existing skin folds. */
export class IndexSkinFold {
  private readonly touched: Uint32Array;
  private readonly proximalHinges: Hinge[] = [];
  private readonly pipHinges: Hinge[] = [];
  private readonly knuckleHinges: Hinge[] = [];
  private readonly knuckleFaces: { offsets: number[]; mobility: number[]; minDoubleArea: number }[] = [];
  private readonly points = Array.from({ length: 4 }, () => new Vector3());
  private readonly gradients = Array.from({ length: 4 }, () => new Vector3());
  private readonly edge = new Vector3();
  private readonly ac = new Vector3();
  private readonly ad = new Vector3();
  private readonly cross = new Vector3();

  constructor(faces: BufferAttribute, welded: readonly number[], proximal: Float32Array, intermediate: Float32Array,
    mobile: ReadonlyMap<number, number>, knuckle?: { position: BufferAttribute; center: Vector3; radius: number }) {
    this.touched = new Uint32Array(3 * welded.length);
    const knuckleVertices = new Set<number>();
    const opposite = new Map<number, number>();
    for (let i = 0; i < faces.count; i += 3) {
      if (knuckle) {
        const ids = [0, 1, 2].map(k => welded[faces.getX(i + k)]);
        const mobility = ids.map(id => mobile.get(id * 3) ?? 0);
        if (mobility.some(w => w > 0)) {
          const [a, b, c] = this.points;
          ids.forEach((id, k) => this.points[k].fromBufferAttribute(knuckle.position, id));
          const distance = this.cross.copy(a).add(b).add(c).multiplyScalar(1 / 3).distanceTo(knuckle.center);
          const weight = 1 - MathUtils.smoothstep(distance / knuckle.radius, .65, 1);
          if (weight) {
            ids.forEach(id => knuckleVertices.add(id));
            const area = this.edge.subVectors(b, a).cross(this.ac.subVectors(c, a)).length();
            this.knuckleFaces.push({ offsets: ids.map(id => 3 * id), mobility, minDoubleArea: .68 * area * weight });
          }
        }
      }
      for (let k = 0; k < 3; k++) {
        const a = welded[faces.getX(i + k)], b = welded[faces.getX(i + (k + 1) % 3)];
        // The proximal patch follows the stroke mask. Distal contact
        // vertices are pinned even when they border a moving triangle.
        if (proximal[a] + proximal[b] < .18) continue;
        const c = welded[faces.getX(i + (k + 2) % 3)];
        const key = Math.min(a, b) * welded.length + Math.max(a, b);
        const d = opposite.get(key);
        if (d === undefined) opposite.set(key, c);
        else {
          const offsets = [a, b, c, d].map(vertex => vertex * 3);
          const mobility = offsets.map(offset => mobile.get(offset) ?? 0);
          if (!mobility.some(w => w > 0)) continue;
          const hinge = { offsets, mobility, limit: Math.PI, cosine: -1 };
          this.proximalHinges.push(hinge);
          if (intermediate[a] + intermediate[b] >= .18) this.pipHinges.push(hinge);
        }
      }
    }
    for (const hinge of this.proximalHinges) {
      if (hinge.offsets.slice(0, 2).every(offset => knuckleVertices.has(offset / 3)))
        this.knuckleHinges.push({ ...hinge });
    }
  }

  capture(point: (offset: number) => Vector3, creaseAllowance = Math.PI / 6): void {
    const capture = (hinge: Hinge, allowance: number) => {
      for (let i = 0; i < 4; i++) this.points[i].copy(point(hinge.offsets[i]));
      this.faceNormals();
      hinge.limit = Math.min(Math.PI, this.gradients[2].angleTo(this.gradients[3]) + allowance);
      hinge.cosine = Math.cos(hinge.limit);
    };
    for (const hinge of this.proximalHinges) capture(hinge, creaseAllowance);
    for (const hinge of this.knuckleHinges) capture(hinge, Math.PI / 14);
  }

  // Measure material triangles in the rendered starting grip. The patch
  // boundary stays free to join the surrounding palm as the knuckle opens.
  captureGripArea(faces: BufferAttribute, welded: number[], mobile: ReadonlyMap<number, number>,
    point: (offset: number) => Vector3, fraction: number): void {
    this.knuckleFaces.length = 0;
    const [a, b, c] = this.points;
    for (let i = 0; i < faces.count; i += 3) {
      const offsets = [0, 1, 2].map(k => 3 * welded[faces.getX(i + k)]);
      if (!offsets.every(offset => mobile.has(offset))) continue;
      offsets.forEach((offset, k) => this.points[k].copy(point(offset)));
      const area = this.edge.subVectors(b, a).cross(this.ac.subVectors(c, a)).length();
      this.knuckleFaces.push({ offsets, mobility: offsets.map(offset => mobile.get(offset)!), minDoubleArea: fraction * area });
    }
  }

  // Keep these hot reads and writes monomorphic. The general Vector3 array
  // methods also serve JS arrays and interleaved attributes elsewhere.
  private readPoints(positions: Float32Array, offsets: number[]) {
    for (let k = 0; k < offsets.length; k++) {
      const j = offsets[k];
      this.points[k].set(positions[j], positions[j + 1], positions[j + 2]);
    }
  }

  private displace(positions: Float32Array, offset: number, point: number, step: number) {
    const p = this.points[point].addScaledVector(this.gradients[point], step);
    positions[offset] = p.x;
    positions[offset + 1] = p.y;
    positions[offset + 2] = p.z;
  }

  // Keep the compressive side of the MCP from collapsing into a line. Moving
  // in the face plane retains the crease and leaves the distal contact pinned.
  preserveKnuckleArea(positions: Float32Array, weight: number): void {
    for (let pass = 0; pass < 3; pass++) {
      for (const { offsets, mobility, minDoubleArea } of this.knuckleFaces) {
        const [a, b, c] = this.points;
        this.readPoints(positions, offsets);
        const normal = this.cross.crossVectors(this.edge.subVectors(b, a), this.ac.subVectors(c, a));
        const area = normal.length();
        if (area >= minDoubleArea || area < 1e-12) continue;
        normal.divideScalar(area);
        this.gradients[0].subVectors(b, c).cross(normal);
        this.gradients[1].subVectors(c, a).cross(normal);
        this.gradients[2].subVectors(a, b).cross(normal);
        let denominator = 0;
        for (let k = 0; k < 3; k++) denominator += mobility[k] * this.gradients[k].lengthSq();
        if (!denominator) continue;
        const step = weight * (minDoubleArea - area) / denominator;
        for (let k = 0; k < 3; k++) this.displace(positions, offsets[k], k, step * mobility[k]);
      }
    }
  }

  private faceNormals(): void {
    const [a, b, c, d] = this.points;
    this.edge.subVectors(b, a);
    this.ac.subVectors(c, a);
    this.ad.subVectors(d, a);
    this.gradients[2].crossVectors(this.edge, this.ac);
    this.gradients[3].crossVectors(this.ad, this.edge);
  }

  apply(positions: Float32Array, weight: number, region: 'pip' | 'proximal' | 'knuckle',
    passes = 16, maxStepRatio = Infinity, creaseRange = .09, tighten = 0): void {
    const hinges = region === 'knuckle' ? this.knuckleHinges : region === 'proximal' ? this.proximalHinges : this.pipHinges;
    // Pass zero always checks every hinge. Later passes need only hinges
    // moved by a correction in this or the preceding pass, in original order.
    const touched = this.touched;
    touched.fill(0);
    for (let pass = 0; pass < passes; pass++) {
      let corrected = false;
      for (const hinge of hinges) {
        // Most hinges already satisfy their limit. Read just the three
        // differences for this test, loading the points only for a correction.
        const offsets = hinge.offsets, a = offsets[0], b = offsets[1], c = offsets[2], d = offsets[3];
        if (pass && touched[a] < pass && touched[b] < pass && touched[c] < pass && touched[d] < pass) continue;
        const x = positions[a], y = positions[a + 1], z = positions[a + 2];
        this.edge.set(positions[b] - x, positions[b + 1] - y, positions[b + 2] - z);
        this.ac.set(positions[c] - x, positions[c + 1] - y, positions[c + 2] - z);
        this.ad.set(positions[d] - x, positions[d + 1] - y, positions[d + 2] - z);
        const [qa, qb, qc, qd] = this.gradients;
        qc.crossVectors(this.edge, this.ac);
        qd.crossVectors(this.ad, this.edge);
        const areaC = qc.lengthSq(), areaD = qd.lengthSq(), lengthSq = this.edge.lengthSq();
        if (!areaC || !areaD || !lengthSq) continue;
        const cosine = qc.dot(qd) / Math.sqrt(areaC * areaD);
        const limit = Math.max(0, hinge.limit - tighten);
        if (cosine >= (tighten ? Math.cos(limit) : hinge.cosine)) continue;
        // Gradients of the signed dihedral angle. Distribute the correction
        // over both faces, weighted by each vertex's available mobility.
        const sign = Math.sign(this.edge.dot(this.cross.crossVectors(qd, qc))) || 1;
        const length = Math.sqrt(lengthSq);
        qc.multiplyScalar(length / areaC);
        qd.multiplyScalar(length / areaD);
        const tc = this.ac.dot(this.edge) / lengthSq, td = this.ad.dot(this.edge) / lengthSq;
        qa.copy(qc).multiplyScalar(tc - 1).addScaledVector(qd, td - 1);
        qb.copy(qc).multiplyScalar(-tc).addScaledVector(qd, -td);
        let denominator = 0;
        for (let i = 0; i < 4; i++) denominator += hinge.mobility[i] * this.gradients[i].lengthSq();
        if (!denominator) continue;
        let excess = Math.acos(MathUtils.clamp(cosine, -1, 1)) - limit;
        if (Number.isFinite(maxStepRatio)) {
          // Engage the crease correction gradually, then ease into its angular
          // cap. Both joins have continuous slope as the fingers change load.
          if (excess < creaseRange) excess *= (excess / creaseRange) * (2 - excess / creaseRange);
          if (excess > .35 - creaseRange && excess < .35 + creaseRange)
            excess = .35 - (.35 + creaseRange - excess) ** 2 / (4 * creaseRange);
        }
        let step = -sign * Math.min(.35, excess) * weight / denominator;
        if (Number.isFinite(maxStepRatio)) {
          // A crease next to a pinned vertex can have very little movable
          // surface. Bound its displacement in units of this material edge.
          let maxTravelSq = 0;
          for (let i = 0; i < 4; i++)
            maxTravelSq = Math.max(maxTravelSq, (hinge.mobility[i] * step) ** 2 * this.gradients[i].lengthSq());
          const limit = maxStepRatio * length;
          if (maxTravelSq > limit * limit) step *= limit / Math.sqrt(maxTravelSq);
        }
        this.readPoints(positions, hinge.offsets);
        for (let i = 0; i < 4; i++) {
          if (hinge.mobility[i]) this.displace(positions, offsets[i], i, step * hinge.mobility[i]);
        }
        touched[a] = touched[b] = touched[c] = touched[d] = pass + 1;
        corrected = true;
      }
      if (!corrected) break;
    }
  }
}
