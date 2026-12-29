import * as THREE from 'three';
import { BundVisit } from './space-bund-visit';
import { BundWalk, hotelAtView } from './space-bund-walk';
import { isTourStart, walkTours, type TourStart } from './space-bund-trails';
import {
  companyWalkStart,
  walkFloor,
  walkStep,
  type RoomStyle,
  type Vec3,
  type WalkObstacle,
} from './space-state';

/** Follow the same authored walk sites as the city collision index. */
export type FirstPersonSite = NonNullable<ReturnType<typeof hotelAtView>>;

export type FirstPersonDomain = 'indoor' | 'outdoor' | 'mixed';

export type FirstPersonRoute = {
  key: TourStart;
  zh: string;
  en: string;
  domain: FirstPersonDomain;
  site: FirstPersonSite;
};

const indoorRoutes = new Set<TourStart>(['astorGate', 'westBundLuminaLink']);
const mixedRoutes = new Set<TourStart>([
  'regentDoor', 'regentRoom', 'suzhouQuay', 'redHallSteps', 'receptionEntry',
  'westBundGate2Entry', 'westBundMediaSpiral', 'bundShiliupuPortBoard',
]);

function routeDomain(key: TourStart): FirstPersonDomain {
  if (indoorRoutes.has(key)) return 'indoor';
  if (mixedRoutes.has(key)) return 'mixed';
  return 'outdoor';
}

function routeSite(key: TourStart): FirstPersonSite {
  const site = hotelAtView(key, true);
  if (!site) throw new Error(`No first-person site for ${key}`);
  return site;
}

/**
 * Immutable route metadata. Geometry remains owned by the existing trail and
 * collision modules, so this list cannot drift from the shipped walk tours.
 */
export const FIRST_PERSON_ROUTES: readonly FirstPersonRoute[] = Object.freeze(
  walkTours.map(item => Object.freeze({
    ...item,
    domain: routeDomain(item.key),
    site: routeSite(item.key),
  })),
);

export function firstPersonRoutes(): readonly FirstPersonRoute[] {
  return FIRST_PERSON_ROUTES;
}

export function firstPersonRoute(key: string): FirstPersonRoute | undefined {
  if (!isTourStart(key)) return undefined;
  return FIRST_PERSON_ROUTES.find(item => item.key === key);
}

/** Resolve the same site selection used by the city scene without entering a mode. */
export function firstPersonSiteForView(view: string, inside = false): FirstPersonSite | undefined {
  return hotelAtView(view, inside);
}

export type FirstPersonPose = {
  /** Collision foot point, in the scene's world coordinates. */
  foot: Vec3;
  /** Eye point, normally 1.65 m above foot. */
  eye: Vec3;
  /** Horizontal viewing direction. */
  heading: Vec3;
};

export type NavigationInput = {
  /** Forward is relative to the current camera heading. */
  forward?: number;
  /** Right is relative to the current camera heading. */
  right?: number;
  /** Metres per second. */
  speed?: number;
};

export type NavigationTick = {
  pose: FirstPersonPose;
  moved: boolean;
  blocked: boolean;
  guided: boolean;
  done: boolean;
  stride: number;
};

const PERSON_HEIGHT = 1.65;
const DEFAULT_SPEED = 1.35;
const MAX_DT = .1;
const TARGET_DISTANCE = 2.5;

function horizontalDirection(camera: THREE.PerspectiveCamera, fallback = new THREE.Vector3(0, 0, -1)) {
  const direction = camera.getWorldDirection(new THREE.Vector3()).setY(0);
  return direction.lengthSq() > 1e-8 ? direction.normalize() : fallback.clone();
}

function poseFromFoot(foot: Vec3, heading: THREE.Vector3): FirstPersonPose {
  const flat = heading.clone().setY(0);
  if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
  else flat.normalize();
  return {
    foot: [foot[0], foot[1], foot[2]],
    eye: [foot[0], foot[1] + PERSON_HEIGHT, foot[2]],
    heading: [flat.x, 0, flat.z],
  };
}

/**
 * Adapter over the real Shanghai walk collision index.
 *
 * It is deliberately independent of SpaceScene. A caller supplies the city
 * root and camera, then can use the same walkable triangles for a rehearsal,
 * a film camera, or a future UI without changing the main route controller.
 */
export class CityFirstPersonNavigator {
  readonly floor: BundWalk;
  readonly site: FirstPersonSite;
  private foot: Vec3;
  private heading: THREE.Vector3;
  private guided?: BundVisit;
  private readonly target = new THREE.Vector3();

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    root: THREE.Object3D,
    site: FirstPersonSite,
    eyeHeight = camera.position.y,
  ) {
    this.site = site;
    this.floor = new BundWalk(root, site, eyeHeight);
    this.heading = horizontalDirection(camera);
    this.foot = [camera.position.x, camera.position.y - PERSON_HEIGHT, camera.position.z];
  }

  get guidedActive() {
    return !!this.guided;
  }

  get pose(): FirstPersonPose {
    const pose = poseFromFoot(this.foot, this.heading);
    if (this.guided) pose.eye[1] = this.camera.position.y;
    return pose;
  }

  /**
   * Snap a view onto the nearest real floor while retaining the requested
   * horizontal heading. This rejects furniture, water, and blocked starts.
   */
  standAt(eye: THREE.Vector3, heading = this.camera.getWorldDirection(new THREE.Vector3())): boolean {
    const flat = heading.clone().setY(0);
    if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
    const standing = this.floor.stand(eye, flat.normalize());
    if (!standing) return false;
    this.foot = standing;
    this.heading.copy(flat);
    this.guided = undefined;
    this.syncCamera();
    this.target.copy(this.camera.position).add(heading.lengthSq() > 1e-8 ? heading : flat);
    this.camera.lookAt(this.target);
    return true;
  }

  /** Move by a world-space horizontal delta, with stair and headroom checks. */
  move(dx: number, dz: number): NavigationTick {
    const before = this.foot;
    const next = this.floor.move(before, dx, dz);
    this.foot = next;
    this.syncCamera();
    const moved = Math.hypot(next[0] - before[0], next[2] - before[2]) > .0001;
    return {
      pose: this.pose,
      moved,
      blocked: !moved && Math.hypot(dx, dz) > .0001,
      guided: false,
      done: false,
      stride: moved ? Math.hypot(next[0] - before[0], next[2] - before[2]) : 0,
    };
  }

  /** Advance manual input in camera-relative coordinates. */
  step(input: NavigationInput = {}, dt = 1 / 60): NavigationTick {
    if (this.guided) return this.tickGuided(dt);
    this.heading.copy(horizontalDirection(this.camera, this.heading));
    const forward = Number.isFinite(input.forward) ? input.forward! : 0;
    const right = Number.isFinite(input.right) ? input.right! : 0;
    const speed = Number.isFinite(input.speed) ? Math.max(0, input.speed!) : DEFAULT_SPEED;
    const length = Math.hypot(forward, right);
    if (!length || !speed || dt <= 0) return {
      pose: this.pose,
      moved: false,
      blocked: false,
      guided: false,
      done: false,
      stride: 0,
    };
    const amount = Math.min(dt, MAX_DT) * speed / Math.max(1, length);
    const side = new THREE.Vector3(-this.heading.z, 0, this.heading.x);
    return this.move(
      (this.heading.x * forward + side.x * right) * amount,
      (this.heading.z * forward + side.z * right) * amount,
    );
  }

  beginGuided(key: TourStart): void {
    const route = firstPersonRoute(key);
    if (!route) throw new Error(`Unknown first-person route ${key}`);
    if (route.site !== this.site) throw new Error(`Route ${key} belongs to ${route.site}, not ${this.site}`);
    this.guided = new BundVisit(this.floor, this.camera, key);
    this.target.copy(this.camera.position).addScaledVector(this.heading, TARGET_DISTANCE);
  }

  stopGuided(): void {
    if (!this.guided) return;
    this.guided = undefined;
    this.syncCamera();
  }

  tickGuided(dt = 1 / 60): NavigationTick {
    if (!this.guided) return this.step({}, dt);
    const before = this.foot;
    const result = this.guided.tick(Math.min(Math.max(dt, 0), MAX_DT), this.camera, this.target);
    this.foot = this.guided.standingFoot;
    this.heading.copy(horizontalDirection(this.camera, this.heading));
    if (result.done) this.stopGuided();
    const moved = Math.hypot(this.foot[0] - before[0], this.foot[2] - before[2]) > .0001;
    return {
      pose: this.pose,
      moved,
      blocked: result.done && result.stride > 0 && !moved,
      guided: true,
      done: result.done,
      stride: result.stride,
    };
  }

  private syncCamera() {
    // Horizontal movement must keep the caller's pitch, including on stairs.
    this.camera.position.set(this.foot[0], this.foot[1] + PERSON_HEIGHT, this.foot[2]);
  }
}

export type RoomFirstPersonOptions = {
  style: RoomStyle;
  obstacles: readonly WalkObstacle[];
  foot: Vec3;
  eyeHeight?: number;
};

/** Lightweight room adapter for non-city indoor scenes. */
export class RoomFirstPersonNavigator {
  private foot: Vec3;
  private heading = new THREE.Vector3(0, 0, -1);
  private readonly eyeHeight: number;

  constructor(private readonly options: RoomFirstPersonOptions) {
    this.eyeHeight = options.eyeHeight ?? PERSON_HEIGHT;
    const [x, y, z] = options.foot;
    const floor = walkFloor(x, z, y, options.style);
    const standing: Vec3 | null = floor === null ? null : options.style === 'company'
      ? companyWalkStart(x, z, options.obstacles) : [x, floor, z];
    if (!standing) throw new Error('Room start is not walkable');
    this.foot = standing;
  }

  get pose(): FirstPersonPose {
    const pose = poseFromFoot(this.foot, this.heading);
    pose.eye[1] = this.foot[1] + this.eyeHeight;
    return pose;
  }

  setHeading(direction: THREE.Vector3): void {
    const flat = direction.clone().setY(0);
    if (flat.lengthSq() > 1e-8) this.heading.copy(flat.normalize());
  }

  move(dx: number, dz: number): NavigationTick {
    const before = this.foot;
    this.foot = walkStep(this.foot, dx, dz, this.options.style, this.options.obstacles);
    const moved = Math.hypot(this.foot[0] - before[0], this.foot[2] - before[2]) > .0001;
    return {
      pose: this.pose,
      moved,
      blocked: !moved && Math.hypot(dx, dz) > .0001,
      guided: false,
      done: false,
      stride: moved ? Math.hypot(this.foot[0] - before[0], this.foot[2] - before[2]) : 0,
    };
  }

  step(input: NavigationInput = {}, dt = 1 / 60): NavigationTick {
    const forward = Number.isFinite(input.forward) ? input.forward! : 0;
    const right = Number.isFinite(input.right) ? input.right! : 0;
    const speed = Number.isFinite(input.speed) ? Math.max(0, input.speed!) : DEFAULT_SPEED;
    const length = Math.hypot(forward, right);
    if (!length || !speed || dt <= 0) return {
      pose: this.pose,
      moved: false,
      blocked: false,
      guided: false,
      done: false,
      stride: 0,
    };
    const amount = Math.min(dt, MAX_DT) * speed / Math.max(1, length);
    const side = new THREE.Vector3(-this.heading.z, 0, this.heading.x);
    return this.move(
      (this.heading.x * forward + side.x * right) * amount,
      (this.heading.z * forward + side.z * right) * amount,
    );
  }
}

export { PERSON_HEIGHT as FIRST_PERSON_EYE_OFFSET };
