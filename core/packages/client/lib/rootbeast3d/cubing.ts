import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, Quaternion, Vector3, type Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import type { Rig } from './rig';
import { ball, box, ease, group, mesh, pulse, ring, star, TAU, tube } from './kit';

const { PI, sin, cos } = Math;
const gold = 0xffbb27, ink = 0x18233a, lemon = 0xffef94;
const colors = { U: 0xffdf12, R: 0x18cd66, F: 0xf62936, D: 0xfff9f5, L: 0x178bff, B: 0xff8412 };

// The three independently moving parts are the bottom two layers, U and UF.
// Paint the final aligned state and run the turns backwards to get the setup.
// This always leaves the flying edge at the front, even after a single U.
function puzzle(parent: Object3D, step: number, algorithm: string) {
  const root = group(parent), upper = group(root), edge = group(upper, 0, step, step);
  const plastic = new RoundedBoxGeometry(.973, .973, .973, 1, .087);
  const cap = new RoundedBoxGeometry(.861, .861, .065, 1, .032);
  const state = applyScramble(3, algorithm);
  const parts: BufferGeometry[][] = [[], [], []];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue;
    const part = y < 1 ? 0 : !x && z === 1 ? 2 : 1;
    const add = (source: BufferGeometry, color: number, pitch = 0, yaw = 0) => {
      const geometry = new BufferGeometry().copy(source);
      if (source === cap) geometry.translate(0, 0, .474).rotateX(pitch).rotateY(yaw);
      if (part !== 2) geometry.translate(x, y, z);
      const rgb = new Float32Array(geometry.attributes.position.count * 3);
      const tint = new Color(color);
      for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
      geometry.setAttribute('color', new BufferAttribute(rgb, 3));
      parts[part].push(geometry);
    };
    add(plastic, ink);
    if (x === 1) add(cap, colors[state.R[(1 - y) * 3 + 1 - z]], 0, PI / 2);
    if (x === -1) add(cap, colors[state.L[(1 - y) * 3 + 1 + z]], 0, -PI / 2);
    if (y === 1) add(cap, colors[state.U[(1 + z) * 3 + 1 + x]], -PI / 2);
    if (y === -1) add(cap, colors[state.D[(1 - z) * 3 + 1 + x]], PI / 2);
    if (z === 1) add(cap, colors[state.F[(1 - y) * 3 + 1 + x]]);
    if (z === -1) add(cap, colors[state.B[(1 - y) * 3 + 1 - x]], 0, PI);
  }
  [root, upper, edge].forEach((parent, i) => {
    const part = mesh(parent, mergeGeometries(parts[i]), 0xffffff);
    part.material.vertexColors = true;
    part.scale.setScalar(step);
  });
  return { root, upper, edge, step };
}

const turns = {
  inspection: { end: 'R U F', beats: [.2, .36, .53, .69] },
  cubing: { end: '', beats: [.14, .32, .4, .58] },
  aurora: { end: '', beats: [.1, .23, .29, .42] },
  'cube-pop': { end: '', beats: [.12, .26, .3, .42] },
  pop: { end: 'R U', beats: [.05, .18, .89, 1] },
};

function practice(r: Rig, id: keyof typeof turns) {
  const { end, beats: [a, b, c, d] } = turns[id];
  const single = id === 'pop', pops = single || id === 'cube-pop';
  const sky = id === 'aurora', solves = id === 'cubing' || sky;
  if (sky) r.span = 4.5;
  const { root, upper, edge, step } = puzzle(r.actor, single ? .198 : .222, end);
  const contact = new Vector3(), goal = new Vector3(), inverse = new Quaternion();
  const glints = solves ? [-1, 1].map(side => star(r.actor, lemon, side * .78, .6, 1.28, .09)) : [];

  return (t: number) => {
    const first = ease(a, b, t), second = ease(c, d, t);
    const unwind = solves ? ease(.89, 1, t) : 0;
    const turn = solves ? first + second - 2 + 2 * unwind : second - first + Number(single);
    upper.rotation.y = turn * PI / 2;
    const delight = solves ? ease(d, d + .12, t) - ease(.82, .95, t) : 0;
    const study = id === 'inspection' ? pulse(.15, .46, .8, t) : 0;
    const look = id === 'inspection' ? pulse(.66, .8, 1, t) : 0;
    const stroke = sin(first * PI) - sin(second * PI);
    const nod = .1 * stroke + .1 * study;

    // Set the puzzle down before letting go. During each stroke the active
    // paw rides the back corner of U, the opposite paw braces the lower rows.
    const tilt = 1 - delight;
    root.position.set(.02, 1.51 * step + (.068 + .091 * study) * tilt, 1.26);
    root.rotation.set(.155 * tilt, -.29 + .65 * study, -.07 * study, 'YXZ');
    r.actor.rotation.y = -.265 - .1 * study;
    r.body.rotation.set(.065 + .06 * study - (sky ? .23 : .16) * delight, -.16 * study - (sky ? .29 : 0) * delight, nod);
    r.body.position.y -= .052 * delight;
    r.body.position.z -= .08 * delight;
    r.lookX = -.6 * stroke - .36 * study - (sky ? .63 : 0) * delight;
    r.lookY = -.91 + .88 * look + (sky ? 1.86 : 1.18) * delight;
    r.brow = .36 * (1 - delight - look);
    r.smile = .09 + .9 * delight + .64 * look;
    r.open = .6 * delight + .3 * look;
    r.blush = .7 * delight;
    for (const side of [-1, 1]) {
      const paw = side < 0 ? r.left : r.right;
      const push = (start: number, phase: number) => {
        const release = .35 + Math.min(0, side * root.rotation.y) * .6;
        const reach = ease(start - .045, start, t) - ease(release, release + .48, phase);
        const angle = (phase - .5) * PI / 2;
        const distance = step * Math.SQRT2 * 1.5 + .155;
        goal.set(side * distance * cos(angle), step, distance * sin(angle));
        paw.position.lerp(goal, reach);
        paw.rotation.z = side * reach * .88;
      };
      paw.position.set(side * (step * 1.5 + .162), -.072, -.182);
      if (side === (solves ? -1 : 1)) push(a, first);
      if (side < 0 && t > b) push(c, second);
      if (solves && side > 0 && t > d) push(.89, unwind);
      paw.position.applyQuaternion(root.quaternion).add(root.position);
      goal.set(side * (sky ? .51 : .96), sky ? .37 : .68, .9);
      paw.position.lerp(goal, delight);
      paw.rotation.z += side * delight * (sky ? .05 : 1.3);
      const foot = side < 0 ? r.backLeft : r.backRight;
      foot.position.set(side * (.92 - .16 * delight), .18, .09 - .55 * delight);
      foot.rotation.set(.29, side * .83, side * .48);
    }
    glints.forEach((spark, i) => {
      spark.rotation.set(.14, TAU * t * 2, .18 * sin(TAU * t));
      spark.scale.setScalar(delight * (.83 + .28 * sin(TAU * t * 5 + i * PI)));
    });
    if (!pops) return;

    // UF follows a ballistic arc to the paw, then the paw carries the same
    // solid piece back to the open socket. No history is required when seeking.
    const launch = single ? .21 : .46, catchAt = single ? .55 : .657, seat = single ? .8 : .84;
    const flight = Math.min(1, Math.max(0, (t - launch) / (catchAt - launch)));
    const replace = ease(catchAt + .032, seat, t);
    const hand = ease(catchAt - .115, catchAt, t) - ease(seat - .11, seat - .028, t);
    const reach = ease(launch + .02, catchAt - .035, t) - replace;
    const arc = 4 * flight * (1 - flight);
    const shy = pulse(seat - .005, seat + .07, 1, t);
    contact.set(0, step, step).applyQuaternion(root.quaternion).add(root.position);
    goal.set(single ? -1.01 : -.77, single ? .918 : .725, 1.137);
    contact.lerp(goal, flight * (1 - replace));
    contact.y += (single ? 1.03 : .38) * arc + .19 * sin(PI * replace);
    contact.z += .213 * arc + .119 * sin(PI * replace);
    edge.position.copy(contact).sub(root.position).applyQuaternion(inverse.copy(root.quaternion).invert());
    edge.rotation.set(TAU * flight, -.53 * arc, -TAU * flight);
    r.left.position.lerp(goal.set(-.97, .46, 1.062), reach);
    r.left.position.lerp(contact.add(goal.set(-.103, -.194, -.129)), hand);
    r.left.rotation.z -= hand * 1.07;
    r.body.position.x -= (single ? .22 : .09) * reach;
    r.body.rotation.y -= .25 * reach;
    r.body.rotation.x -= .32 * arc;
    r.body.rotation.z += .192 * reach - .117 * shy;
    r.lookX -= .96 * reach;
    r.lookY += 1.83 * arc + .7 * shy;
    r.brow -= 1.23 * reach;
    r.open += .86 * arc;
    r.smile += .86 * shy - reach;
    r.blush = shy;
  };
}

// Aim at an actual point on the turning front row. The pointer pivots in the
// paw without stretching as its tip sweeps from the right sticker to the left.
function lesson(r: Rig) {
  r.span = 4.16;
  const { root, upper } = puzzle(r.stage, .246, "R U R'");
  const rod = group(r.stage);
  tube(rod, 0xffefba, [[0, -.177, 0], [0, 1.01, 0]], .024);
  ball(rod, 0xff525e, 0, 1.01, 0, .059);
  ball(rod, gold, 0, -.177, 0, .04);
  const axis = new Vector3(), up = new Vector3(0, 1, 0), tip = new Vector3();
  return (t: number) => {
    const first = ease(.2, .36, t), second = ease(.52, .68, t);
    const show = ease(.01, .156, t) - ease(.694, .89, t);
    const cue = ease(.16, .36, t) - ease(.48, .68, t);
    const listen = pulse(.69, .812, 1, t);
    root.position.set(-1.051, 1.53 + .038 * cos(TAU * t), .404);
    root.rotation.set(.18, -.39 + .203 * cue, -.024, 'YXZ');
    upper.rotation.y = (second - first) * PI / 2;
    r.actor.position.x = .23;
    r.actor.rotation.y = -.26 - .382 * show;
    r.body.rotation.set(-.186 * show, -.237 * show, -.109 * listen);
    r.lookX = -.96 * show;
    r.lookY = .768 * show;
    r.smile = .76 - .53 * show;
    r.open = pulse(.04, .137, .18, t) + .57 * pulse(.43, .485, .569, t);
    r.wink = pulse(.73, .782, .861, t);
    tip.set(.18 - .396 * cue, .24 * show, .58).applyQuaternion(root.quaternion).add(root.position);
    tip.y -= (1 - show) * .248;
    const dx = tip.x + .612, dz = tip.z - .544;
    axis.set(dx, Math.sqrt(1.01 ** 2 - dx * dx - dz * dz), dz);
    rod.position.copy(tip).sub(axis);
    rod.quaternion.setFromUnitVectors(up, axis.normalize());
    r.left.position.copy(rod.position).sub(r.actor.position).applyAxisAngle(up, -r.actor.rotation.y);
    r.left.rotation.z = -.83;
    r.right.position.y += .226 * listen;
    r.right.position.z += .132 * listen;
  };
}

function timer(r: Rig) {
  const clock = group(r.actor, 0, 0, 1.059);
  box(clock, 0x14213a, 0, .081, 0, 1.973, .155, .442, .073);
  box(clock, 0x42567d, 0, .109, 0, 1.961, .138, .439, .067);
  for (const side of [-1, 1]) {
    mesh(clock, new CylinderGeometry(.186, .19, .029, 32), ink, side * .694, .182, 0);
    mesh(clock, new CylinderGeometry(.149, .155, .032, 32), colors.L, side * .694, .197, 0);
  }
  const screen = group(clock, 0, .165, .155);
  screen.rotation.x = -.398;
  box(screen, ink, 0, 0, 0, .857, .29, .141, .063);
  box(screen, 0xd3fffa, 0, 0, .067, .66, .23, .039, .018);
  const lamp = ball(screen, 0x4d627d, -.364, .027, .074, .024);
  const masks = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
  ball(screen, ink, -.087, -.073, .093, .015);
  const digits = [-.193, .054, .215].map(x => [
    [0, 1], [1, .5], [1, -.5], [0, -1], [-1, -.5], [-1, .5], [0, 0],
  ].map(([dx, dy]) => box(screen, ink, x + dx * .05, dy * .084, .093, dx ? .02 : .093, dx ? .076 : .02, .011, 0)));
  return (t: number) => {
    const down = ease(.014, .14, t) - ease(.894, 1, t);
    const up = ease(.47, .552, t) - ease(.732, .81, t);
    const nod = pulse(.78, .823, .892, t);
    const lift = .174 * pulse(.012, .067, .14, t) + .15 * pulse(.892, .936, 1, t);
    const fidget = up * sin(5 * TAU * t);
    r.actor.rotation.y = -.075 - .202 * (1 - down);
    r.body.rotation.set(.198 * down - .283 * up + .135 * nod, .112 * fidget, -.11 * fidget);
    r.body.position.y += .046 * up - .051 * nod;
    r.lookY = -.88 + .543 * up;
    r.lookX = .577 * fidget;
    r.smile = .546 * (1 - down) + .741 * pulse(.83, .91, .986, t);
    r.open = up * .27 + nod * .74;
    r.brow = .447 * down;
    for (const side of [-1, 1]) {
      const paw = side < 0 ? r.left : r.right;
      paw.position.set(side * (.59 + .104 * down - .073 * up), .15 + .207 * down + lift + .35 * up + side * .092 * fidget,
        .598 + .461 * down - .149 * up);
      paw.rotation.set(.36 * up, -.08 * side, side * up * 1.31);
    }
    // Four-second clip, measured in centiseconds between release and contact.
    const ticks = t > .96 ? 0 : Math.round(Math.max(0, Math.min(.81, t) - .47) * 400);
    lamp.material.emissive.set(t > .35 && t < .81 ? 0x10f898 : down > .99 ? 0xff4d29 : 0);
    digits.forEach((bars, index) => {
      const mask = masks[Math.floor(ticks / 10 ** (2 - index)) % 10];
      bars.forEach((bar, i) => { bar.visible = Boolean(mask & 1 << i); });
    });
  };
}

function record(r: Rig) {
  const medal = group(r.actor);
  for (const side of [-1, 1]) {
    box(medal, side < 0 ? colors.L : colors.F, side * .071, .317, 0, .12, .386, .043, .013).rotation.z = side * .365;
  }
  ring(medal, gold, 0, .23, .016, .059, .024);
  const disc = mesh(medal, new CylinderGeometry(.233, .233, .083, 48), gold);
  disc.rotation.x = PI / 2;
  disc.material.metalness = .216;
  ring(medal, 0xffdf69, 0, 0, .046, .206, .021);
  star(medal, lemon, 0, .005, .06, .151);
  const sparks = [star(medal, gold, -.26, .36, .073, .089), star(medal, lemon, .246, -.143, .096, .058)];
  return (t: number) => {
    const raise = ease(.038, .282, t) - ease(.748, .992, t);
    const u = Math.max(0, Math.min(1, (t - .341) / .328));
    const jump = 4 * u * (1 - u);
    const crouch = pulse(.238, .341, .438, t) + pulse(.603, .695, .793, t);
    r.actor.position.y = .385 * jump;
    r.actor.rotation.y = -.244 + .37 * jump - .096 * crouch;
    r.body.position.y -= .104 * crouch;
    r.body.rotation.set(.165 * crouch - .14 * jump, .11 * jump, -.12 * jump + .09 * crouch);
    r.lookX = -.93 + .917 * raise;
    r.lookY = -.616 + .729 * raise;
    r.open = .606 - .472 * raise + .748 * jump;
    r.smile = raise;
    r.blush = raise;
    r.left.position.set(-.75 - .19 * raise, .736 + .212 * raise, .978 - .113 * raise);
    r.left.rotation.z = -.996;
    r.right.position.set(.59 + .297 * raise, .15 + .209 * raise + .419 * jump, .76 + .07 * raise);
    r.right.rotation.z = 1.32 * jump;
    r.backLeft.rotation.x = .806 * jump;
    r.backRight.rotation.x = -.56 * jump;
    r.backLeft.position.x -= .178 * jump;
    r.backRight.position.x += .159 * jump;
    medal.rotation.set(-.328 + .233 * sin(2 * TAU * t), .25 + .472 * sin(TAU * t), -.248 + .42 * sin(2 * TAU * t));
    medal.position.set(0, -.471, 0).applyQuaternion(medal.quaternion).add(r.left.position);
    sparks.forEach((spark, i) => {
      spark.rotation.y = TAU * 2 * t;
      spark.scale.setScalar(.28 + .82 * pulse(.097 + .28 * i, .23 + .28 * i, .46 + .28 * i, t));
    });
  };
}

export function cubing(id: string, r: Rig) {
  switch (id) {
    case 'timer': return timer(r);
    case 'personal-best': return record(r);
    case 'teaching': return lesson(r);
    case 'inspection': case 'cubing': case 'pop': case 'cube-pop': case 'aurora': return practice(r, id);
  }
}
