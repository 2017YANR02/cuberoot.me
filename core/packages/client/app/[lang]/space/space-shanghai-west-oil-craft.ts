import { CylinderGeometry } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offset } from './space-xuhui-kit';
import { parkGrade } from './space-xuhui-land';
import { plot, type Plot } from './space-xuhui-plot';
import { deg, drums, polar, tankWays, type Drum } from './space-xuhui-survey';

// OPEN describes Tank 3's operable oculus and the landscaped banks.
// https://www.archdaily.com/935196/tank-shanghai-open-architecture
// The runners and parked cover are already in space-xuhui-roofs. Estimate the
// small fittings from the 3.16 m track gauge and the existing 2.96 m cover.
function skylightCarriage(p: Plot) {
  const { x, z, eave, rise } = drums[2];
  const crown = eave + rise, yaw = 27 * deg;
  const rail = 1.58, trackTop = .35, parked = 3.07;
  const plate = (finish: string, u: number, y: number, v: number, w: number, h: number, d: number) => {
    const [a, b] = offset(x, z, yaw, u, v);
    p.box(finish, a, crown + y, b, w, h, d, yaw);
  };
  // Seal on the existing curb. Keep the full opening clear from the gallery.
  p.lathe('liner', x, z, [[1.417, crown + .2], [1.417, crown + .218],
    [1.37, crown + .218], [1.37, crown + .2]], 72);

  for (const side of [-1, 1]) {
    const u = side * rail;
    for (const end of [-1, 1]) {
      const stop = 1.52 + end * 3.06;
      plate('zinc', u, trackTop + .089, stop, .135, .184, .071);
      plate('liner', u, trackTop + .081, stop - end * .05, .112, .114, .036);

      // Paired cheeks straddle the runner. A short folded bracket spans
      // the gap between the circular cover and each wheel.
      const v = parked + end * .69;
      const [a, b] = offset(x, z, yaw, u, v);
      const wheel = new CylinderGeometry(.078, .078, .07, 12);
      wheel.rotateZ(-Math.PI / 2).rotateY(-yaw);
      p.g.add(wheel, p.finishMaterial('liner'), p.point(a, crown + trackTop + .078, b));
      for (const s of [-1, 1]) plate('zinc', u + s * .065, .464, v, .026, .142, .163);
      plate('liner', u, trackTop + .078, v, .19, .052, .052);
      plate('chalk', side * 1.334, .548, v, .69, .037, .192);
      plate('zinc', side * 1.053, .5, v, .124, .065, .161);
      plate('liner', side * 1.053, .574, v, .051, .022, .051);
    }
  }
}

// Use the downpipe stations from tankServices, with radial fittings and
// slotted inlets sized from the 97 mm pipes. The upper bank at Tank 5
// buries part of its pipes, so the sockets follow grade, not the shell base.
function drainage(p: Plot, d: Drum) {
  for (const degrees of d.n === 5 ? [-155, 22] : [168, -131]) {
    const t = degrees * deg;
    const [x, z] = polar(d.x, d.z, d.r + .095, t);
    const grade = Math.max(d.base, parkGrade(x, z));
    p.radial('zinc', d.x, d.z, d.r + .085, t, d.eave - .196, .223, .165, .184);
    p.radial('chalk', d.x, d.z, d.r + .085, t, d.eave - .142, .252, .039, .213);
    p.lathe('zinc', x, z, [[.093, grade - .008], [.093, grade + .104],
      [.066, grade + .146], [.066, grade + .25], [.046, grade + .25]], 12);
    p.band('liner', x, z, .074, grade + .206, .012, .027, 12);
    // Only the first two tanks have paved rings. Keep the inlet between
    // the pipe shoe and the raised edging, clear of both entrance sleeves.
    if (d.n === 5) continue;
    const radius = d.r + .328;
    p.radial('liner', d.x, d.z, radius, t, grade + .007, .39, .016, .244);
    for (let i = -3; i <= 3; i++) {
      p.radial('zinc', d.x, d.z, radius, t + i * .05 / radius, grade + .019, .021, .012, .213);
    }
  }
}

export const westOilCraft: ShanghaiSite = {
  key: 'westOilCraft', ways: [], requires: tankWays,
  build: plot('TANK skylight carriage and downpipe fittings', [drums[2].x, drums[2].z], p => {
    skylightCarriage(p);
    for (const d of drums) if (d.n === 1 || d.n === 2 || d.n === 5) drainage(p, d);
  }),
};
