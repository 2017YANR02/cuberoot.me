import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';

type Material = THREE.Material;

// Soft furnishings sit in the local X/Z floor, with seats facing +Z.
// Keep seams in geometry. The city export only carries UVs and material IDs.
export function furniture(k: Studio) {
  const { add, m, place, ball, box, rod, disc, ring, strip, turn, pane } = k;
  function cushion(mat: Material, x: number, y: number, z: number, w: number, h: number, d: number,
    tilt = 0, roll = 0, n = 16, welt?: Material) {
    const geo = new THREE.SphereGeometry(1, n, 10);
    const p = geo.getAttribute('position');
    function rounded(t: number) { return Math.abs(t) < 1e-6 ? 0 : Math.sign(t) * Math.pow(Math.abs(t), .43); }
    for (let i = 0; i < p.count; i++) {
      const u = rounded(p.getX(i)), v = rounded(p.getY(i)), a = rounded(p.getZ(i));
      const pleat = .066 * (Math.sin(13 * u + 7 * v) + .52 * Math.cos(16 * v - 8 * u));
      p.setXYZ(i, w * .5 * u * (.96 + .08 * v * v), h * .5 * (v * (.969 + .08 * u * u) - .025 * a),
        d * .5 * a * (1 + pleat * Math.pow(Math.max(Math.abs(u), Math.abs(v)), 3)));
    }
    geo.computeVertexNormals();
    if (welt) {
      const rim: Vec3[] = [];
      for (let i=0;i<28;++i) {
        const u=rounded(Math.cos(2*pi*i/28)),v=rounded(Math.sin(2*pi*i/28));
        const p=new THREE.Vector3(.5*w*u*(.96+.08*v*v),.5*h*v*(.969+.08*u*u),0);
        p.applyEuler(new THREE.Euler(tilt,0,roll,'ZYX'));
        rim.push([x+p.x,y+p.y,z+p.z]);
      }
      k.tube(welt,rim,.004,32,true);
    }
    add(mat, geo.rotateX(tilt).rotateZ(roll), x, y, z);
  }
  function spotlight(x: number, ceiling: number, z: number, scale = 1) {
    disc(m.smoke, x, ceiling - .006, z, .048 * scale, .012, .048 * scale, 1, 10);
    disc(m.wick, x, ceiling - .014, z, .021 * scale, .006, .021 * scale, 1, 8);
  }
  function lamp(x: number, y: number, z: number, style: 'dome' | 'night' | 'reed' = 'dome') {
    disc(m.bronze, x, y + .013, z, .112, .026);
    if (style === 'dome') {
      disc(m.shell, x, y + .194, z, .088, .35);
      disc(m.gold, x, y + .369, z, .092, .017);
      turn(m.glow, x, y, z, [[.27,.364],[.27,.397],[.253,.471],[.201,.531],[.14,.559],[.076,.573],[.008,.577]]);
      disc(m.wick, x, y + .37, z, .232, .009);
      disc(m.bronze, x, y + .576, z, .038, .018);
      return;
    }
    const h = style === 'night' ? .44 : .59;
    disc(m.shale, x, y + .097, z, .084, .155, .084, .88);
    disc(m.gold, x, y + .185, z, .091, .028);
    disc(m.glow, x, y + .2 + h / 2 - .09, z, .088, h - .18, .088, .86, 14);
    for (let i = 0; i < 12; ++i) {
      const a = i * pi / 6;
      const u = Math.cos(a), v = Math.sin(a);
      rod(m.grey, [x + .089 * u, y + .194, z + .089 * v], [x + .077 * u, y + h + .02, z + .077 * v], .003);
    }
    disc(m.gold, x, y + h + .023, z, .079, .01);
    disc(m.smoke, x, y + h + .041, z, .021, .026);
  }
  function books(x: number, y: number, z: number, n = 3) {
    for (let i = 0; i < n; ++i) {
      const mat = [m.wenge, m.ochre, m.silk, m.aqua][i % 4];
      place(x - .013 * i, y + .039 * i, z, .074 * Math.cos(i * 3), () => {
        box(m.linen, 0, .018, 0, .32, .033, .236);
        box(mat, -.16, .019, 0, .012, .038, .24);
        for (const a of [.003, .036]) box(mat, 0, a, 0, .33, .006, .24);
        box(m.gold, -.06, .04, .046, .113, .0015, .019);
      });
    }
  }
  function blooms(x: number, y: number, z: number, size = .14, count = 23) {
    const s = size;
    turn(m.piano, x, y, z, [[.4*s,0],[.56*s,.05*s],[.75*s,.72*s],[.51*s,1.02*s],[.43*s,1.04*s]]);
    ring(m.gold, x, y + 1.018 * s, z, s * .49, s * .026, s * .49, false, 16);
    ball(m.garnet,x,y+1.458*s,z,s*.954,s*.931,s*.949,16);
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963;
      const f = (i + .5) / count;
      const dy = 1 - 1.62 * f;
      const r = s * Math.sqrt(1 - dy * dy) * (1 + .024 * Math.sin(3*a) - .105 * dy);
      const bud = s * (1.92 + .267 * Math.sin(i * 44)) / Math.sqrt(count);
      const u = x + r * Math.cos(a), v = y + (1.48 + dy + .031*Math.cos(i*11)) * s, w = z + r * Math.sin(a);
      ball(i % 5 === 1 ? m.petal : m.garnet, u, v, w, bud, bud * .85, bud, 6);
      if (i % 4 === 0) ball(m.cabernet, u, v + bud * .7, w, bud * .66, bud * .47, bud * .61, 5);
    }
  }
  function bottle(x: number, y: number, z: number, size = .24, mat = m.tea, label = m.silk) {
    const rz = .146 * size;
    turn(mat, x, y, z, [[rz*.89,0],[rz,.022*size],[rz,.597*size],[rz*.92,.685*size],
      [rz*.46,.77*size],[rz*.39,.93*size],[rz*.48,.945*size]], 1, 12);
    disc(label, x, y + size * .33, z, rz * 1.02, size * .34, rz * 1.02, 1, 12);
    disc(m.gold, x, y + size * .388, z, rz * 1.026, size * .041, rz * 1.026, 1, 12);
    disc(m.silver, x, y + size * .969, z, rz * .49, size * .071, rz * .49, 1, 12);
  }
  function wineGlass(x: number, y: number, z: number, filled = false) {
    disc(m.silver, x, y + .003, z, .038, .006, .038, 1, 10);
    disc(m.silver, x, y + .053, z, .003, .102, .003, 1, 6);
    turn(m.glass, x, y, z, [[.004,.094],[.033,.1],[.049,.132],[.041,.199]], 1, 12);
    if (filled) disc(m.cabernet, x, y + .123, z, .031, .036, .031, 1.45, 12);
    ring(m.silver, x, y + .199, z, .041, .0012, .041, false, 12);
  }
  function teaCup(x: number, y: number, z: number) {
    disc(m.satin, x, y + .008, z, .065, .016, .065, 1.13, 14);
    disc(m.satin, x, y + .05, z, .027, .072, .027, 1.58, 14);
    disc(m.walnut, x, y + .086, z, .04, .002, .04, 1, 14);
    ring(m.satin, x + .043, y + .052, z, .019, .0045, .023, true, 10);
  }
  function fruit(x: number, y: number, z: number) {
    disc(m.satin, x, y + .027, z, .087, .054, .087, 1.45);
    ring(m.gold, x, y + .053, z, .124, .002);
    place(x,y+.054,z,0,() => {
      // Three citrus fruits and a pear, with the stems emerging from dimples.
      for (const s of both) {
        const u = .056*s;
        ball(m.ochre,u,.034,-.046,.04,.038,.04,10);
        ball(m.leaf,u,.071,-.046,.009,.003,.006,6);
      }
      ball(m.cabernet,-.05,.033,.044,.045,.04,.043,11);
      turn(m.olive,.046,0,.045,[[.006,.002],[.031,.005],[.041,.028],[.038,.052],
        [.021,.077],[.014,.098],[.004,.1]],1,12);
      rod(m.walnut,[.046,.09,.045],[.041,.11,.043],.004);
      turn(m.ochre,-.007,.058,-.015,[[.006,.002],[.033,.008],[.044,.039],[.042,.061],
        [.029,.076],[.013,.075],[.002,.066]],1,12);
      rod(m.walnut,[-.007,.123,-.015],[-.013,.15,-.012],.004);
      ball(m.leaf,-.026,.144,-.01,.021,.004,.009,7,.3,.38);
      for(let i=0;i<7;++i) {
        const a=i*2.4, r=.013*Math.sqrt(i);
        ball(m.cabernet,.007+r*Math.cos(a),.037+r*Math.sin(a),.095-.007*(i%3),.013,.015,.013,7);
      }
    });
  }
  function candles(x: number, y: number, z: number, h = .22) {
    disc(m.bronze, x, y + .018, z, .083, .036);
    disc(m.glow, x, y + .5 * h, z, .052, h - .036);
    ball(m.wick, x, y + h, z, .012, .034, .012, 7);
    turn(m.glass, x, y, z, [[.082,.029],[.082,h+.042]], 1, 12);
    ring(m.gold, x, y + h + .042, z, .082, .0022, .082, false, 12);
  }
  function pedestal(x: number, z: number, r: number, h: number, top = m.shell, base = m.wenge,
    depth = r) {
    const d = depth / r;
    turn(base, x, 0, z, [[r*.58,.003],[r*.58,.026],[r*.38,.051],[r*.19,.11],
      [r*.109,h*.35],[r*.109,h*.78],[r*.17,h*.89],[r*.4,h-.04]], d);
    disc(m.gold, x, h - .05, z, r * .43, .022, depth * .43);
    if (top === m.glass) {
      turn(m.glass, x, h, z, [[r,-.021],[r,-.003],[.001,0]], d, 32);
      ring(m.tea, x, h - .01, z, r, .009, depth);
    } else {
      disc(top, x, h - .022, z, r, .044, depth, 1, 36);
      disc(m.gold, x, h - .048, z, r * .97, .01, depth * .97, 1, 36);
    }
  }
  function drape(x: number, z: number, width: number, height: number, mat = m.silk, folds = 7) {
    const wave = (u: number, up: boolean): Vec3 => [
      x + width * (u - .5) * (up ? .91 : 1),
      up ? height : .027 + .013 * Math.sin(pi * 2 * u * folds),
      z + .062 * Math.cos(pi * 2 * u * folds) + .016 * Math.sin(6 * u - (up ? 0 : 1)),
    ];
    strip(mat, folds * 6, wave);
    strip(mat, folds * 6, (u, high) => wave(1 - u, high));
  }
  function shutter(x: number, z: number, width: number, height: number, mat = m.smoke) {
    box(m.ink, x, height / 2, z, width, height, .045);
    for (const side of both) box(mat, x + side * (width / 2 - .027), height / 2, z, .055, height, .082);
    for (let y = .14; y < height - .068; y += .064)
      box(mat, x, y, z, width - .08, .022, .078, 0, -.54);
  }
  function glazing(w: number, h: number, bays: number, trim = m.smoke, first = true) {
    pane(0, h * .5, 0, w, h - .04);
    for (let i = first ? 0 : 1; i <= bays; ++i) {
      const x = w * (i / bays - .5);
      box(trim, x, h * .5, 0, i && i < bays ? .031 : .058, h, .108);
      box(m.bronze, x + .011, h * .5, -.056, .008, h, .012);
    }
    for (const y of [.038, h - .038]) box(trim, 0, y, 0, w, .077, .125);
  }
  // The seat back wraps behind the cushion. Its end caps are padded and
  // deliberately lower than the crest. The bead follows that changing height.
  function armchair(x: number, z: number, yaw: number, fabric = m.boucle, size = 1, pillow?: Material) {
    place(x, 0, z, yaw, () => {
      const s = size;
      disc(m.wenge, 0, .061, 0, .339 * s, .088, .332 * s, 1, 14);
      disc(fabric, 0, .129, 0, .383 * s, .092, .359 * s, 1, 14);
      disc(m.gold, 0, .162, 0, .356 * s, .021, .345 * s, 1, 14);
      disc(fabric, 0, .252, 0, .405 * s, .164, .377 * s, 1, 16);
      box(fabric, 0, .362, .081 * s, .723 * s, .18, .649 * s, .09);
      const path = (u: number, r: number, y: number): Vec3 => {
        const a = 3.72 * (u - .5);
        return [s * r * Math.sin(a), y, -s * r * Math.cos(a)];
      };
      const edge = (u: number) => .635 + .165 * Math.sin(u * pi);
      strip(fabric, 16, (u, hi) => path(1 - u, hi ? .463 : .424, hi ? edge(u) : .168));
      strip(fabric, 16, (u, hi) => path(u, hi ? .336 : .302, hi ? edge(u) : .362));
      strip(fabric, 16, (u, outside) => path(u, outside ? .463 : .336, edge(u)));
      for (const i of [0, 1]) {
        const [u,,v] = path(i, .398, 0);
        disc(fabric, u, .43, v, .063 * s, .398, .069 * s, 1, 8);
      }
      if (pillow) cushion(pillow, 0, .619, -.16 * s, .5 * s, .43, .173, -.22, .1, 12);
    });
  }
  function diningChair(x: number, z: number, yaw: number, mat = m.aqua) {
    place(x, 0, z, yaw, () => {
      for (const s of both) {
        for (const a of both) rod(m.wenge, [.226*s,.005,.219*a], [.191*s,.44,.179*a], .034, .034, false);
        rod(m.gold, [.213*s,.421,-.204], [.216*s,.745,-.252], .023, .023, false);
      }
      box(m.wenge, 0, .389, 0, .46, .043, .44);
      box(mat, 0, .453, 0, .513, .117, .49, .047);
      box(mat, 0, .708, -.244, .513, .315, .11, .051, -.129);
    });
  }
  function sofa(x: number, z: number, yaw: number, width: number, fabric = m.boucle,
    pillows: Material[] = [m.ochre, m.grey, m.linen]) {
    place(x, 0, z, yaw, () => {
      box(m.wenge, 0, .073, 0, width - .28, .138, .742, .057);
      box(m.gold, 0, .14, 0, width - .18, .025, .78);
      box(fabric, 0, .219, 0, width - .018, .159, .88, .084);
      const count = width > 2.23 ? 3 : 2;
      const w = (width - .34) / count;
      for (let i = 0; i < count; ++i) {
        const u = (i + .5 - count / 2) * w;
        box(fabric, u, .341, .073, w - .006, .198, .774, .088);
        cushion(fabric, u, .613, -.252, w - .014, .47, .187, -.16);
      }
      box(fabric, 0, .544, -.371, width - .034, .609, .179, .093, -.083);
      for (const s of both) {
        box(fabric, (width / 2 - .094) * s, .39, .008, .192, .542, .867, .089);
      }
      pillows.forEach((mat, i) => {
        const s = i % 2 === 0 ? -1 : 1, inset = Math.floor(i / 2);
        cushion(mat, s * (width / 2 - .39 - .341 * inset), .646 - .028 * inset, -.052 + .057 * inset,
          .424, .433 - .054 * inset, .173, -.22, -.201 * s + inset * .239, 16, width < 1.9 ? m.linen : undefined);
      });
    });
  }
  return { cushion, spotlight, lamp, books, blooms, bottle, wineGlass, teaCup, fruit, candles,
    pedestal, drape, shutter, glazing, armchair, diningChair, sofa };
}
export type Furniture = ReturnType<typeof furniture>;
