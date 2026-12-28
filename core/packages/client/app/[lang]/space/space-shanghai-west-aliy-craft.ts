import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exterior, fold, solid } from './space-shanghai-west-campus-detail';

// Foster + Partners describes natural ventilation in the workplace facade.
// https://www.gooood.cn/foster-partners-completes-alibabas-new-shanghai-offices.htm
// The module layout and 1.08 m vent sections are estimates. See also
// design/space/references/alibaba-xuhui.md for the Y grid and original fins.
export const westAliYCraft: ShanghaiSite = {
  key: 'alibabaYFacadeVents',
  ways: [],
  requires: [792384120],
  build(lots, material) {
    const { finish, complete } = exterior('Alibaba Y natural ventilation',
      [-3980.2, 9594], -Math.atan2(15.7, 105.8), lots, material);
    const aluminium = finish('folded weather blades', 0xc0c4c2, .56, .31, .018);
    const recess = finish('recessed screens', 0x273235, .31, .55, .009);

    function bay(face: Face, floor: number) {
      // The detailed facade has six lights per bay, the web shell seven.
      // Fit the vents between mullions in both and below the first sunshade.
      for (const centre of [-2.875, 2.875]) {
        const at: Face = (u, y, out = 0) => face(centre + u, floor + .51 + y, out);
        // Return to the deeper glass plane and inset the screen 10 mm per
        // side so its exposed ends cannot coincide with the aluminium cheeks.
        solid(recess, at, [0, .14, -.263], [1.06, .28, .498]);
        for (const side of [-1, 1]) {
          solid(aluminium, at, [side * .527, .14, .041], [.026, .282, .135]);
        }
        fold(aluminium, at, -.515, .515, [[0, -.02], [-.012, .102], [.002, .11], [.027, -.018]]);
        for (const h of [.079, .144, .209]) {
          fold(aluminium, at, -.515, .515, [
            [h, -.018], [h - .043, .074], [h - .029, .081], [h + .018, -.018],
          ]);
        }
        fold(aluminium, at, -.515, .515, [
          [.248, -.018], [.233, .09], [.214, .10], [.224, .115], [.268, .11], [.282, -.02],
        ]);
      }
    }

    // East bridge over the double-height passage, then the four recessed
    // office levels behind the river terrace. Leave the terrace edge open.
    for (const z of [-15.75, -5.25, 5.25, 15.75]) {
      const bridge = localFace(54, z, -Math.PI / 2);
      const terrace = localFace(27, z, -Math.PI / 2);
      for (const y of [11, 15.5]) bay(bridge, y);
      for (const y of [20, 24.5, 29, 33.5]) bay(terrace, y);
    }
    // Courtyard returns. The south link occupies the outer bay above +11 m.
    for (const side of [-1, 1]) {
      const inner = localFace(side * 13.5, 15.75, side * Math.PI / 2);
      for (const y of [5.5, 11, 15.5]) bay(inner, y);
      bay(localFace(side * 13.5, 26.25, side * Math.PI / 2), 5.5);
    }
    return complete();
  },
};
