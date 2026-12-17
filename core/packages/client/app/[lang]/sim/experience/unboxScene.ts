import { fitViewport, frameAt, frameCamera, type Frame, type Orbit } from './framing';
export { centerView, type Orbit } from './framing';
import * as T from 'three';
import type { FactoryChoice } from '../factorySelection';
import { createSampleCube } from './sampleCube';
import { createGan16Pack } from './pack';
import { createStudio } from './studio';
import { createInspection, type DetailPose } from './inspection';

export const duration = 15.4;
export const layTime = 12.52;
const { lerp, clamp } = T.MathUtils;

function ease(t: number, a: number, b: number) {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

function shots(h: number, long: boolean): Frame[] {
  const tall = h > 2;
  const front = tall ? 3.68 : 3.03;
  return [
    [0, 0, h / 2, 0, -21, tall ? 13 : 14, 3.4, tall ? 3.41 : 2.62],
    [.51, 0, h / 2, 0, -17, tall ? 17 : 16, 3.4, tall ? 3.46 : 2.7],
    [1.24, 0, h / 2, 0, -21, tall ? 28 : 44, 3.45, front],
    [2, 0, h * .73, 0, -17, 43, 4, 4.25],
    [2.68, 0, h - .14, 0, -7, 64, 3.15, 2.43],
    [3.24, 0, h + .21, 0, 0, 78, 2.46, 1.89],
    [3.97, 0, h * .5, 0, 6, 62, 4.35, 3.64],
    [5.28, .03, .61, 0, 16, 41, 4.94, 4.03],
    [6.09, 0, .41, .16, 9, 54, 5.36, 4.28],
    [6.96, -1.57, .64, 0, -29, 21, 2.31, 2.17],
    [7.52, -1.57, .91, -.12, -32, 28, 2.73, 2.9],
    [8.16, -1.57, 1, -.48, -23, 36, 2.92, 3.28],
    [8.96, -1.53, 1.27, -.14, -16, 25, 3.27, 3.47],
    [9.68, long ? .03 : -1.4, .81, 0, -9, 54, long ? 5.1 : 2.52, long ? 3.2 : 2.69],
    [10.33, long ? 1.36 : -1.55, long ? .7 : 1.4, 0, long ? 24 : -12, long ? 16 : 42, 2.24, 2.08],
    [11.04, long ? 1.39 : 1.49, long ? .77 : 1.22, 0, 2, long ? 17 : 64, 2.37, 2.1],
    [11.39, 1.48, long ? .71 : .265, 0, 5, long ? 20 : 69, 2.14, 1.87],
    [12.23, 0, .33, tall ? -.09 : .04, 0, 82, 5.77, tall ? 5.4 : 4.91],
    [12.96, 0, .33, tall ? -.09 : .04, 0, 82, 5.77, tall ? 5.4 : 4.91],
    [14.61, 0, .89, 0, 33, 28, 2.27, 2.15],
    [duration, 0, .89, 0, 30, 28, 2.27, 2.15],
  ];
}

type Placement = [x: number, y: number, z: number];
const placement: Record<string, Placement> = {
  card: [0, .012, -1.57],
  bag: [-1.57, .031, 1.39],
  manual: [-.25, .021, 1.4],
  poster: [-1.57, .012, -1.61],
  stickers: [1.57, .043, -1.62],
  tool: [.665, .175, 1.38],
  toolLid: [1.38, .184, 1.38],
  key: [2.01, .122, 1.38],
};

/** All pivots are evaluated from their packed poses. Seeking in either direction
 * gives the same clearances and never touches the player's cube. */
export function createUnboxScene(canvas: HTMLCanvasElement, choice: FactoryChoice, invalidate: () => void, plainCaps = false) {
  const studio = createStudio(canvas, true);
  const { scene, renderer, camera } = studio;
  // Return soft light to the underside while a label, tool or rack is being
  // turned over. Keep the original lighting for the tabletop sequence.
  const bounce = new T.DirectionalLight(0xf4f7ff, 0);
  bounce.position.set(-2.2, -5, 1.5);
  scene.add(bounce);
  const pack = createGan16Pack(choice.edition.id);
  const { root, lid, tray, size, caseBase, caseLid, cubeSlot, accessoryBox, accessoryFlap, rods, plate, rodsInsert } = pack;
  const sample = createSampleCube(choice, invalidate, plainCaps);
  const cube = sample.root;
  cube.name = 'cube';
  cube.traverse(obj => {
    if (obj instanceof T.Mesh && !obj.material.transparent && obj.material.colorWrite) obj.castShadow = true;
  });
  const h = size.y;
  const tall = h > 2;
  const long = Boolean(plate);
  const path = shots(h, long);
  const startCase = caseBase.position.clone(), startBox = accessoryBox.position.clone();
  const startLid = lid.position.y;
  const items = pack.accessories.map(node => ({
    node, position: node.position.clone(), rotation: node.quaternion.clone(), target: placement[node.name],
  }));
  const startRods = rods.position.clone();
  // Lift the regular insert out independently of its storage case.
  if (!long) root.add(rods);
  root.add(cube);
  scene.add(root);

  const ground = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .095, depthWrite: false }));
  ground.receiveShadow = true;
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.005;
  scene.add(ground);
  const flat = new T.Quaternion();
  const aim = new T.Vector3();
  const ray = new T.Raycaster();
  const parts = [caseBase, cube, rods, ...pack.accessories];

  function pose(t: number) {
    // The retail photograph has the broad face standing up. Rest the carton
    // on its lower front edge before lifting off the sleeve.
    const roll = tall ? 0 : (1 - ease(t, .5, 1.23)) * Math.PI / 2;
    root.rotation.x = roll;
    root.position.y = Math.sin(roll) * size.z / 2;
    root.position.z = (1 - Math.cos(roll)) * size.z / 2;
    const show = ease(t, 1.23, 2.12);
    const slide = ease(t, 1.97, 2.64);
    lid.position.set(4.7 * slide, startLid + (tall ? .89 : 1.82) * show, -1.94 * slide);
    lid.rotation.set(-.12 * slide, .24 * slide, -.09 * slide);
    lid.visible = slide < 1;
    const extract = ease(t, 3.86, 4.61);
    tray.position.set(0, -(h + .25) * extract, 0);
    tray.visible = extract < 1;

    const spread = ease(t, 4.5, 5.38);
    const finish = ease(t, 13.01, 14.41);
    const lift = .23 * (ease(t, 3.77, 4.48) - ease(t, 4.68, 5.6));
    // In the collectors' carton the case sits on top of the poster stack.
    const caseY = tall
      ? lerp(startCase.y + .23 * ease(t, 3.77, 4.48), .012, ease(t, 5.23, 5.83))
      : lerp(startCase.y, .012, spread) + lift;
    caseBase.position.set(lerp(startCase.x, -1.57, spread) - 2.1 * finish, caseY, lerp(startCase.z, 0, spread));
    caseBase.visible = t > 1.23 && finish < 1;
    const open = ease(t, 7.05, 8.06) - ease(t, 11.55, 12.32);
    caseLid.rotation.x = -2.11 * open - .036 * Math.sin(Math.PI * open);
    const carton = ease(t, 4.94, 5.63);
    accessoryBox.visible = !tall && t > 1.23 && carton < 1;
    const dx = .42 * spread;
    accessoryBox.position.set(startBox.x + dx, startBox.y + lift - 2.76 * carton, startBox.z);
    accessoryFlap.rotation.x = -1.66 * ease(t, 4.36, 5.21);

    for (const { node, position, rotation, target: [x, y, z] } of items) {
      const phase = (start: number, end: number) => ease(t, start, end);
      let ax = 0, az = 0, fall = 0;
      let bx = position.x + (tall ? 0 : dx);
      let by = position.y + lift;
      switch (node.name) {
        case 'card':
          bx = position.x;
          by = position.y + .47 * phase(2.68, 3.22);
          ax = az = phase(3.38, 4.44);
          fall = ease(ax, .83, 1);
          break;
        case 'poster':
          az = phase(5.08, 5.65);
          ax = phase(5.54, 6.27);
          fall = phase(5.99, 6.48);
          break;
        case 'stickers':
          by += 1.15 * phase(5.57, 5.91);
          ax = az = phase(5.96, 6.53);
          fall = phase(6.38, 6.81);
          break;
        case 'manual':
          ax = phase(5.24, 5.83);
          az = phase(5.76, 6.37);
          fall = phase(6.17, 6.56);
          break;
        case 'bag':
          if (!tall) by += .83 * phase(5.16, 5.76);
          az = phase(5.3, 5.78);
          ax = phase(5.78, 6.44);
          fall = phase(6.24, 6.65);
          break;
        case 'tool':
          if (tall) bx += .574 * spread;
          ax = az = phase(5.64, 6.3);
          fall = phase(6.11, 6.49);
          break;
        case 'toolLid':
        case 'key':
          // The driver comes out with the cup. Lift both off the four
          // fingers before withdrawing the driver from its crossed ribs.
          if (tall) bx += .574 * spread;
          by += .61 * phase(5.15, 5.58);
          if (node.name === 'toolLid') by += .516 * phase(5.5, 5.82);
          ax = az = phase(5.91, 6.47);
          fall = phase(6.38, 6.8);
          break;
      }
      node.visible = t > 1.23 && finish < 1;
      node.position.set(lerp(bx, x, ax) * (1 + finish), lerp(by, y, fall), lerp(position.z, z, az) * (1 + finish));
      node.quaternion.copy(rotation).slerp(flat, ax);
      if (node.name === 'card') node.rotation.x = .15 * Math.sin(Math.PI * ax);
    }

    const pick = ease(t, 8.17, 8.99);
    const remove = ease(t, 8.94, 9.83);
    cube.position.copy(caseBase.position).add(cubeSlot.position);
    cube.position.x *= 1 - remove;
    cube.position.y = lerp(cube.position.y + 1.19 * pick, .506, ease(t, 9.31, 10.09)) + .384 * finish;
    cube.rotation.y = -.17 * Math.sin(Math.PI * remove) - Math.PI * 2 * finish;
    cube.rotation.z = -.054 * Math.sin(Math.PI * remove);
    cube.visible = tall ? t > 1.23 : t > 7.03;

    rods.visible = t > 1.23 && finish < 1;
    if (plate && rodsInsert) {
      const shift = ease(t, 6.32, 6.93);
      const raise = ease(t, 5.02, 5.75) - ease(t, 6.24, 6.79);
      const uncap = ease(t, 9.64, 10.23);
      const clear = ease(t, 10.05, 10.56);
      const reveal = ease(t, 10.37, 11.09);
      rods.position.set(lerp(startRods.x + dx, 1.29, shift) + 2 * finish,
        lerp(startRods.y, .005, shift) + lift + .98 * raise, lerp(startRods.z, 0, shift));
      plate.position.copy(rods.position);
      plate.position.x += .64 * clear;
      plate.position.y += .391 * (1 - clear) + .62 * uncap * (1 - ease(clear, .735, 1));
      plate.visible = rods.visible;
      rodsInsert.position.y = .381 + .477 * reveal;
      rodsInsert.rotation.x = .48 * ease(reveal, .74, 1);
    } else {
      const high = ease(t, 9.63, 10.34);
      const transfer = ease(t, 10.31, 11.04);
      const flip = ease(t, 10.32, 10.98);
      rods.position.copy(caseBase.position).add(startRods);
      rods.position.x = lerp(rods.position.x, 1.54 + finish * 2, transfer);
      rods.position.y = lerp(rods.position.y + high * 1.4, .074, ease(t, 10.92, 11.46));
      rods.rotation.x = Math.PI * (1 - flip);
    }
  }

  const inspection = createInspection(pack);
  scene.add(inspection.group);
  const selectable = [...parts, tray, lid];
  const tuningKey = pack.accessories.find(item => item.name === 'key');
  if (!tall) selectable.push(accessoryBox);
  if (plate) selectable.push(plate);

  // Bring the discarded packaging back at the edges of the flat lay. In
  // portrait the two halves sit above the contents, leaving the center clear.
  function showCartons(progress: number, portrait: boolean) {
    const off = 5.2 * (1 - progress);
    lid.visible = tray.visible = true;
    lid.rotation.set(0, 0, 0);
    if (portrait) {
      lid.position.set(-1.17, .002, -3.59 - off);
      tray.position.set(1.17, .002, -3.59 - off);
    } else {
      lid.position.set(-3.61 - off, .002, -1.13);
      tray.position.set(-3.61 - off, .002, 1.13);
    }
    if (!tall) {
      accessoryBox.visible = true;
      accessoryBox.position.set(2.89 + off, .002, 0);
      accessoryFlap.rotation.x = -.035;
    }
  }

  function render(seconds: number, orbit: Orbit, focus: string, detail: DetailPose) {
    const t = focus ? layTime : seconds;
    const closeup = !!focus && focus !== 'kit' && focus !== 'cube';
    const layout = ease(t, 11.56, 12.25) * (1 - ease(t, 13.01, 13.77));
    const portrait = camera.aspect < 1.12;
    root.visible = !closeup;
    inspection.group.visible = closeup;
    if (!closeup) pose(t);
    let [, x, y, z, yaw, pitch, width, height] = frameAt(t, path);
    if (closeup) {
      ({ yaw, pitch, width, height } = inspection.show(focus, detail, aim));
    } else if (focus === 'cube') {
      for (const child of root.children) child.visible = child === cube;
      aim.copy(cube.position);
      width = height = 2.23;
      yaw = 32;
      pitch = 28;
    } else {
      if (layout > 0) {
        showCartons(layout, portrait);
        x += layout * (portrait ? (tall ? 0 : .43) : (tall ? -1.23 : -.68));
        z -= layout * (portrait ? 1.42 : 0);
        pitch += layout * 5.6;
        width += layout * (portrait ? (tall ? 0 : .96) : (tall ? 2.47 : 3.29));
        height += layout * (portrait ? 3.3 : .31);
      }
      aim.set(x, y, z);
      if (root.rotation.x) aim.applyEuler(root.rotation).add(root.position);
    }
    const elevation = frameCamera(camera, aim, orbit, yaw, pitch, width, height);
    bounce.intensity = 2.1 * ease(-elevation, .08, 1.42);
    ground.visible = !closeup && elevation > 0;
    ground.material.opacity = .098 * (1 - ease(t, 3.65, 3.93) + ease(t, 5.52, 5.84) - .76 * ease(t, 13.1, 14.42));
    renderer.render(scene, camera);
  }

  function pickAt(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x, y), camera);
    const first = ray.intersectObjects(selectable.filter(p => p.visible), true)[0];
    if (!first) {
      // The driver's center is an open socket. A tap through it still picks
      // the driver, with a small margin for thumbs on the portrait layout.
      if (tuningKey?.visible && ray.ray.intersectsBox(new T.Box3().setFromObject(tuningKey).expandByScalar(.04))) {
        return 'key';
      }
      return '';
    }
    let node = first.object;
    for (let i: T.Object3D | null = node; i; i = i.parent) {
      if (i.name.startsWith('theme-')) return 'film';
      if (i.name.startsWith('rod-')) return 'spares';
      if (i === rodsInsert) return 'rodsInsert';
    }
    while (node.parent && node.parent !== root) node = node.parent;
    return node.name;
  }

  function pickPanel(x: number, y: number, flip: number) {
    ray.setFromCamera(new T.Vector2(x, y), camera);
    const hit = ray.intersectObject(inspection.group).find(entry => entry.object.parent?.visible);
    const name = hit?.object.parent?.name;
    if (!name?.startsWith('panel-')) return;
    return (Number(name.slice(6)) + (flip > .5 ? 5 : 0)) % 10;
  }
  let surface = choice.hardware.surface;
  function preview(next: FactoryChoice) {
    const skin = next.hardware.surface;
    if (skin?.form === surface?.form && skin?.artwork === surface?.artwork) return;
    sample.configure(next);
    surface = skin;
  }

  function resize(w: number, h: number) {
    fitViewport(renderer, camera, w, h);
  }
  function dispose() {
    inspection.dispose();
    sample.dispose();
    pack.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
    bounce.dispose();
    studio.dispose();
  }
  return { render, resize, dispose, pickAt, pickPanel, preview };
}
