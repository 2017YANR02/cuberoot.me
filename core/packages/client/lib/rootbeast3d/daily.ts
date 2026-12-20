import { ExtrudeGeometry, LatheGeometry, Mesh, ShaderMaterial, Shape, SphereGeometry, Vector2 } from 'three';
import type { Rig } from './rig';
import { ball, box, ease, group, mesh, pulse, ring, star, TAU, tube } from './kit';

const { cos, sin, PI, max } = Math;
const red = 0xff3746, blue = 0x138afd, gold = 0xffc135, pink = 0xff82ac, mint = 0x54e0bf;
const ink = 0x202946, cream = 0xfff8e8, violet = 0x9264ed;
const colors = [red, blue, gold, mint, pink, violet];
const hold = (start: number, inAt: number, outAt: number, end: number, t: number) =>
  ease(start, inAt, t) - ease(outAt, end, t);
const arc = (u: number) => max(0, 4 * u * (1 - u));

// Objects that are picked up live in the same coordinate system as the paws.
// A shared contact point keeps scrubbing and reverse seeks deterministic.
function typing(r: Rig, boss: boolean) {
  const laptop = group(r.actor, 0, .05, 1.028);
  box(laptop, 0x8fa8d1, 0, 0, 0, 1.19, .086, .65);
  box(laptop, ink, 0, .043, .047, 1.09, .017, .39, .008);
  const keys = Array.from({ length: 14 }, (_, i) =>
    box(laptop, 0x526182, (i % 7 - 3) * .15, .058, i < 7 ? -.04 : .135, .137, .036, .15, .012));
  const lid = group(laptop, 0, 0, .29);
  box(lid, 0x21325a, 0, .307, 0, 1.19, .645, .077);
  box(lid, boss ? violet : blue, 0, .31, .037, 1.14, .591, .028);
  box(lid, 0x88ecff, 0, .32, -.04, 1.08, .53, .012);
  ball(lid, mint, .49, .104, .056, .022);
  star(lid, cream, 0, .32, .057, .126);
  const shades = group(r.body, 0, 0, .98);
  if (boss) {
    tube(shades, ink, [[-.51, .05, 0], [0, .085, .02], [.51, .05, 0]], .036);
    for (const sign of [-1, 1]) {
      const lens = group(shades, sign * .61, 0, 0);
      lens.rotation.y = sign * .18;
      box(lens, ink, 0, 0, 0, .54, .36, .087, .043);
      box(lens, 0x28335d, 0, 0, .04, .459, .287, .032);
      tube(lens, 0xc0ecff, [[-.16, .083, .059], [-.053, -.052, .059]], .016);
      tube(lens, ink, [[sign * .2, .08, 0], [sign * .46, .071, -.27], [sign * .52, .03, -.84]], .029);
    }
  }
  return (t: number) => {
    const rest = hold(.61, .72, .84, .98, t);
    const beat = TAU * (boss ? 7 : 5) * t;
    const active = 1 - rest;
    const tap = sin(beat) * active;
    const drift = .065 * sin(2 * TAU * t);
    lid.rotation.x = .18 + .06 * rest;
    r.actor.rotation.y = (boss ? -.35 : -.24) + .11 * rest;
    r.body.rotation.set(.087 - .204 * rest + .025 * cos(beat), drift, tap * (boss ? .073 : .026));
    r.left.position.set(-.37 + drift, .263 + .159 * max(0, tap), 1.01);
    r.right.position.set(.37 + drift, .263 + .159 * max(0, -tap), 1.01);
    keys.forEach((key, i) => {
      const paw = i % 7 < 3 ? r.left : r.right;
      key.position.y = .06 - .02 * (1 - ease(.26, .34, paw.position.y))
        * (1 - ease(.06, .18, Math.abs(paw.position.x - key.position.x)));
    });
    r.lookX = sin(TAU * t * 2) * .72 * active;
    r.lookY = -.88 + 1.2 * rest;
    r.smile = .12 + .86 * rest;
    r.brow = active * .37;
    shades.position.y = .43 * (1 - hold(.02, .17, .86, .98, t)) - .14;
    shades.rotation.z = -.075 * sin(TAU * t);
  };
}

function building(r: Rig) {
  const size = .275;
  const blocks = [blue, gold, red].map(color => box(r.actor, color, 0, 0, 0, size, size, size));
  return (t: number) => {
    const proud = hold(.62, .72, .85, .97, t);
    const reset = ease(.86, 1, t);
    r.actor.rotation.y = -.25 + .2 * proud;
    r.body.rotation.x = .103 - .22 * proud;
    r.lookY = -.86 + .68 * ease(.21, .6, t) + .3 * proud - .68 * reset;
    r.lookX = (-.81 + 1.55 * hold(.22, .34, .38, .59, t)) * (1 - proud);
    r.smile = .19 + .81 * proud;
    r.blush = proud;
    r.brow = .42 * (1 - proud);
    blocks.forEach((block, i) => {
      const from = [.03, .42, -.55][i];
      const start = i * .21 + .045;
      const u = ease(start, start + .182, t);
      const transport = ease(start + .022, start + .155, t);
      const x = from + (-.141 - from) * transport * (1 - reset);
      const y = size * (.5 + i * u * (1 - reset)) + (.13 + .075 * i) * arc(u) + .12 * arc(reset);
      const z = 1.021 + .052 * arc(u);
      block.position.set(x, y, z);
      block.rotation.set(.13 * arc(u), .21 * arc(u) - .18 * arc(reset), .11 * sin(TAU * u));
      const reach = hold(start - .045, start, start + .182, start + .24, t);
      const sign = i === 1 ? 1 : -1;
      const paw = i === 1 ? r.right : r.left;
      paw.position.lerp({ x: x + sign * .298, y: y + .068, z: z - .065 }, reach);
      paw.rotation.z = -sign * reach * .67;
    });
  };
}

export function headphoneCup(parent: Rig['body']) {
  const cup = group(parent);
  ball(cup, ink, 0, 0, 0, .32, .395, .163);
  ball(cup, violet, 0, 0, .121, .265, .317, .102);
  ring(cup, mint, 0, 0, .204, .137, .019);
  star(cup, cream, 0, 0, .225, .104);
  return cup;
}

function music(r: Rig) {
  const headphones = group(r.body, 0, 0, -.27);
  tube(headphones, ink, [[-1.124, 0, 0], [-1.06, .55, 0], [-.68, .8, 0], [0, .88, 0],
    [.68, .8, 0], [1.06, .55, 0], [1.124, 0, 0]], .074);
  for (const side of [-1, 1]) {
    const cup = headphoneCup(headphones);
    cup.position.x = side * 1.11;
    cup.rotation.y = side * PI / 2;
  }
  const notes = [gold, pink, mint, gold].map(color => {
    const note = group(r.stage);
    ball(note, color, -.049, 0, 0, .094, .064, .056).rotation.z = .39;
    tube(note, color, [[.024, 0, 0], [.027, .238, 0]], .023);
    tube(note, color, [[.026, .228, 0], [.115, .181, 0], [.129, .107, -.018]], .03);
    return note;
  });
  return (t: number) => {
    const sway = sin(t * TAU * 2), nod = cos(t * TAU * 4);
    r.body.rotation.set(.043 - .087 * nod, .119 * sway, .105 * sway);
    r.body.position.y += .03 * nod;
    r.tail.rotation.z += .23 * sin(TAU * t * 4 - .57);
    r.left.position.y += .116 * (1 + nod);
    r.right.position.y += .116 * (1 - nod);
    r.lids = max(r.lids, hold(.11, .21, .71, .79, t));
    r.smile = 1;
    r.open = .59 * hold(.49, .54, .66, .75, t);
    r.blush = .84;
    notes.forEach((note, i) => {
      const u = (t + i / 4) % 1;
      const sign = i % 2 ? 1 : -1;
      note.position.set(sign * (1.33 + .176 * sin(PI * u)), .82 + 1.68 * u, .38 * cos(TAU * u));
      note.rotation.set(.083 * sway, .55 * sin(TAU * u), sign * .23 * sin(PI * u));
      note.scale.setScalar(hold(0, .19, .8, 1, u));
    });
  };
}

function juggling(r: Rig) {
  const blocks = [red, blue, gold].map(color => box(r.actor, color, 0, 0, 0, .238, .238, .238));
  return (t: number) => {
    const phase = TAU * 3 * t;
    r.actor.rotation.y = -.19 + .085 * cos(phase);
    r.body.rotation.set(-.086, -.115 * cos(phase + .55), .074 * cos(phase));
    r.lookX = -.86 * cos(phase + .91);
    r.lookY = -.64 + 1.5 * Math.abs(sin(phase + .18));
    r.open = .51 * pulse(.4, .53, .7, t);
    r.smile = .68;
    r.left.position.set(-.86, .56 - .175 * cos(phase), 1.041);
    r.right.position.set(.86, .56 + .175 * cos(phase), 1.041);
    r.left.rotation.z = .53;
    r.right.rotation.z = -.53;
    blocks.forEach((block, i) => {
      const cycle = 2 * ((t + i / 3) % 1);
      const sign = cycle < 1 ? -1 : 1;
      const u = cycle % 1;
      const air = arc(u);
      block.position.set(sign * .86 * (1 - 2 * u), .654 + 1.96 * air, 1.041 + sign * .29 * air);
      block.rotation.set(TAU * u, sign * PI * air, TAU * u);
    });
  };
}

function sweeping(r: Rig) {
  const broom = group(r.actor);
  tube(broom, 0xe29953, [[0, .18, 0], [0, 1.13, 0]], .037);
  ball(broom, red, 0, 1.126, 0, .062);
  box(broom, red, 0, .238, 0, .256, .09, .132);
  for (let i = -3; i <= 3; i++) {
    box(broom, i % 2 ? gold : 0xf8a132, i * .049, .111, 0, .055, .224, .109, .018).rotation.z = i * .153;
  }
  const dust = Array.from({ length: 9 }, (_, i) => ball(r.actor, i % 2 ? 0xa88366 : 0xe4b890, 0, 0, 0, .032 + .009 * (i % 3)));
  const shine = star(r.actor, gold, -.23, .24, 1.25, .114);
  return (t: number) => {
    const sweep = hold(.08, .24, .27, .43, t) + hold(.45, .62, .7, .88, t);
    const brush = pulse(.12, .26, .42, t) + pulse(.49, .64, .8, t);
    const tilt = -.26 + .535 * sweep;
    const x = -.878 + .81 * sweep;
    const z = 1.038 + .038 * brush;
    const y = .004 + .175 * Math.abs(sin(tilt));
    broom.position.set(x, y, z);
    broom.rotation.z = tilt;
    r.actor.rotation.y = -.32;
    r.left.position.set(x - .56 * sin(tilt), y + .56 * cos(tilt), z);
    r.left.rotation.z = tilt;
    const finish = pulse(.69, .85, 1, t);
    r.body.rotation.set(.107 - .132 * finish, -.077 + .22 * sweep, .07 - .13 * sweep);
    r.lookX = -.94 + .96 * sweep;
    r.lookY = -.9 + .68 * finish;
    r.smile = .14 + .85 * pulse(.55, .84, 1, t);
    r.brow = .53 * (1 - finish);
    dust.forEach((grain, i) => {
      const u = ease(.124 + i * .041, .37 + i * .044, t) - ease(.79, .89, t);
      grain.position.set(-.755 + i * .081 + .716 * u, .051 + (.18 + .08 * (i % 3)) * arc(u),
        1.039 + .046 * (i % 3) + .088 * u);
      grain.scale.setScalar((.032 + .009 * (i % 3)) * (1 - ease(.68, 1, u)) * (1 - hold(.71, .78, .9, 1, t)));
    });
    shine.scale.setScalar(pulse(.61, .79, .97, t));
    shine.rotation.y = PI * (t - .78);
  };
}

function carrying(r: Rig) {
  const crate = group(r.actor);
  box(crate, red, 0, 0, 0, .752, .61, .544, .067);
  box(crate, 0xe41e3d, 0, .23, 0, .782, .137, .568);
  box(crate, gold, 0, 0, 0, .112, .624, .571);
  box(crate, gold, 0, 0, 0, .784, .624, .108);
  for (const side of [-1, 1]) {
    ring(crate, gold, .088 * side, .357, 0, .079, .025).rotation.z = side * .44;
  }
  return (phase: number) => {
    const direction = phase < .5 ? 1 : -1;
    const t = (phase * 2) % 1;
    const lift = hold(.13, .31, .68, .835, t);
    const walk = hold(.25, .38, .62, .765, t);
    const step = sin(t * TAU * 3) * walk * direction;
    const squeeze = hold(.035, .123, .852, .95, t);
    const bow = pulse(.016, .14, .285, t) + pulse(.681, .829, .946, t);
    r.actor.position.x = direction * (.52 * ease(.254, .744, t) - .26) - .137;
    r.actor.position.z = .094 * walk;
    r.actor.rotation.y = -.214 + .178 * walk * direction;
    r.body.position.y += .053 * Math.abs(step) - .073 * bow;
    r.body.rotation.set(.073 * bow - .11 * lift, .043 * step, .081 * step);
    r.backRight.position.y += .148 * max(0, step);
    r.backLeft.position.y += .148 * max(0, -step);
    r.backLeft.position.x -= .109 * walk * cos(t * TAU * 3);
    r.backRight.position.x += .109 * walk * cos(t * TAU * 3);
    crate.position.set(.063 * step, .312 + .153 * lift + .059 * Math.abs(step), 1.113);
    crate.rotation.z = .064 * step;
    for (const side of [-1, 1]) {
      const paw = side === -1 ? r.left : r.right;
      paw.position.lerp({ x: crate.position.x + .529 * side, y: crate.position.y + side * .035 * step, z: 1.099 }, squeeze);
      paw.rotation.z = -side * .55 * squeeze;
    }
    r.lookX = .87 * walk * direction;
    r.lookY = -.83 + .87 * lift;
    r.smile = .5 - .74 * lift;
    r.brow = -.83 * lift;
    r.open = .38 * bow;
  };
}

function searching(r: Rig) {
  const glass = group(r.actor);
  ring(glass, gold, 0, 0, 0, .304, .036);
  ring(glass, 0xffefe0, 0, 0, .02, .28, .014);
  const lens = ball(glass, 0x91f7ff, 0, 0, 0, .285, .285, .053);
  lens.material.transparent = true;
  lens.material.opacity = .29;
  lens.material.depthWrite = false;
  tube(glass, cream, [[-.218, .053, .029], [-.16, .154, .035], [-.073, .21, .029]], .019);
  tube(glass, ink, [[.267, -.153, 0], [.568, -.303, -.341]], .061);
  const bug = group(r.actor);
  ball(bug, ink, .1, .104, 0, .066);
  ball(bug, red, -.024, .092, 0, .121, .092, .093);
  for (const side of [-1, 1]) {
    ball(bug, cream, .131, .128, side * .051, .018);
    ball(bug, ink, -.033, .118, side * .084, .026);
    tube(bug, ink, [[.122, .151, side * .025], [.17, .203, side * .104]], .01);
    for (const x of [-.08, 0, .08]) {
      tube(bug, ink, [[x, .071, 0], [x, .074, side * .098], [x - .01, .013, side * .143]], .013);
    }
  }
  return (t: number) => {
    const chase = (time: number) => hold(.025, .254, .332, .56, time);
    const found = hold(.51, .63, .79, .94, t);
    const x = -1.084 + .416 * chase(t - .064);
    const y = .645 + .062 * cos(TAU * t * 2) - .09 * found;
    bug.position.set(-1.158 + .536 * chase(t), .017 * Math.abs(sin(t * TAU * 10)) + .371 * pulse(.58, .682, .791, t), .99);
    bug.rotation.y = PI * hold(.266, .33, .812, .974, t);
    glass.position.set(x, y, 1.243);
    glass.rotation.set(.233 - .364 * found, .1 + .07 * cos(t * TAU * 2), 0);
    r.left.position.set(.475, -.256, -.237).applyEuler(glass.rotation).add(glass.position);
    r.left.rotation.z = .6;
    r.actor.position.x = .043;
    r.actor.rotation.y = -.235;
    r.body.rotation.set(.11 - .148 * found, -.174 + .171 * chase(t), .122 * sin(TAU * t));
    r.body.position.y -= .075 * chase(t);
    r.lookX = -.92 + .86 * chase(t + .037);
    r.lookY = -.827 + .715 * found;
    r.open = .78 * pulse(.529, .62, .725, t);
    r.smile = .21 + .741 * found;
    r.brow = .53 * (1 - found);
  };
}

function magic(r: Rig) {
  const wand = group(r.actor);
  tube(wand, violet, [[0, -.14, 0], [0, .79, 0]], .041);
  tube(wand, cream, [[0, .52, 0], [0, .78, 0]], .044);
  ball(wand, gold, 0, -.129, 0, .065);
  star(wand, gold, 0, .813, 0, .186);
  const sparks = Array.from({ length: 12 }, (_, i) =>
    star(r.actor, [gold, mint, cream, pink][i % 4], 0, 0, 0, i % 3 ? .066 : .114));
  const wave = (t: number) => hold(.06, .245, .34, .535, t) + .453 * pulse(.55, .644, .82, t);
  return (t: number) => {
    const cast = wave(t), raise = hold(.02, .23, .71, .964, t);
    r.left.position.set(-.811 + .205 * cast, .345 + .372 * raise, 1.04);
    r.left.rotation.z = .252 + .51 * raise;
    r.right.position.y += .24 * raise;
    r.actor.rotation.y = -.283 + .27 * cast;
    r.body.rotation.set(.075 - .23 * raise, -.109 + .211 * cast, -.127 * cast);
    r.lookX = -.7 + 1.622 * hold(.229, .465, .728, .969, t);
    r.lookY = -.1 + .995 * raise;
    r.smile = .23 + .769 * raise;
    r.open = .65 * pulse(.267, .585, .801, t);
    wand.position.copy(r.left.position);
    wand.rotation.set(.1 + .32 * cast, 0, .549 - 1.112 * cast);
    sparks.forEach((spark, i) => {
      const u = (t - .232 - .021 * i) / .53;
      const theta = TAU * (u + i / 8);
      spark.visible = u > 0 && u < 1;
      if (!spark.visible) return;
      spark.position.set(-.124 + 1.368 * u + .169 * sin(theta), 1.442 + .62 * arc(u) + .32 * cos(theta) * u,
        1.382 - 1.823 * u + .637 * sin(theta) * u);
      spark.rotation.set(.361 * cos(theta), TAU * u, 1.364 * u);
      spark.scale.setScalar(hold(0, .123, .673, 1, u));
    });
  };
}

function meditate(r: Rig) {
  const idea = group(r.stage, -.178, 2.27, 0);
  const nodes: [number, number, number][] = [[-.521, 0, .134], [0, .312, 0], [.521, 0, .134], [0, -.298, -.207]];
  const blocks = nodes.map(([x, y, z], i) => {
    tube(idea, mint, [nodes[i], nodes[(i + 1) % 4]], .014);
    return box(idea, colors[i], x, y, z, .159, .159, .159, .025);
  });
  return (t: number) => {
    const float = hold(.115, .369, .655, .901, t);
    const calm = hold(.04, .219, .756, .941, t);
    r.actor.position.y = .175 * float;
    r.actor.rotation.y = -.37 + .333 * calm;
    r.body.rotation.x = -.075 * calm;
    r.lids = max(r.lids, calm);
    r.smile = .88 - .657 * calm;
    r.tail.rotation.z += -.281 * calm;
    for (const side of [-1, 1]) {
      const paw = side < 0 ? r.left : r.right;
      paw.position.lerp({ x: side * .204, y: .453, z: .935 }, calm);
      paw.rotation.z = side * 1.116 * calm;
    }
    idea.rotation.set(.286 * cos(TAU * t), t * TAU, .289 * sin(TAU * t));
    idea.position.y = 2.27 + .117 * float;
    blocks.forEach((block, i) => block.rotation.set(.5 * i + t * TAU, i + t * TAU, i * .633));
  };
}

function celebrate(r: Rig) {
  r.span = 3.84;
  const confetti = Array.from({ length: 26 }, (_, i) =>
    box(r.stage, colors[i % colors.length], 0, 0, 0, .052, .113, .015, 0));
  return (t: number) => {
    const jump = arc((t - .177) / .333);
    const crouch = pulse(.021, .129, .212, t) + pulse(.47, .548, .652, t);
    const cheer = hold(.167, .319, .747, .957, t);
    r.actor.position.y = .531 * jump;
    r.actor.rotation.y = -.37 + .525 * jump;
    r.body.position.y -= .116 * crouch;
    r.body.rotation.set(.063 * crouch - .154 * jump, 0, -.15 * jump + .09 * sin(4 * TAU * t) * cheer);
    for (const side of [-1, 1]) {
      const paw = side === -1 ? r.left : r.right;
      paw.position.lerp({ x: side * 1.041, y: .713, z: .655 }, cheer);
      paw.rotation.z = -side * 1.76 * cheer;
      const foot = side === -1 ? r.backLeft : r.backRight;
      foot.position.x += side * .214 * jump;
      foot.rotation.z = side * .48 * jump;
    }
    r.lookY = jump * .63;
    r.open = .813 * cheer;
    r.smile = 1;
    r.lids = max(r.lids, pulse(.259, .399, .464, t));
    r.blush = cheer;
    confetti.forEach((piece, i) => {
      const sign = i % 2 ? -1 : 1;
      const u = (t - .141 - .015 * (i % 8)) / (.564 + (i % 5) * .071);
      piece.visible = u >= 0 && u < 1;
      if (!piece.visible) return;
      piece.position.set(sign * (1.118 - (.755 + .602 * sin(i * 2)) * u + .254 * sin(TAU * u + i)),
        .19 + (2.1 + .596 * sin(i * 3)) * arc(u), -1 + 2.35 * u + .376 * cos(i));
      piece.rotation.set(i + u * 9, i + u * 5, i - u * 8);
      piece.scale.set(.052, .113, .015).multiplyScalar(hold(0, .096, .81, 1, u));
    });
  };
}

function mistake(r: Rig) {
  const halves = [-1, 1].map(side => {
    const shape = new Shape();
    shape.moveTo(.057, .21);
    shape.lineTo(-.023, .069);
    shape.lineTo(.039, -.051);
    shape.lineTo(-.062, -.21);
    shape.lineTo(side * .218, -.21);
    shape.lineTo(side * .218, .21);
    shape.closePath();
    return mesh(r.stage, new ExtrudeGeometry(shape, {
      depth: .218, bevelSize: .012, bevelThickness: .014, bevelSegments: 2,
    }), side === -1 ? red : blue);
  });
  const tears = [-1, 1].map(side => ball(r.body, 0x83e8ff, side * .62, -.217, .88, .044, .091, .046));
  return (t: number) => {
    const breakApart = hold(.095, .223, .719, .846, t);
    const flinch = arc((t - .122) / .22);
    const cry = hold(.277, .38, .683, .788, t);
    const wipe = hold(.319, .46, .679, .791, t);
    r.actor.position.x = .08;
    r.actor.position.y = .189 * flinch;
    r.body.position.y -= .094 * cry;
    r.body.rotation.set(.119 * cry - .21 * flinch, -.23 * flinch, .152 * flinch + .067 * sin(TAU * t * 5) * cry);
    r.lookX = -.996 * breakApart;
    r.lookY = .74 * flinch - .73 * cry;
    r.open = .83 * flinch + .48 * cry;
    r.smile = .51 - 1.47 * breakApart;
    r.brow = -.989 * breakApart;
    r.lids = max(r.lids, cry);
    halves.forEach((half, i) => {
      const side = i ? 1 : -1;
      half.position.set(-1.209 + side * (.017 + .179 * breakApart), 1.608 + side * .082 * breakApart, .232);
      half.rotation.set(.189, -.211 + side * .662 * breakApart, -side * .232 * breakApart);
      const drop = tears[i], u = (t * 6 + i * .33) % 1;
      drop.position.y = -.248 - .602 * u * u;
      drop.position.z = .917 + .079 * u;
      drop.scale.set(.05, .08 + .036 * u, .048).multiplyScalar(cry * arc(u));
      const paw = i ? r.right : r.left;
      paw.position.lerp({ x: side * (.621 + .086 * sin(t * TAU * 6)), y: .567 + .075 * cos(t * TAU * 6), z: .986 }, wipe);
      paw.rotation.z = side * .518 * wipe;
    });
  };
}

function notify(r: Rig) {
  const bell = group(r.stage, -1.1, 2.496, .084);
  const shell = mesh(bell, new LatheGeometry([
    new Vector2(0, -.061), new Vector2(.096, -.072), new Vector2(.176, -.134),
    new Vector2(.205, -.243), new Vector2(.225, -.391), new Vector2(.29, -.461),
    new Vector2(.29, -.486), new Vector2(.267, -.494), new Vector2(.175, -.338),
    new Vector2(0, -.118),
  ], 28), gold);
  shell.material.metalness = .26;
  shell.material.roughness = .323;
  ring(bell, gold, 0, 0, 0, .063, .026);
  ring(bell, 0xff9632, 0, -.409, 0, .241, .019).rotation.x = PI / 2;
  const clapper = group(bell, 0, -.12, 0);
  tube(clapper, 0x9e5628, [[0, 0, 0], [0, -.39, 0]], .023);
  ball(clapper, 0xff7234, 0, -.398, 0, .083);
  const waves = [-1, 1].map(side => tube(r.stage, gold, [
    [-1.1 + side * .435, 2.373, 0], [-1.1 + side * .528, 2.223, 0], [-1.1 + side * .473, 2.01, 0],
  ], .025));
  return (t: number) => {
    const ringTime = hold(.039, .153, .374, .686, t);
    const wake = hold(.118, .184, .684, .919, t);
    const bounce = pulse(.127, .251, .418, t);
    bell.rotation.set(.105 * ringTime, .158, .485 * sin(5 * TAU * t) * ringTime);
    clapper.rotation.z = -.784 * sin(5 * TAU * t - .64) * ringTime;
    waves.forEach(wave => { wave.visible = ringTime * Math.abs(sin(5 * TAU * t)) > .437; });
    r.body.rotation.set(.107 - .318 * wake, -.348 * wake, .109 * wake);
    r.body.position.y += -.092 * (1 - wake) + .079 * bounce;
    r.left.position.lerp({ x: -.934, y: .643, z: .876 }, pulse(.22, .422, .691, t));
    r.lookX = -.965 * wake;
    r.lookY = .973 * wake;
    r.lids = max(r.lids, 1 - wake);
    r.brow = -.493 * bounce;
    r.open = .91 * bounce;
    r.smile = .426 + .53 * wake;
  };
}

function reading(r: Rig) {
  const book = group(r.actor, 0, .379, 1.123);
  box(book, ink, 0, 0, .023, .072, .52, .133);
  for (const side of [-1, 1]) {
    const half = group(book);
    half.rotation.y = side * .32;
    box(half, side < 0 ? blue : mint, side * .261, 0, .048, .52, .532, .045);
    box(half, cream, side * .254, 0, -.012, .492, .497, .095);
    box(half, 0xb2a690, side * .254, .25, -.014, .433, .003, .011, 0);
    if (side > 0) star(half, cream, .281, .014, .081, .122);
    else box(half, gold, -.303, -.212, -.019, .07, .216, .016, 0);
  }
  const leaf = group(book, 0, 0, -.064);
  box(leaf, 0xfffdf2, .24, 0, 0, .473, .489, .012, 0);
  for (let i = 0; i < 5; i++) box(leaf, i ? 0x94c7cf : red, .238, .139 - i * .064, 0, i ? .348 : .19, .013, .014, 0);
  return (t: number) => {
    const turn = ease(.351, .598, t);
    const delight = hold(.646, .77, .867, .97, t);
    const reach = pulse(.309, .445, .608, t);
    book.rotation.x = .599 - .178 * delight;
    leaf.rotation.y = .326 + (PI - .652) * turn;
    leaf.visible = turn > 0 && turn < 1;
    r.actor.rotation.y = -.282;
    r.body.rotation.set(.136 - .241 * delight, .093 * sin(3 * TAU * t), -.079 * reach - .064 * delight);
    r.body.position.y += .03;
    r.lookX = -.852 * cos(TAU * 3 * t) * (1 - delight);
    r.lookY = -.95 + 1.19 * delight;
    r.smile = .133 + .863 * delight;
    r.blush = delight;
    r.open = .49 * pulse(.471, .583, .71, t);
    r.left.position.set(-.596, .329, 1.027);
    r.right.position.set(.596 - .244 * reach, .329 + .249 * reach, 1.027 + .094 * reach);
    r.left.rotation.z = .63;
    r.right.rotation.z = -.63 - .483 * reach;
  };
}

function bubbles(r: Rig) {
  r.span = 3.84;
  // Thin-film colour depends on the viewing angle, even with the camera orbiting.
  const film = new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec3 n;
      void main() {
        n = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 n;
      void main() {
        vec3 normal = normalize(n);
        float rim = pow(1. - max(0., normal.z), 1.7);
        vec3 color = .62 + .35 * cos(vec3(.2, 2., 4.) + 7. * normal.y + 6. * rim);
        float shine = pow(max(0., dot(normal, normalize(vec3(-.54, .68, .8)))), 49.);
        gl_FragColor = vec4(color + shine, .24 + .89 * rim + shine);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sphere = new SphereGeometry(1, 32, 18);
  const foam = Array.from({ length: 4 }, () => {
    const bubble = new Mesh(sphere, film);
    r.actor.add(bubble);
    return bubble;
  });
  return (t: number) => {
    const blow = hold(.015, .119, .452, .569, t);
    const watch = hold(.391, .619, .79, .969, t);
    r.actor.position.x = .124;
    r.actor.rotation.y = -.462 - .153 * watch;
    r.body.rotation.set(.043 * blow - .211 * watch, -.155 * watch, .078 * watch);
    r.lookX = -.842 * (blow + watch * .8);
    r.lookY = .931 * watch;
    r.smile = .768 - .759 * blow;
    r.open = .486 * blow;
    r.blush = .926 * blow;
    r.left.position.lerp({ x: -.87, y: .543, z: .932 }, watch);
    foam.forEach((bubble, i) => {
      const u = (t - .061 - i * .121) / .563;
      bubble.visible = u > 0 && u < 1;
      if (!bubble.visible) return;
      const radius = (.122 + .039 * i) * hold(0, .175, .856, 1, u);
      bubble.scale.setScalar(radius);
      bubble.position.set(-1.12 * u + .143 * sin(TAU * u + i * .31) - .13 * watch,
        .646 + 1.84 * u * u + .163 * watch, .934 + radius + .43 * sin(PI * u));
    });
  };
}

function thinking(r: Rig) {
  const dots = [0, 1].map(i => ball(r.stage, cream, -.861 - .188 * i, 1.601 + .221 * i, .418, .051 + .029 * i));
  const cloud = group(r.stage, -1.112, 2.183, .246);
  ball(cloud, 0xeaf4ff, 0, .037, 0, .283, .276, .248);
  ball(cloud, cream, -.238, -.044, .03, .181);
  ball(cloud, cream, .238, -.044, .03, .181);
  box(cloud, red, 0, -.026, .237, .213, .213, .213);
  const light = group(r.stage, -1.07, 2.263, .316);
  ball(light, gold, 0, .058, 0, .241).material.emissive.setHex(0x6c3b00);
  box(light, 0x9895df, 0, -.176, 0, .183, .152, .153);
  tube(light, cream, [[-.051, -.104, .166], [-.083, .044, .224], [0, -.012, .232],
    [.083, .044, .224], [.051, -.104, .166]], .014);
  for (let i = -2; i <= 2; i++) {
    const ray = group(light, 0, .058, 0);
    ray.rotation.z = i * .808;
    tube(ray, gold, [[0, .316, 0], [0, .44, 0]], .022);
  }
  return (t: number) => {
    const pondering = hold(.041, .236, .496, .681, t);
    const idea = hold(.61, .707, .853, .992, t);
    const tilt = sin(t * TAU * 2);
    dots.forEach((dot, i) => { dot.visible = t > .088 + .079 * i && t < .615; });
    cloud.scale.setScalar(hold(.17, .272, .532, .64, t));
    cloud.rotation.set(.19, tilt * .475, -.109);
    light.scale.setScalar(idea + .159 * pulse(.67, .721, .797, t));
    light.rotation.z = -.156 * tilt;
    r.actor.rotation.y = -.37 + .34 * pondering;
    r.body.rotation.set(-.094 * pondering - .149 * idea, .139 * tilt, -.163 * tilt * pondering + .094 * idea);
    r.body.position.y -= .082 * pondering;
    r.left.position.lerp({ x: -.436, y: .534, z: .988 }, pondering);
    r.left.rotation.z = -pondering;
    r.right.position.lerp({ x: 1.018, y: .654, z: .679 }, idea);
    r.right.rotation.z = -1.158 * idea;
    r.lookX = -.945 * tilt * pondering - .755 * idea;
    r.lookY = .714 * pondering + .982 * idea;
    r.open = .756 * pulse(.61, .691, .817, t);
    r.smile = .32 - .464 * pondering + .66 * idea;
    r.brow = .426 * pondering;
  };
}

export function daily(id: string, r: Rig): ((t: number) => void) | undefined {
  switch (id) {
    case 'thinking': return thinking(r);
    case 'typing': return typing(r, false);
    case 'building': return building(r);
    case 'headphones': return music(r);
    case 'juggling': return juggling(r);
    case 'sweeping': return sweeping(r);
    case 'carrying': return carrying(r);
    case 'debugger': return searching(r);
    case 'wizard': return magic(r);
    case 'deep-thought': return meditate(r);
    case 'boss': return typing(r, true);
    case 'happy': return celebrate(r);
    case 'error': return mistake(r);
    case 'notification': return notify(r);
    case 'reading': return reading(r);
    case 'bubble': return bubbles(r);
  }
}
