import * as T from 'three';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const V = (...a) => new T.Vector3(...a),
  Q = () => new T.Quaternion();
import { createReplayDriver } from '@cuberoot/puzzle-render-core/replay/mountReplayCube';
export function animate({
  track,
  model,
  scene,
  rig,
  models,
  frames,
  surface,
  at,
  camera,
  cube,
  clip,
  events,
  angles,
}) {
  const player = createReplayDriver(cube);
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
    for (let j = 0; j < a.skin.length; j++) mix.skin[j] = a.skin[j] * (1 - f) + b.skin[j] * f;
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
      rig.shadowSlabs.cos = 1;
      rig.shadowSlabs.sin = 0;
      if (e) player.animate(e.text, 0);
      return false;
    }
    const fraction = (i) => (i <= e.start ? 0 : i >= e.end ? 1 : clamp(angles[i] / e.range));
    let k = Math.floor(t),
      f = t - k;
    const progress = fraction(k) * (1 - f) + fraction(k + 1) * f;
    player.animate(e.text, progress);
    const slices = cube.table.convert(new TwistAction(e.text));
    rig.shadowSlabs.set(
      { axis: slices[0].group.axis, layers: slices.map((p) => p.group.layer), angle: e.range * progress },
      3,
    );
    return true;
  }
  function hand(time) {
    pose(at(time));
    for (const m of models) {
      const g = m.group,
        side = -m.side;
      const leaving = time > (release + pickup) / 2;
      const opening = leaving
        ? smooth((time - release + 0.012 + side * 0.003) / (stop - release + 0.013))
        : 1 - smooth((time - start + 0.01 + side * 0.004) / (pickup - start + 0.02));
      g.scale.setScalar(1 - 0.175 * opening);
      const after = clamp((time - stop - 0.02) / 0.17);
      const relax = smooth((time - stop - 0.18 + side * 0.022) / 0.42);
      const bounce = Math.sin(after * Math.PI);
      const arc = Math.sin(opening * Math.PI);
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
          side * (10.15 + relax * 14 + side * 0.24 + (leaving ? 0.7 : 0)),
          -15.85 - relax * 17 + (leaving ? 0.5 * side : side * 0.23),
          3.1 + bounce * 0.85 + relax * 3 - 0.32 * Math.sin(clamp((time - stop + 0.01) / 0.05) * Math.PI),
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
          .add(V(side * (leaving ? 4.1 : 3.4) * arc, 0, arc * (leaving ? 0.96 : 3.1)));
        const inv = model.quaternion.clone().invert();
        g.position.copy(world.sub(model.position).applyQuaternion(inv).divideScalar(model.scale.x));
        const q = Q()
          .setFromEuler(
            new T.Euler(
              0,
              0.11,
              Math.PI / 2 + side * (0.12 + 0.046 * arc) + 0.043 + (leaving ? 0.09 * side : 0),
              'ZXY',
            ),
          )
          .multiply(Q().setFromAxisAngle(V(1, 0, 0), Math.PI - side * (0.087 + 0.19 * arc)));
        g.quaternion.slerp(inv.multiply(q), opening);
        Object.entries(m.fingers).forEach(([name, f], j) => {
          const i = ['index', 'middle', 'ring', 'pinky'].indexOf(name),
            thumb = i < 0;
          const curl =
            (thumb ? 0.145 : 0.108 + i * 0.022) +
            0.13 * arc +
            0.18 * relax +
            0.06 * bounce +
            0.012 * Math.sin(time * 8 + side + j);
          const forward = V(1, 0, 0).applyQuaternion(f.rootBase);
          const splay = thumb
            ? -0.433 + 0.17 * arc + 0.14 * relax + (leaving ? 0.16 : 0)
            : (1.5 - i) * (-0.049 + 0.06 * arc + (leaving ? 0.064 : 0)) +
              side * Math.atan2(forward.y, forward.x) * 0.85 +
              0.02 * Math.sin(i + side);
          const blend = clamp(opening * (1.12 + 0.08 * i) + 0.06 * arc);
          f.meta?.quaternion.slerp(Q(), blend);
          f.root.quaternion.slerp(
            f.rootBase.clone().multiply(Q().setFromEuler(new T.Euler(0, -curl, -side * splay))),
            blend,
          );
          f.mid.quaternion.slerp(Q().setFromAxisAngle(V(0, 1, 0), -curl * 0.72), blend);
          f.tip.quaternion.slerp(Q().setFromAxisAngle(V(0, 1, 0), -curl * 0.42), blend);
        });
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
  shadow.width = 540;
  shadow.height = 494;
  const shade = shadow.getContext('2d');
  function compose(ctx, img, t) {
    shade.clearRect(0, 0, 540, 494);
    shade.globalCompositeOperation = 'source-over';
    shade.drawImage(img, 0, 0, 540, 494);
    shade.globalCompositeOperation = 'source-in';
    shade.fillStyle = '#0c0923';
    shade.fillRect(0, 0, 540, 494);
    const contact = Math.max(
      1 - smooth((t - start + 0.01) / 0.09),
      smooth((t - stop + 0.104) / 0.1) *
        (1 - smooth((t - stop - 0.18) / 0.11)) *
        (1 - 0.66 * Math.sin(clamp((t - stop - 0.02) / 0.17) * Math.PI)),
    );
    ctx.save();
    ctx.globalAlpha = 0.29 + contact * 0.15;
    ctx.filter = 'blur(' + (33 - 17 * contact) + 'px)';
    ctx.drawImage(shadow, 23 - contact * 16, 51 - contact * 33, 1080, 988);
    if (contact > 0) {
      ctx.filter = 'blur(6px)';
      ctx.globalAlpha = contact * 0.35;
      ctx.drawImage(shadow, 4, 9, 1080, 988);
    }
    ctx.restore();
    ctx.drawImage(img, 0, 0);
  }
  return Object.assign(hand, { turn, compose });
}
