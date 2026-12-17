import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Widths are multiples of one physical cube. Leave the backdrop to the site theme. */
export function createStudio(canvas: HTMLCanvasElement, shadows: boolean) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = .97;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(25, 1, .035, 90);
  const room = new RoomEnvironment();
  const generator = new T.PMREMGenerator(renderer);
  const environment = generator.fromScene(room, .025);
  generator.dispose();
  room.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .34;

  const key = new T.DirectionalLight(0xfff9f4, 1.72);
  key.position.set(-2.7, 8, 3.2);
  const rim = new T.DirectionalLight(0xd5e6ff, 1.06);
  rim.position.set(5, 3.5, -4);
  const sky = new T.HemisphereLight(0xf4f8ff, 0xe3d6c6, .73);
  scene.add(key, rim, sky);

  if (shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    key.castShadow = true;
    key.shadow.mapSize.setScalar(window.innerWidth < 650 ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 17 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = .002;
    key.shadow.bias = -.00023;
    key.shadow.radius = 16;
  }

  function dispose() {
    key.dispose();
    rim.dispose();
    sky.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { scene, camera, renderer, dispose };
}
