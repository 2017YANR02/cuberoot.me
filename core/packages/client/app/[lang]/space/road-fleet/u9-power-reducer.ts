import * as THREE from 'three';
import { tau, turn } from '../cybercab/drive-machining';
import { box, mesh, rod } from '../vessels/kit';
import type { RoadKit, WheelRoll } from './kit';

// A reverted two-stage train keeps the motor coaxial with the CV joint.
// The tooth counts illustrate the 8.16:1 motion used by the driving model.
// Each stage has its own module but the same shaft centre distance.
const centres = .0918;
const stages = [
  { drive:15, driven:36, face:.026, x:.512, hand:1 },
  { drive:15, driven:51, face:.030, x:.558, hand:-1 },
] as const;
const drop = .057;
const offset = Math.sqrt(centres ** 2 - drop ** 2);
const shaftRadius = .011;
type Metal = THREE.MeshStandardMaterial;
type Finishes = { steel:Metal; casting:Metal; alloy:Metal; black:Metal };

export function driveCorner(axle:number, side:number):keyof WheelRoll {
  return axle < 0 ? (side < 0 ? 'fl' : 'fr') : (side < 0 ? 'rl' : 'rr');
}

// The flats of the polygonal bore must clear a rotating shaft at every angle.
function boreRadius(radius:number, sides:number) {
  return radius / Math.cos(Math.PI / sides);
}

// Involute flanks with opposite hands and equal helix angles on each pair.
function helical(teeth:number, pitch:number, face:number, bore:number, hand:number) {
  const mod = 2 * pitch / teeth;
  const base = pitch * Math.cos(Math.PI / 9);
  const root = pitch - 1.25 * mod, tip = pitch + mod;
  const flank = Math.max(root + .12 * mod, base);
  const involute = (radius:number) => {
    const a = Math.acos(base / radius);
    return Math.tan(a) - a;
  };
  // Allow 0.1% backlash at the pitch circle. Relieve the roots below the
  // involute so each 15-tooth pinion clears the tips of its mating wheel.
  const half = (r:number) => .4995 * Math.PI / teeth + involute(pitch) - involute(r);
  const rootHalf = half(flank) - .12 * (flank - root) / pitch;
  const twist = hand * Math.tan(Math.PI / 18) * face / pitch;
  const outline = new THREE.Shape();
  const points = [
    [root, -rootHalf], [flank, -half(flank)],
    [pitch, -half(pitch)], [tip, -half(tip)], [tip, half(tip)],
    [pitch, half(pitch)], [flank, half(flank)], [root, rootHalf],
  ];
  for (let i = 0; i < teeth; i++) {
    for (const [r, angle] of points) {
      const a = i * tau / teeth + angle - twist / 2;
      if (!i && r === root && angle < 0) outline.moveTo(r * Math.cos(a), r * Math.sin(a));
      else outline.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
  }
  outline.closePath();
  const hole = new THREE.Path();
  const boreSides = 20;
  hole.absarc(0, 0, boreRadius(bore, boreSides), 0, tau, true);
  outline.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(outline, { depth:face, bevelEnabled:false, curveSegments:boreSides/2 });
  const vertices = g.attributes.position;
  // Reflect the triangulated first cap onto the far end. Twisting only its
  // outer vertices would invert thin triangles next to the straight bore.
  const cap = g.groups[0].count / 2;
  for (let i = 0; i < cap; i++) {
    const y = vertices.getX(i), z = vertices.getY(i);
    vertices.setXYZ(i, -face / 2, y, z);
    vertices.setXYZ(i + cap, face / 2, y, -z);
    g.attributes.uv.setXY(i + cap, y, -z);
  }
  const c = Math.cos(twist), s = Math.sin(twist);
  const between = ((root + bore) / 2) ** 2;
  for (let i = 2 * cap; i < vertices.count; i++) {
    const x = vertices.getZ(i) - face / 2, y = vertices.getX(i), z = vertices.getY(i);
    if (x > 0 && y*y + z*z > between) vertices.setXYZ(i, x, y*c - z*s, z*c + y*s);
    else vertices.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

export function gearsets() {
  return stages.map(({ drive, driven, hand, face }) => {
    const unit = centres / (drive + driven);
    return {
      pinion:helical(drive, unit * drive, face, shaftRadius, hand),
      rim:helical(driven, unit * driven, face, .045, -hand),
    };
  });
}

function pivot(parent:THREE.Group, x:number, y:number, z:number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function carrier(g:THREE.Group, m:Finishes, x:number, side:number) {
  const bore = boreRadius(shaftRadius, 18);
  const hub = turn([[-.016,bore],[-.016,.021],[-.011,.025],[.011,.025],
    [.016,.021],[.016,bore],[-.016,bore]], 18);
  mesh(g, m.steel, hub).position.x = x;
  for (let j = 0; j < 6; j++) {
    const a = j * tau / 6;
    const c = Math.cos(a), s = Math.sin(a);
    box(g, m.alloy, [x,.035*c,.035*s], [.017,.023,.012], [a,0,0]);
    rod(g, m.black, [x+side*.015,.017*c,.017*s], [x+side*.017,.017*c,.017*s], .0027, 6);
  }
}

// A sectioned sump follows both pitch envelopes. Its common tangent sits
// below the teeth, leaving the two meshes visible through the open top.
function sump(g:THREE.Group, m:Finishes, s:number, end:number, direction:number) {
  const tangent = direction + end * Math.PI / 2;
  const c = Math.cos(tangent), sn = Math.sin(tangent);
  const x = s * .536;
  const dz = end * offset;
  // Locate the input seal against the stationary outer race on the motor.
  const collar = turn([[.481,.026],[.481,.032],[.487,.021],[.487,.014],[.481,.026]],16);
  mesh(g,m.casting,s < 0 ? collar.rotateY(Math.PI) : collar);
  box(g, m.casting, [x,-drop/2+.080*c,dz/2+.080*sn], [.099,centres,.006], [direction,0,0]);
  // The casting and bush meet on matching rings. Omit the hidden faces
  // between the two materials while keeping the shaft bore closed.
  const seat = turn([[-.0045,.014],[-.0045,.021],[-.003,.024],[.003,.024],
    [.0045,.021],[.0045,.014]],12);
  const bore = boreRadius(shaftRadius, 12);
  const bush = turn([[.0045,.014],[.0045,bore],[-.0045,bore],[-.0045,.014]],12);
  for (const outer of [false, true]) {
    const shell = pivot(g, x, outer ? -drop : 0, outer ? dz : 0);
    // Cut the near lip below the countershaft centreline so the contact
    // patches on both gear pairs remain visible from the front.
    const span = Math.PI * (outer ? .56 : .76);
    const edge = tangent + (outer === (end > 0) ? -span : span);
    const start = Math.min(tangent, edge);
    const wall = turn([[-.0495,.077],[-.0495,.086],[-.042,.086],[-.041,.082],
      [.041,.082],[.042,.086],[.0495,.086],[.0495,.077],[-.0495,.077]], 14, start, span);
    mesh(shell, m.casting, wall);
    for (let i = 0; i <= 4; i++) {
      const a = start + span * i / 4;
      const y = Math.cos(a), z = Math.sin(a);
      box(shell,m.alloy,[0,.083*y,.083*z],[.1,.008,.006],[a,0,0]);
      rod(shell,m.steel,[s*.05,.082*y,.082*z],[s*.054,.082*y,.082*z],.004,6);
    }
    const h = Math.cos(edge), v = Math.sin(edge);
    box(shell,m.alloy,[0,.086*h,.086*v],[.099,.018,.005],[edge,0,0]);
    // Ribbed end webs support the countershaft on both sides of its gears.
    // The inboard web clears the first carrier by 1.5 mm.
    for (const sign of [-1,1]) {
      const at = sign*.046;
      for (const a of [outer ? direction : direction + Math.PI, tangent]) {
        box(shell,m.casting,[at,.05*Math.cos(a),.05*Math.sin(a)],[.008,.063,.01],[a,0,0]);
      }
      mesh(shell,m.casting,seat).position.x = at;
      mesh(shell,m.steel,bush).position.x = at;
      const bolt = sign*.033;
      rod(shell,m.steel,[bolt,.09*h-.0027*v,.09*v+.0027*h],
        [bolt,.09*h+.0027*v,.09*v-.0027*h],.003,6);
    }
  }
}

export function reduction(k:RoadKit, m:Finishes, side:number, axle:number, y:number,
  gears:ReturnType<typeof gearsets>) {
  const end = Math.sign(axle);
  const g = pivot(k.part('reduction'), 0, y, axle);
  const input = pivot(g, 0, 0, 0);
  const counter = pivot(g, 0, -drop, end * offset);
  const output = pivot(g, 0, 0, 0);
  const direction = Math.atan2(end * offset, -drop);
  const corner = driveCorner(axle,side);
  g.userData.unit=corner;
  for (const shaft of [input,counter,output]) shaft.userData.driveCorner = corner;
  k.motion(input, 'electric');
  k.motion(counter, 'gear', -stages[1].driven / stages[1].drive);
  k.motion(output, 'gear');
  for (const [i, stage] of stages.entries()) {
    const [a, b] = i ? [counter, output] : [input, counter];
    const angle = i ? direction + Math.PI : direction;
    const x = side * stage.x;
    const pinion = mesh(a, m.alloy, gears[i].pinion);
    pinion.position.x = x;
    pinion.rotation.x = angle;
    const rim = mesh(b, m.steel, gears[i].rim);
    rim.position.x = x;
    rim.rotation.x = angle + Math.PI + Math.PI / stage.driven;
    carrier(b, m, x, side);
  }
  rod(counter,m.alloy,[side*.486,0,0],[side*.59,0,0],shaftRadius,16);
  rod(output,m.steel,[side*.539,0,0],[side*.59,0,0],shaftRadius,16);
  rod(output,m.alloy,[side*.588,0,0],[side*.595,0,0],.021,18);
  sump(g, m, side, end, direction);
}
