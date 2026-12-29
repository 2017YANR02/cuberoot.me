import * as THREE from 'three';
import { haloRows, knockoutDuration, koRows, wispRows } from './knockout.ts';

const tau = 2 * Math.PI;
const ramp = THREE.MathUtils.smoothstep;
const unit = (v: number) => Math.max(0, Math.min(1, v));
const ink = new THREE.Color('#282336'),
  white = new THREE.Color('#fffcf1');
const inactive = new THREE.Color('#787387');
const shot = [ink, white, new THREE.Color('#ffbf37'), new THREE.Color('#e16923')] as const;
const ray = [ink, white, new THREE.Color('#41eee2'), new THREE.Color('#7255d6')] as const;
const up = new THREE.Vector3(0, 1, 0);
const cell = 0.066;
const maxBits = 320;

// Sample the actual outfit in seat coordinates once, including rigid accessories.
// No cloning skeletons, mutating materials or reading back texture pixels.
function capture(actor: THREE.Object3D) {
  const { position, quaternion, scale, rotation, visible } = actor;
  const home = position.clone(),
    yaw = quaternion.clone(),
    size = scale.clone(),
    angles = rotation.clone();
  const grid = new Map<number, { x: number; y: number; z: number; color: THREE.Color }>();
  actor.updateWorldMatrix(true, true);
  const inverse = actor.matrixWorld.clone().invert();
  const local = new THREE.Matrix4(),
    sample = new THREE.Vector3();
  actor.traverseVisible((mesh) => {
    if (!(mesh instanceof THREE.Mesh) || Array.isArray(mesh.material) || mesh.material.transparent) return;
    const points = mesh.geometry.getAttribute('position'),
      rgb = mesh.geometry.getAttribute('color');
    if (!points) return;
    local.multiplyMatrices(inverse, mesh.matrixWorld);
    const stride = Math.max(1, Math.floor(points.count / 2800));
    for (let i = 0; i < points.count; i += stride) {
      sample.fromBufferAttribute(points, i).applyMatrix4(local).multiply(size).applyQuaternion(yaw);
      const x = Math.round(sample.x / cell),
        y = Math.round(sample.y / cell),
        z = Math.round(sample.z / cell);
      const key = (x * 64 + y) * 64 + z;
      if (grid.has(key)) continue;
      const color = new THREE.Color().copy(mesh.material.color ?? white);
      if (rgb) color.multiply(new THREE.Color().fromBufferAttribute(rgb, i));
      grid.set(key, { x: x * cell, y: y * cell, z: z * cell, color });
    }
  });
  const all = [...grid.values()];
  const bits = Array.from(
    { length: Math.min(maxBits, all.length) },
    (_, i) => all[Math.floor(i * Math.max(1, all.length / maxBits))]!
  );
  // Human figures reach down to the floor. A pet and its booster start at seat height.
  const pivot = bits.some((v) => v.y < 0.25) ? 0.685 : 0.84;
  function restore() {
    position.copy(home);
    rotation.copy(angles);
    scale.copy(size);
    actor.visible = visible;
  }
  return { actor, home, yaw, size, visible, bits, pivot, restore };
}

// Merge each horizontal run of the shared pixel art into one extruded block.
function runs(rows: string[]) {
  const result: { x: number; y: number; w: number; color: number }[] = [];
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length; ) {
      const start = i++,
        mark = row[start]!;
      while (row[i] === mark) i++;
      if (mark !== '.')
        result.push({
          x: (start + i - row.length) / 2,
          y: (rows.length - 1) / 2 - y,
          w: i - start,
          color: '#+o='.indexOf(mark),
        });
    }
  });
  return result;
}
const ko = runs(koRows),
  halo = runs(haloRows),
  ghost = runs(wispRows);

export function createKnockout3D() {
  const object = new THREE.Group();
  object.name = '406 arcade';
  object.visible = false;
  const cube = new THREE.BoxGeometry();
  const normals = cube.getAttribute('normal');
  const shades = new THREE.BufferAttribute(new Float32Array(normals.count * 3), 3);
  for (let i = 0; i < normals.count; i++) {
    const light = 0.79 + 0.18 * normals.getY(i) + 0.21 * normals.getZ(i);
    shades.setXYZ(i, light, light, light);
  }
  cube.setAttribute('color', shades);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const blocks = new THREE.InstancedMesh(cube, material, maxBits + 176);
  const sign = new THREE.InstancedMesh(cube, material, Math.max(ko.length, ghost.length + halo.length));
  for (const mesh of [blocks, sign]) {
    mesh.setColorAt(0, white);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    object.add(mesh);
  }
  const lean = new THREE.Quaternion();
  const anchor = new THREE.Vector3();
  let pixelSize = 0;
  sign.onBeforeRender = (_renderer, _scene, camera) => {
    // Face both the main camera and the window reflection in their own pass.
    anchor.setFromMatrixPosition(sign.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    sign.scale.setScalar(pixelSize * unit(-anchor.z / 0.91));
    camera.getWorldQuaternion(sign.quaternion).multiply(lean);
    sign.updateMatrixWorld();
  };
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.305, 2.25, 20, 1, true),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  beam.position.y = 1.45;
  object.add(beam);
  // The room uses a baked shadow map. Fade a separate contact patch in
  // only while the model is on the carpet, without re-rendering the room.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 24),
    new THREE.MeshBasicMaterial({ color: ink, transparent: true, depthWrite: false, vertexColors: true })
  );
  const alpha = new THREE.BufferAttribute(new Float32Array(4 * shadow.geometry.attributes.position!.count), 4);
  for (let i = 0; i < alpha.count; i++) alpha.setXYZW(i, 1, 1, 1, i ? 0 : 0.86);
  shadow.geometry.setAttribute('color', alpha);
  shadow.rotation.x = -Math.PI / 2;
  object.add(shadow);
  const pos = new THREE.Vector3(),
    dims = new THREE.Vector3(),
    axis = new THREE.Vector3();
  const turn = new THREE.Quaternion(),
    tilt = new THREE.Quaternion(),
    identity = new THREE.Quaternion();
  const matrix = new THREE.Matrix4(),
    tint = new THREE.Color();
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: THREE.Color,
    rotation = identity,
    mesh = blocks
  ) {
    matrix.compose(pos.set(x, y, z), rotation, dims.set(w, h, d));
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count++, color);
  }
  function ring(y: number, radius: number, angle: number, thickness: number, color: THREE.Color, charge = -1) {
    for (let i = 0; i < 24; i++) {
      const a = angle + (i * tau) / 24;
      turn.setFromAxisAngle(up, -a);
      block(
        Math.cos(a) * radius,
        y,
        Math.sin(a) * radius,
        thickness,
        thickness,
        radius * 0.216,
        charge < 0 ? (i % 6 === 0 ? white : color) : i < charge ? color : inactive,
        turn
      );
    }
  }
  let base: ReturnType<typeof capture> | undefined;
  let disposed = false;
  function tick(player: THREE.Object3D, time: number, dx: number, dz: number, laser: boolean) {
    if (disposed) return;
    if (player !== base?.actor) {
      base?.restore();
      base = undefined;
    }
    if (!(time >= 0 && time < knockoutDuration)) {
      base?.restore();
      base = undefined;
      object.visible = false;
      return;
    }
    base ??= capture(player);
    const { home, yaw, size, bits, pivot, visible } = base;
    const t = time,
      paint = laser ? ray : shot;
    const [, , accent, shade] = paint;
    object.visible = visible;
    blocks.count = sign.count = 0;
    const magnitude = Math.hypot(dx, dz);
    if (magnitude > 0) {
      dx /= magnitude;
      dz /= magnitude;
    } else {
      dx = 0;
      dz = 1;
    }

    // Tip around the centre of mass. The 406 benches run along Z. Deflect the
    // fall along the clear side of the armrest instead of through the monitor.
    const rear = Math.sign(yaw.y) || 1;
    const airborne = unit(t / 0.49),
      bounce = unit((t - 0.49) / 0.2);
    const skid = 1 - (1 - unit(t / 0.7)) ** 2;
    const hit = Math.sin(Math.PI * unit(t / 0.37));
    const land = ramp(t, 0, 0.49);
    const roll = (Math.PI / 2) * land - 0.16 * Math.sin(Math.PI * bounce);
    const fallX = 0.09 * rear + dx * 0.11,
      fallZ = Math.sqrt(1 - fallX * fallX);
    tilt.setFromAxisAngle(axis.set(fallZ, 0, -fallX), roll);
    tilt.premultiply(turn.setFromAxisAngle(axis.set(dz, 0, -dx), 0.21 * hit));
    // Each chair has its own clear landing strip on the door side. Never
    // slide adjacent occupants into the same gap, even on simultaneous hits.
    const offsetX = rear * 0.166 * skid + dx * 0.13 * hit;
    const offsetZ = 0.548 * skid + dz * 0.123 * hit;
    const scale = 1 - 0.32 * land;
    let support = 0.18;
    if (!laser && t < 2.15) {
      for (const bit of bits) support = Math.max(support, bit.x * fallX + bit.z * fallZ);
    }
    const floor = (support + 0.012) * scale;
    const height = pivot + (floor - pivot) * airborne + 1.24 * airborne * (1 - airborne) + 0.25 * bounce * (1 - bounce);
    const vanish = laser ? ramp(t, 0.14, 0.23) : ramp(t, 1.61, 1.94);
    shadow.visible = !laser && t > 0.3 && t < 1.93;
    if (shadow.visible) {
      shadow.position.set(offsetX, 0.013, offsetZ);
      shadow.scale.set(0.61, 1.13, 1);
      shadow.material.opacity = ramp(t, 0.3, 0.49) * (1 - vanish) * (1 - bounce * (1 - bounce));
    }
    player.visible = visible && (vanish < 1 || t >= 4.23);
    if (!player.visible || t >= 3.8) {
      const settle = unit((t - 4.23) / 0.27);
      player.position.copy(home);
      player.quaternion.copy(yaw);
      player.scale.copy(size).multiplyScalar(1 + 0.075 * Math.sin(tau * settle) * (1 - settle));
    } else if (laser) {
      const jitter = hit * 0.026;
      player.position.set(
        home.x + dx * hit * 0.05 + Math.sin(135 * t) * jitter,
        home.y + 0.057 * hit + pivot * vanish * 0.32,
        home.z + dz * hit * 0.05 + Math.cos(118 * t) * jitter
      );
      player.quaternion.setFromAxisAngle(axis.set(dz, 0, -dx), 0.074 * hit).multiply(yaw);
      player.scale.copy(size).multiplyScalar(1 - vanish * 0.32);
    } else {
      const s = scale * (1 - vanish);
      player.quaternion.copy(tilt).multiply(yaw);
      player.scale.copy(size).multiplyScalar(s);
      pos.set(0, pivot * s, 0).applyQuaternion(tilt);
      player.position
        .copy(home)
        .add(axis.set(offsetX, height, offsetZ))
        .sub(pos);
    }

    // The first impulse and the second, smaller spray when the body lands.
    const burst = laser || t < 0.49 ? t : t - 0.49;
    if (burst < 0.42) {
      const u = burst / 0.42,
        r = 0.09 + 0.48 * (1 - (1 - u) ** 3);
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4,
          b = (i % 11) * 0.64;
        axis.set(Math.sin(a), Math.cos(b), Math.cos(a)).normalize();
        const landing = burst !== t;
        if (landing) {
          axis.y = Math.abs(axis.y) * 0.44;
          axis.normalize();
        }
        turn.setFromUnitVectors(up, axis);
        const w = (0.012 + (i % 3) * 0.01) * (1 - u);
        block(
          (landing ? offsetX : -0.15 * dx) + axis.x * r,
          (landing ? 0.07 : 1.07) + axis.y * r,
          (landing ? offsetZ : -0.15 * dz) + axis.z * r,
          w,
          w * (i % 2 ? 3 : 6),
          w,
          paint[1 + (i % 3)]!,
          turn
        );
      }
    }
    if (laser && t < 0.42) {
      // Two broken rails trace the silhouette in the plane facing the bolt.
      const fresh = 1 - ramp(t, 0.18, 0.42);
      for (const side of [-1, 1]) {
        let radius = 0.08;
        for (let i = 1; i <= 13; i++) {
          const next = 0.204 + 0.057 * Math.sin(i * 14.3 + side * t * 44) + 0.073 * Math.sin(i * 34.3 - t * 51);
          const dr = side * (next - radius),
            mid = (side * (next + radius)) / 2;
          axis.set(dz * dr, 0.078, -dx * dr);
          const length = axis.length();
          turn.setFromUnitVectors(up, axis.normalize());
          const y = 0.405 + i * 0.078;
          for (let k = 0; k < 2; k++) {
            const depth = 0.196 + k * 0.021,
              w = (k ? 0.011 : 0.029) * fresh;
            block(dz * mid - dx * depth, y, -dx * mid - dz * depth, w, length + w, w, k ? white : accent, turn);
          }
          radius = next;
        }
      }
    }
    const rebuild = t >= 3.8;
    const scatter = laser ? t >= 0.105 && t < 1.75 : t >= 1.57 && t < 2.15;
    if (scatter || rebuild) {
      for (let i = 0; i < bits.length; i++) {
        const bit = bits[i]!,
          a = i * 2.4;
        let x = bit.x,
          y = bit.y,
          z = bit.z,
          w = cell;
        tint.copy(bit.color);
        if (rebuild) {
          const u = ramp(t, 3.78 + y * 0.1, 4.065 + y * 0.112);
          const glint = 1 - ramp(t, 4.225, 4.31);
          if (!glint || !u) continue;
          const path = a + (1 - u) * 2.3;
          x = x * u + 0.36 * (1 - u) * Math.cos(path);
          z = z * u + 0.36 * (1 - u) * Math.sin(path);
          y += (1 - u) * 0.81;
          w *= Math.min(1, u * 2) * glint;
          tint.lerp(i % 3 ? accent : white, 1 - u * 0.92);
        } else if (laser) {
          const dt = Math.max(0, t - 0.17 - (1.4 - y) * 0.093 - (i % 7) * 0.009);
          const speed = 0.44 + 0.12 * (i % 5),
            vy = 0.9 + 0.23 * (i % 7);
          const touch = (vy + Math.sqrt(vy * vy + 19.6 * Math.max(0, y))) / 9.8;
          const hop = Math.max(0, dt - touch);
          const radius = Math.min(dt, touch + 0.12) * speed;
          x += (Math.cos(a) + dx * 0.67) * radius;
          z += (Math.sin(a) + dz * 0.67) * radius;
          y = hop > 0 ? 0.03 + Math.max(0, 1.16 * hop - 4.9 * hop * hop) : y + vy * dt - 4.9 * dt * dt;
          w *=
            ramp(t, 0.105, 0.177) * (1 - 0.53 * ramp(dt, 0.025, 0.34)) * (1 - ramp(dt, 0.41, 0.85 + (i % 8) * 0.067));
          tint.lerp(i % 5 ? (i % 7 ? accent : shade) : white, 0.22 + ramp(dt, 0.18, 0.53) * 0.7);
        } else {
          const u = ramp(t, 1.57 + (i % 9) * 0.016, 1.95 + (i % 9) * 0.023);
          pos
            .set(x, y - pivot, z)
            .multiplyScalar(scale)
            .applyQuaternion(tilt);
          x = (offsetX + pos.x) * (1 - u) + 0.08 * Math.sin(a + u * 4);
          z = (offsetZ + pos.z) * (1 - u) + 0.08 * Math.cos(a + u * 4);
          y = (height + pos.y) * (1 - u) + 1.12 * u;
          w *= 0.58 * Math.sin(Math.PI * u);
          tint.lerp(i % 4 ? accent : white, unit(u + 0.18));
        }
        if (w <= 0.003) continue;
        turn.setFromAxisAngle(up, a * 0.1 * (1 - w / cell));
        block(x, y, z, w, w, w, tint, turn);
      }
    }

    // A camera-facing extruded sign stays readable above a chair back.
    const spirit = t >= 1.875;
    const start = laser ? 0.61 : 0.42;
    const pop = spirit
      ? ramp(t, 1.875, 2.15) * (1 - ramp(t, 3.75, 4.03))
      : ramp(t, start, start + 0.17) * (1 - ramp(t, 1.64, 1.875));
    if (pop > 0) {
      pixelSize = pop * (spirit ? 0.024 : 0.028) * (1 + 0.12 * Math.sin(Math.PI * unit((t - start - 0.12) / 0.22)));
      sign.position.set(-dx * 0.047, 1.15 + (spirit ? 0.036 * Math.sin(t * 5) : 0.08 * (1 - pop)), -dz * 0.047);
      lean.setFromAxisAngle(up, 0.14 * Math.sin(t * 5.5));
      for (const mask of spirit ? [ghost, halo] : [ko]) {
        const crown = mask === halo;
        for (const part of mask) {
          block(
            part.x - (crown ? 0.45 : 0),
            part.y + (crown ? 10.25 + Math.sin(t * 9) * 0.44 : 0),
            0,
            part.w,
            1,
            part.color === 0 ? 1.8 : 2,
            paint[part.color]!,
            identity,
            sign
          );
        }
      }
      if (spirit) ring(0.883, 0.242 * pop, Math.atan2(-dz, -dx), 0.022 * pop, accent, 24 * unit((t - 2) / 1.8));
      for (let i = 0; i < 7; i++) {
        const a = t * 2.9 + (tau * i) / 7;
        const s = pop * (0.01 + 0.01 * Math.sin(t * 8 + i)),
          y = 0.915 + (i % 2) * 0.573 + Math.cos(a * 2) * 0.031;
        const x = Math.cos(a) * 0.29,
          z = Math.sin(a) * 0.29;
        block(x, y, z, s * 3, s, s * 3, accent);
        block(x, y, z, s, s * 4, s, white);
      }
    }
    beam.visible = rebuild;
    if (rebuild) {
      const u = unit((t - 3.8) / 0.7),
        glow = Math.sin(u * Math.PI);
      beam.scale.set(glow, 1, glow);
      beam.material.color.copy(accent);
      beam.material.opacity = 0.31 * glow;
      ring(0.52, 0.315 * glow, tau * u, 0.021 * glow, shade);
      ring(0.45 + 1.23 * u, 0.294 * glow, -tau * u, 0.024 * glow, accent);
      for (let i = 0; i < 19; i++) {
        const a = i * 2.4 + u * 0.94,
          r = glow * (0.25 + (i % 4) * 0.017);
        block(
          r * Math.cos(a),
          0.39 + 1.8 * ((i / 19 + u) % 1),
          r * Math.sin(a),
          0.011 * glow,
          (0.08 + 0.063 * (i % 4)) * glow,
          0.011 * glow,
          i % 3 ? accent : white
        );
      }
    }
    for (const mesh of [blocks, sign]) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    base?.restore();
    base = undefined;
    object.removeFromParent();
    blocks.dispose();
    sign.dispose();
    cube.dispose();
    material.dispose();
    shadow.geometry.dispose();
    shadow.material.dispose();
    beam.geometry.dispose();
    beam.material.dispose();
  }
  return { object, tick, dispose };
}
