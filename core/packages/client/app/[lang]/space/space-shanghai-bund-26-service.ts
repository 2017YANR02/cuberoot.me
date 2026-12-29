import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { pavement, serviceSoffit, way } from './space-bund-service-kit';
import { block, front, onFace, panel, type Face } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const soffitId = 'bund-heritage-20261226/bundService/Bund Public Service Center 15-1 satin soffits';

export function applyServiceFinish(mesh: THREE.Mesh) {
  if (mesh.userData.spaceId !== soffitId) return;
  const m = mesh.material;
  if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.spaceRuntimeShader ||
    m.userData.spaceShaderKey !== 'shanghai-illumination-uniform-v1') return;
  const { color, metalness, roughness, emissive, emissiveIntensity } = serviceSoffit;
  if (m.color.getHex() === color && m.metalness === metalness && m.roughness === roughness &&
      m.emissive.getHex() === emissive && m.emissiveIntensity === emissiveIntensity) return;
  const lining = m.clone();
  lining.setValues(serviceSoffit);
  mesh.material = lining;
}

// No. 15-1, now Bund International. ECADI's built arcade photograph
// (The Paper 19192093) shows a glazed bridge with a pair of bright
// ceiling panels, dark slab edges and five lights across each return.
// Use the two levels of existing mullions as the vertical datum. Slab
// thickness and the return on the far side are estimates.
export const service26: ShanghaiSite = {
  key: 'service26', ways: [], requires: [178405874],
  build(lots, material) {
    const { points } = lots.get(way)!;
    const a = points[6], b = points[7];
    const { g, outline, finish, group } = block('Bund 15-1 glazed bridge',
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], lots, material);
    const plan = outline(178405874);
    const axis = front(plan[7], plan[6]);
    const landing = -.44 - g.group.position.y - pavement;
    const east: Face = (u, y, d) => axis(u, y + landing, d);
    const frame = heritageFinish(finish('bronze joints', 0x403933, .43, .41, .047), 'bronze');
    const satin = heritageFinish(finish('satin lining', 0xd1c6b8, .17, .57, .104), 'trim');
    const glass = regentGlass(finish('outer glazing', 0x6b818b, .16, .2, .006));
    const spandrel = finish('back-painted glazing', 0xb1b5b7, .12, .26, .039);
    const diffuser = finish('recessed panels', 0xfff0d8, .039, .46, .93);
    if (diffuser instanceof THREE.MeshStandardMaterial) {
      diffuser.emissive.setHex(0xffe6be);
      diffuser.emissiveIntensity = .69;
    }

    // The saved bridge spans from d=-1.02 to -5.74. Its two curtain
    // walls run uninterrupted past the missing intermediate ceiling.
    // Seat the slab behind the existing rails at 14.005 and 14.659 m.
    panel(g, east, [8.216, .542, 4.641], [0, 14.333, -3.38], satin);
    for (const s of [-1, 1]) {
      const side: Face = (u, y, d = 0) => east(s * (4.145 + d), y, -3.38 - s * u);
      // The existing upper spandrel has glass. Only the exposed lower
      // beam needs a matching outer skin and extensions of the six caps.
      for (let j = 0; j < 5; j++) {
        const u = (j - 2) * .944;
        const pane = new THREE.PlaneGeometry(.918, .717).translate(u, 10.038, .027);
        onFace(g, side, pane, spandrel);
      }
      for (let j = 0; j <= 5; j++) {
        panel(g, side, [.048, .741, .084], [(j - 2.5) * .944, 10.044, .004], frame);
      }
      panel(g, side, [4.748, .132, .137], [0, 9.637, -.002], frame);
      panel(g, side, [4.733, .047, .1], [0, 10.41, -.009], frame);
      panel(g, side, [4.684, .538, .087], [0, 14.319, -.067], frame);
      // The paired luminaires are visible through the gallery end.
      // Keep their centres offset from the vertical glazing bars.
      for (const d of [-1.878, -4.34]) {
        panel(g, east, [.265, .044, .807], [s * 2.075, 14.05, d], frame);
        panel(g, east, [.221, .018, .763], [s * 2.075, 14.023, d], diffuser);
      }
    }

    // Four weather panes over the smoke backing, behind the original
    // gilt letters. Keep the joint lines and individual fixings exposed.
    const step = 2.634 / 2;
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * step;
      const pane = new THREE.PlaneGeometry(step - .035, 2.577).translate(u, 7.417, -.293);
      onFace(g, east, pane, glass);
    }
    for (const y of [6.144, 8.694]) {
      panel(g, east, [5.229, .026, .061], [0, y, -.294], frame);
    }
    return group();
  },
};
