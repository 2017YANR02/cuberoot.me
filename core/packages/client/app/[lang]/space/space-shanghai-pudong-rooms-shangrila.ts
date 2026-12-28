import { regentFinish } from './space-bund-regent-interiors-finish';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { hotelDatum } from './space-shanghai-river-wing';
import { lobbyKit, pi, wave } from './space-shanghai-shangri-lobby-kit';
import { riverHeading, salonAxis, teaFloor } from './space-shanghai-shangri-lobby-plan';

// River Wing Lobby Lounge, blue and gilt china, scones, preserves and cream.
// https://dynamic-media-cdn.tripadvisor.com/media/photo-o/03/f5/90/19/lobby-lounge-pudong-shangri.jpg?h=500&s=1&w=900
// https://www.shangri-la.com/shanghai/pudongshangrila/dining/bars-lounges/lobby-lounge/
// Dish sizes, the patterned rims and arrangement are estimates relative
// to the existing three-tier service at the window table in salon().
export const shangrilaRoomDetail: ShanghaiSite = {
  key: 'shangrilaRoomDetail', ways: [], requires: [964446762],
  build(lots, material) {
    const site = block('Shangri-La River Wing scone service', hotelDatum, lots, material);
    const k = lobbyKit(site);
    const { place, m, turn, disc, ring, ball, tube } = k;
    const glaze = regentFinish(site.finish('cobalt glaze', 0x234273, .05, .19, .34), 'solid');
    const jam = regentFinish(site.finish('red berry preserve', 0xaf142e, .01, .21, .39), 'solid');
    const cream = regentFinish(site.finish('clotted cream', 0xffe9b9, 0, .6, .42), 'solid');
    const crust = regentFinish(site.finish('baked crust', 0xd18a42, 0, .78, .35), 'solid');

    function bowl(berry: boolean) {
      disc(m.satin, 0, .003, 0, .033, .007, 16);
      // Each band ends on the next profile to avoid a second, floating skin.
      turn(m.satin, 0, 0, 0, [[.03,.005],[.039,.008],[.052,.019],[.058,.03]], 1, 20);
      turn(glaze, 0, 0, 0, [[.058,.03],[.061,.036],[.062,.046]], 1, 20);
      turn(m.satin, 0, 0, 0, [[.062,.046],[.062,.05],[.058,.051],
        [.055,.032],[.044,.017],[.031,.011]], 1, 20);
      ring(m.gold, 0, .05, 0, .061, .002, .061, false, 20);
      for (let i = 0; i < 12; i++) {
        const a = i * pi / 6;
        ball(m.gold, .061 * Math.cos(a), .04, .061 * Math.sin(a), .0026, .004, .0026, 6);
      }
      disc(berry ? jam : cream, 0, .024, 0, .039, .036, 20, 1.49);
      if (berry) {
        for (let i = 0; i < 7; i++) {
          const r = .012 + i * .004, a = i * 2.4;
          ball(jam, r * Math.cos(a), .042, r * Math.sin(a), .014, .007, .012, 8);
        }
      } else {
        tube(cream, wave(28, t => {
          const r = .043 * (1 - t), a = t * 5 * pi;
          return [r * Math.cos(a), .041 + .032 * t, r * Math.sin(a)];
        }), .012, 32);
        ball(cream, 0, .073, 0, .012, .012, .012, 9);
      }
      // The spoon rests across the gilt lip and dips into the filling.
      ball(m.gold, .027, .041, 0, .02, .004, .012, 8, 0, .32);
      k.rod(m.gold, [.041,.046,0], [.119,.072,0], .006);
      ball(m.gold, .117, .071, 0, .013, .003, .005, 7, 0, .32);
    }

    function scone(split: boolean) {
      // Uneven cut edges on the two halves. Pull the upper crust back
      // slightly on the filled scone so the cream and jam stay visible.
      const edge = (r: number, height: number, offset = 0) => wave(16, t => {
        const a = t * 2 * pi, d = r * (1 + .037 * Math.cos(7 * a) + .018 * Math.sin(5 * a));
        return [d * Math.cos(a) + offset, height + .0014 * Math.sin(3 * a), d * Math.sin(a)];
      });
      k.skin(crust, [edge(.036, .011), edge(.042, .018), edge(.044, .031), edge(.04, .036)]);
      disc(cream, 0, .035, 0, .042, split ? .011 : .005, 16);
      const lift = split ? .009 : 0, shift = split ? .008 : 0;
      if (split) disc(jam, 0, .042, 0, .041, .008, 16);
      k.skin(crust, [edge(.041, .035 + lift, shift), edge(.045, .045 + lift, shift),
        edge(.043, .053 + lift, shift), edge(.033, .059 + lift, shift), edge(.009, .061 + lift, shift)]);
      ball(crust, shift, .057 + lift, 0, .024, .006, .024, 10);
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4 + lift * 90, r = .011 + .005 * i;
        ball(jam, shift + r * Math.cos(a), .059 + lift, r * Math.sin(a), .004, .003, .003, 6);
      }
    }

    place(0, 0, 0, riverHeading, () => place(-10.323, teaFloor + .613, salonAxis + 5.34, 0, () => {
      // All three feet bed half a millimetre into the existing Portoro top.
      place(.201, 0, -.23, -.71, () => bowl(true));
      place(.297, 0, -.07, -.27, () => bowl(false));
      place(-.015, 0, -.302, 0, () => {
        disc(m.satin, 0, .003, 0, .082, .007, 24, 1, .68);
        disc(m.satin, 0, .009, 0, .104, .008, 24, 1, .68);
        turn(m.satin, 0, 0, 0, [[.079,.005],[.105,.006],[.141,.02],[.141,.025]], .68, 24);
        turn(glaze, 0, 0, 0, [[.141,.025],[.129,.023],[.118,.019]], .68, 24);
        turn(m.satin, 0, 0, 0, [[.118,.019],[.108,.013],[.099,.012]], .68, 24);
        ring(m.gold, 0, .025, 0, .141, .002, .096, false, 24);
        ring(m.gold, 0, .019, 0, .118, .0015, .08, false, 24);
        for (let i = 0; i < 16; i++) {
          const a = i * pi / 8;
          ball(m.gold, .129 * Math.cos(a), .023, .088 * Math.sin(a), .004, .002, .003, 6);
        }
        place(-.05, 0, 0, 0, () => scone(true));
        place(.051, 0, 0, 0, () => scone(false));
      });
    }));
    return k.finish();
  },
};
