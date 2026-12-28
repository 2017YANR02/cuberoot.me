import { between, length } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sportsVenue, type Surface, type V } from './space-shanghai-oriental-sports-kit';

// Jiyang Yicun, Lane 95. The length of the north wall includes both wings.
// https://www.openstreetmap.org/way/862247299
// https://www.shanghai.gov.cn/pdxqywjy/20250513/4f1a0398a0504eb7a77656d3f5c62c1b.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214333/439057
// Esri World Imagery, 121.477086 E 31.167144 N: three pale openings on
// the south pitch and stepped roof ends. Exterior and stair-window photos:
// https://www.fang.com/xiaoqu/sh-1210764776/
// The 2.8 m pitch follows another six-storey walk-up in the same estate.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
const way = 862247299;
const floor = .35, pitch = 2.8, eave = floor + 6 * pitch, ridge = 19.4;
const signs = [-1, 1] as const;

export const bankAD06: ShanghaiSite = {
  key: 'bankAD06',
  ways: [way],
  build(lots, material, font) {
    const [, west, nw, ne, , , se, sw] = lots.get('way/' + way)!.points;
    const theta = -Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const k = sportsVenue('Jiyang Yicun west garden row', between(nw, ne, .5), theta, lots, material, font);
    const { box, surface, stick, tri, quad } = k;
    const cream = exteriorFinish(surface('Buff roughcast', 0xe7d6a8, .025, .86, .068), 'dash');
    const oxide = exteriorFinish(surface('Oxide lower walls', 0xae5749, .037, .82, .063), 'dash');
    const tile = exteriorFinish(surface('Red clay hips', 0x9e4638, .045, .78, .05), 'tile');
    const white = surface('Ivory sashes and eaves', 0xf0ebdd, .116, .62, .086);
    const metal = surface('Weathered steel and shade', 0x455059, .29, .48, .032);
    const glass = curtain(surface('Apartment windows', 0x576d7a, .28, .27, .013), 'apartment');
    const clear = architecturalGlass(surface('Enclosed balconies', 0xabc2ce, .23, .21, .008));
    const warm = surface('Warm lamps', 0xffcb8b, .045, .41, .812);
    const cool = surface('Kitchen light', 0xc5deed, .072, .49, .616);
    const half = length(nw, ne) / 2, inner = length(sw, se) / 2, wing = length(nw, west);
    const depth = length(between(sw, se, .5), between(nw, ne, .5));
    const facade = depth - .962, run = inner * 2 / 3;
    const toe = -1.121 - k.g.group.position.y;
    const base = .192;

    // Long faces have opposite winding. The occupied rooms sit behind
    // sliding aluminium frames, some with a second layer of balcony glass.
    function face(m: Surface, x: number, y: number, z: number, w: number, h: number, panes = 0, dir = Math.sign(z)) {
      const d = dir * w / 2, u = Math.floor(x * 5 + 160), v = Math.floor(y / pitch) + (z < 0 ? 24 : 0);
      quad(m, [x-d,y-h/2,z], [x+d,y-h/2,z], [x+d,y+h/2,z], [x-d,y+h/2,z],
        panes ? [[u,v], [u+panes,v], [u+panes,v+1], [u,v+1]] : undefined);
    }
    function ledge(m: Surface, x: number, y: number, z: number, w: number, h: number, d: number) {
      stick(m, [x-w/2,y,z], [x+w/2,y,z], d, h, false);
    }
    function sash(x: number, y: number, z: number, w: number, h: number, panes: number, seed: number) {
      const dir = z > 0 ? 1 : -1;
      face(metal, x, y, z + dir * .021, w + .191, h + .179);
      face(glass, x, y, z + dir * .046, w, h, panes);
      if (seed % 11 < 2) {
        const lamp = seed % 3 ? warm : cool;
        face(lamp, x + (seed % 2 ? .184 : -.184) * w, y + .073, z + dir * .058, w * .511, h - .264);
      } else if (seed % 5 === 3) {
        face(cream, x - .291*w, y, z + dir*.062, w*.346, h-.036);
      }
      for (let j = 0; j <= panes; j++) {
        face(white, x + (j / panes - .5) * w, y, z + dir * .092, .048, h + .064);
      }
      face(white, x, y + h * .274, z + dir * .094, w, .039);
      face(white, x, y + h / 2, z + dir * .093, w, .058);
      const low = y - h/2 - .018, outer = z+dir*.193, span = (w+.263)*dir/2;
      face(white, x, low-.055, outer, w+.263, .11);
      quad(white, [x-span,low,outer], [x+span,low,outer], [x+span,low,z], [x-span,low,z]);
    }

    // A single T-shaped walk-up. Both end returns are only five metres
    // deep and project past the southern, three-stair portion of the plan.
    box(metal, [0,(toe+base)/2,wing/2], 2*half + .932, base-toe, wing + 1.32);
    box(metal, [0,(toe+base+.013)/2,(wing+depth)/2], 2*inner + 1.21, base-toe+.013, depth-wing + 2.16);
    for (const [lo, hi, m] of [[base, floor+2*pitch, oxide], [floor+2*pitch, eave, cream]] as const) {
      box(m, [0,(lo+hi)/2,wing/2], 2*half, hi-lo, wing);
      box(m, [0,(lo+hi)/2,(wing+facade-.022)/2], 2*inner, hi-lo, facade-wing+.022);
    }
    for (const y of [floor, floor + pitch * 2, eave - .37]) {
      const m = y === floor ? metal : white;
      box(m, [0,y,-.036], 2 * half + .16, .149, .219);
      box(m, [0,y,facade + .032], 2 * inner + .172, .146, .207);
      for (const s of signs) {
        box(m, [s * half,y,wing/2], .159, .141, wing + .129);
        box(m, [s * (inner+half)/2,y,wing], half-inner+.119, .146, .166);
        box(m, [s * inner,y,(wing+facade)/2], .163, .145, facade-wing+.118);
      }
    }

    function door(c: number) {
      box(metal, [c,1.515,-.094], 2.454, 2.662, .221);
      face(clear, c, 1.46, -.24, 1.996, 2.257);
      face(white, c, 1.46, -.25, .073, 2.319);
      face(warm, c, 2.393, -.211, 1.86, .199);
      box(white, [c,2.853,-.632], 3.029, .185, 1.496);
      box(metal, [c,2.974,-.638], 3.106, .067, 1.545);
      box(warm, [c,2.732,-.726], .701, .067, .177);
      for (const s of signs) {
        box(cream, [c+s*1.251,1.499,-.278], .24, 2.618, .598);
        box(white, [c+s*.102,1.312,-.31], .033, .434, .112);
        stick(metal, [c+s*1.212,2.072,-.529], [c+s*1.212,2.757,-1.196], .071);
      }
      box(white, [c,.031,-.643], 2.803, .232, 1.541);
      box(metal, [c,.199,-.459], 2.482, .117, 1.011);
    }
    function balcony(x: number, y: number, i: number, seed: number) {
      const wall = i < 2 ? oxide : cream, outer = depth - .021;
      box(white, [x,y+.01,facade+.457], 3.436, .175, 1.151);
      box(wall, [x,y+.469,outer], 3.369, .774, .144);
      ledge(white, x, y+.904, outer+.028, 3.417, .118, .221);
      sash(x, y+1.49, facade, 2.862, 2.041, 3, seed);
      for (const side of signs) {
        const edge = x + side * 1.636;
        box(wall, [edge,y+1.42,facade+.446], .143, 2.657, 1.064);
      }
      if (seed % 7 !== 2 || i === 0) {
        face(clear, x, y+1.811, outer, 3.151, 1.683);
        for (let j = -1; j <= 1; j++) face(white, x+j*.777, y+1.807, outer+.041, .043, 1.728);
        face(white, x, y+2.29, outer+.039, 3.144, .052);
      } else {
        ledge(metal, x, y+1.18, outer, 3.154, .049, .055);
        for (let j = -6; j <= 6; j++) face(metal, x+j*.229, y+1.055, outer+.018, .024, .248);
      }
      if (seed % 3 === 0) {
        for (const s of signs) stick(metal, [x+s*1.184,y+1.382,outer], [x+s*1.184,y+1.219,outer+.699], .034);
        ledge(metal, x, y+1.229, outer+.68, 2.81, .033, .038);
      }
    }
    function condenser(x: number, y: number, z: number) {
      box(white, [x,y,z+.208], .844, .551, .392);
      face(metal, x-.074, y, z+.419, .55, .413);
      for (let n = 0; n < 5; n++) face(white, x-.074, y+(n-2)*.079, z+.426, .546, .032);
      ledge(metal, x, y-.311, z+.199, .903, .064, .452);
    }
    for (let unit = -1; unit <= 1; unit++) {
      const south = unit * run, north = unit * (2 * half / 3);
      door(north);
      for (const s of signs) {
        const drain = south + s * 3.389;
        box(white, [drain,eave/2,facade+.109], .087, eave, .111);
        box(white, [north+s*1.682,eave/2,-.181], .104, eave, .109);
      }
      for (let i = 0; i < 6; i++) {
        const y = floor + pitch * i;
        if (i) sash(north, y+.926, -.008, 2.712, .936, 4, 29 + i + 7*unit);
        for (const s of signs) {
          const seed = 67 + (unit+1)*31 + s*5 + i*(17 + unit*2 + s*3) + i*i;
          const x = south + s * 1.704;
          balcony(x, y, i, seed);
          sash(south + s*5.104, y+1.556, facade, 1.857, 1.417, 2, seed + 9);
          if (seed % 5 < 3) condenser(south + s*5.692, y+.514, facade);
          sash(north + s*2.694, y+1.643, -.008, .787, 1.307, 1, seed + 13);
          sash(north + s*5.854, y+1.521, -.008, 1.912, 1.475, 2, seed + 7);
          if (!i || (i === 1 && seed % 2 === 0)) {
            const c = north + s*5.854;
            for (let j = -4; j <= 4; j++) face(metal, c + j*.203, y+1.523, -.214, .026, 1.44);
            face(metal, c, y+1.418, -.228, 1.948, .044);
          }
        }
      }
    }
    // Each short, projecting wing has its own gable windows. The longer
    // west return is visible between this building and the viaduct.
    for (const s of signs) {
      const x = (inner + half) * s / 2;
      for (let i = 0; i < 6; i++) {
        const y = floor + pitch*i + 1.55;
        sash(x, y, wing, 1.594, 1.43, 2, 34 + i*5 + s);
        const a = s*(half+.026);
        quad(glass, [a,y-.75,2.38+s*.56], [a,y-.75,2.38-s*.56], [a,y+.75,2.38-s*.56], [a,y+.75,2.38+s*.56],
          [[0,i],[2,i],[2,i+1],[0,i+1]]);
        box(white, [a,y-.789,2.38], .224, .103, 1.307);
        box(white, [a,y,2.38], .076, 1.505, .063);
      }
      box(white, [s*(inner+.099),eave/2,wing+.153], .111, eave, .121);
      box(white, [s*(half+.072),eave/2,wing-.253], .096, eave, .11);
      for (let j = 0; j < 6; j++) {
        box(metal, [s*(half+.051),floor + j*pitch + .691,wing-.253], .173, .048, .157);
      }
    }

    // Hip roofs over the main row and two lower returns. The outer
    // gables terminate at the jogs in the survey, not the shorter facade.
    const a = inner + .249, b = depth + .315, mid = depth / 2;
    const left: V = [-a+3.522,ridge,mid], right: V = [a-3.522,ridge,mid];
    stick(tile, left, right, .239, .196);
    box(white, [0,eave-.038,mid], a*2, .181, b+.297);
    for (const s of signs) {
      const z = s < 0 ? -.315 : b;
      const p: V = [-a,eave,z], q: V = [a,eave,z];
      if (s < 0) quad(tile, q, p, left, right);
      tri(tile, [s*a,eave,z], [s*a,eave,depth-z], s < 0 ? left : right);
      stick(tile, p, left, .156, .151);
      stick(tile, q, right, .156, .151);
      box(white, [s*(half+inner)/2,eave-.016,wing/2], half-inner+.616, .168, wing+.532);
      box(metal, [0,eave+.047,z], 2*a, .083, .109);
      const r: V = [s*(half+.19), eave+1.093, wing/2];
      const t: V = [s*(inner-1.98), eave+1.093, wing/2];
      for (const dir of signs) {
        const zz = wing/2 + dir*(wing/2+.269);
        const u: V = [s*(half+.19),eave,zz], v: V = [s*(inner-1.98),eave,zz];
        if (dir*s > 0) quad(tile, v, u, r, t);
        else quad(tile, u, v, t, r);
      }
      tri(cream, [r[0],eave,wing/2+s*(wing/2+.269)], [r[0],eave,wing/2-s*(wing/2+.269)], r);
      stick(tile, r, t, .169, .167);
    }
    // Three flat terrace floors interrupt the south pitch. Split the tile
    // surface at their head, leaving triangular side walls in each cut.
    const cut = 3.23, fraction = cut/(b-mid), lip = b-cut, high = eave + (ridge-eave)*fraction;
    const corner = a - 3.522*fraction, terrace = 2.584;
    quad(tile, [-corner,high,lip], [corner,high,lip], right, left);
    let lowX = -a, highX = -corner;
    for (let unit = -1; unit <= 1; unit++) {
      const x = unit * run;
      const start = x-terrace, end = x+terrace;
      quad(tile, [lowX,eave,b], [start,eave,b], [start,high,lip], [highX,high,lip]);
      lowX = highX = end;
      box(white, [x,eave+.062,b-cut/2], terrace*2,.098,cut);
      box(cream, [x,(eave+high)/2,lip], terrace*2,high-eave,.126);
      box(white, [x,eave+.243,b-.094], terrace*2,.405,.162);
      box(white, [x,high+.057,lip], terrace*2+.096,.114,.194);
      for (const s of signs) {
        const side = x + s*terrace;
        const front: V = [side,eave,b], rear: V = [side,eave,lip], apex: V = [side,high,lip];
        if (s > 0) tri(white, rear, front, apex);
        else tri(white, front, rear, apex);
        stick(white, front, apex, .123, .132);
      }
      // Narrow ventilation dormers face the stair entries to the north.
      box(cream, [x,18.004,2.18], 2.152, 1.397, 2.818);
      tri(white, [x+1.18,18.64,.751], [x-1.18,18.64,.751], [x,19.418,.751]);
      face(metal, x, 18.175, .752, 1.148, .679, 0, -1);
      for (let j = 0; j < 4; j++) face(white, x, 17.918+j*.155, .743, 1.105, .05, 0, -1);
      for (const s of signs) {
        const p: V = [x+s*1.246,18.631,.592], q: V = [x,19.474,.592];
        const r: V = [x+s*1.246,18.631,4.931], t: V = [x,19.474,4.931];
        if (s > 0) quad(tile, p, q, t, r);
        else quad(tile, q, p, r, t);
        stick(white, p, q, .192, .146);
      }
    }
    quad(tile, [lowX,eave,b], [a,eave,b], [corner,high,lip], [highX,high,lip]);
    return k.complete();
  },
};
