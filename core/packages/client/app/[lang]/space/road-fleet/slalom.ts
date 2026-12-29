import type { FleetModel } from './kit';

const foot = .24; // Circumscribed radius of the octagonal rubber foot.
const epsilon = 1e-9; // Allow for roundoff at exact metre and second boundaries.
const pattern = [0, -1, 1, -1, 1, -1, 1, 0];

type Cone = { x: number; z: number; impact: number | null; heading: number; slide: number };
type Pose = { x: number; z: number; yaw: number };
type Gate = { x: number; z: number; crossed: boolean; clipped: boolean; passed: boolean };

const centreDistance = (model: FleetModel) => model === 'u9x' ? 550 : 280;

/** Closed pad handling exercise. World metres, -Z out, left turns positive.
 * The same gate and stop-box coordinates feed scoring, rendering and guidance.
 * Knocking over a flexible cone spoils a gate but cannot stop a tonne of car. */
export class Slalom {
  readonly gates: Gate[];
  readonly cones: Cone[] = [];
  readonly box: { z: number; length: number; width: number };
  readonly distance: number;
  readonly halfLength: number;
  readonly halfWidth: number;
  next = 0;
  passed = 0;
  hits = 0;
  lastHit: Cone | null = null;
  limiter = true;
  peakG = 0;
  result: number | null = null;
  inside = false;
  wet = false;
  private stoppedAt: number | null = null;
  private readonly ev: boolean;
  private readonly ballast: boolean;

  constructor(model: FleetModel, ballast: boolean, halfLength: number, halfWidth: number) {
    const ev = this.ev = model === 'u9x';
    this.ballast = ballast;
    this.distance = centreDistance(model);
    this.box = { z: -this.distance, width: 6, length: ev ? 12 : 10 };
    this.halfLength = halfLength;
    this.halfWidth = halfWidth;
    const radius = (ev ? 3.7 : 3.5) + foot;
    this.gates = pattern.map((side, i) => {
      const x = side * (ev ? 4 : 3.2), z = ev ? -50 - i * 60 : -30 - i * 30;
      for (const sign of [-1, 1]) this.cones.push({ x: x + sign * radius, z, impact: null, heading: 0, slide: 0 });
      return { x, z, crossed: false, clipped: false, passed: false };
    });
  }

  reset() {
    for (const cone of this.cones) cone.impact = null;
    for (const gate of this.gates) gate.passed = gate.clipped = gate.crossed = false;
    this.passed = this.next = this.hits = this.peakG = 0;
    this.lastHit = null;
    this.stoppedAt = this.result = null;
    this.inside = false;
  }

  get pace() { return this.ev ? this.wet ? 55 : 70 : this.wet ? 22 : 25; }

  // Unlike the 12 km straight, this exercise never brakes for the driver.
  // Two-stage cue: leave time to react, then mark the actual pedal point.
  stopCue(speed: number) {
    const v = Math.max(0, speed);
    const a = this.ev ? this.wet ? 7.05 : 13.25 : this.wet ? 4.17 : this.ballast ? 4.65 : 5.12;
    return v * v / (2 * a) + .35 * v;
  }

  step(oldX: number, oldZ: number, vehicle: Pose, speed: number, lateral: number, time: number, dt: number, animationTime: number) {
    if (this.result !== null) return;
    const { x, z, yaw } = vehicle;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const sx = Math.abs(s), cz = Math.abs(c);
    const spanZ = this.halfLength * cz + this.halfWidth * sx;
    this.peakG = Math.max(this.peakG, Math.abs(lateral) / 9.81);
    // Each 1/240 s step advances at most 0.59 m at record speed. Extend
    // the oriented body along its actual travel so a corner cannot tunnel
    // through a base. Use the swept width for contact, not gate passage.
    const dx = x - oldX, dz = z - oldZ;
    const forward = -(dx * s + dz * c);
    const ax = this.halfWidth + Math.abs(dx * c - dz * s) / 2;
    const az = this.halfLength + Math.abs(forward) / 2;
    for (let i = 0; i < this.gates.length; ++i) {
      const gate = this.gates[i];
      if (Math.abs(gate.z - z) > spanZ + foot + 1) continue;
      for (let j = 2 * i; j < 2 * i + 2; j++) {
        const cone = this.cones[j];
        if (cone.impact !== null) continue;
        const u = cone.x - x + dx / 2, v = cone.z - z + dz / 2;
        const local = u * c - v * s;
        // A round foot must reach the corner, not just both extended edges.
        const gapX = Math.max(0, Math.abs(local) - ax);
        const gapZ = Math.max(0, Math.abs(u * s + v * c) - az);
        if (gapX * gapX + gapZ * gapZ > (foot + epsilon) ** 2) continue;
        cone.impact = animationTime;
        // Deflect off the nearer corner. The rubber foot loses momentum
        // rapidly on pavement; cap the impulse a soft cone can receive.
        cone.heading = Math.atan2(dx, -dz) + Math.sign(local * (forward || 1)) * .5;
        cone.slide = Math.min(5.6, Math.abs(speed) * .43);
        ++this.hits;
        this.lastHit = cone;
        if (gate.passed) { --this.passed; gate.passed = false; }
        gate.clipped = true;
      }
      if (i !== this.next) continue;
      if (oldZ > gate.z && z <= gate.z) {
        const across = oldX + dx * (gate.z - oldZ) / (z - oldZ);
        // The final braking step can cross the line and end at zero speed.
        gate.crossed = forward > 0 && c > 0 && Math.abs(across - gate.x) < this.cones[2*i + 1].x - gate.x;
      }
      if (z > gate.z) gate.crossed = false;
      // Credit only after the trailing corner has cleared both bases.
      if (z + spanZ + foot < gate.z) {
        if (gate.crossed && !gate.clipped) { gate.passed = true; this.passed++; }
        this.next++;
      }
    }

    const spanX = this.halfLength * sx + this.halfWidth * cz;
    this.inside = this.next === this.gates.length && c > 0
      && Math.abs(x) + spanX <= this.box.width / 2 + epsilon
      && Math.abs(z - this.box.z) + spanZ <= this.box.length / 2 + epsilon;
    // Count a full stationary half-second, excluding the last moving step.
    if (!this.inside || speed || !time) this.stoppedAt = null;
    else {
      this.stoppedAt ??= dx || dz ? time : time - dt;
      if (time - this.stoppedAt + epsilon >= .5) this.result = this.stoppedAt;
    }
  }
}
