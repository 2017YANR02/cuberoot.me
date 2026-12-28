import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { plot } from './space-xuhui-plot';
import { drums, mix, tankWays } from './space-xuhui-survey';

// OPEN describes the steel-panel entrance wraps. The original tube and
// rolled lip in space-xuhui-entrances follow the park photographs.
// https://www.archdaily.com/935196/tank-shanghai-open-architecture
// https://www.sfap.com.cn/4697.html
// Use the west sleeve's own cut, wall thickness and 44-segment arc.
// The 110 mm flashing and panel joint spacings are visual estimates.
const tank = drums[1];
const inner = 1.895, outer = inner + .113, projection = 2.97, rake = .29;

export const westFinishTank: ShanghaiSite = {
  key: 'westBundTankTwoSleeve', ways: [], requires: tankWays,
  build: plot('TANK 2 west sleeve flashing', [tank.x, tank.z], p => {
    const { x, z, r, base } = tank;
    const axis = base + 1.04;
    // Intersect the horizontal sleeve with the vertical shell. The lower
    // ends stop at the existing paved apron, outside the door opening.
    const wall = (dz: number) => x - Math.sqrt(r * r - dz * dz);
    const foot = -Math.asin(1.055 / inner);
    const angle = (u: number) => mix(foot, Math.PI - foot, u);
    const fold: [finish: string, radius: number, west: number][] = [
      ['liner', outer + .11, -.012], ['liner', outer + .11, .016],
      ['zinc', outer + .082, .016], ['chalk', outer + .012, .092],
      ['zinc', outer - .014, .092],
    ];
    for (let i = 1; i < fold.length; i++) {
      const [, r0, d0] = fold[i - 1], [finish, r1, d1] = fold[i];
      p.patch(finish, 44, 1, (u, v) => {
        const a = angle(u), radius = mix(r0, r1, v);
        const dz = radius * Math.cos(a);
        return [wall(dz) - mix(d0, d1, v), Math.max(base + .004, axis + radius * Math.sin(a)), z + dz];
      });
    }

    // Keep joints on the original vertices of the two skins. End them
    // at the sloping cut without crossing the front lip or the door glass.
    for (let i = 4; i < 44; i += 6) {
      const a = angle(i / 44);
      for (const radius of [inner - .003, outer + .003]) {
        const dy = radius * Math.sin(a), dz = radius * Math.cos(a);
        const edge = x - r - projection + rake * dy;
        const back = radius < inner ? x - r + .21 : wall(dz) - .077;
        const at = (u: number): Vec3 => [u, axis + dy, z + dz];
        p.beam('lip', at(edge + .004), at(back), .019, 4, .017);
      }
    }
  }),
};
