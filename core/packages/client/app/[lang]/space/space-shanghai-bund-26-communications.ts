import * as THREE from 'three';
import { communicationsMarble } from './space-bund-communications-kit';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, onFace, panel, ribbon, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const slabs = 'bund-heritage-20261226/communicationsBank/Bank of Communications Bund black marble slabs';

// Retain the original granite shader, clear outer skin and animated lighting.
// Geometry swaps on root/147/8/7 reuse this material on the same mesh.
export function applyCommunicationsFinish(mesh: THREE.Mesh) {
  if (mesh.userData.spaceId !== slabs) return;
  const m = mesh.material;
  if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.spaceRuntimeShader ||
    m.userData.spaceShaderKey !== 'bund-heritage-granite-v1') return;
  if (m.color.getHex() === communicationsMarble.color && m.roughness === communicationsMarble.roughness) return;
  const stone = m.clone();
  stone.setValues(communicationsMarble);
  mesh.material = stone;
}

// No. 14, the former Bank of Communications. The 2022 and 2024 ECADI
// photographs looking towards No. 15-1 also show the complete south neighbour.
// Keep the existing seven gilded straps, lower opal backing and tower slots.
// Profiles and colours are estimates fitted to the exported stonework.
export const communications26: ShanghaiSite = {
  key: 'communications26', ways: [], requires: [178405872],
  build(lots, material) {
    const { points } = lots.get('way/178405872')!;
    const a = points[5], b = points[6];
    const { g, outline, finish, group } = block('Bund 14 portal and crown',
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], lots, material);
    g.group.position.y = -.44;
    const plan = outline(178405872);
    const f = front(plan[6], plan[5]);
    const gilding = heritageFinish(finish('gilt folds', 0xffd890, .51, .34, .49), 'bronze');
    const arris = heritageFinish(finish('stone bevels', 0x515c5e, .14, .33, .054), 'granite');
    const opal = finish('opal facets', 0xfff9e8, .035, .36, .38);
    const plaster = heritageFinish(finish('cement returns', 0xe1dacb, .02, .79, .068), 'trim');
    const upright = (x: number, y: number, height: number, shape: Plan, mat: THREE.Material) => {
      const profile = new THREE.Shape(shape.map(([u, d]) => new THREE.Vector2(u, -d)));
      const geo = new THREE.ExtrudeGeometry(profile, { depth: height, bevelEnabled: false });
      onFace(g, (u, depth, h = 0) => f(x + u, y + h, -depth), geo, mat);
    };

    // Small folded edges on the real strips catch oblique light. Leave
    // the flat centre, screw heads and inset strip at x=-37 mm exposed.
    for (let i = -3; i <= 3; i++) {
      for (const [y, h] of [[3.609, .389], [4.179, .961], [5.332, .932], [6.454, .333]]) {
        upright(i * .504, y + .008, h - .016, [
          [.028, -.163], [.032, -.143], [.046, -.131], [.062, -.155], [.056, -.163],
        ], gilding);
        upright(i * .504, y + .009, h - .018, [
          [-.057, -.163], [-.062, -.154], [-.052, -.139], [-.045, -.154], [-.046, -.163],
        ], gilding);
      }
    }
    // Front bevels on the bright row at the foot of the fanlight.
    // Each light seats into the original diffuser at d=-.54 and stops
    // behind the steel bars, whose front plane is at d=-.413.
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * .252;
      const outer = [[-.092, 4.035], [.092, 4.035], [.092, 3.516], [-.092, 3.516], [-.092, 4.035]];
      const rim = outer.map(([u, y]) => f(x + u, y, -.543));
      const centre = outer.map(([u, y]) => f(x + u * .76, y > 4 ? 4.008 : 3.549, -.476));
      ribbon(g, rim, centre, opal);
      onFace(g, f, new THREE.PlaneGeometry(.184 * .76, .459).translate(x, 3.7785, -.476), opal);
    }
    for (const side of [-1, 1]) {
      // The polished black stone is stepped on both sides of the portal.
      // These angled returns keep the plaque, metal studs and sign clear.
      upright(side * 2.245, .036, 7.507, [
        [-.034, .481], [-.033, .499], [-.019, .513], [.022, .513], [.035, .493], [.032, .481],
      ], arris);
      upright(side * 3.674, .037, 8.729, [
        [-.035, .483], [-.037, .496], [-.021, .517], [.022, .517], [.035, .496], [.032, .483],
      ], arris);

      // Splayed cement reveals frame the two tiers of stair lights.
      // The 531 mm openings and original centre transoms stay clear.
      for (const y of [23.834, 26.458]) {
        const x = side * 1.22;
        for (const s of [-1, 1]) {
          upright(x, y - .012, 2.056, [
            [s * .252, .146], [s * .252, .261], [s * .291, .333],
            [s * .352, .333], [s * .371, .271], [s * .292, .222],
          ], plaster);
        }
        panel(g, f, [.748, .072, .148], [x, y - .054, .288], plaster);
        panel(g, f, [.736, .057, .149], [x, y + 2.052, .279], plaster);
      }
    }
    return group();
  },
};
