import { BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Shape, SphereGeometry, Vector3, type Object3D } from 'three';
import { ball, box, ease, group, mesh, pulse, ring, star, TAU, tube } from './kit';
import type { Rig } from './rig';

const { sin, cos, PI } = Math;
const paper = 0xfff8e9, ink = 0x283351, gold = 0xffbb37, rose = 0xfa4670;
const mint = 0x56e3d5, water = 0x39bfe6, violet = 0x916bff;
type Animate = (t: number) => void;

// Use the same local contact point on the moving shell for the straw, gum and bites.
function mouth(r: Rig, point: Vector3) {
  r.body.updateMatrix();
  return point.set(0, -.247, .934).applyMatrix4(r.body.matrix);
}

function bubblegum(r: Rig): Animate {
  const gum = group(r.body, 0, -.247, .934);
  const bubble = ball(gum, 0xff89c3, 0, 0, .96, 1);
  bubble.material.roughness = .23;
  ball(gum, paper, -.49, .57, 1.61, .08, .19, .07).rotation.z = -.71;
  ball(gum, paper, -.65, .31, 1.66, .061);
  const flecks = Array.from({ length: 9 }, () => ball(r.actor, 0xff92cb, 0, 0, 0, .047));
  return t => {
    const air = ease(0, .56, t);
    const jump = pulse(.56, .63, .73, t);
    const pop = ease(.56, .78, t);
    gum.visible = t < .56;
    gum.scale.setScalar(.018 + air * .61);
    r.body.rotation.x = -.15 * air * (1 - pop) - .18 * jump;
    r.body.rotation.z = -.13 * jump + .1 * pulse(.73, .82, .99, t);
    r.tail.rotation.z += .18 * jump;
    r.actor.position.y = jump * .22;
    r.lookY = -.57 * (1 - pop);
    r.lids = Math.max(r.lids, pulse(.55, .58, .62, t));
    r.open = .41 * (1 - pop) + .5 * jump;
    r.blush = pulse(.64, .79, 1, t);
    for (const [i, paw] of [r.left, r.right].entries()) {
      paw.position.set((i ? 1 : -1) * (.59 + jump * .34), .15 + jump * .46, .76 + .14 * jump);
      paw.rotation.x = -.92 * jump;
    }
    flecks.forEach((f, i) => {
      const a = TAU * i / flecks.length;
      f.visible = pop > 0 && pop < 1;
      f.position.set(cos(a) * (.4 + pop * .73), .92 + sin(a) * (.4 + pop * .5) - pop * pop * .17, 1.35 + pop * sin(a * 2) * .57);
      f.visible &&= f.position.y > .06;
      f.scale.setScalar(.047 * (1 - pop));
    });
  };
}

function fishing(r: Rig): Animate {
  const rod = group(r.actor);
  tube(rod, gold, [[.1,-.24,0],[0,0,0],[-.3,.63,.04],[-.57,1.19,.1]], .028);
  tube(rod, ink, [[.1,-.24,0],[0,0,0],[-.06,.14,0]], .055);
  const line = group(rod, -.57, 1.19, .1);
  tube(line, paper, [[0,0,0],[0,-.47,0],[0,-.94,0]], .009);
  const bug = group(line, 0, -1.03, 0);
  ball(bug, ink, 0, -.018, 0, .12, .135, .11);
  ball(bug, ink, 0, .093, 0, .086);
  for (const side of [-1, 1]) {
    ball(bug, paper, .034 * side, .115, .073, .025);
    ball(bug, rose, .052 * side, -.034, .052, .067, .105, .063).rotation.z = .15 * side;
    for (const y of [-.06, .01]) tube(bug, ink, [[.08 * side,y,0],[.14 * side,y-.02,0],[.18 * side,y-.065,0]], .014);
  }
  const lineX = -.72 - .57 * cos(.585) - 1.19 * sin(.585);
  ball(r.actor, water, lineX, 0, 1.06, .46, .025, .44);
  const ripple = ring(r.actor, mint, lineX, .027, 1.06, .4, .015);
  ripple.rotation.x = PI / 2;
  return t => {
    const lift = ease(.31, .45, t) - ease(.73, .97, t);
    const twitch = sin(t * TAU * 6) * pulse(.38, .48, .83, t);
    r.actor.scale.setScalar(.82);
    r.actor.position.x = .34;
    r.actor.rotation.y = -.24;
    r.body.rotation.z = .11 - lift * .21;
    r.body.rotation.x = .13 - lift * .26;
    r.left.position.set(-.72, .42 + .26 * lift, .98);
    rod.position.copy(r.left.position);
    rod.rotation.z = .585 - lift * .53;
    line.rotation.z = -rod.rotation.z + twitch * .25;
    line.rotation.x = twitch * .16;
    bug.rotation.y = .24 + .78 * twitch;
    bug.visible = lift > .075;
    ripple.scale.setScalar(.54 + .29 * sin(t * TAU * 4));
    r.lookX = -.95;
    r.lookY = -.85 + .88 * lift;
    r.open = .83 * pulse(.31, .45, .63, t);
    r.brow = -.74 * pulse(.42, .56, .73, t);
  };
}

function skateboard(r: Rig): Animate {
  r.span = 3.96;
  const deck = group(r.stage);
  box(deck, violet, 0, .234, 0, 2.59, .108, .87, .051);
  box(deck, ink, 0, .289, 0, 2.53, .025, .83, .012);
  const wheels: Object3D[] = [];
  for (const side of [-1, 1]) {
    box(deck, violet, 1.31 * side, .27, 0, .32, .108, .87, .051).rotation.z = side * .26;
    box(deck, gold, side * .93, .217, .44, .16, .07, .018, .005);
    box(deck, ink, side * .84, .15, 0, .17, .13, .65);
    for (const z of [-.36, .36]) {
      const wheel = group(deck, .84 * side, .115, z);
      ring(wheel, ink, 0, 0, 0, .073, .042);
      ball(wheel, paper, 0, 0, 0, .067, .067, .047);
      ball(wheel, rose, .023, 0, Math.sign(z) * .043, .018);
      wheels.push(wheel);
    }
  }
  return t => {
    const turn = sin(t * TAU), ride = cos(t * TAU);
    deck.position.set(.26 * ride, 0, -.22 * turn);
    deck.rotation.y = -.18 + .22 * turn;
    wheels.forEach(wheel => { wheel.rotation.z = -ride * 2.35; });
    r.actor.rotation.y = deck.rotation.y;
    r.actor.position.copy(deck.position);
    r.actor.position.y = .3;
    r.actor.translateZ(.19);
    r.body.rotation.z = .19 * turn;
    r.body.rotation.y = -.18 + .13 * turn;
    r.body.rotation.x = -.09 + .045 * sin(t * TAU * 2);
    r.body.position.x = -.1 * turn;
    for (const side of [-1, 1]) {
      const paw = side < 0 ? r.left : r.right;
      paw.position.set(1.04 * side, -.36 + .19 * turn * side, .59)
        .applyQuaternion(r.body.quaternion).add(r.body.position);
      paw.rotation.z = side * .95;
      const foot = side < 0 ? r.backLeft : r.backRight;
      foot.position.set(side * .69, .15, -.23);
    }
    r.lookX = -turn;
    r.smile = 1;
  };
}

function peekaboo(r: Rig): Animate {
  r.span = 4.08;
  const carton = group(r.stage);
  carton.rotation.y = -.19;
  const flaps = [-1, 1].map(side => {
    box(carton, 0xffbe61, 0, .63, side * .99, 2.28, 1.26, .06, .024);
    box(carton, 0xde8a45, side * 1.112, .63, 0, .06, 1.26, 1.95, .024);
    const hinge = group(carton, side * 1.11, 1.26, 0);
    box(hinge, 0xffda86, side * .34, 0, 0, .68, .04, 1.94, .017);
    return hinge;
  });
  box(carton, paper, 0, .63, 1.022, .35, 1.26, .012, .005);
  const label = group(carton, 0, .66, 1.058);
  for (const side of [-1,1]) ball(label, rose, side * .068, 0, 0, .11, .177, .046).rotation.z = -.7 * side;
  return t => {
    const peek = ease(.11, .42, t) - ease(.78, .96, t);
    const sway = sin(TAU * 2 * t) * peek;
    r.actor.scale.setScalar(.79);
    r.actor.position.set(.03 * sway, .02 + peek * .89, .074);
    r.actor.rotation.y = -.19 + .22 * sway;
    r.body.rotation.z = -.12 * sway;
    r.body.position.y -= .11 * (1 - peek);
    r.tail.rotation.x -= .92 * (1 - peek);
    r.lookX = sin(TAU * 2 * (t + .08));
    r.lids = Math.max(r.lids, 1 - peek);
    r.open = .78 * pulse(.21, .43, .58, t);
    r.blush = pulse(.57, .72, .9, t);
    flaps.forEach((flap, i) => {
      flap.rotation.z = (i ? 1 : -1) * (.97 - .79 * peek + .08 * sin(t * TAU * 5) * peek);
    });
    label.scale.setScalar(1 + .17 * sin(t * TAU * 2));
  };
}

function soda(r: Rig): Animate {
  const cup = group(r.actor);
  mesh(cup, new CylinderGeometry(.21, .17, .41, 28), rose);
  mesh(cup, new CylinderGeometry(.226, .222, .068, 28), paper, 0, .215, 0);
  mesh(cup, new CylinderGeometry(.175, .17, .042, 28), paper, 0, -.19, 0);
  ring(cup, paper, 0, .007, .193, .08, .013);
  star(cup, gold, 0, .007, .197, .065);
  tube(cup, water, [[.024,.22,0],[.065,.43,0],[.1,.47,-.012],[.218,.5,-.16]], .026);
  const bubbles = [0, 1, 2, 3].map(() => ball(r.body, mint, 0, 0, 0, .06));
  const contact = new Vector3();
  return t => {
    const sip = ease(.05, .24, t) - ease(.38, .53, t);
    const hiccup = pulse(.45, .51, .61, t);
    r.body.rotation.x = -.09 * sip - .22 * hiccup;
    r.body.rotation.z = .11 * sip - .14 * pulse(.56, .73, .94, t);
    r.actor.position.y = .18 * hiccup;
    r.lookX = -.71 + 1.41 * pulse(.42, .68, .97, t);
    r.lookY = -.73 + 1.51 * hiccup;
    r.open = .45 * sip + .77 * hiccup;
    r.blush = pulse(.52, .74, .97, t);
    r.lids = Math.max(r.lids, pulse(.42, .49, .53, t));
    cup.position.set(-.53 + sip * .312, .25 + sip * .12, 1.11);
    cup.position.lerp(mouth(r, contact), sip);
    cup.position.x -= sip * .218;
    cup.position.y -= sip * .5;
    cup.position.z += sip * .16;
    r.left.position.copy(cup.position);
    r.left.position.x -= .286;
    r.right.position.y += hiccup * .37;
    bubbles.forEach((b, i) => {
      const u = (t - .49 - i * .035) / .2;
      b.visible = u > 0 && u < 1;
      b.position.set(-u * (1 + i * .19), -.08 + u * (1.1 + sin(i) * .4), .95 + u * .17);
      b.scale.setScalar(.06 * Math.max(0, sin(PI * u)));
    });
  };
}

// Folded paper has a distinct underside when the aircraft banks and the boat pitches.
type XYZ = [number, number, number];
function fold(parent: Object3D, color: number, ...vertices: XYZ[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices.flat(), 3));
  geometry.computeVertexNormals();
  const panel = mesh(parent, geometry, color);
  panel.material.side = DoubleSide;
}

function paperPlane(r: Rig): Animate {
  const plane = group(r.stage);
  const nose: XYZ = [.48, .06, 0];
  for (const side of [-1, 1]) {
    const crease: XYZ = [-.31, .015, .046 * side];
    fold(plane, paper, nose, crease, [-.4, .125, .31 * side]);
    fold(plane, side < 0 ? water : mint, nose, [-.32, -.158, 0], crease);
  }
  const path = new CatmullRomCurve3([
    [-.91,.61,.82],[-1.23,1.76,1.02],[-.42,2.59,.98],[.91,2.3,.5],
    [1.43,1.54,-.21],[.94,1.22,-1.38],[-.3,1.48,-1.6],[-1.38,1.19,-.8],[-1.44,.77,.45],
  ].map(([x, y, z]) => new Vector3(x, y, z)), true);
  const tangent = new Vector3();
  return t => {
    const flight = ease(.09, .97, t);
    path.getPoint(flight, plane.position);
    path.getTangent(flight, tangent);
    const bank = sin(TAU * flight * 2);
    plane.rotation.set(.56 * bank, -Math.atan2(tangent.z, tangent.x), Math.asin(tangent.y), 'YZX');
    r.actor.scale.setScalar(.86);
    r.actor.rotation.y = -.25 + TAU * (ease(.23,.49,t) * .24 + .51 * ease(.42,.69,t) + .25 * ease(.67,.95,t));
    const launch = 1 - ease(.16,.31,t) + ease(.77,.94,t);
    r.left.position.set(-.59 - launch * .2, .15 + launch * (.35 + .33 * pulse(.085,.18,.26,t)), .76 + launch * .36);
    r.body.rotation.x = -.34 * pulse(.13,.38,.57,t);
    r.lookY = Math.min(1, plane.position.y - .89);
    r.lookX = sin(TAU * (flight - .15));
    r.open = pulse(.26, .4, .54, t) * .69;
  };
}

function catchStar(r: Rig): Animate {
  const light = star(r.actor, gold, 0, 0, 0, .345);
  light.material.emissive.setHex(0x6c3601);
  const sparks = [-1, 1, 2].map(() => star(r.actor, paper, 0, 0, 0, .067));
  return t => {
    const reach = ease(.18, .37, t) - ease(.85, .98, t);
    const hug = ease(.51, .69, t) - ease(.83, .97, t);
    const fall = Math.max(0, Math.min(1, (t - .13) / .32));
    const toss = ease(.85, 1, t);
    const height = 1 - fall * fall + toss;
    const bob = pulse(.45, .49, .56, t);
    r.actor.rotation.y = -.18;
    r.body.rotation.x = -.23 * height + .13 * hug + .12 * bob;
    r.body.rotation.z = .14 * reach - .23 * hug;
    r.left.position.set(-.59 - .22 * reach + .46 * hug, .15 + .23 * reach - .13 * bob, .76 + reach * .32 + hug * .07);
    r.right.position.set(.59 - .24 * hug, .15 + .23 * hug, .76 + .39 * hug);
    light.position.set(-.81 + .81 * hug - .18 * height, .78 - .13 * bob - .23 * hug + 1.56 * height, 1.1 + .052 * hug);
    light.rotation.set(0, .17 + height * TAU, .12 * sin(t * TAU * 3));
    r.lookX = -.83 * (1 - hug);
    r.lookY = height * 1.33 - .51;
    r.open = .74 * pulse(.39, .45, .53, t);
    r.blush = hug;
    r.lids = Math.max(r.lids, pulse(.68,.77,.85,t));
    sparks.forEach((spark,i) => {
      const a = TAU * (i / 3 + t);
      spark.position.copy(light.position);
      spark.position.x += cos(a) * .49;
      spark.position.y += sin(a) * .49;
      spark.scale.setScalar(.6 + .4 * cos(a * 3));
    });
  };
}

function umbrella(r: Rig): Animate {
  r.span = 3.95;
  const umbrella = group(r.actor);
  tube(umbrella, 0x5e5480, [[.18,-.12,0],[.15,-.22,0],[.044,-.22,0],[0,-.12,0],[0,0,0],[0,2.07,0]], .033);
  ball(umbrella, gold, 0, 2.05, 0, .073);
  for (let i = 0; i < 10; i++) {
    const canopy = new SphereGeometry(1.49, 5, 9, i * TAU / 10, TAU / 10, 0, PI / 2);
    const p = canopy.getAttribute('position');
    for (let j = 0; j < p.count; j++) {
      p.setY(j, p.getY(j) * .414 + .074 * sin(PI * (j % 6) / 5) * (j / p.count) ** 3);
    }
    canopy.computeVertexNormals();
    mesh(umbrella, canopy, i % 2 ? paper : rose, 0, 1.39, 0).material.side = DoubleSide;
  }
  const rain = Array.from({ length: 16 }, () => ball(r.stage, water, 0, 0, 0, .016, .098, .016));
  return t => {
    const sway = sin(TAU * t);
    r.actor.scale.setScalar(.86);
    r.actor.rotation.y = -.1 + sway * .1;
    r.actor.position.x = .33;
    r.left.position.set(-.9, .6 + .047 * sway, .89);
    umbrella.position.copy(r.left.position);
    umbrella.rotation.z = -.21 + sway * .042;
    umbrella.rotation.x = .025;
    r.body.rotation.z = sway * .1;
    r.tail.rotation.x -= .62;
    r.lookX = -.82 * sway;
    r.lookY = .74 * sin(TAU * (t + .18));
    r.lids = Math.max(r.lids, ease(.61,.73,t) - ease(.88,.96,t));
    rain.forEach((d,i) => {
      const u = (t * 4 + i * .38197) % 1;
      const edge = i < 8;
      d.position.set(edge ? (i % 2 ? 1.65 : -1.58) - .18 * u : (i - 11.25) * .39 - .11 * u, 2.91 - u * (edge ? 2.89 : .57), .52 + .61 * cos(i * 2));
      d.rotation.z = -.09;
      d.scale.set(.016, .098, .016).multiplyScalar(sin(PI * u));
    });
  };
}

function puddle(r: Rig): Animate {
  r.span = 4.12;
  ball(r.stage, water, 0, -.037, 0, 1.54, .055, 1.23);
  const waves = [-1, 1].map(side => {
    const wave = ring(r.stage, mint, side * .51, .022, .56, .54, .017);
    wave.rotation.x = PI / 2;
    return wave;
  });
  const drops = Array.from({length: 16}, (_, i) => ball(r.stage, i % 2 ? mint : water, 0, 0, 0, .05));
  return t => {
    const u = Math.min(1, Math.max(0, (t - .16) / .31));
    const leap = 4 * u * (1 - u);
    const impact = pulse(.45, .5, .6, t);
    const move = ease(.16, .49, t) - ease(.78, 1, t);
    r.actor.position.set(.12 * (1 - move), .55 * leap, -.35 + .47 * move);
    r.actor.rotation.y = -.65 + .52 * move;
    r.body.position.y -= .12 * (pulse(.04, .13, .18, t) + impact);
    r.body.rotation.x = -.19 * leap + .14 * impact;
    r.body.rotation.z = -.12 * leap + .13 * pulse(.54,.67,.76,t);
    r.tail.rotation.z += .22 * leap;
    const recoil = pulse(.49, .62, .75, t);
    for (const [i,paw] of [r.left,r.right].entries()) {
      paw.position.x += (i ? 1 : -1) * (.24 * leap + .27 * recoil);
      paw.position.y += .14 * leap + .37 * recoil;
      paw.rotation.x = -.56 * recoil;
    }
    r.lookY = -.68 + .92 * leap;
    r.lids = Math.max(r.lids, pulse(.57, .62, .68, t));
    r.open = .94 * pulse(.41, .52, .77, t);
    r.smile = 1;
    waves.forEach((wave, i) => {
      const phase = ease(.46 + i * .045, .91, t);
      wave.scale.set(phase * 1.71, phase * 1.14, 1);
      wave.visible = phase > 0 && phase < 1;
    });
    drops.forEach((drop, i) => {
      const a = i * 2.4;
      const phase = (t - .465) / (.24 + .09 * cos(a));
      drop.visible = phase > 0 && phase < 1;
      const h = 4 * phase * (1 - phase);
      drop.position.set(Math.sign(cos(a)) * .52 + phase * cos(a) * .94, .02 + h * (.91 + .39 * sin(i * 4)), .57 + sin(a) * (.52 + phase * .38));
      drop.rotation.z = -.65 * cos(a) * (1 - 2 * phase);
      drop.scale.set(.042, .097 - .045 * h, .042);
    });
  };
}

function balloon(r: Rig): Animate {
  const tether = group(r.actor);
  tube(tether, paper, [[.02,-.23,.018],[-.028,-.13,.014],[0,0,0],[0,.82,0]], .014);
  mesh(tether, new ConeGeometry(.064,.105,12), rose, 0, .865, 0);
  const silk = ball(tether, rose, 0, 1.349, 0, .42, .493, .42);
  silk.material.roughness = .27;
  ball(tether, paper, -.18, 1.6, .306, .048, .081, .039).rotation.z = -.69;
  return t => {
    const air = ease(.04,.43,t) - ease(.61,.95,t);
    const drift = air * sin(TAU * t);
    r.actor.scale.setScalar(.89);
    r.actor.position.set(.2 - .28 * drift, .46 * air, -.14 * air);
    r.actor.rotation.y = -.26 - .21 * drift;
    r.body.rotation.z = -.22 * drift;
    r.body.rotation.x = -.16 + .3 * air;
    r.left.position.set(-.83, .67 + .12 * air, .88);
    tether.position.copy(r.left.position);
    tether.rotation.z = .24 + .18 * sin(TAU * t + .87);
    tether.rotation.x = -.12 * drift;
    r.right.position.set(.59 + .37 * air, .15 + .38 * air, .76 + .08 * drift);
    r.backLeft.rotation.x = -.5 * air;
    r.backRight.rotation.x = -.59 * air - .43 * drift;
    r.lookX = -.82 + .73 * air;
    r.lookY = .98 - 1.87 * air;
    r.brow = -.63 * air;
    r.open = .69 * air;
  };
}

// Cut actual scallops into successive biscuit solids so the bite marks also read edge-on.
function biscuit(parent: Object3D, bites: number) {
  const food = group(parent);
  const shape = new Shape();
  const radius = .227;
  const angle = [PI / 2,.23,-.5][bites];
  const x = radius * cos(angle), y = radius * sin(angle);
  shape.absarc(0,0,radius, PI - angle, TAU + angle, false);
  if (bites) {
    for (let i = 0; i < 4; i++) {
      shape.quadraticCurveTo(x * (.75 - i * .5), y - .075, x * (.5 - i * .5), y);
    }
  }
  shape.closePath();
  mesh(food, new ExtrudeGeometry(shape,{depth:.059,bevelSize:.014,bevelThickness:.019,bevelSegments:2}), 0xffbb62, 0, 0, -.03);
  for (const [cx,cy] of [[-.08,.12],[.12,.07],[0,-.043],[-.13,-.09],[.063,-.161]]) {
    if (cy < y - .04) ball(food, 0x773222, cx, cy, .044, .029, .029, .015);
  }
  return food;
}

function snack(r: Rig): Animate {
  const hold = group(r.actor);
  const parts = [0,1,2].map(n => biscuit(hold, n));
  const crumbs = [0,1,2,3].map(() => ball(r.actor, gold, 0,0,0,.021));
  const contact = new Vector3();
  return t => {
    const beats = [.27,.54,.78];
    const bites = beats.filter(at => t >= at).length;
    const beat = t < .395 ? 0 : t < .665 ? 1 : 2;
    const d = t - beats[beat];
    const reach = ease(-.14,-.025,d) - ease(.008,.094,d);
    const chew = pulse(0,.043,.109,d);
    const gulp = pulse(.868,.919,.99,t);
    r.actor.rotation.y = -.16;
    r.body.rotation.x = .09 * reach - .16 * gulp;
    r.body.rotation.z = .07 * sin(TAU * 14 * d) * chew;
    r.lookX = -.74 * (1 - reach);
    r.lookY = -.8 * (1 - gulp);
    r.open = .86 * pulse(-.087,-.02,.014,d) + .41 * chew * Math.abs(sin(TAU * 13 * d));
    r.lids = Math.max(r.lids, gulp);
    r.blush = .9 * gulp;
    hold.position.set(-.51,.33,1.01);
    mouth(r,contact);
    contact.y -= [.204,.048,-.096][beat];
    contact.z += .067;
    hold.position.lerp(contact, reach);
    hold.rotation.y = .2 * (1 - reach);
    parts.forEach((part,i) => { part.visible = bites === i; });
    r.left.position.copy(hold.position);
    r.left.position.x -= .16;
    r.left.position.y -= .186;
    r.left.position.z += .033;
    r.left.rotation.x = -.75 * reach;
    crumbs.forEach((crumb,i) => {
      const u = d / .107;
      crumb.visible = u > 0 && u < 1;
      crumb.position.set((i - 1.5) * (.024 + .23 * u), .68 + .13 * sin(u * PI) - u * u * .61, 1.077 + u * (.26 + .12 * cos(i)));
    });
  };
}

function butterfly(r: Rig): Animate {
  const insect = group(r.stage);
  ball(insect, ink, 0, 0, 0, .039, .152, .039);
  const wings = [-1,1].map(side => {
    tube(insect, ink, [[0,.12,0],[.04 * side,.18,.01],[.082 * side,.21,.02]], .009);
    const wing = group(insect);
    ball(wing, rose, .151 * side, .064, 0, .121, .198, .038).rotation.z = -.97 * side;
    ball(wing, 0xff9853, .114 * side, -.11, 0, .093, .13, .033).rotation.z = .78 * side;
    ball(wing, paper, .183 * side, .103, 0, .061,.061,.047);
    return wing;
  });
  return t => {
    const a = TAU * t;
    const chase = pulse(.13,.27,.4,t);
    insect.position.set(-1.27 * cos(a), 1.63 + .59 * sin(2 * a) + .084 * sin(6 * a), 1.58 * sin(a));
    insect.rotation.set(-.21, .44 * sin(a), -.38 * cos(a));
    wings[0].rotation.y = .35 + sin(a * 8) * .99;
    wings[1].rotation.y = -wings[0].rotation.y;
    r.actor.scale.setScalar(.89);
    r.actor.rotation.y = -.88 + TAU * (ease(.04,.39,t) * .32 + ease(.39,.91,t) * .68);
    r.actor.position.set(-.2 * cos(a), .36 * chase, .11 * sin(a));
    r.body.rotation.x = -.27 * chase + .08 * cos(2 * a);
    r.body.rotation.z = .11 * sin(a * 2);
    r.lookX = sin(a + .3);
    r.lookY = .73 + .25 * sin(2 * a);
    r.open = .81 * chase;
    r.left.position.set(-.59 - .27 * chase, .15 + .59 * chase, .76 + .18 * chase);
    r.right.position.y += .2 * chase;
  };
}

function paperBoat(r: Rig): Animate {
  const boat = group(r.stage);
  for (const side of [-1,1]) {
    const a: XYZ = [-.47,.23,0], b: XYZ = [.47,.23,0];
    const c: XYZ = [-.26,0,.085 * side], d: XYZ = [.26,0,.085 * side];
    const middle: XYZ = [0,.23,.198 * side];
    fold(boat, paper, a, middle, c, c, middle, d, middle, b, d);
    fold(boat, side < 0 ? violet : water, c, [0,.56,0], d);
  }
  ball(r.stage, water, 0, -.039, 1.31, 1.7, .047, .59);
  const wake = ring(r.stage, mint, 0, .012, 0, .42, .014);
  wake.rotation.x = PI / 2;
  return t => {
    const drift = ease(.11,.84,t);
    const push = pulse(.02,.175,.33,t);
    const wave = ease(.36,.5,t) - ease(.73,.86,t);
    // A following wave carries the little hull back to the paw between loops.
    const reset = ease(.84,1,t);
    const x = -.93 + 2.06 * (drift - reset);
    const swell = sin(t * 4 * TAU);
    boat.position.set(x, .021 + .026 * swell, 1.069 + .43 * sin(PI * drift));
    boat.rotation.set(.107 * swell, -.23 * cos(drift * PI), -.102 * cos(t * TAU * 4));
    wake.position.x = x;
    wake.position.z = boat.position.z;
    wake.scale.set(1.1 + .13 * swell, .65, 1);
    r.actor.scale.setScalar(.9);
    r.actor.rotation.y = -.42 + .82 * (ease(.25,.75,t) - reset);
    r.body.rotation.x = .17 * push - .1 * wave;
    r.lookY = -.85;
    r.lookX = -.79 + 1.63 * (drift - reset);
    r.left.position.set(-.59 + .11 * push - .35 * wave, .15 + .12 * push + wave * (.5 + .14 * sin(t * TAU * 5)), .76 + .35 * push);
    r.left.rotation.z = wave * (.89 + .47 * sin(t * TAU * 5));
    r.wink = pulse(.59,.64,.7,t);
  };
}

function sneak(r: Rig): Animate {
  const cookie = biscuit(r.stage, 0);
  cookie.position.set(-1.28,.097,.81);
  cookie.rotation.x = -1.34;
  return t => {
    const caught = ease(.58,.66,t) - ease(.86,.97,t);
    const step = ease(.03,.53,t) - ease(.8,1,t);
    r.actor.scale.setScalar(.91);
    r.actor.position.set(.52 - .81 * step, 0, -.24 + .45 * step);
    r.actor.rotation.y = -1.09 + .92 * caught;
    r.body.position.y -= .118 * (1 - caught);
    r.body.rotation.x = .12 - .24 * caught;
    r.body.rotation.z = -.08 * sin(TAU * step * 2) - .09 * caught;
    r.lookX = -.84 + 1.55 * (ease(.525,.61,t) - ease(.8,.97,t));
    r.lookY = -.75 + 1.22 * caught;
    r.brow = .62 * (1 - caught);
    r.open = .87 * pulse(.58,.64,.72,t);
    r.blush = pulse(.64,.78,.95,t);
    [r.left,r.right,r.backRight,r.backLeft].forEach((foot,i) => {
      const phase = TAU * step + i % 2 * PI;
      foot.position.y += Math.max(0, sin(phase)) * .18;
      foot.position.z -= .14 * cos(phase);
    });
  };
}

function portal(r: Rig): Animate {
  r.span = 3.89;
  const frame = group(r.stage);
  const arch: XYZ[] = [[-1.23,.05,0],[-1.23,1.42,0],[-1.22,2.06,0],[-1.13,2.31,0],[-.91,2.44,0],[-.57,2.46,0],
    [.57,2.46,0],[.91,2.44,0],[1.13,2.31,0],[1.22,2.06,0],[1.23,1.42,0],[1.23,.05,0]];
  tube(frame,violet,arch,.116);
  tube(frame,paper,arch.map(([x,y]) => [x,y,.107]),.024);
  const hinge = group(frame,-1.17,0,0);
  box(hinge,ink,1.17,1.19,0,2.34,2.37,.12,.06);
  box(hinge,0x5d479c,1.17,1.26,.073,2.05,1.92,.057,.025);
  ball(hinge,gold,2.05,1.1,.145,.108);
  star(hinge,gold,1.17,1.3,.146,.41);
  return t => {
    const opening = ease(.03,.26,t) - ease(.79,.98,t);
    const out = ease(.19,.53,t) - ease(.63,.91,t);
    hinge.rotation.y = -1.63 * opening;
    const step = out * TAU * 3;
    const greet = pulse(.43,.56,.69,t);
    r.actor.scale.setScalar(.83);
    r.actor.position.set(.07 * sin(step), .026 * (1 - cos(step * 2)), -1.37 + 2.51 * out);
    r.actor.rotation.y = -.19 + .22 * sin(TAU * t * 2);
    r.body.rotation.z = .107 * sin(TAU * t * 3);
    r.lookX = sin(TAU * (t * 2 - .3));
    r.open = .69 * pulse(.17,.29,.41,t);
    r.wink = pulse(.51,.56,.6,t);
    [r.left,r.right,r.backRight,r.backLeft].forEach((foot,i) => {
      const a = step + i % 2 * PI;
      foot.position.y += Math.max(0, sin(a)) * .131;
      foot.position.z -= cos(a) * .129;
    });
    r.left.position.x -= greet * .42;
    r.left.position.y += greet * .58;
    r.left.rotation.z = greet * (.91 + .34 * sin(5 * TAU * t));
  };
}

function moonHug(r: Rig): Animate {
  const outline = new Shape();
  outline.moveTo(.07,.441);
  outline.bezierCurveTo(-.44,.433,-.614,-.14,-.247,-.372);
  outline.bezierCurveTo(.03,-.553,.378,-.373,.427,-.146);
  outline.bezierCurveTo(.03,-.315,-.207,.113,.07,.441);
  const moon = mesh(r.actor,new ExtrudeGeometry(outline,{
    depth:.16, bevelSize:.048, bevelThickness:.066, bevelSegments:4,
  }),gold);
  moon.material.emissive.setHex(0x673900);
  const stars = [-1,1,-1].map((side,i) => star(r.stage,i === 2 ? paper : gold,side * (i === 1 ? 1.41 : 1.17),0,0,i === 2 ? .072 : .13));
  return t => {
    const rest = ease(.085,.4,t) - ease(.86,1,t);
    const breath = sin(TAU * 2 * t);
    r.actor.rotation.y = -.26;
    r.body.position.y -= rest * .095;
    r.body.rotation.z = .143 * rest + breath * .035;
    r.body.rotation.x = .076 * rest;
    r.blush = .69;
    r.lids = Math.max(r.lids, rest);
    r.lookY = -.73;
    r.smile = .79 - rest * .4;
    moon.position.set(-.095, .53 + breath * .023, 1.072 - rest * .094);
    moon.rotation.z = -.13 + rest * .13;
    for (const side of [-1,1]) {
      const paw = side < 0 ? r.left : r.right;
      paw.position.set(-.085 + side * (.422 - .06 * rest), .32 + .064 * rest + breath * .022, moon.position.z + .109);
      paw.rotation.z = side * -.49;
    }
    stars.forEach((s,i) => {
      s.position.y = [2.02,1.49,1.65][i] + .108 * sin(TAU * t + i);
      s.rotation.y = .74 * cos(TAU * t + i);
      s.rotation.z = .54 * sin(TAU * t + i);
    });
  };
}

const adventures: Record<string, (r: Rig) => Animate> = {
  bubblegum, fishing, skateboard, box: peekaboo, soda, 'paper-plane': paperPlane,
  'catch-star': catchStar, umbrella, puddle, balloon, popcorn: snack, butterfly,
  'paper-boat': paperBoat, sneak, portal, 'moon-hug': moonHug,
};

export function adventure(id: string, r: Rig): Animate | undefined {
  return adventures[id]?.(r);
}
