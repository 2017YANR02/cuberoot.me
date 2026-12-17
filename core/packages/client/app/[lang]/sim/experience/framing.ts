import * as T from 'three';

const { lerp, degToRad, clamp, smoothstep: ease } = T.MathUtils;

export type Frame = [
  time: number, x: number, y: number, z: number,
  heading: number, elevation: number, width: number, height: number,
];

export type Orbit = { yaw: number; pitch: number; zoom: number };
export const centerView: Orbit = { yaw: 0, pitch: 0, zoom: 1 };

export function frameAt(t: number, path: Frame[]) {
  const index = path.findIndex(f => f[0] >= t);
  if (index <= 0) return index === 0 ? path[0] : path[path.length - 1];
  const a = path[index - 1], b = path[index];
  const u = ease(t, a[0], b[0]);
  return a.map((n, i) => lerp(n, b[i], u)) as Frame;
}

export function frameCamera(camera: T.PerspectiveCamera, aim: T.Vector3, orbit: Orbit,
  yaw: number, pitch: number, width: number, height: number) {
  const elevation = clamp(degToRad(pitch) + orbit.pitch, -1.569, 1.569);
  const azimuth = degToRad(yaw) + orbit.yaw;
  const distance = Math.max(width / camera.aspect, height) / (2 * Math.tan(degToRad(camera.fov / 2)) * orbit.zoom);
  // The whole kit needs a long camera distance on a narrow phone. Keep the
  // paper print and the surface underneath distinct in the depth buffer.
  camera.near = Math.max(.015, distance * .06);
  camera.far = Math.max(40, distance + 12);
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, azimuth).add(aim);
  camera.lookAt(aim);
  return elevation;
}

export function fitViewport(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, w: number, h: number) {
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.sqrt(2450000 / (w * h))));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
