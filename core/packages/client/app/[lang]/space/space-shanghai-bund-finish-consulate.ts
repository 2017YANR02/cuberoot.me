import { BufferGeometry, Float32BufferAttribute } from 'three';
import { estate, middle, pair, pitch } from './space-bund-waitanyuan-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The five pairs of open timber shutters above the garden arcade are
// visible in the lawn photograph at https://www.sohu.com/a/580466003_121123889
// Match the existing 52 mm pitch in space-bund-waitanyuan-finish. The
// blade angle and projection are estimated inside the original stiles.
export const consulateFinish: ShanghaiSite = {
  key: 'consulateFinish', ways: [], requires: [160152535],
  build(lots, material) {
    const h = estate(lots, material);
    const face = h.plane(middle, -4.51 - 1.91);
    const sill = 7.145, head = 10.295, rail = (sill + head) / 2;
    const spacing = .052;
    // Tuck the rear of each section into the existing painted panel at
    // 63.5 mm. Both ends extend 4 mm inside the side rails. The horizontal
    // rail and the two bronze straps remain exposed.
    const profile = [[.001, .06], [.005, .094], [.014, .094], [.05, .06]];
    const positions: number[] = [];
    const uv: number[] = [];
    for (let bay = -2; bay <= 2; bay++) for (const side of pair) {
      const x = bay * pitch + side * (.839 + .252);
      for (const [low, high] of [[sill + .117, rail - .032], [rail + .032, head - .117]]) {
        for (let j = Math.ceil(low / spacing); (j + 1) * spacing <= high; j++) {
          const y = j * spacing;
          for (let i = 1; i < profile.length; i++) {
            const [v0, d0] = profile[i - 1], [v1, d1] = profile[i];
            const a = face(x - .172, y + v0, d0), b = face(x + .172, y + v0, d0);
            const c = face(x + .172, y + v1, d1), d = face(x - .172, y + v1, d1);
            positions.push(...a, ...b, ...c, ...a, ...c, ...d);
            uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
          }
        }
      }
    }
    const blades = new BufferGeometry();
    blades.setAttribute('position', new Float32BufferAttribute(positions, 3));
    blades.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    blades.computeVertexNormals();
    // The authoring pipeline accepts translation only on independent roots.
    blades.applyQuaternion(h.g.group.quaternion);
    h.g.group.rotation.set(0, 0, 0);
    h.g.group.name = 'Waitanyuan One garden shutter blades';
    const timber = material(0x914c42, .04, .65, .062);
    timber.name = 'Waitanyuan One painted louvre edges';
    h.g.add(blades, timber);
    return h.group();
  },
};
