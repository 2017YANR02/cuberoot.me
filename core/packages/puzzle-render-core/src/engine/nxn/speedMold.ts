import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

// All lengths are in millimetres. The cut is the distance from the cube
// centre to the OUTER slice boundary, also used for dragging and shading.
// Shell profiles and internal clearances are visual approximations.
export const speedDimensions = {
  2: { half: 25.5, cut: 0,    gap: 0.30, cap: 4.70, rim: 0.77, shoulder: 1.98, corner: 6.80, wing: 0,    center: 0 },
  3: { half: 28,   cut: 28 / 3, gap: 0.27, cap: 1.26, rim: 0.48, shoulder: 1.26, corner: 1.45, wing: 4.90, center: 5.86 },
  4: { half: 30,   cut: 14.4, gap: 0.30, cap: 3.55, rim: 0.53, shoulder: 1.31, corner: 3.15, wing: 5.42, center: 3.03 },
  // Measured overall sizes. The pitch ratios are estimated from front views
  // of the GAN562, AoShi V4 and AoFu V5, including their wider outer layers.
  5: { half: 31, cut: 17.4, gap: 0.25, cap: 3.25, rim: 0.45, shoulder: 1.16, corner: 2.75, wing: 3.76, center: 2.69 },
  6: { half: 30.75, cut: 17.6, gap: 0.25, cap: 2.95, rim: 0.39, shoulder: 1.10, corner: 2.42, wing: 2.79, center: 2.01 },
  7: { half: 31, cut: 18.25, gap: 0.25, cap: 2.70, rim: 0.34, shoulder: 1.04, corner: 2.18, wing: 2.32, center: 1.62 },
  // Galaxy 8M / 9M ball-core envelopes. Widths estimated from straight-on
  // views (roughly 1.8 outer-to-inner pitch), not evenly spaced facelets.
  8: { half: 34, cut: 21.25, gap: 0.21, cap: 2.6, rim: 0.34, shoulder: 1.11, corner: 2.32, wing: 1.38, center: 1.16 },
  9: { half: 36.5, cut: 23.8, gap: 0.21, cap: 2.6, rim: 0.33, shoulder: 1.10, corner: 2.23, wing: 1.36, center: 1.14 },
} as const;

export const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export const axes = [X, Y, Z];

// surface.x is X/Y/Z ABS (0–2), POM, graphite, steel, anodised core, magnet,
// textured contact pad or a split line. surface.y is baked cavity occlusion.
export const POM = 3, GRAPHITE = 4, STEEL = 5, TEAL = 6, MAGNET = 7, PAD = 8, SEAM = 9;
/** Undecorated plastic under an adhesive face. Distinct from all hardware IDs. */
export const LABEL_BASE = 512;
// Latches underneath an optically clear tile, in X/Y/Z pigment order.
export const LATCH = 513;
export const BRUSHED = 10, RESIN = 11, BLACK_PAD = 12, VIOLET_RESIN = 13;

// Positive IDs from 3 upwards are hardware. A fourth ABS injection (FTO
// corners) uses -1, keeping all paints in the shader's surface.x < 2.5 range.
export function paintSurface(channel: number) {
  return channel < 3 ? channel : 2 - channel;
}

export class Mold {
  private position: number[] = [];
  private normal: number[] = [];
  private surface: number[] = [];
  private rimDistance: number[] = [];
  private triangles: number[] = [];
  get vertexCount() { return this.surface.length / 2; }
  private a = new Vector3();
  private b = new Vector3();
  private n = new Vector3();

  vertex(p: Vector3, n: Vector3, id: number, light: number, rimDistance = 0): number {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.surface.push(id, light);
    this.rimDistance.push(rimDistance);
    return this.surface.length / 2 - 1;
  }

  triangle(a: number, b: number, c: number): void {
    const p = this.position;
    this.n.fromArray(p, 3 * a);
    const normal = this.a.fromArray(p, 3 * b).sub(this.n)
      .cross(this.b.fromArray(p, 3 * c).sub(this.n));
    if (normal.lengthSq() < 1e-15) return;
    if (normal.dot(this.n.fromArray(this.normal, 3 * a)) < 0) this.triangles.push(a, c, b);
    else this.triangles.push(a, b, c);
  }

  link(a: number[], b: number[], skip?: boolean[]): void {
    for (let j = 0; j < a.length; j++) {
      if (skip?.[j]) continue;
      const k = (j + 1) % a.length;
      this.triangle(a[j], a[k], b[k]);
      this.triangle(a[j], b[k], b[j]);
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.normal, 3));
    g.setAttribute('surface', new Float32BufferAttribute(this.surface, 2));
    g.setAttribute('rimDistance', new Float32BufferAttribute(this.rimDistance, 1));
    g.setIndex(this.triangles);
    g.computeBoundingSphere();
    return g;
  }
}

// Revolve a cross-section around the local travel axis. Adjacent segments have
// independent normals so the fine ridges read even with very soft lighting.
export type Profile = [number, number][];
export function turn(m: Mold, axis: Vector3, id: number, profile: Profile,
                     segments = 24, center = new Vector3(), light = 0.58) {
  const a = axis.clone().cross(Math.abs(axis.y) < 0.9 ? Y : X).normalize();
  const b = axis.clone().cross(a);
  const directions = Array.from({ length: segments }, (_, i) =>
    a.clone().multiplyScalar(Math.cos(i * Math.PI * 2 / segments))
      .addScaledVector(b, Math.sin(i * Math.PI * 2 / segments)));
  for (let j = 1; j < profile.length; j++) {
    const [h0, r0] = profile[j - 1], [h1, r1] = profile[j];
    function row(h: number, r: number) {
      return directions.map(d => {
        const point = center.clone().addScaledVector(axis, h).addScaledVector(d, r);
        const n = d.clone().multiplyScalar(h1 - h0).addScaledVector(axis, r0 - r1).normalize();
        return m.vertex(point, n, id, light);
      });
    }
    m.link(row(h0, r0), row(h1, r1));
  }
}

export function pole(m: Mold, axis: Vector3, offset: Vector3, depth: number) {
  turn(m, axis, POM, [[depth - 0.4, 2.15], [depth - 0.06, 2.15], [depth, 2.04],
    [depth, 1.65], [depth - 0.12, 1.51]], 20, offset);
  turn(m, axis, MAGNET, [[depth - 0.24, 1.57], [depth - 0.075, 1.48], [depth - 0.075, 0]], 20, offset);
}
