import { between, block, front, length, localFace, panel, planPoint, wall, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The bottom right corner of the No. 35 survey shows six storeys at
// stair 58 opposite the running track. Four stairs share the long roof.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// https://m.fang.com/xiaoqu/strategy/sh/1210756796.html
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439057
const way = 862247347;
const first = .44, pitch = 2.8, eave = first + 6 * pitch, ridge = first + 19.47;

export const bankAF09: ShanghaiSite = {
  key: 'bankAF09', ways: [way],
  build(lots, material) {
    const { g, group, finish, outline } = block('Jiyang Third Village 55-58', [-2109, 9239], lots, material);
    g.group.position.y = -1;
    const [sw, nw, ne, se] = outline(way);
    const axis = localFace(...between(sw, ne, .5), Math.atan2(se[1] - sw[1], se[0] - sw[0]));
    const w = length(sw, se) - .42, d = length(sw, nw) - .34, unit = w / 4;
    const p = [
      planPoint(axis, -w / 2, d / 2 - 1.21), planPoint(axis, -w / 2, -d / 2 + .39),
      planPoint(axis, w / 2, -d / 2 + .39), planPoint(axis, w / 2, d / 2 - 1.21),
    ];
    const south = front(p[3], p[0]), north = front(p[1], p[2]);
    const buff = new Members(g, exteriorFinish(finish('Sunlit lime wash', 0xe4d1a9, .019, .83, .033), 'dash'));
    const grey = new Members(g, exteriorFinish(finish('Grey render', 0xb2b5ad, .018, .81, .027), 'dash'));
    const white = new Members(g, finish('Ivory eaves', 0xebe7d9, .081, .54, .052));
    const roof = new Members(g, exteriorFinish(finish('Clay roof', 0xac4e35, .035, .78, .014), 'tile'));
    const metal = new Members(g, finish('Aluminium frames', 0xb9c0bd, .51, .43, .038));
    const dark = new Members(g, finish('Window recesses', 0x393d3d, .16, .66, .012));
    const pane = new Members(g, curtain(finish('Casements', 0x445866, .29, .33, .007), 'apartment'));
    const lit = new Members(g, curtain(finish('Warm flats', 0xaf9071, .18, .35, .69), 'apartment'));
    const cool = new Members(g, finish('Landing lights', 0x96acb7, .21, .38, .46));

    // The front balconies take up the south strip of the footprint. Leave
    // the stair projections and north entry hoods facing the school.
    wall(g, p, -.04, first + pitch, grey.material);
    g.extrude({ points: p }, first + pitch, eave - first - pitch, buff.material);
    panel(g, axis, [w + .18, .13, d - 1.43], [0, first + pitch, -.41], white.material);
    panel(g, axis, [w + .45, .225, d + .41], [0, eave - .1, 0], white.material);
    const xEnd = w / 2 + .25, run = d / 2 + .25;
    const left = axis(-xEnd, ridge), right = axis(xEnd, ridge);
    roof.quad(axis(-xEnd, eave, run), axis(xEnd, eave, run), right, left);
    roof.quad(axis(xEnd, eave, -run), axis(-xEnd, eave, -run), left, right);
    roof.strut(left, right, .205, 6);

    function strip(m: Members, f: Face, x: number, y: number, width: number, h: number, out: number) {
      const a = x - width / 2, b = x + width / 2;
      m.quad(f(b, y, out), f(b, y + h, out), f(a, y + h, out), f(a, y, out));
    }

    // Split a sash into panes and keep its light stable through day/night
    // changes. Sills and side returns project past the actual pane.
    function sash(f: Face, x: number, y: number, width: number, h: number, out: number,
      count: number, room: number, floor: number) {
      const a = x - width / 2, b = x + width / 2, top = y + h;
      const value = (Math.imul(room ^ Math.imul(floor + 1, 0x27d4eb2d), 0x9e3779b1) >>> 10) % 100;
      const m = value < 18 ? lit : value < 26 ? cool : pane;
      const back = out + .042, edge = out + .143;
      m.quad(f(b, y, back), f(b, top, back), f(a, top, back), f(a, y, back),
        room * 5 + count, floor, room * 5, floor + 1);
      dark.quad(f(a, y, back), f(a, top, back), f(a - .058, top + .06, edge), f(a - .058, y, edge));
      dark.quad(f(b + .058, y, edge), f(b + .058, top + .06, edge), f(b, top, back), f(b, y, back));
      dark.quad(f(b, top, back), f(b + .058, top + .06, edge), f(a - .058, top + .06, edge), f(a, top, back));
      white.quad(f(a - .1, y, edge + .11), f(b + .1, y, edge + .11), f(b + .1, y, out), f(a - .1, y, out));
      strip(white, f, x, y - .088, width + .2, .088, edge + .11);
      strip(metal, f, x, top - .34, width, .064, back + .058);
      for (let k = 1; k < count; k++) strip(metal, f, a + k * width / count, y, .054, h, back + .046);
    }

    function compressor(f: Face, x: number, y: number, out: number) {
      panel(g, f, [.79, .48, .386], [x, y + .24, out + .182], grey.material);
      strip(dark, f, x - .072, y + .063, .516, .356, out + .388);
      strip(metal, f, x - .072, y + .212, .534, .047, out + .405);
    }

    function entry(x: number, i: number) {
      panel(g, north, [2.74, eave + .04, .43], [x, (eave - .04) / 2, .19], grey.material);
      for (let j = 0; j < 3; j++) {
        const height = first + .04 - j * .145;
        panel(g, north, [2.65, height, .47], [x, height / 2 - .04, .625 + j * .47], grey.material);
      }
      panel(g, north, [2.26, 2.25, .16], [x, first + 1.125, .43], dark.material);
      strip(cool, north, x, first + .12, 1.81, 1.87, .55);
      strip(dark, north, x, first, .095, 2.17, .578);
      panel(g, north, [3.14, .165, 1.73], [x, first + 2.35, 1.21], white.material);
      panel(g, north, [1.25, .083, .34], [x, first + 2.23, 1.66], lit.material);
      for (let l = 1; l < 6; l++) {
        sash(north, x, first + l * pitch + .14, 1.28, 1.73, .405, 2, 55 + i, l);
      }
      // Four small stacks sit low on the north slope, clear of the ridge.
      panel(g, axis, [.84, 1.51, .69], [-x, eave + 1.17, -run + 1.78], buff.material);
      const stackFace = -d / 2 + .39 - (-run + 1.78 - .345);
      strip(dark, north, x, eave + 1.41, .53, .3, stackFace + .009);
      panel(g, axis, [1.06, .13, .86], [-x, eave + 1.96, -run + 1.78], white.material);
    }

    // The end wall faces the river. Its single vertical row of narrow
    // windows is set towards the stair side of the building.
    for (const side of [-1, 1]) {
      const end: Face = (s, y, out = 0) => axis(side * (w / 2 + out), y, -side * s);
      const a = end(-run, eave, .16), b = end(run, eave, .16), cap = end(0, ridge, .16);
      buff.triangle(a, b, cap);
      white.chain([a, cap, b], .155, 4, false, .18);
      for (let j = 0; j < 6; j++) {
        const y = first + j * pitch;
        const center = side * 2.88;
        sash(end, center, y + .8, 1.19, 1.61, 0, 2, 112 + side, j);
        if (j < 3) {
          for (let k = -3; k <= 3; k++) strip(metal, end, center + k * .166, y + .8, .037, 1.56, .179);
          panel(g, end, [1.44, .06, .43], [center, y + 2.486, .205], dark.material);
        }
        if ((j + side) % 3) compressor(end, side * 2.79, y + .135, .01);
        if (j > 0) strip(grey, end, side * .41, y, d - 1.62, .043, .016);
      }
      for (const z of [-d / 2 + 1, d / 2 - 1.69]) {
        white.strut(end(-side * z, .06, .088), end(-side * z, eave - .1, .088), .123, 6);
      }
    }

    for (let i = 0; i < 4; i++) {
      const x = unit * (i - 1.5);
      entry(-x, i);
      panel(g, south, [.48, eave + .04, .63], [x, (eave - .04) / 2, .288], buff.material);
      for (const side of [-1, 1]) {
        const home = 2 * i + Number(side > 0), bay = x + side * 5.34, bedroom = x + side * 1.93;
        const span = unit / 4 - .13;
        // Balcony fronts sit ahead of the narrow bedroom windows. Some
        // residents have kept the rail and installed the sash inside.
        for (const sign of [-1, 1]) {
          panel(g, south, [.158, eave + .04, 1.218], [bay + sign * span / 2, (eave - .04) / 2, .589], buff.material);
        }
        panel(g, south, [span, .36, 1.19], [bay, .14, .58], grey.material);
        const pipe = -bay - side * 1.369;
        white.chain([north(pipe, .07, .25), north(pipe, .47, .092), north(pipe, eave - .16, .092)], .092, 6);
        for (let j = 0; j < 6; j++) {
          const y = first + j * pitch;
          const open = (home * 3 + j * 7 + 1) % 13 < 2;
          const skin = j ? buff : grey;
          const frontDepth = open ? .165 : 1.22;
          const capDepth = open ? .255 : 1.32;
          panel(g, south, [span + .04, .93, frontDepth], [bay, y + .323, 1.206 - frontDepth / 2], skin.material);
          panel(g, south, [span + .22, .13, capDepth], [bay, y + .781, 1.305 - capDepth / 2], white.material);
          if (open) {
            panel(g, south, [span, .167, 1.15], [bay, y - .071, .55], grey.material);
            sash(south, bay, y + .19, span - .2, 2.19, 0, 4, 160 + home, j);
            strip(dark, south, bay, y + 1.04, span, .068, 1.219);
            for (let k = -4; k <= 4; k++) strip(metal, south, bay + k * .355, y + .83, .042, .235, 1.205);
          } else {
            sash(south, bay, y + .855, span - .17, 1.678, 1.04, 4, 160 + home, j);
          }
          panel(g, south, [span, .22, 1.18], [bay, y + 2.57, .58], skin.material);
          sash(south, bedroom, y + .768, 2.48, 1.59, 0, 3, 172 + home, j);
          sash(north, -bay, y + .823, 1.91, 1.52, 0, 3, 188 + home, j);
          sash(north, -x - side * 2.989, y + 1.01, 1.557, 1.33, 0, 2, 201 + home, j);
          if ((home + 2 * j) % 4 !== 1) compressor(south, bedroom - side * .614, y + .133, .014);
          if ((home * 2 + j) % 3 === 0) compressor(north, -bay + side * 1.535, y + .243, 0);
          if (j < 2) {
            for (let k = -2; k <= 2; k++) {
              strip(metal, north, -bay + k * .32, y + .83, .038, 1.5, .16);
            }
          }
          if ((home + j * 7) % 5 === 0) {
            const h = y + 2.52;
            metal.quad(south(bay - 1.61, h - .09, 1.73), south(bay + 1.61, h - .09, 1.73),
              south(bay + 1.61, h, 1.08), south(bay - 1.61, h, 1.08));
            strip(dark, south, bay, h - .15, 3.22, .06, 1.73);
          }
          if (j && (home * 5 + j) % 3 === 1) {
            const h = y + 2.24;
            for (const s of [-1, 1]) {
              const u = bay + s * 1.19;
              metal.strut(south(u, h, 1.095), south(u, h + .045, 2.04), .041);
            }
            metal.strut(south(bay - 1.32, h + .045, 2.04), south(bay + 1.32, h + .045, 2.04), .039);
          }
        }
      }
    }
    for (const m of [buff, grey, white, roof, metal, dark, pane, lit, cool]) m.flush();
    return group();
  },
};
