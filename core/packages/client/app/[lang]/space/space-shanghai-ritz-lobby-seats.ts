import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './space-state';
import { both, pi, type Ritz } from './space-shanghai-ritz-lobby-kit';

type M = THREE.Material;

export function seats(k: Ritz) {
  const { add, box, m, place, disc, strip, rod, turn } = k;
  function upholstered(mat: M, x: number, y: number, z: number,
    width: number, height: number, depth: number, tilt = 0) {
    const shape = new RoundedBoxGeometry(width, height, depth, 1, Math.min(.083, height*.43, depth*.43));
    add(mat, shape.rotateX(tilt), x, y, z);
  }

  // Bent Macassar outside and a padded inner shell meet along a rolled lip.
  // The back flares out above the arms, as in the AURA window booths.
  function tub(x: number, z: number, yaw: number, mat = m.boucle) {
    place(x, 0, z, yaw, () => {
      const shell = (t: number, top: boolean, outside: boolean, lip = 0): Vec3 => {
        const a = 3.84*(t-.5), s = Math.cos(a);
        const r = (outside ? .386 : .326) + (top ? .052 : 0);
        return [r*Math.sin(a), top ? .69+.265*s+lip : .175, -.018-r*s-(top ? .03 : 0)];
      };
      strip(m.wenge, 18, (t, h) => shell(1-t, h, true));
      strip(mat, 18, (t, h) => shell(t, h, false));
      strip(mat, 18, (t, outer) => shell(t, true, outer));
      strip(m.bronze, 18, (t, h) => {
        const [a, b, c] = shell(1-t, true, true, h ? -.003 : -.018);
        return [a*1.003, b, c*1.003];
      });
      for (const s of both) {
        strip(mat, 1, (t, h) => shell(s < 0 ? 0 : 1, h, s < 0 ? !t : !!t));
        for (const d of both) {
          rod(m.wenge, [s*.257,0,d*.241], [s*.222,.22,d*.188], .047, .047, false);
        }
      }
      disc(m.wenge, 0, .219, .024, .331, .134, .322, 1.04, 14);
      upholstered(mat, 0, .366, .063, .663, .174, .612, -.045);
      if (mat === m.boucle) upholstered(m.maple, .07, .595, -.209, .378, .308, .144, -.23);
    });
  }

  function highBack(x: number, z: number, yaw: number) {
    place(x, 0, z, yaw, () => {
      const back = (t: number, top: boolean, outer: boolean): Vec3 => {
        const u = 2*t-1;
        return [u*(top ? .356 : .296), top ? .96+.088*u*u : .344,
          (top ? -.394 : -.278) + .065*u*u - (outer ? .065 : 0)];
      };
      strip(m.aqua, 14, (t, up) => back(t, up, false));
      strip(m.walnut, 14, (t, up) => back(1-t, up, true));
      strip(m.walnut, 14, (t, outer) => back(t, true, outer));
      upholstered(m.aqua, 0, .4, .018, .662, .162, .634);
      for (const s of both) {
        const x = s*.313;
        strip(m.walnut, 1, (t, h) => back(s < 0 ? 0 : 1, h, s < 0 ? !t : !!t));
        for (const d of both) {
          const a: Vec3 = [s*.302, .038, d*.3], b: Vec3 = [x,.368,d*.246];
          rod(m.walnut, a, b, .04, .04, false);
          box(m.gold, a[0], .021, a[2], .043, .042, .043);
        }
        const joint: Vec3 = [x,.649,.269];
        rod(m.walnut, [x,.319,.247], joint, .042, .052, false);
        rod(m.walnut, joint, [s*.334,.701,-.296], .053, .042, false);
        rod(m.gold, [x,.632,.257], [s*.334,.686,-.296], .057, .013, false);
        rod(m.walnut, [s*.295,.316,-.264], [s*.356,1.048,-.361], .052, .053, false);
        rod(m.aqua, [x,.472,.246], [s*.325,.523,-.25], .04, .239, false);
      }
    });
  }

  function settee(x: number, z: number, yaw: number, w: number, mat = m.cabernet) {
    place(x, 0, z, yaw, () => {
      box(m.wenge, 0, .121, 0, w-.18, .242, .676);
      box(m.gold, 0, .202, 0, w-.117, .031, .72);
      upholstered(mat, 0, .313, 0, w-.079, .195, .8);
      for (const s of both) {
        upholstered(mat, s*(w-.398)*.253, .439, .073, (w-.398)*.492, .134, .641);
        upholstered(mat, s*(w-.158)*.252, .686, -.311, (w-.158)*.496, .629, .219, -.132);
        // Rolled arms have a narrow woven cuff and a recessed end button.
        const u = s*(w/2-.111);
        add(mat, new THREE.CylinderGeometry(.117, .122, .769, 14).rotateX(pi/2), u, .565, .025);
        add(m.gold, new THREE.CylinderGeometry(.12, .121, .029, 14).rotateX(pi/2), u, .565, .359);
        add(m.bronze, new THREE.CylinderGeometry(.027, .027, .012, 10).rotateX(pi/2), u, .565, .414);
        box(m.wenge, u, .365, .022, .175, .232, .712);
      }
    });
  }

  function teaTable(x: number, z: number, h: number, r: number, top: M) {
    place(x, 0, z, 0, () => {
      turn(m.wenge, 0, 0, 0, [[.267,0],[.274,.039],[.204,.067],[.123,.102],
        [.067,.18],[.062,h-.165],[.087,h-.124],[.18,h-.065]], 1, 14);
      disc(m.gold, 0, .084, 0, .173, .016, .173, .8, 14);
      disc(m.wenge, 0, h-.052, 0, r-.013, .05, r-.013, 1, 20);
      disc(m.gold, 0, h-.026, 0, r+.003, .015, r+.003, 1, 24);
      disc(top, 0, h-.01, 0, r, .02, r, 1, 24);
    });
  }

  function martini(x: number, z: number) {
    place(x, 0, z, 0, () => {
      disc(m.wenge, 0, .022, 0, .194, .044, .194, 1, 14);
      for (let i = 0; i < 3; i++) place(0, 0, 0, 2*pi*i/3, () => {
        const a: Vec3 = [0,.047,.108], b: Vec3 = [0,.501,.24];
        rod(m.wenge, a, b, .123, .042, false);
        rod(m.gold, [0,.05,.131], [0,.499,.263], .076, .009, false);
      });
      disc(m.piano, 0, .512, 0, .344, .046, .344, 1, 20);
      disc(m.bronze, 0, .537, 0, .14, .009, .14, 1, 12);
      k.ball(m.cabernet, 0, .601, 0, .082, .063, .082, 8);
    });
  }

  function lilies(x: number, y: number, z: number, white: boolean) {
    place(x, y, z, 0, () => {
      turn(white ? m.crystal : m.shell, 0, 0, 0,
        [[.068,0],[.077,.041],[.116,.229],[.095,.328],[.114,.414],[.099,.414]], 1, 14);
      disc(m.gold, 0, .366, 0, .105, .039, .105, 1, 14);
      for (let j = 0; j < 12; j++) place(0, 0, 0, 2.4*j, () => {
        const h = .268+.17*(.5+.5*Math.sin(j*1.602));
        const b = .105+.106*Math.cos(j*3.93);
        strip(m.leaf, 5, (t, plus) => [(plus ? 1 : -1)*(.003+.046*Math.sin(pi*t)),
          .39+h*t-.09*t*t, .04+.233*t*t]);
        rod(m.leaf, [0,.396,.019], [0,.47+h,b], .008, .008, false);
        if (white) {
          add(m.satin, new THREE.CylinderGeometry(.046, .012, .115, 7).rotateX(.57), 0, .475+h, b);
          k.ball(m.gold, 0, .532+h, b+.021, .007, .035, .007, 6);
        } else {
          k.ball(m.petal, 0, .486+h, b, .077, .055, .064, 7);
          k.ball(m.petal, -.052, .509+h, b+.039, .047, .04, .041, 6);
        }
      });
    });
  }
  return { tub, highBack, settee, teaTable, martini, lilies };
}
