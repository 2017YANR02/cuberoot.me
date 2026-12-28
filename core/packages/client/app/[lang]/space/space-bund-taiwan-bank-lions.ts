import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import { landing, series, signs, type Bank, type Mat } from './space-bund-taiwan-bank-kit';

// Recumbent bronze lions, facing the stairs. Mirror the bodies but not the
// face winding. The north lion has an open jaw and a differently curled tail.
export function lions({ g, east, m, box }: Bank) {
  for (const side of signs) {
    const x0 = side * 4.864;
    const body: Face = (x, y, z = 0) => east(x0 + x, landing + .082 + y, -.742 + z);
    const yaw = side > 0 ? .712 : -.983, pitch = side > 0 ? .065 : .153;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const head: Face = (x, y, z = 0) => {
      const v = z * Math.cos(pitch) - y * Math.sin(pitch);
      return body(-side * .397 + x * c - v * s, .721 + z * Math.sin(pitch) + y * Math.cos(pitch),
        .111 + x * s + v * c);
    };
    const form = (f: Face, x: number, y: number, z: number, a: number, h: number, d: number,
      tilt = 0, mat: Mat = m.patina, n = 8) => {
      const geo = new THREE.SphereGeometry(1, n, Math.max(3, Math.round(n * .68)));
      geo.scale(a, h, d).rotateZ(tilt).translate(x, y, z);
      onFace(g, f, geo, mat);
    };
    box(body, 0, -.043, 0, 2.076, .091, .976, m.bronze);
    form(body, .169 * side, .246, -.021, .668, .225, .263, -.075 * side, m.patina, 12);
    form(body, -.226 * side, .377, .007, .331, .389, .324, .213 * side, m.patina, 11);
    for (const s of signs) {
      form(body, .514 * side, .224, s * .167, .297, .169, .163, -.679 * side, m.patina, 10);
      form(body, .651 * side, .085, s * .232, .305, .077, .114);
      form(body, -.346 * side, .216, s * .192, .174, .235, .144, .342 * side);
      form(body, -.576 * side, .116, s * .228 + .075, .324, .121, .118, .122 * side);
      form(body, -.824 * side, .083, s * .246 + .091, .155, .085, .127);
      for (const i of [-1, 0, 1])
        form(body, -.908 * side, .054, s * .246 + .091 + i * .065, .075, .053, .041, 0, m.patina, 5);
    }
    const tail = [[.69, .239, -.062], [.832, .207, -.014], [.922, .063, .14], [.904, .045, .331],
      [.793, .042, .386], [.611, .058 + .012 * side, .401], [.478, .097 + .025 * side, .354]];
    tail.slice(1).forEach(([x, y, z], i) => {
      const [u, h, v] = tail[i];
      g.beam(body(side * u, h, v), body(side * x, y, z), .067, m.patina, .067, true);
    });
    form(body, .41 * side, .102 + .025 * side, .338, .116, .053, .066, -.158 * side);
    const mane = new THREE.SphereGeometry(1, 24, 16);
    const p = mane.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(x, y), radius = x * x + y * y;
      const curl = 1 + radius * (.047 * Math.cos(a * 11 + 4 * z) + .038 * Math.sin(a * 8 - 7 * z));
      p.setXYZ(i, .362 * x * curl, .421 * y * curl - .015, .321 * z - .122);
    }
    onFace(g, head, mane, m.patina);
    // The locks turn back over the ears, then fall under their own
    // weight towards the chest. Leave the forehead and cheeks exposed.
    for (const tier of [0, 1]) {
      for (const s of signs) for (const i of series(8)) {
        const lock = new THREE.SphereGeometry(1, 6, 6);
        const points = lock.getAttribute('position');
        for (let j = 0; j < points.count; j++) {
          const t = .5 + .5 * points.getY(j);
          const crown = Math.sin(t * Math.PI), phase = .071 + i * .379 + .123 * tier;
          const r = .137 + .087 * tier + t * (.148 - .052 * tier) + (.09 + .017 * tier) * crown;
          const a = s * (phase + .567 * t * Math.sin(phase) + .105 * Math.sin(7.82 * t + i * .713));
          const w = points.getX(j) * (.071 + .024 * tier + .017 * crown);
          const z = .194 - .085 * tier - .263 * t + .079 * crown + .07 * points.getZ(j);
          points.setXYZ(j, r * Math.sin(a) + w * Math.cos(a),
            1.124 * r * Math.cos(a) - w * Math.sin(a) - .058 * t - Math.max(0, i - 4) * .021, z);
        }
        onFace(g, head, lock, m.patina);
      }
    }
    form(head, 0, .075, .126, .197, .223, .195, 0, m.patina, 12);
    for (const s of signs) {
      form(head, .198 * s, .238, .033, .084, .094, .053, -.331 * s);
      form(head, .209 * s, .244, .072, .044, .05, .018, -.271 * s, m.steel, 6);
      form(head, .126 * s, .035, .234, .077, .098, .067, -.291 * s);
      form(head, .087 * s, .086, .289, .053, .024, .023, .117 * s, m.steel, 6);
      form(head, .084 * s, .084, .311, .021, .017, .012, 0, m.patina, 6);
      form(head, .093 * s, .119, .275, .092, .034, .047, .126 * s);
    }
    const open = side > 0 ? .069 : 0;
    form(head, 0, -.102 - open / 2, .294, .119, .033 + open / 2, .092, 0, m.steel);
    form(head, 0, -.137 - open, .277, .123, .082, .127);
    form(head, 0, .033, .294, .078, .108, .103);
    for (const s of signs) form(head, s * .066, -.044, .322, .081, .068, .094);
    if (open) for (const s of signs) {
      const tooth = new THREE.ConeGeometry(.016, .05, 6).rotateX(Math.PI).translate(s * .071, -.126, .366);
      onFace(g, head, tooth, m.zinc);
    }
    const nose = new THREE.SphereGeometry(1, 8, 5);
    const tip = nose.getAttribute('position');
    for (let i = 0; i < tip.count; i++)
      tip.setX(i, tip.getX(i) * (1 + .619 * tip.getY(i)));
    onFace(g, head, nose.scale(.066, .043, .039).translate(0, .013, .399), m.steel);
  }
}
