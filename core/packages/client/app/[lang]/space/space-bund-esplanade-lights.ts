import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { lightCanopies } from './space-bund-esplanade-lights-canopies';
import { bundLampPiers, bundServicePier } from './space-bund-promenade-grade';
import inscriptions from './space-shanghai-inscriptions.json';

// The two cast arms bow out around the glass and taper into the socket.
// Radius, height and half-width are measured from the centre of the pole.
function lanternArm() {
  const spine = [
    [.065, 2.447, .004], [.087, 2.49, .012], [.11, 2.548, .017],
    [.155, 2.674, .015], [.184, 2.805, .015], [.194, 2.922, .015],
    [.19, 2.997, .018], [.174, 3.061, .022],
  ];
  const arm = new THREE.LatheGeometry(spine.map(([,y,w]) => new THREE.Vector2(w,y)), 8);
  const { position, uv } = arm.attributes;
  for (let i=0; i<position.count; ++i) {
    const [r] = spine[Math.round(uv.getY(i) * (spine.length-1))];
    position.setX(i, r + position.getX(i) * .84);
  }
  arm.computeVertexNormals();
  return arm;
}

// Bend the aluminium plate and its print around the same tapered shaft.
function aroundPole(geometry: THREE.BufferGeometry) {
  const p = geometry.attributes.position;
  for (let i=0; i<p.count; ++i) {
    const h = p.getY(i), angle = p.getX(i)/.053;
    const r = .056 - (h-.023)*.017/2.31 + p.getZ(i);
    p.setXYZ(i, r*Math.sin(angle), h, r*Math.cos(angle));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function numberPlate(g: CityGeometry, font: Font, ink: THREE.Material) {
  // Only the plate in the service-pier photograph can be read. The small
  // line below the heading and the numbers of adjacent poles are unknown.
  const mark = (text: string, y: number, h: number, stretch: number, offset: number) => {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text,1), 2);
    geo.computeBoundingBox();
    const box = geo.boundingBox!, centre = box.getCenter(new THREE.Vector3());
    const s = h/(box.max.y-box.min.y);
    geo.translate(-centre.x,-centre.y,0).scale(s*stretch,s,1).translate(0,y,offset);
    g.add(aroundPole(geo), ink);
  };
  // The longer horizontal strokes of the heading need a little more
  // clearance over the curved plate than the numerals.
  mark(inscriptions.bundLampNumber,1.016,.025,1.15,.005);
  [...'11030404'].forEach((digit,i) => mark(digit,.966-i*.042,.033,1.3,.0042));
}

// The dome, split cover and shallow bell below the lens follow the single
// fixtures fixed on the parapet facing the Customs House. Local X runs
// along the bank. Local +Z faces the service hatch towards the walkway.
function lantern(finish: ReturnType<typeof block>['finish']) {
  const lamp = new CityGeometry();
  const shaft = finish('tapered steel', 0x646260, .51, .41, .073);
  const casting = finish('graphite castings', 0x494a4b, .46, .43, .092);
  const gasket = finish('recesses', 0x23272a, .13, .63, .049);
  const plate = finish('brushed mounting plates', 0xaaa799, .54, .42, .082);
  const enamel = finish('enamel number plates', 0xdcdcd8, .082, .57, .17);
  const lining = finish('spun reflectors', 0x9e9a94, .37, .38, .665);
  const source = finish('opal tubes', 0xc6bfb6, .11, .42, 5.1);
  const glass = architecturalGlass(finish('clear shades', 0xabc2cb, .11, .194, .001));
  const glow = outlineLight(finish('diffused light', 0xffedd6, .028, .56, 1.67));
  const turn = (mat: THREE.Material, profile: Plan, segments = 16) => {
    lamp.add(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), segments), mat);
  };

  // Folded steel halves on a dark bedding strip, seated on the flat pier.
  lamp.box([.308,.024,.308], [0,.009,0], gasket);
  for (const side of [-1,1]) {
    const half = new THREE.BoxGeometry(.158,.032,.32);
    const p = half.attributes.position;
    for (let i=0; i<p.count; ++i) if (p.getY(i)>0) {
      if (p.getX(i)*side>0) p.setX(i,p.getX(i)-.008*side);
      p.setZ(i,p.getZ(i)*.95);
    }
    half.computeVertexNormals();
    lamp.add(half,plate,[side*.08,.022,0]);
  }
  lamp.add(new THREE.CylinderGeometry(.039,.056,2.31,16,1,true), shaft, [0,1.178,0]);
  lamp.add(aroundPole(new THREE.BoxGeometry(.08,.404,.003,8).translate(0,.842,.001)),enamel);
  for (const [y,z] of [[2.349,.045],[2.383,.048]]) {
    const stud = new THREE.CylinderGeometry(.005,.006,.008,6);
    lamp.add(stud.rotateX(Math.PI/2), plate, [0,y,z]);
  }

  turn(casting, [[.039,2.312],[.045,2.322],[.045,2.36],[.05,2.391],[.061,2.424]]);
  turn(gasket, [[.06,2.42],[.061,2.433]]);
  lamp.add(new THREE.CylinderGeometry(.097,.063,.122,16), casting, [0,2.49,0]);
  turn(shaft, [[.093,2.545],[.098,2.552],[.093,2.561]]);

  // A slim suspended tube and an inverted reflector remain visible through
  // the clear lens by day. A second shell inside it scatters light at dusk
  // using the existing cityNight fade, without a real-time light per pole.
  const lens: Plan = [[.09,2.555],[.117,2.684],[.14,2.843],[.153,2.99],[.156,3.059]];
  turn(glass, lens, 20);
  turn(glow, lens.map(([r,y]) => [r-.004,y]), 16);
  lamp.add(new THREE.CylinderGeometry(.012,.009,.202,10), source, [0,2.847,0]);
  turn(lining, [[.011,2.926],[.018,2.927],[.02,2.938],[.054,2.946],[.12,2.992],[.157,3.057]], 16);
  const arm = lanternArm();
  lamp.add(arm.clone().rotateY(Math.PI),casting);
  lamp.add(arm,casting);
  turn(gasket, [[.152,3.052],[.197,3.052],[.201,3.061],[.201,3.071]], 20);
  const cap = new THREE.SphereGeometry(1,20,5,0,2*Math.PI,0,Math.PI/2);
  lamp.add(cap.scale(.201,.119,.201), shaft, [0,3.071,0]);
  lamp.box([.067,.019,.014],[0,3.073,.195],shaft);
  return { body: lamp.finish(), ink: gasket };
}

export function esplanadeLights(lots: Lot, material: MaterialFactory, font: Font) {
  // Keep the sub-centimetre inscription close to the mesh origin.
  const anchor: Point = [bundServicePier.x,bundServicePier.z];
  const { g, finish, group } = block('Bund esplanade lanterns', anchor, lots, material);
  g.group.position.y = 0;
  const { body, ink } = lantern(finish);
  const tag = new CityGeometry();
  numberPlate(tag,font,ink);
  const label = tag.finish();
  const vertical = new THREE.Vector3(0,1,0);
  const turn = new THREE.Quaternion();
  // The deck bakes the pools from these same pier positions, including
  // the sloping section immediately south of the monument.
  for (const pier of bundLampPiers) {
    const {x,y,z,angle} = pier;
    turn.setFromAxisAngle(vertical,-angle);
    const parts = pier === bundServicePier ? [...body.children,...label.children] : body.children;
    for (const mesh of parts as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      g.add(mesh.geometry.clone(), mesh.material, [x-anchor[0],y,z-anchor[1]], turn);
    }
  }
  for (const mesh of [...body.children,...label.children] as THREE.Mesh[]) mesh.geometry.dispose();
  lightCanopies(g,finish,anchor);
  return group();
}
