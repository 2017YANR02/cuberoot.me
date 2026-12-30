import * as T from 'three';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const V = (...a) => new T.Vector3(...a),
  Q = () => new T.Quaternion();
import { createReplayDriver } from '@cuberoot/puzzle-render-core/replay/mountReplayCube';
export function animate({
  track,
  readyAt,
  checkContact,
  model,
  scene,
  rig,
  models,
  frames,
  surface,
  shadow: layerShadow,
  at,
  camera,
  cube,
  clip,
  events,
  angles,
}) {
  // A tracked solve owns the cube layers. Only manual films drive them from the rig.
  const player = clip.replay.captured ? null : createReplayDriver(cube);
  if (player) {
    player.setup([...clip.replay.manual.setup, ...events.map(e => e.text)]);
    if (!cube.complete) throw Error('Hand playback did not finish solved');
  }
  const occluders = Array.from({ length: 20 }, () => new T.Vector4());
  const materials = new Set();
  cube.traverse((o) => {
    const m = o.material;
    if (!m?.fragmentShader?.includes('gl_FragColor = vec4(col, alpha)') || materials.has(m)) return;
    materials.add(m);
    m.uniforms.digits = { value: occluders };
    m.fragmentShader =
      'uniform vec4 digits[20];\n' +
      m.fragmentShader.replace(
        'gl_FragColor = vec4(col, alpha);',
        `
    vec3 shadeN=normalize(vNormal);
    float dark=0., indirect=0.;
    for(int f=0;f<20;f+=2){
      vec3 a=digits[f].xyz+vEye, b=digits[f+1].xyz-digits[f].xyz;
      vec3 d=a+b*clamp(-dot(a,b)/max(1.,dot(b,b)),0.,1.);
      float r=digits[f].w;
      float nearD=length(d);
      float gap=max(0.,nearD-r);
      float facing=smoothstep(-.38,.45,dot(d,shadeN)/r);
      vec3 light=vec3(-.42,.43,.80);
      float h=max(0.,dot(d,light));
      float penumbra=length(d-light*h)/r;
      dark=max(dark,facing*(.58*exp(-gap*.094)+.28*exp(-h*.017)*(1.-smoothstep(.52,1.9,penumbra))));
      indirect+=facing*max(0.,1.-gap/(r*3.));
    }
    col*=max(vec3(.17),vec3(1.)-vec3(.94,.995,1.)*(dark+.049*min(2.,indirect)));
    gl_FragColor = vec4(col, alpha);`,
      );
    m.needsUpdate = true;
  });
  const { start, stop, release, pickup } = track;
  let last = -1;
  const mix = surface.read();
  function pose(t) {
    const idx = Math.floor(t),
      a = frames[idx],
      b = frames[idx + 1] ?? a,
      f = t - idx;
    for (let i = 0; i < a.pose.length; i += 7) {
      for (let j = i; j < i + 3; j++) mix.pose[j] = a.pose[j] * (1 - f) + b.pose[j] * f;
      T.Quaternion.slerpFlat(mix.pose, i + 3, a.pose, i + 3, b.pose, i + 3, f);
    }
    surface.display(mix);
  }
  function turn(time) {
    const t = at(time);
    let n = events.findIndex((e) => e.end > t);
    if (n < 0) n = events.length;
    if (last < 0 || last > n) {
      player.setup(clip.replay.manual.setup);
      last = 0;
    }
    while (last < n) player.commit(events[last++].text);
    const e = events[n];
    if (!e || t <= e.start) {
      layerShadow();
      if (e) player.animate(e.text, 0);
      return false;
    }
    const fraction = (i) => (i <= e.start ? 0 : i >= e.end ? 1 : clamp(angles[i] / e.range));
    let k = Math.floor(t),
      f = t - k;
    const progress = fraction(k) * (1 - f) + fraction(k + 1) * f;
    player.animate(e.text, progress);
    const slices = cube.table.convert(new TwistAction(e.text));
    layerShadow({ axis: slices[0].group.axis, layers: slices.map((p) => p.group.layer), angle: e.range * progress });
    return true;
  }
  // Some clips include the approach to the timer before the ready light.
  const approach = (t) => (readyAt == null ? 0 : 1 - smooth((t - readyAt + 0.23) / 0.23));
  function hand(time) {
    pose(at(time));
    for (const m of models) {
      const g = m.group,
        side = -m.side;
      const leaving = time > (release + pickup) / 2;
      // Start with a small stagger. The last hand landing determines the stop.
      const right = side === 1;
      const rise = start - (right ? 0.042 : 0.008);
      const slap = stop - (right ? 0.018 : 0);
      const air = leaving
        ? 1 - clamp((time - release + 0.012) / (slap - release + 0.012))
        : clamp((time - rise) / (pickup + 0.008 - rise));
      const opening = 1 - smooth(air);
      const age = time - slap;
      const arrival = approach(time + (right ? 0.025 : 0));
      const relax = smooth((time - stop - 0.36 + (right ? 0.044 : 0)) / 0.44);
      const bounce = Math.sin(Math.PI * clamp((age - 0.023) / 0.092));
      const press = Math.sin(Math.PI * clamp((age + 0.005) / 0.042));
      const arc = Math.sin(air * Math.PI) ** 2;
      const settle = leaving ? smooth((age + 0.005) / 0.105) : 0;
      g.scale.setScalar(1 - 0.235 * opening);
      if (opening === 0) {
        // Ease the free fingertips off extension without breaking any planted contact.
        g.updateMatrix();
        for (const [name, slack] of [
          ['pinky', 0.21],
          ['ring', 0.11],
          ['middle', 0.055],
        ]) {
          const f = m.fingers[name];
          const tip = f.tipOffset.clone();
          for (let node = f.tip; node && node !== rig; node = node.parent) {
            node.updateMatrix();
            tip.applyMatrix4(node.matrix);
          }
          const distance = V(
            Math.max(0, Math.abs(tip.x) - 96),
            Math.max(0, Math.abs(tip.y) - 96),
            Math.max(0, Math.abs(tip.z) - 96),
          ).length();
          const free =
            smooth((distance - 38) / 55) * (1 - smooth((Math.abs(f.mid.rotation.y) - 0.35) / 0.63));
          const curl = slack * free * (1 + 0.19 * Math.sin(13 * time + side));
          if (curl > 0.001) {
            f.mid.rotateY(-curl);
            f.tip.rotateY(-0.65 * curl);
            f.root.rotateY(-0.24 * curl);
          }
        }
        m.refreshFingerBones();
      }
      if (opening > 0) {
        const target = V(
          side * ((right ? 10.75 : 10.06) + relax * 13),
          -15.66 - arrival * 0.8 - relax * 18 + (right ? 0.53 : -0.18),
          4.55 + arrival * 3.7 + bounce * 0.35 + relax * 2.5 - 0.22 * press,
        );
        const world = g.position
          .clone()
          .multiplyScalar(model.scale.x)
          .applyQuaternion(model.quaternion)
          .add(model.position);
        if (leaving) {
          // Palm releases in the air. It heads to the sensor independently of the fall.
          world.z += smooth((time - release + 0.001) / 0.082) * 7.2;
          world.y -= smooth((time - release + 0.001) / 0.082) * 9.7;
        }
        world
          .lerp(target, opening)
          .add(V(side * (leaving ? 2.4 : 1.55) * arc, 0, arc * (leaving ? 0.96 : 3.1)));
        const inv = model.quaternion.clone().invert();
        g.position.copy(world.sub(model.position).applyQuaternion(inv).divideScalar(model.scale.x));
        // Angle the right palm inwards. The four fingers drape over the raised wings.
        const yaw = right ? (leaving ? 0.345 : 0.382) : leaving ? 0.105 : 0.16;
        const q = Q()
          .setFromEuler(
            new T.Euler(
              0,
              0.088 + 0.03 * press + 0.13 * arrival,
              Math.PI / 2 + side * (yaw + 0.048 * arc - 0.07 * relax),
              'ZXY',
            ),
          )
          .multiply(
            Q().setFromAxisAngle(V(1, 0, 0), Math.PI - side * ((right ? 0.105 : 0.058) + 0.18 * arc)),
          );
        g.quaternion.slerp(inv.clone().multiply(q), opening);
        Object.entries(m.fingers).forEach(([name, f]) => {
          const i = ['index', 'middle', 'ring', 'pinky'].indexOf(name),
            thumb = i < 0;
          const curl =
            (thumb ? (right ? 0.129 : 0.155) : [0.125, 0.156, 0.173, 0.153][i]) +
            0.16 * arc +
            0.22 * relax +
            0.025 * bounce -
            0.018 * press;
          const forward = V(1, 0, 0).applyQuaternion(f.rootBase);
          const reach = right && !leaving ? smooth((time - start + 0.105) / 0.099) : 0;
          const spread = leaving ? (right ? 0.061 : -0.044) : right ? -0.024 : -0.055;
          const splay = thumb
            ? (right ? -0.407 : -0.305) + 0.2 * arc + 0.12 * relax
            : (1.5 - i) * (spread + 0.045 * arc - 0.025 * settle + 0.035 * reach) +
              side * Math.atan2(forward.y, forward.x) * 0.9 +
              0.012 * Math.sin(i + side) +
              (i === 3 ? -0.035 : i === 0 && right ? -0.043 : 0);
          const blend = clamp(opening * (1.14 + 0.067 * i) + 0.05 * arc);
          f.meta?.quaternion.slerp(Q(), blend);
          f.root.quaternion.slerp(
            f.rootBase.clone().multiply(Q().setFromEuler(new T.Euler(0, -curl, -side * splay))),
            blend,
          );
          f.mid.quaternion.slerp(Q().setFromAxisAngle(V(0, 1, 0), -curl * (thumb ? 0.84 : 1.18)), blend);
          f.tip.quaternion.slerp(Q().setFromAxisAngle(V(0, 1, 0), -curl * (thumb ? 0.31 : 0.7)), blend);
        });
        // Swing the thumb to the angled front strip, preserving the bone lengths.
        // The hand can roll a little on impact while the thumb pad stays seated.
        const contact = (1 - arrival) * smooth((opening - 0.91) / 0.09) * (1 - smooth(relax / 0.04));
        if (contact > 0) {
          const thumb = m.fingers.thumb;
          thumb.tip.updateWorldMatrix(true, false);
          const surface = thumb.tipOffset.clone().multiplyScalar(0.63).applyMatrix4(thumb.tip.matrixWorld);
          const parent = thumb.root.parent.matrixWorld.clone().invert();
          const from = surface.clone().applyMatrix4(parent).sub(thumb.root.position);
          const pad = V(side * (right ? 4.25 : 4.18), right ? -12.75 : -12.65, 2.13).multiplyScalar(28);
          const to = pad.clone().applyMatrix4(parent).sub(thumb.root.position);
          const swing = Q().setFromUnitVectors(from.normalize(), to.normalize());
          thumb.root.quaternion.premultiply(Q().slerp(swing, contact));
          thumb.tip.updateWorldMatrix(true, false);
          const actual = thumb.tipOffset.clone().multiplyScalar(0.63).applyMatrix4(thumb.tip.matrixWorld);
          const delta = pad
            .sub(actual)
            .multiplyScalar(contact / 28)
            .applyQuaternion(inv)
            .divideScalar(model.scale.x);
          g.position.add(delta);
        }
        m.poseCorrective();
      }
      const arm = m.forearm;
      const q = model.quaternion.clone().multiply(g.quaternion);
      const dq = arm.bone.quaternion.clone().multiply(arm.bindQuat.clone().invert());
      const curr = arm.bindDir.clone().applyQuaternion(dq).applyQuaternion(q);
      const aim = V(side * (0.75 - 0.42 * opening), -1, -0.33 * (1 - opening))
        .normalize()
        .lerp(curr, 0.16 * (1 - opening))
        .normalize();
      const adjust = Q().setFromUnitVectors(curr, aim);
      arm.bone.quaternion.premultiply(q.clone().invert().multiply(adjust).multiply(q));
    }
    scene.updateMatrixWorld(true);
    // Check both wings relative to the centre of the plate in either camera gate.
    // Only test planted poses, never the staggered touch or the return arc.
    if (checkContact && ((time < start - 0.06 && !approach(time)) || (time > stop + 0.13 && time < stop + 0.25))) {
      for (const m of models) {
        const { thumb, middle, ring } = m.fingers;
        function onSensor(point, x, y, w, h) {
          point.project(camera);
          return Math.abs(540 + width * point.x / 2 - x) < w && Math.abs(494 * (1 - point.y) - y) < h;
        }
        const tip = thumb.tipOffset.clone().multiplyScalar(0.63).applyMatrix4(thumb.tip.matrixWorld);
        const onWing = [middle, ring].some((f) => {
          const point = V()
            .setFromMatrixPosition(f.root.matrixWorld)
            .lerp(V().setFromMatrixPosition(f.mid.matrixWorld), 0.58);
          return onSensor(point, 540 - 300 * m.side, 691, 86, 55);
        });
        if (!onWing || !onSensor(tip, 540 - 150 * m.side, 800, 35, 23))
          throw Error('Missed a G5 sensor at ' + time);
      }
    }
    let j = 0;
    for (const m of models)
      for (const [name, f] of Object.entries(m.fingers)) {
        const r =
          (name === 'thumb' ? 25.5 : name === 'pinky' ? 16.5 : 20.5) * model.scale.x * 28 * m.group.scale.x;
        const p = f.tipOffset
          .clone()
          .multiplyScalar(0.69)
          .applyMatrix4(f.tip.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse);
        const b = V().setFromMatrixPosition(f.mid.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        occluders[j++].set(p.x, p.y, p.z, r);
        occluders[j++].set(b.x, b.y, b.z, r);
      }
  }
  const shadow = document.createElement('canvas');
  const width = camera.view?.width ?? 1080;
  const left = (1080 - width) / 2;
  shadow.width = width / 2;
  shadow.height = 494;
  const shade = shadow.getContext('2d');
  function compose(ctx, img, t) {
    shade.clearRect(0, 0, shadow.width, 494);
    shade.globalCompositeOperation = 'source-over';
    shade.drawImage(img, 0, 0, shadow.width, 494);
    shade.globalCompositeOperation = 'source-in';
    shade.fillStyle = '#0c0923';
    shade.fillRect(0, 0, shadow.width, 494);
    const contact = Math.max(
      (1 - approach(t)) * (1 - smooth((t - start + 0.039) / 0.105)),
      smooth((t - stop + 0.104) / 0.1) *
        (1 - smooth((t - stop - 0.36) / 0.13)) *
        (1 - 0.23 * Math.sin(clamp((t - stop - 0.023) / 0.092) * Math.PI)),
    );
    ctx.save();
    ctx.globalAlpha = 0.29 + contact * 0.15;
    ctx.filter = 'blur(' + (33 - 17 * contact) + 'px)';
    ctx.drawImage(shadow, left + 23 - contact * 16, 51 - contact * 33, width, 988);
    if (contact > 0) {
      ctx.filter = 'blur(5px)';
      ctx.globalAlpha = contact * 0.47;
      ctx.drawImage(shadow, left + 5, 11, width, 988);
    }
    ctx.restore();
    ctx.drawImage(img, left, 0);
  }
  return { hand, turn: player ? turn : undefined, compose, dispose: () => player?.dispose() };
}
