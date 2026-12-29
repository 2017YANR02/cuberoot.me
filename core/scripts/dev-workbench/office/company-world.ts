// This module (including Three) is requested only on first entering 406 3D.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { loadSpaceBlender } from '../../../packages/client/app/[lang]/space/space-blender.ts';
import { companyContact, companyWindow } from '../../../packages/client/app/[lang]/space/space-company-lighting.ts';
import { guardPlanarReflection } from '../../../packages/client/app/[lang]/space/space-planar-reflections.ts';
import { createCafe } from './coffee-model.ts';
import { createKnockout3D } from './arcade-effect3d.ts';
import type { Field, OfficeGame } from './arcade.ts';
import { companyCafe, companyDesks, companyBounds } from './company-geometry.ts';
import { arrangeChairs, createColleague } from './company-cast.ts';
import { coatReady } from './company-pets.ts';
import { makeDisplay } from './company-display.ts';
import { lookFor } from './appearance.ts';
import { deskStyles } from './workstation.ts';
import { lookOf } from './layout.ts';
import type { Point } from './navigation.ts';
import type { Camera, Seats } from './company-walk.ts';

function release(root: THREE.Object3D) {
  const materials = new Set<THREE.Material>(),
    textures = new Set<THREE.Texture>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o instanceof THREE.InstancedMesh) o.dispose();
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
  });
  for (const mat of materials) {
    for (const item of Object.values(mat)) if (item instanceof THREE.Texture) textures.add(item);
    mat.dispose();
  }
  for (const texture of textures) {
    texture.dispose();
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) texture.image.close();
  }
}

// Use the same X5 glazing as /space, with one reflection pass for the office window.
function windowPane(mesh: THREE.Mesh) {
  const mirror = new Reflector(mesh.geometry, {
    textureWidth: 512,
    textureHeight: 512,
    multisample: 0,
    color: mesh.userData.spaceTint ?? 0x25423f,
  });
  mirror.position.copy(mesh.position);
  mirror.quaternion.copy(mesh.quaternion);
  mirror.scale.copy(mesh.scale);
  const mat = mirror.material as THREE.ShaderMaterial;
  mat.uniforms.uTexel = { value: new THREE.Vector2(1 / 512, 1 / 512) };
  mat.uniforms.uPolish = { value: mesh.userData.spacePolish ?? 0.94 };
  mat.vertexShader = mat.vertexShader
    .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec3 vMirrorWorld;')
    .replace('vUv =', 'vMirrorWorld=(modelMatrix*vec4(position,1.)).xyz; vUv =');
  mat.fragmentShader = mat.fragmentShader
    .replace(
      'varying vec4 vUv;',
      'varying vec4 vUv; varying vec3 vMirrorWorld; uniform vec2 uTexel; uniform float uPolish;'
    )
    .replace('vec4 base = texture2DProj( tDiffuse, vUv );', 'vec2 uv=vUv.xy/vUv.w; vec4 base=texture2D(tDiffuse,uv);')
    .replace('vec4( blendOverlay( base.rgb, color ), 1.0 )', 'vec4(mix(color * 0.28, base.rgb, uPolish), 1.0)');
  companyWindow(mat);
  guardPlanarReflection(mirror);
  mesh.parent!.add(mirror);
  mesh.removeFromParent();
  for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) m.dispose();
  return mirror;
}

function fitRoom(room: THREE.Object3D) {
  arrangeChairs(room);
  const materials = new Set<THREE.Material>();
  let pane: THREE.Mesh | undefined;
  room.traverse((node) => {
    const tags = node.userData;
    if (typeof tags.spaceVisible === 'boolean') node.visible = tags.spaceVisible;
    if (typeof tags.spaceRenderOrder === 'number') node.renderOrder = tags.spaceRenderOrder;
    if (!(node instanceof THREE.Mesh)) return;
    if (tags.spaceId === 'root/x5/reflection/0') pane = node;
    if (tags.spaceRuntime === 'shadow') node.visible = false;
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) materials.add(mat);
    // The room is sealed above. Let the ceiling lights cast only the furniture,
    // without projecting the roof or the rest of the building onto the desks.
    const source = node.parent?.userData.spaceId;
    node.castShadow = source === 'root/x5/desks' || source === 'root/x5/chairs';
    node.receiveShadow = source === 'root/x5/desks' || source === 'root/x5/office_shell' || source === 'root/x5/chairs';
  });
  for (const mat of materials) {
    if (typeof mat.userData.spaceDepthWrite === 'boolean') mat.depthWrite = mat.userData.spaceDepthWrite;
    if (mat instanceof THREE.MeshStandardMaterial) {
      companyContact(mat);
      if (mat.map) mat.map.anisotropy = 4;
    }
  }
  return pane && windowPane(pane);
}

// Each exported mesh batches several seats. Assign its vertices once and refresh
// only the colour attribute on a new roster. Keep X5 joinery, UVs and fabric maps.
function upholstery(room: THREE.Object3D) {
  const parts: { dest: THREE.BufferAttribute; owners: Uint8Array; top: boolean }[] = [];
  room.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
    const m = node.material;
    const top = node.parent?.userData.spaceId === 'root/x5/desks' && m.name === 'X5 406 ivory laminate';
    const back =
      node.parent?.userData.spaceId === 'root/x5/chairs' &&
      /^X5 Chair (tension mesh|lumbar mesh|seat fabric)/.test(m.name);
    if (!top && !back) return;
    m.vertexColors = true;
    m.color.setScalar(top ? 1 : m.name.includes('seat fabric') ? 2.3 : 0.68);
    const pos = node.geometry.getAttribute('position');
    const dest = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    const owners = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      let min = Infinity;
      for (const d of companyDesks) {
        const dx = x - (top ? d.top.x + d.top.w / 2 : d.seat.x);
        const dz = z - (top ? d.top.y + d.top.h / 2 : d.seat.y);
        const distance = dx * dx + dz * dz;
        if (distance < min) {
          owners[i] = d.index;
          min = distance;
        }
      }
    }
    node.geometry.setAttribute('color', dest);
    parts.push({ dest, owners, top });
  });
  let last = '';
  return (seats: Seats) => {
    const codes = companyDesks.map(({ index: i }) => seats[i]?.badge?.desk ?? i);
    const key = codes.join('/');
    if (key === last || !parts.length) return;
    last = key;
    const palette = codes.map((n) => {
      const style = deskStyles[n];
      const laminate = new THREE.Color('#f8eeda').lerp(new THREE.Color(style.day[0]), 0.62);
      return { laminate, fabric: new THREE.Color(style.fabric) };
    });
    for (const { dest, owners, top } of parts) {
      for (let i = 0; i < owners.length; i++) {
        const finish = palette[owners[i]];
        const c = top ? finish.laminate : finish.fabric;
        dest.setXYZ(i, c.r, c.g, c.b);
      }
      dest.needsUpdate = true;
    }
  };
}

function contactShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!,
    g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  g.addColorStop(0, '#150e24a0');
  g.addColorStop(0.54, '#1c141f62');
  g.addColorStop(1, '#130e1a00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
  });
}

async function roomModel(signal: AbortSignal, progress: (n: number) => void) {
  try {
    const model = await loadSpaceBlender(
      'company-original',
      (p) => progress(Math.floor((100 * p.loaded) / p.total)),
      signal
    );
    if (model.scene.userData.space_contract !== 2) {
      release(model.scene);
      throw Error('Incompatible room');
    }
    return { room: model.scene, compact: false };
  } catch (error) {
    signal.throwIfAborted();
    console.warn('Loading compact 406', error);
    const { buildCompanyFallback } = await import(
      '../../../packages/client/app/[lang]/space/space-company-fallback.ts'
    );
    signal.throwIfAborted();
    return { room: buildCompanyFallback(), compact: true };
  }
}

export async function createCompanyWorld(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  progress: (n: number) => void
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe8ede6);
  const camera = new THREE.PerspectiveCamera(66, 1, 0.029, 28);
  const hemi = new THREE.HemisphereLight(0xfffbf4, 0xffdfd4, 1.53);
  const key = new THREE.DirectionalLight(0xffefd2, 2.0);
  key.target.position.set(-23.88, 0, 0.78);
  key.position.copy(key.target.position).add(new THREE.Vector3(2.5, 6, -1.6));
  scene.add(key.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.007;
  key.shadow.bias = -0.0002;
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -3.55, right: 3.55, top: 3.55, bottom: -3.55, near: 1, far: 12 });
  key.shadow.camera.updateProjectionMatrix();
  const blue = new THREE.DirectionalLight(0xc5dfff, 1.0);
  blue.position.set(-3, 2, 3);
  scene.add(hemi, key, blue);
  const { room, compact } = await Promise.all([roomModel(signal, progress), coatReady])
    .then(([model]) => model)
    .catch((e) => {
      renderer.dispose();
      throw e;
    });
  if (signal.aborted) {
    release(room);
    renderer.dispose();
    signal.throwIfAborted();
  }
  const pane = fitRoom(room);
  const furnish = upholstery(room);
  const cafe = createCafe();
  scene.add(room, cafe.object);
  const bar = companyCafe.counter;
  const counter = new THREE.Box3(
    new THREE.Vector3(bar.x, 0, bar.y),
    new THREE.Vector3(bar.x + bar.w, 1.54, bar.y + bar.h)
  );
  const flat = contactShadow();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const vec = new THREE.Vector3();
  const roster = companyDesks.map((d) => {
    const screen = makeDisplay(d);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.13, 0.92), flat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(d.seat.x, 0.009, d.seat.y);
    screen.object.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
    scene.add(screen.object, shadow);
    const body = new THREE.Box3(
      new THREE.Vector3(d.seat.x - 0.245, 0.18, d.seat.y - 0.235),
      new THREE.Vector3(d.seat.x + 0.245, 1.49, d.seat.y + 0.235)
    );
    const table = new THREE.Box3(
      new THREE.Vector3(d.top.x, 0.69, d.top.y),
      new THREE.Vector3(d.top.x + d.top.w, 0.76, d.top.y + d.top.h)
    );
    const monitor = new THREE.Box3(
      new THREE.Vector3(d.screen.x - 0.05, 0.86, d.screen.y - 0.27),
      new THREE.Vector3(d.screen.x + 0.05, 1.29, d.screen.y + 0.27)
    );
    return {
      d,
      screen,
      member: undefined as Seats[number],
      hit: undefined as ReturnType<typeof createKnockout3D> | undefined,
      boxes: [body, table, monitor],
      seed: -1,
      player: undefined as ReturnType<typeof createColleague> | undefined,
      active: false,
    };
  });
  let width = 0,
    height = 0,
    theme: boolean | undefined;
  let overview = false,
    atCafe = false;
  let positions = '',
    impact = -1,
    impactAt = 0;
  function update(seats: Seats, screens: (HTMLImageElement | undefined)[]) {
    furnish(seats);
    for (const row of roster) {
      const { d } = row;
      const m = seats[d.index],
        seed = m ? lookOf(m) : -1;
      if (row.hit && (row.member?.id !== m?.id || seed !== row.seed)) {
        row.hit.dispose();
        row.hit = undefined;
        renderer.shadowMap.needsUpdate = true;
      }
      row.member = m;
      row.active = m?.state === 'active';
      row.screen.update(m, screens[d.index]);
      if (seed === row.seed) continue;
      row.seed = seed;
      if (row.player) {
        row.player.object.removeFromParent();
        row.player.dispose();
        row.player = undefined;
      }
      if (m) {
        const col = createColleague(seed, d.index);
        col.object.position.set(d.seat.x, 0, d.seat.y);
        col.object.rotation.y = d.yaw;
        col.object.traverse((o) => {
          if (o instanceof THREE.Mesh && !o.material.transparent) o.castShadow = true;
        });
        row.player = col;
        scene.add(col.object);
      }
      renderer.shadowMap.needsUpdate = true;
      positions = '';
    }
  }
  function projectNames(tags: HTMLButtonElement[], target: number) {
    const key = [
      camera.position.x,
      camera.position.y.toFixed(1),
      camera.position.z,
      camera.rotation.x,
      camera.rotation.y,
      width,
      height,
      target,
      impact,
      tags.map((n) => n.textContent).join('/'),
    ].join(',');
    if (key === positions) return;
    positions = key;
    const used: { x: number; y: number; half: number }[] = [];
    const candidates = roster
      .map(({ d, player, seed }) => {
        const look = lookFor(seed);
        const height = player ? (look.kind === 'human' ? 1.39 + (look.height - 1) * 0.42 : 1.225) : 1.15;
        const pos = new THREE.Vector3(d.seat.x, height, d.seat.y);
        const distance = camera.position.distanceTo(pos);
        pos.project(camera);
        return { i: d.index, pos, priority: d.index === target ? -1 : distance + (player ? 0 : 5) };
      })
      .sort((a, b) => a.priority - b.priority);
    for (const { i, pos } of candidates) {
      const el = tags[i];
      const x = ((pos.x + 1) * width) / 2;
      const ideal = ((1 - pos.y) * height) / 2 - 23;
      const half = Math.min(76, width * 0.114, Math.max(29, 24 + Array.from(el.textContent ?? '').length * 6));
      if (
        (!overview &&
          Math.hypot(camera.position.x - companyDesks[i].visit.x, camera.position.z - companyDesks[i].visit.y) < 0.23 &&
          impact !== i) ||
        pos.z > 1 ||
        pos.z < -1 ||
        x < half * 0.4 ||
        x > width - half * 0.4 ||
        ideal < -86 ||
        ideal > height + 8
      ) {
        el.hidden = true;
        continue;
      }
      const left = Math.min(width - half - 5, Math.max(half + 5, x));
      const y = [0, -34, -68, 34]
        .map((d) => Math.max(20, ideal + d))
        .find(
          (y) =>
            y <= height - 18 && !used.some((a) => Math.abs(left - a.x) < half + a.half + 6 && Math.abs(y - a.y) < 32)
        );
      if (y === undefined) {
        el.hidden = true;
        continue;
      }
      el.hidden = false;
      el.style.left = left + 'px';
      el.style.top = y + 'px';
      el.style.maxWidth = half * 2 + 'px';
      used.push({ x: left, y, half });
    }
  }
  function render(
    pose: Camera,
    w: number,
    h: number,
    time: number,
    night: boolean,
    tags: HTMLButtonElement[],
    target: number,
    knock: number,
    game: OfficeGame,
    sip: number,
    reduced: boolean
  ) {
    cafe.tick(time, game.brewing, game.read().recipe, sip, reduced);
    if (w !== width || h !== height || overview !== !!pose.overview || atCafe !== !!pose.coffee) {
      atCafe = !!pose.coffee;
      overview = !!pose.overview;
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = overview
        ? Math.min(105, Math.max(68, (2 * Math.atan(1.31 / camera.aspect) * 180) / Math.PI))
        : atCafe
          ? 58
          : w / h < 1
            ? 76
            : 64;
      camera.updateProjectionMatrix();
    }
    if (theme !== night) {
      theme = night;
      hemi.color.set(night ? 0xc7deff : 0xfffbf4);
      hemi.groundColor.set(night ? 0xb9adbd : 0xffdfd4);
      hemi.intensity = night ? 0.81 : 1.44;
      key.intensity = night ? 0.86 : 1.89;
      key.color.set(night ? 0xffc589 : 0xffeed7);
      blue.intensity = night ? 0.93 : 1.01;
      blue.color.set(night ? 0x7196ff : 0xc5dfff);
    }
    if (impact !== knock) {
      impact = knock;
      impactAt = time;
    }
    for (const row of roster) {
      if (!row.player) continue;
      row.player.tick(time, row.active && !!time);
      const hit = game.ko(row.member);
      if (hit) {
        if (!row.hit) {
          row.player.object.position.y = 0;
          row.player.object.rotation.z = 0;
          row.hit = createKnockout3D();
          row.hit.object.position.set(row.d.seat.x, 0, row.d.seat.y);
          scene.add(row.hit.object);
          renderer.shadowMap.needsUpdate = true;
        }
        row.hit.tick(row.player.object, hit.time, hit.dx, hit.dy, hit.laser);
        if (hit.time < 0.75 || hit.time > 3.76) renderer.shadowMap.needsUpdate = true;
        continue;
      } else if (row.hit) {
        row.hit.dispose();
        row.hit = undefined;
        renderer.shadowMap.needsUpdate = true;
      }
      const t = (time - impactAt) * 2;
      const bounce = row.d.index === impact && t > 0 && t < 1 ? Math.sin(t * Math.PI) * Math.exp(-t * 3) : 0;
      row.player.object.rotation.z = bounce * 0.23;
      row.player.object.position.y = bounce * 0.095;
    }
    camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ');
    camera.position.set(
      pose.position.x,
      pose.eye + (pose.walking ? 0.012 * Math.sin(pose.stride * 2) : 0),
      pose.position.y
    );
    if (overview) {
      camera.position.set(-23.87, 2.46, 3.285);
      camera.lookAt(-23.87, 0.85, 0.8);
    }
    renderer.render(scene, camera);
    if (atCafe) {
      for (const tag of tags) tag.hidden = true;
      positions = '';
    } else projectNames(tags, target);
  }
  function field(pose: Camera, tags: HTMLButtonElement[]): Field {
    const screen = (p: Point, h: number) => {
      vec.set(p.x, h, p.y).project(camera);
      return { x: ((vec.x + 1) * width) / 2, y: ((1 - vec.y) * height) / 2 };
    };
    const { x, y } = pose.position;
    const targets = roster.flatMap(({ member, d, seed }) => {
      if (!member) return [];
      const h = lookFor(seed).kind === 'human' ? 1.1 : 0.93;
      const p = screen(d.seat, h);
      if (vec.z > 1 || vec.z < -1 || p.x < 0 || p.y < 0 || p.x > width || p.y > height) return [];
      const tag = tags[d.index];
      const label = tag.hidden ? undefined : { x: parseFloat(tag.style.left), y: parseFloat(tag.style.top) };
      const radius = Math.min(100, Math.max(30, Math.abs(screen(d.seat, h + 0.32).y - p.y)));
      return [{ member, point: p, label, radius, direction: { x: d.seat.x - x, y: d.seat.y - y } }];
    });
    return { origin: { x: width * 0.54, y: height * 0.84 }, feet: { x, y }, targets, first: true, scale: 1 };
  }
  function hit(p: Point): Point | number | 'coffee' | undefined {
    ray.setFromCamera(new THREE.Vector2((p.x / width) * 2 - 1, 1 - (p.y / height) * 2), camera);
    let nearest = Infinity,
      id = -1;
    for (const { boxes, d } of roster)
      for (const box of boxes) {
        if (!ray.ray.intersectBox(box, vec)) continue;
        const t = vec.distanceTo(camera.position);
        if (t < nearest) {
          nearest = t;
          id = d.index;
        }
      }
    if (ray.ray.intersectBox(counter, vec) && vec.distanceTo(camera.position) < nearest) return 'coffee';
    if (id >= 0) return id;
    if (
      ray.ray.intersectPlane(plane, vec) &&
      vec.x >= companyBounds.x &&
      vec.x <= companyBounds.x + companyBounds.w &&
      vec.z >= companyBounds.y &&
      vec.z <= companyBounds.y + companyBounds.h
    )
      return { x: vec.x, y: vec.z };
  }
  function dispose() {
    for (const { screen, player, hit } of roster) {
      hit?.dispose();
      screen.dispose();
      player?.object.removeFromParent();
      player?.dispose();
    }
    key.shadow.dispose();
    pane?.dispose();
    release(scene);
    renderer.dispose();
  }
  return {
    update,
    render,
    hit,
    field,
    dispose,
    compact,
    refreshTags: () => {
      positions = '';
    },
  };
}
