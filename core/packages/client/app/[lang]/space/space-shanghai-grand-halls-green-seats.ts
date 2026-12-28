import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { both, pi } from './space-bund-regent-interiors-kit';
import { green, type MeetingKit } from './space-shanghai-grand-halls-green-kit';

// The two solid elm arm rolls return into the upholstery at the front.
// The profile runs in the plane of the arm, then is cut to its width.
function armCap(k: MeetingKit, x: number) {
  const section = new THREE.Shape();
  section.moveTo(-.294, .588);
  section.lineTo(.369, .588);
  section.quadraticCurveTo(.427, .588, .427, .529);
  section.lineTo(.427, .453);
  section.lineTo(.456, .453);
  section.lineTo(.458, .534);
  section.quadraticCurveTo(.459, .627, .364, .627);
  section.lineTo(-.294, .627);
  section.closePath();
  const cap = new THREE.ExtrudeGeometry(section, {
    depth: .152, bevelEnabled: false, curveSegments: 5,
  });
  k.add(k.m.elm, cap.rotateY(-pi / 2), x + .076);
  k.solid(k.m.teak, x, .462, .445, .153, .02, .032);
}

function back(k: MeetingKit, lean: number) {
  const pad = new RoundedBoxGeometry(.784, .577, .233, 2, .093);
  // The middle of the back pillow is puffed. Let it flatten out towards
  // the stitched edges and rake backwards towards the timber frame.
  const positions = pad.getAttribute('position'), normals = pad.getAttribute('normal');
  for (let j = 0; j < positions.count; ++j) {
    const x = positions.getX(j), y = positions.getY(j), z = positions.getZ(j);
    const a = Math.max(0, 1 - (x / .392) ** 2), b = Math.max(0, 1 - (y / .289) ** 2);
    const nz = normals.getZ(j);
    positions.setXYZ(j, x * (1 + y * .072), y + .012 * a, z + .066 * a * b);
    const vertex = new THREE.Vector3(normals.getX(j) + .859 * x * b * nz,
      normals.getY(j) + 1.573 * y * a * nz, nz).normalize();
    normals.setXYZ(j, vertex.x, vertex.y, vertex.z);
  }
  k.add(k.m.linen, pad.rotateX(-lean), 0, .706, -.249);
}

function chair(k: MeetingKit, index: number) {
  const {m, solid, box, tube} = k;
  solid(m.frame, 0, .035, -.007, .909, .069, .83);
  solid(m.elm, 0, .087, -.009, 1.002, .058, .894);
  solid(m.seam, 0, .177, -.004, .982, .152, .884);
  box(m.linen, 0, .357, .096, .696, .235, .738, .076, .029);
  box(m.seam, 0, .538, -.369, .986, .858, .212, .051, -.069);
  back(k, .131 + .009 * Math.sin(7.14 * index));
  for (const s of both) {
    const x = s * .421;
    box(m.linen, x, .356, .066, .159, .487, .755, .038);
    armCap(k, x);
    solid(m.teak, s * .337, .489, .077, .017, .216, .644);
    solid(m.elm, s * .493, .322, -.345, .027, .453, .166);
    solid(m.brass, s * .493, .544, -.345, .028, .013, .167);
    solid(m.elm, s * .425, .146, .437, .154, .037, .022);
  }
  tube(m.seam, [[-.303, .423, .439], [-.277, .416, .449], [0, .415, .45],
    [.277, .416, .449], [.303, .423, .439]], .0034, 6);
  tube(m.seam, [[-.352, .936, -.204], [-.291, .966, -.198], [0, .979, -.187],
    [.291, .966, -.198], [.352, .936, -.204]], .0035, 7);
}

function table(k: MeetingKit) {
  const {m, solid, box} = k;
  solid(m.frame, 0, .031, -.023, .415, .062, .619);
  solid(m.teak, 0, .078, -.012, .493, .046, .684);
  solid(m.elm, 0, .109, -.009, .482, .024, .677);
  solid(m.teak, 0, .298, -.337, .475, .391, .039);
  solid(m.teak, 0, .443, -.012, .448, .142, .663);
  solid(m.frame, 0, .436, .322, .441, .139, .019);
  solid(m.elm, 0, .437, .333, .408, .112, .017);
  solid(m.antique, 0, .442, .345, .137, .019, .015);
  for (const s of both) {
    solid(m.elm, s * .228, .303, -.012, .036, .424, .698);
    solid(m.teak, s * .228, .301, .331, .038, .414, .024);
    solid(m.brass, s * .228, .297, .345, .007, .397, .009);
  }
  solid(m.frame, 0, .508, -.012, .498, .022, .704);
  box(m.elm, 0, .536, -.008, .539, .051, .755, .012);
  solid(m.teak, 0, .563, -.008, .449, .006, .664);
}

export function meetingSeats(k: MeetingKit) {
  // The venue quotes the capacity of the whole room. The furnished state
  // shown in the reference has two long facing rows and an open centre.
  for (const sign of both) {
    for (let i = 0; i < 12; ++i) {
      const z = (i - 5.5) * green.pitch;
      k.place(sign * green.aisle, 0, z, sign * pi / 2, () => chair(k, i + sign));
      if (i !== 11) k.place(sign * green.aisle, 0, z + green.pitch / 2, sign * pi / 2, () => table(k));
    }
  }
}
