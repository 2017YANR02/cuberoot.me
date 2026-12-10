import { DirectionalLight, Group, HemisphereLight, type Camera, type Object3D, type Scene, type WebGLRenderer } from 'three';

/** The reference light used to inspect the MANO skin and nail surfaces. */
export function createHandLighting(): Group {
  const lights = new Group();
  const key = new DirectionalLight(0xffffff, 2);
  key.position.set(250, 500, 400);
  lights.add(new HemisphereLight(0xffffff, 0xb3b0af, 2.2), key, key.target);
  return lights;
}

/** Draw the skin with its reference light. The puzzle retains its own lights,
 * exposure and depth relationship to the fingers in either camera. */
export function renderWithHandLighting(renderer: WebGLRenderer, scene: Scene, camera: Camera,
  hand: Object3D, lighting: Group): void {
  const background = scene.background;
  const autoClear = renderer.autoClear;
  const hidden: Object3D[] = [];
  const hide = (object: Object3D) => {
    if (object.visible) { hidden.push(object); object.visible = false; }
  };
  const restoreVisibility = () => {
    for (const object of hidden) object.visible = true;
    hidden.length = 0;
  };
  try {
    // Draw the puzzle first so the hand skeleton's stencil mask respects the
    // cube depth. The rig's existing fill lights still reach the puzzle.
    for (const object of hand.children) if (!('isLight' in object)) hide(object);
    renderer.render(scene, camera);
    restoreVisibility();

    for (const object of scene.children) if (object !== hand) hide(object);
    scene.add(lighting);
    scene.background = null;
    renderer.autoClear = false;
    renderer.render(scene, camera);
  } finally {
    if (lighting.parent === scene) scene.remove(lighting);
    restoreVisibility();
    renderer.autoClear = autoClear;
    scene.background = background;
  }
}
