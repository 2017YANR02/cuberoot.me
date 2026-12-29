import type { PerspectiveCamera, Vector3 } from 'three';
import { sampleX5Walkthrough, X5_WALKTHROUGH_DURATION } from './space-x5-walkthrough';
import { tourFootfall, type ShoeContact } from './space-company-sound';

// Advance in the scene's own animation loop. No extra timer, video download
// or accumulating deltas in React. Seeking also works while rendering is idle.
export class CompanyTour {
  readonly duration = X5_WALKTHROUGH_DURATION;
  private elapsed = 0;
  private previous?: number;
  private speed = 1;
  private playing = true;
  footfall?: ShoeContact;
  get active() { return this.playing; }
  awaitingGesture = typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === false;
  private listeners = new Set<() => void>();
  private state = { seconds: 0, playing: true, speed: 1 };
  constructor(private invalidate: () => void) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  snapshot = () => this.state;

  acceptGesture() {
    if (!this.awaitingGesture) return;
    this.awaitingGesture = false;
    this.publish(true);
  }

  private publish(force = false) {
    if (!force && this.playing && Math.abs(this.state.seconds - this.elapsed) < 1 / 12) return;
    this.state = { seconds: this.elapsed, playing: this.playing, speed: this.speed };
    this.listeners.forEach(listener => listener());
  }

  suspend() {
    this.previous = undefined;
    this.footfall = undefined;
  }

  toggle() {
    if (this.elapsed >= this.duration) this.elapsed = 0;
    this.playing = !this.playing;
    this.changed();
  }

  seek(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    this.elapsed = Math.max(0, Math.min(seconds, this.duration));
    if (this.elapsed === this.duration) this.playing = false;
    this.changed();
  }

  changeSpeed() {
    this.speed = this.speed === 2 ? .5 : this.speed + .5;
    this.changed();
  }

  private changed() {
    this.suspend();
    this.publish(true);
    this.invalidate();
  }

  tick(now: number, camera: PerspectiveCamera, target: Vector3) {
    this.footfall = undefined;
    if (this.playing && this.previous !== undefined) {
      // Bound a single frame after shader warmup, GC or a background tab.
      const dt = Math.min(.12, Math.max(0, (now - this.previous) / 1000));
      const from = this.elapsed;
      this.elapsed = Math.min(this.duration, from + dt * this.speed);
      this.footfall = tourFootfall(from, this.elapsed);
      if (this.elapsed >= this.duration) this.playing = false;
    }
    this.previous = now;
    const pose = sampleX5Walkthrough(this.elapsed);
    camera.position.fromArray(pose.position);
    target.fromArray(pose.target);
    camera.lookAt(target);
    if (camera.fov !== pose.fov) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
    if (this.playing || this.state.playing) this.publish();
    return this.playing;
  }
}
