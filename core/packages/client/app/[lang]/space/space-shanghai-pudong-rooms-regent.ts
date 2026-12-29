import {
  CatmullRomCurve3, CylinderGeometry, LatheGeometry, SphereGeometry, TubeGeometry,
  Vector2, Vector3, type BufferGeometry, type Material,
} from 'three';
import { block, localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bedroom, rx } from './space-shanghai-regent-pudong-kit';

// Regent Shanghai Pudong guestroom photographs SHASD 8086594908 / 8086594934
// show a copper lamp on the writing desk opposite the red headboard.
// https://www.hrs.com/en/hotel/579484  https://roame.travel/hotels/SHASD
// Estimate the 59 cm height, shade profile and fittings against the existing
// 1.82 m desk. The photographs do not specify the fixture dimensions.
export const regentRoomDetail: ShanghaiSite = {
  key: 'regentRoomDetail', ways: [], requires: [113520430, 956369929],
  build(lots, material) {
    const { g, outline, finish, group } = block('Regent Pudong 37F desk lamp', [601.025, 1897.025], lots, material);
    const [ne, nw, sw, se] = outline(113520430);
    const axis = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
    // The room ends at tower Z = 0. Use the same desk centre and carpet
    // thickness as pearlRoom, with the lamp aimed at the writing pad.
    const [x, , z] = localFace(0, 0, axis)(-rx + 1.718 + .636, 0, -.565 - .128);
    const top = bedroom + .026 + .796 + .022 / 2;
    const heading = axis + .274;
    const at = localFace(x, z, heading);
    const copper = finish('spun copper', 0xc7784d, .64, .268, .33);
    const bronze = finish('dark bronze', 0x433d39, .332, .312, .081);
    const ivory = finish('opal diffuser', 0xffdb9a, .052, .367, 1.18);
    function add(geo: BufferGeometry, mat: Material, u = 0, y = 0, v = 0) {
      g.add(geo.rotateY(-heading), mat, at(u, top + y, v));
    }

    // Felt foot, weighted base and rotary thumb switch.
    add(new CylinderGeometry(.111, .111, .01, 28), bronze, 0, .003);
    add(new CylinderGeometry(.098, .115, .021, 28), copper, 0, .017);
    add(new CylinderGeometry(.028, .039, .017, 20), bronze, 0, .034);
    add(new CylinderGeometry(.018, .021, .036, 16), copper, 0, .059);
    add(new CylinderGeometry(.014, .015, .013, 16), bronze, -.049, .032, -.048);
    add(new CylinderGeometry(.012, .012, .008, 16), copper, -.049, .041, -.048);
    const stem = new CatmullRomCurve3([
      [0, .073], [0, .383], [-.014, .49], [-.055, .556], [-.126, .581],
      [-.183, .569], [-.21, .545], [-.219, .52],
    ].map(([u, y]) => new Vector3(u, y, 0)));
    add(new TubeGeometry(stem, 28, .009, 10), copper);

    // Turn both skins and the rolled lip together. The open neck receives
    // the dark socket, so there are no zero-radius triangles at the pole.
    const profile = [
      [.132, .004], [.135, -.002], [.141, -.002], [.144, .002],
      [.142, .023], [.133, .057], [.114, .088], [.09, .112], [.058, .131],
      [.027, .14], [.015, .141], [.015, .134], [.055, .125], [.086, .107],
      [.11, .084], [.127, .055], [.136, .022], [.136, .006], [.132, .004],
    ].map(([r, h]) => new Vector2(r, h));
    function shade(geo: BufferGeometry, mat: Material, height = 0) {
      add(geo.translate(0, height, 0).rotateZ(-.2), mat, -.254, .348);
    }
    shade(new LatheGeometry(profile, 28), copper);
    shade(new CylinderGeometry(.016, .025, .041, 18), bronze, .155);
    shade(new CylinderGeometry(.018, .018, .009, 18), copper, .175);
    shade(new SphereGeometry(1, 28, 10).scale(.138, .034, .138), ivory, .013);
    return group();
  },
};
