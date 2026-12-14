import {
  BufferAttribute, Color, ConeGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Shape, SphereGeometry, Vector3,
} from 'three';
import { ball, box, ease, group, mesh, pulse, ring, star, TAU, tube } from './kit';
import type { Rig } from './rig';

const { sin, cos } = Math;

function night(r: Rig, horizon: number) {
  r.span = 4.5;
  // The distant sky turns with the orbit, beyond every subject and prop.
  const sky = group(r.sky, 0, .04, -3.6);
  const dome = new SphereGeometry(1.98, 48, 28);
  const colors = [];
  const bottom = new Color(horizon), zenith = new Color(0x151448);
  for (let i = 0; i < dome.attributes.position.count; i++) {
    const y = dome.attributes.position.getY(i);
    colors.push(...bottom.clone().lerp(zenith, ease(-2.67, 1.72, y)).toArray());
  }
  dome.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  dome.scale(1, 1, .19);
  sky.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true })));
  const stars = new InstancedMesh(new SphereGeometry(1, 6, 5), new MeshBasicMaterial({ color: 0xfffcd7 }), 66);
  sky.add(stars);
  const dot = new Object3D();
  for (let i = 0; i < stars.count; i++) {
    const angle = i * 2.4, rad = 1.88 * Math.sqrt((i + 1) / stars.count);
    dot.position.set(cos(angle) * rad, sin(angle) * rad, .4 + .23 * sin(i));
    dot.scale.setScalar(.008 + .015 * sin(4.38 * i) ** 6);
    dot.updateMatrix();
    stars.setMatrixAt(i, dot.matrix);
  }
  return sky;
}

export function aurora(r: Rig) {
  const sky = night(r, 0x78abec);
  const snow = ball(r.stage, 0xe4f5ff, 0, -.17, .02, 1.93, .18, 1.82);
  snow.material.roughness = .93;
  for (const [i, x] of [-1.33, -.65, .47, 1.24].entries()) {
    const h = [1.04, 1.53, 1.73, 1.13][i];
    const peak = group(r.stage, x, 0, -1.07);
    peak.rotation.y = i * .61;
    mesh(peak, new ConeGeometry(.724, h, 6), i % 2 ? 0x5763ae : 0x757ed6, 0, h * .5, 0);
    mesh(peak, new ConeGeometry(.212, .28 * h, 6), 0xc6eaff, 0, h * .86, 0);
  }
  for (let i = 0; i < 8; i++) {
    const tree = group(r.stage, (i % 2 ? 1 : -1) * (1.1 + .088 * i), -.053, -.56 - .21 * sin(i));
    tree.scale.setScalar(.65 + .24 * cos(4 * i));
    for (let j = 0; j < 3; j++) {
      mesh(tree, new ConeGeometry(.295 - .049 * j, .56, 7), 0x173f73 + 0x0a0c08 * j, 0, .28 + .24 * j);
    }
  }
  const curtains = [0x2efec4, 0x75cdff, 0xd68aff].map((color, index) => {
    const geo = new PlaneGeometry(1, 1, 56, 8);
    const coord = geo.getAttribute('position');
    const rgba = new BufferAttribute(new Float32Array(coord.count * 4), 4);
    const rgb = new Color(color);
    for (let n = 0; n < coord.count; n++) {
      const v = Math.abs((n / 57 | 0) / 8 - .75);
      rgba.setXYZW(n, rgb.r, rgb.g, rgb.b, (1 - v) ** 4 * sin(Math.PI * (n % 57) / 56));
    }
    geo.setAttribute('color', rgba);
    const light = new Mesh(geo, new MeshBasicMaterial({ transparent: true, vertexColors: true, side: DoubleSide, depthWrite: false }));
    light.frustumCulled = false;
    sky.add(light);
    return (t: number, glow: number) => {
      light.material.opacity = (.14 + .83 * glow) * (index === 0 ? 1 : .79);
      for (let col = 0; col <= 56; col++) {
        const x = col / 28 - 1;
        const wave = .19 * cos(TAU * (t + x * .69) + index * .84);
        const y = .75 + wave + .16 * index;
        for (let row = 0; row <= 8; row++) {
          const lift = (6 - row) * .116;
          coord.setXYZ(row * 57 + col, x * 1.71 + .083 * lift, y + lift, .58 + .062 * index + wave * .54 + lift * .19);
        }
      }
      coord.needsUpdate = true;
    };
  });
  return (t: number) => {
    const glow = ease(.405, .53, t) - ease(.82, .985, t);
    for (const curtain of curtains) curtain(t, glow);
    snow.material.emissive.set(0x1aa38b).multiplyScalar(glow * .3);
  };
}

function blossoms(tree: Group) {
  const petals = new InstancedMesh(new SphereGeometry(1, 12, 8), new MeshStandardMaterial(), 13 * 6);
  const piece = new Object3D();
  tree.add(petals);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * .249;
    const y = .15 * sin(i * 2.9) - .073 * x - .15 * x ** 2;
    const z = .28 * cos(i * 3.4);
    tube(tree, 0x743757, [[x - .12, -.14 * x ** 2, 0], [x, y, z]], .025);
    const flower = group(tree, x, y, z);
    flower.rotation.set(-.46 + .61 * sin(i), .6 * sin(i * 5), i);
    flower.updateMatrix();
    for (let j = 0; j < 6; j++) {
      const angle = TAU * j / 5;
      if (j === 5) {
        piece.position.set(0, 0, .077);
        piece.scale.setScalar(.047);
      } else {
        piece.position.set(.094 * sin(angle), .094 * cos(angle), .04);
        piece.scale.set(.083, .114, .049);
      }
      piece.rotation.set(.24, 0, -angle);
      piece.updateMatrix();
      petals.setMatrixAt(i * 6 + j, piece.matrix.premultiply(flower.matrix));
      petals.setColorAt(i * 6 + j, new Color(j === 5 ? 0xffcf6f : [0xff8aaa, 0xffafc6, 0xff6c9b][i % 3]));
    }
    const leaf = ball(flower, 0x59c89d, .138, .147, -.023, .056, .148, .034);
    leaf.rotation.z = -.84;
  }
}

function sakura(r: Rig) {
  r.span = 4.05;
  const tree = group(r.stage, 0, 2.61, -.52);
  tube(tree, 0x64334a, [[-1.64, -.39, 0], [-.72, -.09, -.03], [.22, 0, 0], [1.63, -.27, -.07]], .058);
  blossoms(tree);
  const petal = ball(r.stage, 0xffa5bd, 0, 0, 0, .068, .113, .039);
  const cloud = Array.from({ length: 24 }, (_, i) => ball(r.stage, i % 2 ? 0xff87ac : 0xffc2d2, 0, 0, 0, .055, .086, .032));
  const nose = new Vector3(), breeze = new Vector3();
  return (t: number) => {
    const tickle = pulse(.28, .412, .535, t);
    const sneeze = pulse(.486, .555, .685, t), recoil = pulse(.53, .69, .92, t);
    r.actor.rotation.y = -.32 + .25 * tickle - .23 * recoil;
    r.body.rotation.x += -.33 * tickle + .47 * sneeze - .15 * recoil;
    r.body.position.y += .09 * tickle - .12 * sneeze;
    r.left.position.z += .18 * sneeze;
    r.right.position.z += .22 * sneeze;
    r.tail.rotation.z += .47 * recoil - .41 * sneeze;
    r.lookY = 1 - 1.16 * ease(.12, .35, t);
    r.lookX = -.83 * sin(t * TAU * 2);
    r.lids = Math.max(r.lids, ease(.445, .51, t) - ease(.62, .73, t));
    r.open = .94 * sneeze + .45 * tickle;
    r.blush = tickle + recoil;
    r.body.localToWorld(nose.set(0, -.04 + .049 * sin(t * TAU * 12), .943));
    const drop = 1 - ease(.015, .346, t), blow = ease(.525, .835, t);
    petal.position.copy(nose).add(breeze.set(drop * sin(t * TAU * 3) + 1.45 * blow, 1.92 * drop + .67 * blow, 1.11 * blow));
    petal.rotation.set(t * TAU * 3, .6, 19 * t);
    petal.scale.set(.068, .113, .039).multiplyScalar(1 - ease(.76, .84, t));
    tree.rotation.z = .084 * sneeze - .051 * recoil;
    cloud.forEach((p, i) => {
      const fly = Math.min(1, Math.max(0, (t - .539 - .006 * (i % 8)) * 2.58));
      p.visible = fly > 0 && fly < 1;
      p.position.set((i % 13 - 6) * .24 + .33 * sin(i + fly * 6), 2.61 - 2.69 * fly ** 1.4, -.37 + (1.1 + sin(i)) * fly);
      p.rotation.set(i + 11 * fly, fly * 9, i + 6 * fly);
      p.scale.set(.055, .086, .032).multiplyScalar(1 - ease(.77, 1, fly));
    });
  };
}

function airmail(r: Rig) {
  const sky = night(r, 0x9169d7);
  const saturn = group(sky, -1.04, .96, .57);
  saturn.rotation.z = .32;
  const planet = ball(saturn, 0xff9959, 0, 0, 0, .39);
  planet.material.emissive.set(0x742647);
  const orbit = ring(saturn, 0xffdf9a, 0, 0, 0, .59, .043);
  orbit.rotation.x = 1.29;
  star(sky, 0xffdb78, 1.47, .68, .58, .134);
  const letter = group(r.stage);
  box(letter, 0xfffcfa, 0, 0, 0, 2.12, .877, .91, .085);
  for (const s of [-1, 1]) {
    tube(letter, 0xa7b5ef, [[s * 1.012, .382, .46], [0, -.102, .46]], .021);
    tube(letter, 0xc6cff8, [[s * 1.014, -.381, .46], [s * .31, .011, .46]], .018);
  }
  const wings = [-1, 1].map(side => {
    const wing = group(letter, side * 1.005, 0, 0);
    for (let j = 0; j < 4; j++) {
      const feather = ball(wing, j % 2 ? 0xfffcfa : 0xd2e8ff, side * (.27 + j * .053), (j - 1.5) * .111, .039 * j,
        .364 + .051 * j, .104, .191);
      feather.rotation.z = side * (j - 1) * .19;
    }
    return wing;
  });
  const heart = new Shape();
  heart.moveTo(0, -.159);
  heart.bezierCurveTo(-.37, .076, -.111, .248, 0, .097);
  heart.bezierCurveTo(.111, .248, .37, .076, 0, -.159);
  const seal = ball(letter, 0xe83355, 0, 0, .453, .227, .227, .063);
  const gift = mesh(letter, new ExtrudeGeometry(heart, { depth: .044, bevelThickness: .02, bevelSize: .014, bevelSegments: 3 }), 0xff95b2, 0, 0, .505);
  return (t: number) => {
    const flight = TAU * t, bank = sin(flight), pitch = sin(2 * flight);
    const give = pulse(.491, .759, .985, t);
    const flap = .62 * sin(flight * 4);
    letter.position.set(.23 * bank, .56 + .17 * pitch, -.07 - .52 * bank);
    letter.rotation.set(-.072 * pitch, -.29 * bank, .14 * bank, 'YXZ');
    r.actor.position.set(0, .396, 0).applyQuaternion(letter.quaternion).add(letter.position);
    r.actor.quaternion.copy(letter.quaternion);
    r.actor.rotateY(-.24 + .32 * cos(flight));
    r.actor.scale.setScalar(.79);
    r.body.position.y -= .105;
    r.body.rotation.x = .25 * give - .11 * pitch;
    r.lookX = -.88 * pulse(0, .22, .53, t);
    r.lookY = -give + .67 * pulse(0, .21, .49, t);
    r.open = .44 * give;
    r.blush = give;
    r.tail.rotation.z += .18 * sin(4 * flight - .53);
    r.left.position.set(-.64, .122, .772);
    r.right.position.set(.64, .122, .772);
    for (const [i, wing] of wings.entries()) {
      wing.rotation.z = (i ? 1 : -1) * flap;
      wing.rotation.y = (i ? 1 : -1) * .39 * cos(4 * flight);
    }
    seal.material.emissive.set(0x9f1835).multiplyScalar(give);
    gift.position.set(.28 * give, .31 * give, .505 + 1.37 * give);
    gift.rotation.y = .26 * sin(2 * flight);
    gift.scale.setScalar(1 + .79 * give);
    saturn.rotation.z = .35 + .16 * pitch;
  };
}

export function skyStory(id: string, r: Rig): ((t: number) => void) | undefined {
  if (id === 'sakura') return sakura(r);
  if (id === 'airmail') return airmail(r);
}
