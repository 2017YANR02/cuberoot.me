import { front, length, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { footing, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Street-facing side of the waterworks. Keep the old park polygons and
// every surveyed drive. Each of the four blocks follows its own footprint.
// https://imagepphcloud.thepaper.cn/pph/image/225/427/980.jpg
export const worksGarden: ShanghaiSite = {
  key: 'bansongWorksGarden',
  ways: [1287058599, 1287058600, 1287058601, 1287058620],
  build(lots, material, _font, roads, map) {
    const k = landscape('Nanshi Waterworks Courtyard', [-508.8, 5333.8],
      Math.atan2(5375.8 - 5333.8, -451.4 + 508.8), lots, material, roads);
    const { g, paint, box, lawn, paving, granite, steel, light, pad, fill, alley, strip, shrubs } = k;
    const wall = paint('Pale stone', 0xd9dbd6, .068, .694, .103, 'cladding');
    const glass = paint('Recessed glazing', 0x426170, .354, .194, .042, 'glass');
    const roof = paint('Satin aluminium', 0xb8c0c6, .316, .494, .079, 'aluminium');
    const dark = paint('Photovoltaic rows', 0x233341, .286, .254, .073);

    function entrance(f: Face, u: number, span: number) {
      box(dark, u, 1.835, .129, span + .319, 3.723, .296, f);
      const half = span * .5;
      for (const s of signs) {
        const x = u + s * half / 2;
        box(glass, x, 1.774, .343, half - .116, 3.497, .111, f);
        box(roof, u + .149*s, 1.264, .461, .069, .71, .127, f);
      }
      box(steel, u, 3.867, .822, span + 1.081, .193, 1.976, f);
      box(roof, u, 3.923, .932, span + 1.171, .227, 1.999, f);
      box(light, u, 3.729, 1.227, span * .686, .088, .127, f);
      k.foundation(granite, u, .101, .631, span + 1.067, 1.374, f);
      k.foundation(paving, u, .044, 1.554, span + 1.267, .496, f);
      for (const s of signs) {
        const x = u + (half + .323) * s;
        steel.strut(f(x, 4.922, .013), f(x, 4.008, 1.746), .054);
      }
    }

    // The long elevation has two thin stripes grouped at each storey.
    // White returns between the bays break the reflections into individual
    // window banks. Keep the small western wing at its own oblique angle.
    function facade(f: Face, w: number, h: number, floors: number, door: boolean, long: boolean) {
      const step = (h - .982) / floors;
      const bays = Math.max(2, Math.round((w - 2.192) / (long ? 6.776 : 5.894)));
      const pitch = (w - 1.655) / bays, width = pitch - (long ? .716 : .956);
      const panes = Math.max(2, Math.round(width / 1.467));
      box(granite, 0, .351, .077, w, 1.123, .164, f);
      box(wall, 0, h - .102, .146, w + .593, .476, .423, f);
      box(roof, 0, h + .191, .229, w + .927, .121, .619, f);
      const lobby = Math.floor((bays - 1) / 2);
      for (let r = 0; r < floors; r++) {
        const y = h - .622 - (r + .756) * step;
        for (let i = 0; i < bays; i++) {
          const u = pitch * (i + .5 - bays / 2);
          if (door && i === lobby && r === floors - 1) {
            entrance(f, u, Math.min(3.927, width * .875));
            continue;
          }
          const l = u - width/2, b = u + width/2;
          const t = y + step * (long ? .473 : .522);
          sheet(dark, f, y - .125, t + .151, l - .122, b + .122, .048);
          sheet(glass, f, y, t, l, b, .096, 0, 0, panes, 1);
          for (let j = 1; j < panes; j++) {
            const x = l + j * width / panes;
            sheet(roof, f, y, t, x - .051, x + .051, .139);
          }
          const a = long ? y + step * .273 : t - .465;
          sheet(long ? wall : roof, f, a - (long ? .119 : .047), a + .049, l, b, .163);
        }
        box(roof, 0, y - .128, .112, w - .552, .114, .294, f);
      }
      if (long) for (let i = 1; i < bays; i++) {
        if (i%2) continue;
        box(wall, (i - bays/2)*pitch, h/2, .202, .486, h - .227, .426, f);
      }
    }
    function block(id: number, h: number, floors: number, side: number, long = false) {
      const p = k.plan(id);
      if (p.length !== 4) throw new Error('Check Bansongyuan Road block ' + id);
      g.extrude({ points: p }, footing, h - footing, wall.material);
      sides(p, (a,b,i,w) => facade(front(a,b), w, h, floors, i === side, long && w > 40));
      const w = Math.min(length(p[0],p[1]), length(p[3],p[2]));
      const d = Math.min(length(p[0],p[3]), length(p[1],p[2]));
      const end = front(p[2],p[3]);
      const at: Face = (x,y,z = 0) => end(x,y,z - d/2);
      box(roof, 0, h + .046, 0, w - .537, .151, d - .538, at);
      return { w, d, h, at };
    }

    const short = block(1287058599, 11.776, 3, 1);
    const office = block(1287058600, 20.015, 5, 2);
    const hall = block(1287058601, 15.167, 4, 1, true);
    const tower = block(1287058620, 26.407, 7, 3);
    for (const { at, w, d, h } of [short, office, tower]) {
      box(wall, 0, h + 1.048, d * .271, w * .593, 1.973, 6.929, at);
      box(roof, 0, h + 2.137, d * .271, w * .633, .216, 7.224, at);
      for (const s of signs) {
        box(granite, w * .253*s, h + .538, -d * .282, w * .216, .876, 3.193, at);
        box(steel, w * .253*s, h + 1.009, -d * .282, w * .193, .107, 2.986, at);
      }
    }
    const { w, d, h, at } = hall;
    for (const s of signs) {
      const u = s * w * .243, depth = d - 2.716;
      box(dark, u, h + .223, 0, w * .438, .216, depth, at);
      for (let i = 1; i < 37; i++)
        box(steel, u, h + .348, depth * (i/37 - .5), w * .437, .047, .113, at);
      for (let i = -2; i < 3; i++)
        box(roof, u + i * w * .073, h + .372, 0, .052, .066, depth, at);
    }

    // Reuse parcel boundaries as a second, detailed grass surface. The
    // original OSM parks stay in the ground layer and their walks stay open.
    const yards = [1287058615, 1287058616, 1287058617, 1287058618, 1287058619];
    pad(granite, [[-106.414,-191.651], [-51.374,-200.058], [-5.338,-201.194],
      [-6.716,110.998], [-94.638,132.927], [-147.677,130.351], [-162.188,78.851],
      [-163.578,15.464], [-159.268,-21.947], [-144.419,-81.386]], -.082);
    for (const id of yards) {
      const poly = map?.find(p => p.kind === 'green' && p.id === 'way/' + id);
      if (!poly) continue;
      const pts = poly.points.map(k.project);
      if (length(pts[0], pts[pts.length - 1]) < .1) pts.pop();
      const mid = pts.reduce((c,p): Point => [c[0]+p[0]/pts.length, c[1]+p[1]/pts.length], [0,0] as Point);
      const edge = pts.map(([x,z]): Point => [x + (mid[0]-x)*.023, z + (mid[1]-z)*.023]);
      fill(lawn, edge, .026);
    }

    const centre: Point = [-38.612, -121.835];
    const radial = (a: number, r: number): Point =>
      [centre[0] + r*Math.cos(a), centre[1] + r*Math.sin(a)];
    const ring: Plan = Array.from({length: 49}, (_,i) => radial(i*Math.PI/24, 17.771));
    strip(paving, ring, 2.056, .061);
    strip(granite, ring, .162, .084, 1.038);
    strip(granite, ring, .162, .084, -1.038);
    for (let i = 0; i < 4; i++) {
      const a = i*Math.PI/2;
      strip(paving, [radial(a,18.638), radial(a,[29.681,41.5,34.117,59.223][i])], 2.022, .078);
      const th = a + Math.PI/4;
      shrubs(radial(th - .339, 13.429), radial(th + .339, 13.429), 2.268);
      k.lamp(radial(th, 19.827), 3.62);
    }
    k.tree(centre, 8.489);
    for (let i = 0; i < 12; i++)
      shrubs(radial(i*Math.PI/6, 3.992), radial((i+1)*Math.PI/6, 3.992), 1.478);
    for (const z of [-94.309, -155.709]) {
      alley([-73.283,z], [-43.084,z], 5, 6.471, 1.318);
      alley([-34.063,z], [-7.736,z], 4, 6.726, 1.512);
    }
    alley([-13.23,-179.295], [-12.519,-82.518], 13, 7.261, 1.953);
    alley([-69.411,-153.331], [-69.461,-86.426], 10, 7.373, 1.816);
    alley([-97.734,-183.492], [-10.14,-193.891], 12, 8.199, 1.685);
    alley([-152.214,-45.18], [-124.376,-128.975], 12, 8.218);
    alley([-153.614,-16.316], [-153.215,72.96], 14, 7.719, 1.639);

    strip(granite,[[-41.849,-62.421],[-41.932,43.782]], 1.693, .049);
    for (const z of [-45.415,-23.783,-1.406,21.588,44.19])
      strip(granite,[[-70.841,z],[-11.529,z]],.913,.056);
    for (const x of [-67.845,-14.287]) {
      alley([x,-63.016], [x,57.846], 17, 7.923, 2.398);
      shrubs([x,-60.991], [x,58.541], 1.656);
    }
    for (const x of [-23.164,-61.021])
      alley([x,70.364], [x,104.498], 5, 7.12, 2.616);
    strip(paving, [[-95.722,-15.024], [-96.223,74.132]], 2.993, .043);
    for (const z of [-8.51,30.823,66.019])
      strip(paving, [[-113.812,z], [-83.616,z]], 2.866, .06);
    for (const x of [-89.815, -103.189]) {
      alley([x,-3.251], [x,24.342], 4, 6.789);
      alley([x,33.006], [x,62.101], 4, 6.937);
    }
    fill(lawn, [[-115.96,88.49],[-109.32,88.81],[-109.59,99.73],[-116.48,99.38]], .026);
    k.tree([-113.21,93.72], 8.157);
    shrubs([-112.561,89.75],[-113.221,97.95],2.138);
    fill(lawn, [[-118.53,114.67],[-108.87,114.46],[-109.55,125.84],[-118.33,125.85]], .027);
    k.tree([-113.37,120.46], 7.672);
    shrubs([-112.73,116.82],[-113.28,124.51],2.129);
    for (const x of [-89.601,-102.683]) {
      k.lamp([x,26.831], 3.867);
      k.lamp([x,34.89], 3.867);
    }
    return k.build();
  },
};
