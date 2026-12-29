import * as THREE from 'three';
import { broadwayCladding, broadwayHeading } from './space-bund-broadway-cladding';
import { backset, elbow, sides, storey, turretX } from './space-bund-broadway-wall';
import { block, localFace, onFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The archive describes a continuous geometric trim at each roof. Carry
// the round edge of the stepped wings under the uppermost strip, leaving
// the cast fins, lighting trough and centre panels in the original model.
// https://ghzyj.sh.gov.cn/gzdt/20240517/cbd52398e2ba44379a76ba12e813e8dc.html
// https://m.thepaper.cn/newsDetail_forward_5439668
function crownEdge(clay: Members, face: Face, half: number) {
  const top = 74.265, width = half - 2.041;
  const count = Math.round(width / (.237 * 3)), pitch = width / count;
  for (const side of sides) {
    const left = side > 0 ? 2.041 : -half;
    // Mitre the last fold at the tower corner. Both adjacent pieces end
    // on this plane, so only the two ends beside the banner need caps.
    const at = (x: number, t: number, mitre = 0) => ({
      rim: face(x + mitre * .073, top, .073),
      fold: face(x + mitre * .051, top - .051 - .164 * t, .051 - .015 * t),
      back: face(x - mitre * .007, top - .074 - .164 * t, -.007),
      bed: face(x - mitre * .007, top, -.007),
    });
    let a = at(left, 0, side < 0 ? -1 : 0);
    const first = a;
    for (let i = 0; i < count; i++) {
      for (let j = 1; j <= 6; j++) {
        const angle = j * Math.PI / 6;
        const corner = side > 0 && i === count - 1 && j === 6;
        const b = at(left + pitch * (i + .5 - .5 * Math.cos(angle)), Math.sin(angle), corner ? 1 : 0);
        clay.quad(a.rim, a.fold, b.fold, b.rim);
        clay.quad(a.fold, a.back, b.back, b.fold);
        a = b;
      }
    }
    clay.quad(first.rim, a.rim, a.bed, first.bed);
    if (side > 0) clay.quad(first.rim, first.bed, first.back, first.fold);
    else clay.quad(a.rim, a.fold, a.back, a.bed);
  }
}

type Fittings = {
  g: ReturnType<typeof block>['g'];
  dark: THREE.Material;
  enamel: THREE.Material;
  lens: THREE.Material;
};

// Three projecting pale housings and a narrow rod in the southeast
// bridge view. Positions, sections and exposed lengths are estimated.
function roofFittings({ g, dark, enamel }: Fittings) {
  const roof = 76.0555;
  for (const [x, z, h, yaw] of [
    [-5.53, 7.52, 1.53, 0], [7.26, 6.86, 2.15, -.78], [7.26, -4.06, 1.58, -Math.PI / 2],
  ]) {
    const f = localFace(x, z, yaw);
    panel(g, f, [.522, .122, .461], [0, roof + .056, 0], dark);
    panel(g, f, [.083, h - .162, .075], [0, roof + h / 2, -.107], dark);
    for (const y of [.58, h - .194]) {
      panel(g, f, [.179, .072, .191], [0, roof + y, -.041], dark);
    }
    panel(g, f, [.393, h - .412, .157], [0, roof + (h + .412) / 2, .087], enamel);
  }
  g.box([.181, .149, .178], [7.32, roof + .072, -7.245], dark);
  g.add(new THREE.CylinderGeometry(.019, .042, 3.592, 8), dark, [7.32, roof + 1.918, -7.245]);
}

// The river-facing row is visible against the eastern drum in both
// the bridge and consulate views. Use the existing guardrail stations.
// Keep the heads outside the glazing and below the tea terrace handrail.
function terraceLights({ g, dark, enamel, lens }: Fittings) {
  const run = 1.59, mid = (turretX - elbow) / 2;
  const edge = localFace(elbow + run + mid, backset + run - mid, -Math.PI / 4);
  const width = 2 * mid * Math.SQRT2, count = Math.round(width / 1.34);
  const floor = storey(16), axis = floor + .949;
  for (let i = 1; i < count; i++) {
    const u = .169 - width / 2 + i * (width - .337) / count;
    const raised = Math.abs(Math.abs(u) - 1.399) < .855;
    const base = floor + (raised ? .4515 : .224), d = raised ? .167 : -.046;
    const shelf = axis - .247;
    panel(g, edge, [.151, .034, .128], [u, base + .014, d], dark);
    panel(g, edge, [.054, shelf - base, .062], [u, (shelf + base) / 2, d], dark);
    panel(g, edge, [.076, .052, .527], [u, shelf, .064], dark);
    const yaw = Math.atan2(u + .38, 8.72);
    const tilt = Math.atan2(6.12, Math.hypot(u + .38, 8.72));
    const head = localFace(u, .253, -yaw);
    const mount: Face = (x, y, z) => edge(...head(x, axis + y, z));
    for (const side of sides) {
      panel(g, mount, [.028, .234, .077], [side * .158, -.102, 0], dark);
    }
    panel(g, mount, [.343, .033, .092], [0, -.211, 0], enamel);
    onFace(g, mount, new THREE.CylinderGeometry(.029, .029, .378, 8).rotateZ(Math.PI / 2), enamel);
    const casing: Face = (x, y, z = 0) => mount(x,
      y * Math.cos(tilt) - z * Math.sin(tilt), z * Math.cos(tilt) + y * Math.sin(tilt));
    panel(g, casing, [.272, .192, .184], [0, 0, 0], dark);
    panel(g, casing, [.246, .169, .023], [0, 0, -.099], enamel);
    panel(g, casing, [.212, .136, .016], [0, 0, -.114], lens);
    panel(g, casing, [.258, .013, .082], [0, .088, -.128], dark);
    for (const x of [-.083, 0, .083]) panel(g, casing, [.019, .149, .041], [x, 0, .106], dark);
  }
}

export const broadway26: ShanghaiSite = {
  key: 'broadwayCrownFittings',
  ways: [],
  requires: [488961017, 744512992],
  build(lots, material) {
    const { g, finish, group } = block('Broadway Mansions crown fittings', [-1295.1, 787.9], lots, material);
    const fittings = {
      g,
      dark: finish('aged bronze', 0x50473e, .44, .5, .051),
      enamel: finish('warm enamel', 0xb9b3a6, .28, .45, .11),
      lens: finish('recessed lenses', 0xffd39b, .19, .36, .54),
    };
    const clay = new Members(g, broadwayCladding(finish('moulded clay', 0xb18d69, .054, .76, .041)));
    for (const s of sides) {
      crownEdge(clay, localFace(0, s * backset, s > 0 ? 0 : Math.PI), 8.1);
      crownEdge(clay, localFace(s * 8.1, 0, -s * Math.PI / 2), backset);
    }
    clay.flush();
    roofFittings(fittings);
    terraceLights(fittings);
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-broadwayHeading);
    return result;
  },
};
