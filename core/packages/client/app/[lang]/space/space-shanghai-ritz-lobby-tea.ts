import * as THREE from 'three';
import { guestService } from './space-bund-regent-interiors-service';
import { both, pi, type Ritz } from './space-shanghai-ritz-lobby-kit';
import { seats } from './space-shanghai-ritz-lobby-seats';

// AURA's window table, striped china, white marble top and an arched
// three-tier stand. Each service is set on its actual table surface.
export function afternoonTea(k: Ritz) {
  const { m, add, box, place, disc, ring, rod, strip } = k;
  const f = seats(k);
  const edge = .014;
  box(m.river, 5.04, edge/2, 1.813, 4.687, edge, 2.95, .352);
  k.border(m.boucle, 5.04, .015, 1.813, 4.53, 2.781, .022, .003);
  // Woven herringbone, alternating at each pick rather than a decal.
  for (let j = 0; j < 19; j++) {
    const x = 2.856+j*.231;
    for (let i = 0; i < 13; i++) {
      const z = .592+i*.202;
      add(m.maple, new THREE.PlaneGeometry(.287, .026).rotateX(-pi/2)
        .rotateY(j%2 ? -.687 : .687), x+.097, .016, z);
    }
  }
  place(5.04, .017, 1.473, 0, () => {
    for (const side of both) f.highBack(1.057*side, .009, side*1.342);
    f.teaTable(0, 0, .734, .545, m.shell);
    place(0, .734, 0, 0, () => {
      for (const side of both) {
        place(.314*side, 0, .051, side*1.45, () => {
          disc(m.satin, 0, .009, 0, .13, .018, .13, 1, 20);
          disc(m.gold, 0, .019, 0, .135, .004, .135, 1, 20);
          disc(m.satin, 0, .022, 0, .13, .003, .13, 1, 20);
          k.slab(m.satin, [[-.089,.061],[.089,.061],[-.022,-.096]], .024, .012);
          k.slab(m.boucle, [[-.089,.06],[.049,.06],[.039,-.072]], .036, .006);
          box(m.gold, -.014, .044, .052, .117, .004, .006);
          for (const sign of both) {
            box(m.silver, sign*.158, .008, 0, .012, .009, .197);
            box(m.silver, sign*.158, .012, -.081, .024, .009, .063);
          }
          place(-.226*side, 0, .011, 0, () => {
            disc(m.satin, 0, .006, 0, .072, .012, .072, 1.08, 16);
            disc(m.gold, 0, .014, 0, .077, .004, .077, 1, 16);
            disc(m.satin, 0, .061, 0, .039, .09, .039, 1.27, 20);
            for (let i = 0; i < 10; i++) {
              strip(m.wenge, 2, (t, up) => {
                const a = (i+.446*t)*pi/5, r = up ? .0504 : .04;
                return [r*Math.sin(a), up ? .104 : .02, r*Math.cos(a)];
              });
            }
            disc(m.gold, 0, .107, 0, .051, .005, .051, 1, 20);
            disc(m.walnut, 0, .11, 0, .046, .002, .046, 1, 20);
            ring(m.satin, .058, .072, 0, .024, .005, .027, true, 10);
          });
        });
      }
      guestService(k.raw).teaPot(-.111, 0, .28, .12);
      disc(m.wenge, 0, .012, -.076, .159, .024, .159, 1, 18);
      for (const side of both) rod(m.gold, [side*.153,.02,-.076], [side*.153,.441,-.076], .009);
      add(m.gold, new THREE.TorusGeometry(.153,.0045,5,20,pi), 0,.441,-.076);
      for (let level = 0; level < 3; level++) {
        const y = .072+.162*level, radius = .152-.01*level;
        disc(m.gold, 0, y, -.076, radius, .009, radius, 1, 20);
        disc(m.satin, 0, y+.009, -.076, radius-.004, .012, radius-.004, 1, 20);
        for (let j = 0; j < 4; j++) place(0, y+.015, -.076, pi*(j*.5+.177*level), () => {
          const surface = [m.walnut,m.cabernet,m.boucle,m.wenge][(j+level)%4];
          if (level === 2) {
            k.ball(surface, 0, .01, .078, .035, .013, .035, 8);
            disc(m.satin, 0, .023, .078, .033, .01, .033, 1, 9);
            k.ball(surface, 0, .035, .078, .035, .013, .035, 8);
            return;
          }
          disc(surface, 0, .024, .078, .039, .048, .039, .894, 9);
          disc(m.satin, 0, .031, .078, .0398, .008, .0398, 1, 9);
          k.ball(j%2 ? m.petal : m.cabernet, 0, .056, .078, .014, .015, .014, 6);
        });
      }
    });
  });
  box(m.shale, 3.04, .435, 1.253, .402, .842, 1.014);
  box(m.piano, 3.04, .874, 1.253, .466, .039, 1.064);
  f.lilies(3.04,.894,.922,true);
}

export function champagne(k: Ritz, x: number, z: number, heading = 0, tall = false) {
  const { m, place, turn, disc } = k;
  const f = seats(k);
  place(x, 0, z, heading, () => {
    k.box(m.ochre, 0, .007, 0, 3.381, .014, 2.244, .43);
    k.border(m.bronze, 0, .014, 0, 3.214, 2.072, .018, .002);
    place(0, .014, 0, 0, () => {
      for (const side of both) {
        if (tall) f.highBack(.941*side, .019, side*1.454);
        else f.tub(.936*side, .002, side*1.32);
      }
      f.teaTable(0, 0, .654, .396, m.piano);
      for (const side of both) {
        const x = side*.178;
        disc(m.silver, x, .657, -.073, .038, .006, .038, 1, 10);
        disc(m.crystal, x, .713, -.073, .005, .11, .005, 1, 8);
        turn(m.crystal, x, .767, -.073,
          [[.005,0],[.032,.042],[.034,.096],[.029,.123],[.027,.123],[.029,.052]], 1, 10);
        disc(m.gold, x, .821, -.073, .025, .048, .025, 1.18, 10);
      }
      disc(m.gold, 0, .68, .085, .061, .052, .061, 1.12, 10);
      disc(m.glow, 0, .723, .085, .057, .046, .057, .9, 10);
    });
  });
}
