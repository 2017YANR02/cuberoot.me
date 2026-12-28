import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, onFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const way = 11636772;

// 133 Yuanmingyuan Road. The oblique entrance photograph shows the
// curved stone cheeks, the little pendant tiles and the stepped timber
// beads around the three pierced panels above the opened doors.
// https://export.shobserver.com/baijiahao/html/890526.html
// https://images.shobserver.com/img/2025/04/08/l_CB20250408153159309069.jpg
export const ywca26: ShanghaiSite = {
  key: 'ywca26', ways: [], requires: [way],
  build(lots, material) {
    const [a, b] = lots.get('way/' + way)!.points;
    const { g, outline, finish, group } = block('YWCA portal carving', between(a, b, .5), lots, material);
    g.group.position.y = -.44;
    const plan = outline(way), street = front(plan[0], plan[1]);
    const portal: Face = (u, y, d = 0) => street(u, y, d - .156);
    const stone = heritageFinish(finish('hood returns', 0xbeb6a9, .03, .87, .044), 'granite');
    const relief = heritageFinish(finish('tile relief', 0xd2c6b5, .03, .75, .06), 'trim');
    const wood = heritageFinish(finish('transom beading', 0x814f35, .073, .46, .087), 'wood');

    // Close the moulding in plan. Its two edges key into the original
    // surface, leaving the glass and the fretwork apertures clear.
    function bead(x: number, y: number, path: Plan, section: Plan, mat: THREE.Material) {
      const rings = section.map(([scale, z]) =>
        [...path, path[0]].map(([u, v]) => portal(x + scale * u, y + scale * v, z)));
      for (let j = 1; j < rings.length; j++)
        ribbon(g, rings[j - 1], rings[j], mat, (u, v) => [u, .012 * v]);
    }

    // The original end piece stands 575 mm off the inset bay. Keep its
    // back and sweep a return around the end of the last barrel tile.
    const edge: Plan = [[.498, 4.447], [.59, 4.447], [.643, 4.462], [.692, 4.496],
      [.714, 4.538], [.718, 4.586], [.703, 4.622], [.669, 4.649], [.636, 4.668],
      [.614, 4.704], [.598, 4.772], [.593, 4.909], [.58, 4.945], [.553, 4.96],
      [.329, 4.96], [.269, 4.932], [.269, 4.888], [.498, 4.888]];
    const cheek = new THREE.Shape(edge.map(([d, y]) => new THREE.Vector2(-d, y)));
    for (const side of [-1, 1]) {
      const piece = new THREE.ExtrudeGeometry(cheek, {
        depth: .098, bevelThickness: .008, bevelSize: .006, bevelSegments: 1,
      });
      onFace(g, (u, y, d = 0) => portal(1.071 * side + d - .049, y, -u), piece, stone);
    }

    // Retain the eleven original round end caps, their five bosses per
    // cap and the ten drops between them. Follow their actual centres.
    const petal: Plan = Array.from({ length: 20 }, (_, i) => {
      const angle = -Math.PI * i / 10, r = [.059, .056, .043, .056][i % 4];
      return [r * Math.cos(angle), r * Math.sin(angle)];
    });
    const drop: Plan = [[-.084, .023], [0, .059], [.084, .023], [.066, -.016], [0, -.066], [-.066, -.016]];
    for (let i = -5; i <= 5; i++) {
      const x = i * .186;
      bead(x, 4.59, petal, [[1, .656], [.818, .675], [.52, .663]], relief);
      if (i < 5) bead(x + .093, 4.514, drop, [[.87, .619], [.68, .636], [.46, .621]], stone);
    }

    // Follow the alternating triangular cells and keep the bead on
    // the solid side of each opening.
    const pitch = .534 / 2, rise = (3.483 - 2.847) / 4;
    const aperture: Plan = Array.from({ length: 12 }, (_, i) => {
      const angle = -Math.PI * i / 6;
      return [.277 * pitch * Math.cos(angle), .469 * rise * Math.sin(angle)];
    });
    const frame: Plan = [[-.267, .318], [.267, .318], [.267, -.318], [-.267, -.318]];
    for (const x of [-.631, 0, .631]) {
      bead(x, 3.165, frame, [[1.034, -.088], [1, -.074], [.958, -.091]], wood);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
        const u = x - pitch + (i + (1 + (i + j) % 2) / 3) * pitch;
        bead(u, 2.847 + (j + .5) * rise, aperture, [[1.135, -.109], [1.057, -.096], [1, -.109]], wood);
      }
    }
    return group();
  },
};

// This display batch also lights the shops and the rear courtyard.
// Only the three transom panes are within a metre of the site axis.
// Preserve the street reflection over the shaded timber vestibule.
const display = 'bund-heritage-20261226/ywcaBund/Rockbund YWCA shop lights';
const transom = /* glsl */ `
#include <roughnessmap_fragment>
if (dot(bhP.xz,bhP.xz)<1. && abs(bhP.y-3.165)<.32) {
  diffuseColor.rgb*=vec3(.39,.62,.71);
  bhReflection*=.44;
  bhGlow*=mix(vec3(.125,.239,.29),vec3(.17,.145,.118),bhNight);
  roughnessFactor=max(roughnessFactor,.346);
}
`;

export function queueYwcaFinish(mesh: THREE.Mesh, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== display) return;
  const m = mesh.material;
  if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.spaceMaterialId !== display ||
      m.userData.spaceShaderKey !== 'bund-heritage-display-v1') return;
  finishes.push(() => {
    const key = m.customProgramCacheKey();
    if (!key.endsWith('-bund-heritage-v1')) return;
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', transom);
    };
    m.customProgramCacheKey = () => key + '-ywca-transom-v1';
  });
}
