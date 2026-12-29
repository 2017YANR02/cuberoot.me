import { Box3, CatmullRomCurve3, Vector3 } from 'three';
import { between, front, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { hall, park, salons, terminalKit, type Terminal } from './space-shanghai-bund-terminal-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Shanghai Port International Cruise Terminal, observation bubble.
// The construction account describes radial tubes, level hoops and large
// observation openings. Section depths and joint details are estimates.
// https://doc.xuehai.net/b490751858f2c545d3eadac51.html
// https://www.archdaily.com/217518/shanghai-terminal-frank-repas-architecture
// https://www.shhk.gov.cn/xwzx/002006/20070801/6a050911-1ae4-4f85-8ac8-3ffd81b3e77f.html

// Match the baked bundTerminal shell's 96 stations. Only resolve the four
// courses needed for the inserts, without building a second glass envelope.
function stations(outline: Plan) {
  const distance = ([x, z]: Point) => Math.hypot(x + 33, z - 11);
  const seam = outline.reduce((s, p, i) => distance(p) < distance(outline[s]) ? i : s, 0);
  const n = outline.length;
  const step = outline[(seam + 1) % n][0] > outline[seam][0] ? 1 : -1;
  const curve = new CatmullRomCurve3(outline.map((_, i) => {
    const [x, z] = outline[(seam + step * i + n) % n];
    return new Vector3(x, 0, z);
  }), true);
  curve.arcLengthDivisions = 960;
  const points = curve.getSpacedPoints(96).slice(0, -1);
  const { min, max } = new Box3().setFromPoints(points);
  return points.map(p => {
    const x = 82 * ((p.x - min.x) / (max.x - min.x) - .5);
    const z = 31 * ((p.z - min.z) / (max.z - min.z) - .5);
    const t = (x + 41) / 82;
    const course = (west: number, east: number, scale: number): Point => {
      const power = 1 + 2 * (1 - Math.max(west, east) / 54) ** 3;
      return [x + west * (1-t) ** power - east * t ** power, (z - (.096*x + 1.18) * (1-scale)) * scale];
    };
    return {
      waist: [x, z] as Point, sill: course(.85, 1.04, .976),
      knee: course(1.95, 3.6, .932), head: course(3.58, 7.84, .857),
    };
  });
}

// SIADR's ground-level photograph shows clipped, stepped planting below
// the V supports. Fit the two runs to the lawn between paths and skylights.
// https://www.siadr.com/projectdetails/5d9f37ffe4d1cc03033cfef3/
function plantedEdges(k: Terminal) {
  const beds = k.batch(k.m.hedge);
  beds.material.name = 'Water Drop stepped hedges';
  const sweep = (path: Plan) => {
    const sections = path.map(([x, z], i) => {
      const a = path[Math.max(0, i-1)], b = path[Math.min(path.length-1, i+1)];
      const f = localFace(x, z, Math.atan2(b[1]-a[1], b[0]-a[0]));
      const y = park + .037 * Math.sin(1.37*i);
      return [
        f(0, park-.11, .73), f(0, y+.223, .66), f(0, y+.31, .56), f(0, y+.31, .064),
        f(0, y+.55, -.038), f(0, y+.656, -.17), f(0, y+.656, -.63),
        f(0, y+.543, -.762), f(0, park-.11, -.81),
      ];
    });
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i-1], b = sections[i];
      for (let j = 1; j < a.length; j++) beds.quad(a[j-1], b[j-1], b[j], a[j]);
    }
    for (const end of [sections[0], sections.at(-1)!]) {
      const centre = end[3], first = end === sections[0];
      for (let j = 0; j < end.length; j++) {
        if (j === 2 || j === 3) continue;
        const a = end[j], b = end[(j+1) % end.length];
        beds.triangle(centre, first ? a : b, first ? b : a);
      }
    }
  };
  sweep([[-38.1, .48], [-38.2, 3.46], [-36.9, 5.92], [-34.43, 7.69], [-31.2, 9.1],
    [-28.9, 11.24], [-25.64, 12.78], [-21.85, 13.19], [-18.84, 12.85]]);
  sweep([[18.64, 6.07], [21.08, 6.75], [23.62, 6.61], [26.21, 5.72],
    [28.94, 3.98], [31.39, 1.81], [33.11, -.61], [34.41, -3.51]]);
}

export const cruise26: ShanghaiSite = {
  key: 'bundTerminalSteel26', ways: [], requires: [656626139],
  build(lots, material, font) {
    const k = terminalKit(lots, material, font);
    const ring = stations(k.outline);
    const steel = k.batch(k.m.steel), trim = k.batch(k.m.silver), band = k.batch(k.m.gasket);
    const cove = k.batch(material(0xe6f5fa, .08, .46, .78));
    steel.material.name = 'Water Drop observation hall tubular grid';
    trim.material.name = 'Water Drop folded aluminium edges';
    band.material.name = 'Water Drop enamel returns';
    cove.material.name = 'Water Drop recessed luminaires';

    // The hoop sits behind the glass. Standoffs span the space to the
    // existing pressure caps, with the meridians terminating in the decks.
    const middle = hall + 2.39;
    const frame = ring.map(({waist, sill}, i) => {
      const prev = ring[(i + ring.length - 1) % ring.length].waist;
      const next = ring[(i + 1) % ring.length];
      const span = length(prev, next.waist);
      const dx = (next.waist[1] - prev[1]) / span, dz = (prev[0] - next.waist[0]) / span;
      const seat = ([x, z]: Point, y: number, d: number): Vec3 => [x + dx*d, y, z + dz*d];
      const node = seat(waist, middle, .25);
      if (i % 4 === 0) {
        steel.strut(seat(waist, hall-.02, .25), node, .17, 6);
        steel.strut(node, seat(sill, salons-.18, .25), .17, 6);
        trim.strut(node, seat(waist, middle, .022), .139, 6);
      }
      // The folded sill panels fit between the two existing gaskets and
      // leave the full L1 channel and the individual D2 lenses uncovered.
      const f = front(next.waist, waist), half = length(next.waist, waist) / 2 - .063;
      const end = (u: number) => [
        f(u, hall-.567, -.009), f(u, hall-.493, .089),
        f(u, hall-.198, .089), f(u, hall-.106, -.009),
      ] as const;
      const a = end(-half), b = end(half);
      trim.quad(a[0], b[0], b[1], a[1]);
      band.quad(a[1], b[1], b[2], a[2]);
      trim.quad(a[2], b[2], b[3], a[3]);
      band.quad(...a);
      band.quad(b[3], b[2], b[1], b[0]);

      // NGPhoto's night view shows a cool interior behind the dark sill.
      // Aim the opal faces down from the canopy, inset behind two panes
      // per structural bay. The other two remain clear of the lamps.
      // https://www.gooood.cn/international-cruise-terminal.htm
      if (i % 4 === 1 || i % 4 === 2) {
        const ceiling = front(next.sill, sill);
        const width = length(next.sill, sill) / 2 - .158;
        const profile = (u: number) => [
          ceiling(u, salons-.32, -.744), ceiling(u, salons-.612, -.744),
          ceiling(u, salons-.469, -.463), ceiling(u, salons-.32, -.463),
        ] as const;
        const l = profile(-width), r = profile(width);
        steel.quad(l[0], r[0], r[1], l[1]);
        cove.quad(l[1], r[1], r[2], l[2]);
        trim.quad(l[2], r[2], r[3], l[3]);
        steel.quad(...l);
        steel.quad(r[3], r[2], r[1], r[0]);
      }
      return node;
    });
    steel.chain(frame, .215, 6, true);

    // The eight terraces taper to the east. Measure the brow setback
    // perpendicular to each head, then project it onto the splayed glass.
    for (let i = 0; i < 32; i += 4) {
      const sections = ring.slice(i, i+4).map(({head, knee, sill}, j, row) => {
        const door: Point = [sill[0], sill[1] - 3.32];
        const a = row[Math.max(0, j-1)].head, b = row[Math.min(3, j+1)].head;
        const depth = ((door[0]-head[0])*(b[1]-a[1]) - (door[1]-head[1])*(b[0]-a[0])) / length(a, b);
        const soffit = (inset: number, drop: number): Vec3 => {
          const [x, z] = between(head, door, Math.min(.53, inset / depth));
          return [x, 21.25-drop, z];
        };
        if (!j || j === 3) {
          const [x, z] = between(knee, door, .128);
          steel.chain([[sill[0], salons-.035, sill[1]-.275], [x, 19.64, z], soffit(.211, -.029)], .159, 6);
        }
        return [
          soffit(.085, -.012), soffit(.085, .158), soffit(.137, .202),
          soffit(.219, .202), soffit(.219, -.012),
        ];
      });
      for (let j = 1; j < sections.length; j++) {
        const a = sections[j-1], b = sections[j];
        band.quad(a[1], b[1], b[0], a[0]);
        trim.quad(a[2], b[2], b[1], a[1]);
        cove.quad(a[3], b[3], b[2], a[2]);
        steel.quad(a[4], b[4], b[3], a[3]);
      }
      for (const end of [sections[0].slice().reverse(), sections[3]]) {
        steel.triangle(end[0], end[1], end[2]);
        steel.quad(end[0], end[2], end[3], end[4]);
      }
    }
    plantedEdges(k);
    const group = k.group();
    group.name = 'North Bund Water Drop | hall grid and terrace reveals';
    return group;
  },
};
