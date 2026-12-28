import { bakeInterior } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { both, oval, pi, studio, type Studio } from './space-bund-regent-interiors-kit';
import { block } from './space-shanghai-block';
import { patch } from './space-shanghai-jhotel-suite-detail';
import { jhotelSuiteWindow } from './space-shanghai-jhotel-suite-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { h, towerCentre, zones } from './space-shanghai-tower-layout';

// TOTO, J Hotel Shanghai Tower, p. 21, both views of the double basin.
// https://toto.com.cn/cn/resource/pdf/project/113.pdf#page=4
// The suite photo places the graphite dispenser behind the rolled towels.
// Scale the front set to the clear strip between the towels and the rim.
function dispenser(k: Studio) {
  const { m, box } = k;
  box(m.piano, 0, .004, 0, .127, .009, .127, .002);
  box(m.smoke, 0, .067, 0, .14, .119, .14, .004);
  box(m.piano, 0, .127, 0, .138, .003, .138);
  k.slab(m.smoke, [[-.07,-.07],[.07,-.07],[.07,.07],[-.07,.07]], .128, .005,
    [oval(.046, .012, 28)]);
  // Two faces of one gathered sheet. Pinch the folds inside the oval slot.
  for (const side of both) {
    patch(k, m.silk, 28, 8, (u, v) => {
      const t = (2*u - 1)*side;
      const rise = .027 + .041*(1 - Math.abs(t - .14)*.86);
      return [
        t*(.028 + .027*v) + .01*v*v,
        .127 + v*(rise + .003*Math.sin(t*13)),
        (.004 + .008*v)*Math.sin(t*11 + v) + .017*v*v + side*.00032,
      ];
    });
  }
}

function toiletries(k: Studio) {
  const { m, box, disc, ring } = k;
  box(m.smoke, 0, .004, 0, .218, .009, .083, .003);
  for (const s of both) {
    box(m.smoke, 0, .012, s*.039, .217, .012, .004, .001);
    box(m.smoke, s*.107, .012, 0, .004, .012, .075, .001);
  }
  // Fluted blue bottle with a turned shoulder and projecting pump.
  k.place(-.072, .008, 0, 0, () => {
    k.turn(m.aqua, 0, 0, 0, [[.019,0],[.023,.005],[.023,.076],[.021,.083],
      [.014,.09],[.011,.091],[.011,.097]], 1, 24);
    for (let i = 0; i < 16; i++) {
      const a = i*pi/8;
      disc(m.aqua, .0225*Math.sin(a), .018, .0225*Math.cos(a), .0014, .025, .0014, 1, 6);
    }
    // Match the bottle's 24 facets so the slim paper band stays outside it.
    k.turn(m.silk, 0, .056, 0, [[.0228,-.0165],[.0236,-.0165],
      [.0236,.0165],[.0228,.0165]], 1, 24);
    ring(m.aqua, 0, .057, .0236, .007, .001, .007, true, 16);
    disc(m.silver, 0, .099, 0, .013, .013);
    disc(m.piano, 0, .11, 0, .006, .012);
    box(m.piano, .008, .117, 0, .039, .006, .014, .002);
    box(m.piano, .024, .114, 0, .007, .007, .01, .002);
  });
  // Smaller dark flacon and a circular wrapped soap.
  box(m.tea, -.013, .042, 0, .049, .068, .041, .007);
  box(m.silk, -.013, .042, .0206, .035, .031, .001);
  disc(m.silver, -.013, .077, 0, .012, .006);
  disc(m.piano, -.013, .09, 0, .014, .022);
  disc(m.silk, .058, .021, 0, .027, .026);
  k.turn(m.silk, .058, .021, 0, [[.024,-.012],[.03,-.01],[.032,-.006],
    [.032,.007],[.03,.012],[.024,.0135]], 1, 24);
  ring(m.tea, .058, .034, 0, .019, .0012, .019, false, 24);
  for (let i = 0; i < 24; i++) {
    const a = i*pi/12;
    k.rod(m.silk, [.058+.021*Math.cos(a),.034,.021*Math.sin(a)],
      [.058+.031*Math.cos(a+.17),.033,.031*Math.sin(a+.17)], .0015, .0015, false);
  }
}

export const towerRoomDetail: ShanghaiSite = {
  key: 'towerRoomDetail',
  ways: [],
  requires: [165792123],
  build(lots, material) {
    // Recompute the suite frame from its actual curtain-wall bays. The two
    // basins face the room at a quarter turn relative to the suite.
    const { floor, start, end } = jhotelSuiteWindow;
    const zone = zones.find(q => floor >= q.first && floor <= q.last)!;
    const angle = (start + end)*2*pi/zone.count - pi;
    const half = zone.radius*Math.sin((end - start)*2*pi/zone.count);
    const c = Math.cos(angle), s = Math.sin(angle);
    const site = block('J Hotel double vanity service', [
      towerCentre[0] + (8.19 - zone.radius)*c - (.696 - half)*s,
      towerCentre[1] + (8.19 - zone.radius)*s + (.696 - half)*c,
    ], lots, material);
    site.g.group.position.y += h[floor] + .092 + .825;
    const k = studio(site);
    k.m.aqua = regentFinish(site.finish('Blue fluted glass', 0x36849c, .22, .19, .39), 'solid');
    k.place(0, 0, 0, angle + pi/2, () => {
      k.place(0, 0, -.065, 0, () => dispenser(k));
      k.place(0, 0, .251, 0, () => toiletries(k));
    });
    const group = site.group();
    // Same bounced-light sample as the vanity in jhotelSuite.
    bakeInterior(group, [{ x: -.62*c - .054*s, y: 1.575, z: -.62*s + .054*c, power: .21 }]);
    return group;
  },
};
