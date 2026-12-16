import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Side } from '../types.ts';

export interface PlaybackFrame {
  time: number;
  duration: number;
  index: number;
}
type Disposable = { dispose(): void };
export interface Cubie {
  origin: number[];
  obj: THREE.Mesh<THREE.BufferGeometry, THREE.Material[]>;
}
export type Cubies = Cubie[] & { statics?: Cubie[]; palette?: Record<string, number[]> };

// Both the legacy vertex viewer and the current pose viewer use the same WebGL lifecycle.
export abstract class Viewer {
  readonly element: HTMLElement;
  readonly onTime: (frame: PlaybackFrame) => void;
  readonly onStatus: (message: string) => void;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls;
  private resize: ResizeObserver;
  private frame: number;
  private last: number;
  private ready: Promise<void> | null = null;
  protected initializationResources: Set<Disposable> | null = null;
  protected normalGeometries: Record<string, THREE.BufferGeometry> = {};
  protected generation = 0;
  protected hands: Partial<Record<Side, THREE.Mesh>> = {};
  pitch!: number[];
  rotationCaption: HTMLElement | null = null;
  cubies: Cubies = [];
  time: number;
  duration = 0;
  speed: number;
  playing: boolean;
  disposed: boolean;
  visible: boolean;
  needsRender: boolean;
  abstract initialize(): Promise<void>;
  abstract draw(time: number): void;
  constructor(element: HTMLElement, onTime: Viewer['onTime'], onStatus: Viewer['onStatus']) {
    this.element = element;
    this.onTime = onTime;
    this.onStatus = onStatus;
    this.time = 0;
    this.speed = 1;
    this.playing = false;
    this.disposed = false;
    this.visible = true;
    this.needsRender = true;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f0f3f5');
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.005, 100);
    this.camera.position.set(1.35, 1.0, 3.0);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(this.renderer.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0, 0);
    this.controls.addEventListener('change', () => {
      this.needsRender = true;
    });
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x7f8ba0, 2.4));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(2, 3, 4);
    this.scene.add(light);
    const fill = new THREE.DirectionalLight(0xffffff, 1);
    fill.position.set(-2, 0, -3);
    this.scene.add(fill);
    this.resize = new ResizeObserver(() => {
      const w = element.clientWidth,
        h = element.clientHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.needsRender = true;
    });
    this.resize.observe(element);
    this.last = performance.now();
    this.animate = this.animate.bind(this);
    this.frame = requestAnimationFrame(this.animate);
  }
  async ensureReady() {
    if (this.disposed) throw Error('3D viewer is disposed');
    if (!this.ready) {
      const before = new Set(this.scene.children);
      this.initializationResources = new Set();
      const pending = Promise.resolve()
        .then(() => this.initialize())
        .then(() => {
          if (this.disposed) {
            this.cleanupInitialization(before);
            throw Error('3D viewer is disposed');
          }
          this.initializationResources = null;
        })
        .catch((error) => {
          this.cleanupInitialization(before);
          if (this.ready === pending) this.ready = null;
          throw error;
        });
      this.ready = pending;
    }
    return this.ready;
  }
  cleanupInitialization(before: Set<THREE.Object3D>) {
    const resources = new Set(this.initializationResources || []);
    for (const object of [...this.scene.children])
      if (!before.has(object)) {
        this.scene.remove(object);
        const collect = (node: THREE.Object3D) => {
          if (!(node instanceof THREE.Mesh)) return;
          resources.add(node.geometry);
          const materials: THREE.Material[] = Array.isArray(node.material) ? node.material : [node.material];
          for (const material of materials) {
            if ('map' in material && material.map instanceof THREE.Texture) resources.add(material.map);
            resources.add(material);
          }
        };
        if (object.traverse) object.traverse(collect);
        else collect(object);
      }
    for (const geometry of Object.values(this.normalGeometries || {})) resources.add(geometry);
    for (const resource of resources) resource.dispose?.();
    this.rotationCaption?.remove();
    this.rotationCaption = null;
    this.hands = {};
    this.cubies = [];
    this.normalGeometries = {};
    this.initializationResources = null;
  }
  seek(time: number) {
    this.time = Math.max(0, Math.min(this.duration || 0, time));
    this.draw(this.time);
  }
  animate(now: number) {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.playing) {
      this.time = Math.min(this.duration, this.time + dt * this.speed);
      this.draw(this.time);
      if (this.time >= this.duration) this.playing = false;
    }
    if (this.disposed) return;
    if (this.visible !== false && !globalThis.document?.hidden) {
      const changed = this.controls.update();
      if (this.needsRender || changed || this.playing) {
        this.renderer.render(this.scene, this.camera);
        this.needsRender = false;
      }
    }
    this.frame = requestAnimationFrame(this.animate);
  }
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.element.replaceChildren();
  }
}
