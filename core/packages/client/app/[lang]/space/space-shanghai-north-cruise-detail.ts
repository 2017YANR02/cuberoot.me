import { Box3, CatmullRomCurve3, Vector3 } from 'three';
import { front, length, localFace, type Face, type Plan } from './space-shanghai-block';
import { entryFlight, hall, pair, park, terminalKit } from './space-shanghai-bund-terminal-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 上海港国际客运中心「一滴水」。虹口区公布的外形为 82 × 31 × 28 m。
// https://www.shhk.gov.cn/xwzx/002006/20070801/6a050911-1ae4-4f85-8ac8-3ffd81b3e77f.html
// 上海院夜景及上海市公开清单第 139 页第 296、297 项，D2 白色点灯和 L1 蓝白线条灯。
// https://www.siadr.com/projectdetails/5d9f37ffe4d1cc03033cfef3/
// https://sh-gov-open-doc.oss-cn-shanghai.aliyuncs.com/1024FPA/319900/2100000000055140/202112/3717d315-b1cb-40db-967f-244ad6231096#page=139
// 只补腰线和玻璃扶梯两侧。灯位、灯壳截面和亮度按原有压条宽度及分格估算。

// The widest course of terminalShell is plumb. Follow its 96 chords from
// the southwest shoulder so the sockets land on the actual pressure caps.
function waist(outline: Plan): Plan {
  const distance = (i: number) => Math.hypot(outline[i][0] + 33, outline[i][1] - 11);
  const seam = outline.reduce((best, _, i) => distance(i) < distance(best) ? i : best, 0);
  const step = outline[(seam + 1) % outline.length][0] > outline[seam][0] ? 1 : -1;
  const curve = new CatmullRomCurve3(outline.map((_, i) => {
    const [x, z] = outline[(seam + step * i + outline.length) % outline.length];
    return new Vector3(x, 0, z);
  }), true);
  curve.arcLengthDivisions = 960;
  const nodes = curve.getSpacedPoints(96).slice(0, -1);
  const { min, max } = new Box3().setFromPoints(nodes);
  return nodes.map(p => [
    82 * ((p.x - min.x) / (max.x - min.x) - .5),
    31 * ((p.z - min.z) / (max.z - min.z) - .5),
  ]);
}

export const cruiseDetail: ShanghaiSite = {
  key: 'bundTerminalRimLights', ways: [], requires: [656626139],
  build(lots, material, font) {
    const k = terminalKit(lots, material, font);
    const housing = k.batch(k.m.silver);
    const line = k.batch(material(0x76bcfa, .1, .34, 1.84));
    const lens = k.batch(material(0xfff3df, .08, .27, 2.12));
    housing.material.name = 'Water Drop lighting channels and sockets';
    line.material.name = 'Water Drop L1 diffuser';
    lens.material.name = 'Water Drop D2 lens';

    // A canted lens faces both the promenade and the river. Its metal
    // cheeks sit inside the existing cap and stop short of each joint.
    function channel(f: Face, span: number) {
      const end = span / 2 - .085;
      const profile = (u: number) => [
        f(u, -.043, -.016), f(u, -.036, .027), f(u, .029, .052), f(u, .043, -.016),
      ] as const;
      const left = profile(-end), right = profile(end);
      housing.quad(left[0], right[0], right[1], left[1]);
      housing.quad(left[2], right[2], right[3], left[3]);
      housing.quad(...left);
      housing.quad(right[3], right[2], right[1], right[0]);
      line.quad(left[1], right[1], right[2], left[2]);
    }

    function socket(f: Face) {
      const centre = f(0, 0, .081);
      const rim = (i: number, r: number, d: number) =>
        f(r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3), d);
      for (let i = 0; i < 6; i++) {
        const a = rim(i, .043, .066), b = rim(i + 1, .043, .066);
        housing.quad(rim(i, .065, -.026), rim(i + 1, .065, -.026), b, a);
        lens.triangle(a, b, centre);
      }
    }

    const ring = waist(k.outline);
    ring.forEach(([x, z], i) => {
      const next = ring[(i + 1) % ring.length], prev = ring[(i + ring.length - 1) % ring.length];
      const chord = front(next, ring[i]);
      const joint = localFace(x, z, Math.atan2(next[1] - prev[1], next[0] - prev[0]));
      const mount = (face: Face): Face => (u, h, d = 0) => face(u, hall - .7 + h, .0725 + d);
      channel(mount(chord), length(ring[i], next));
      socket(mount(joint));
    });

    // Lower exterior rails of glassIncline. Tilt the fixture section with
    // the slope, leaving both handrails and the upper landing unobstructed.
    const slope = (hall - park) / entryFlight.run, scale = Math.hypot(1, slope);
    // Seat the end sockets entirely on the rail and clear the foyer jamb.
    const stations = Array.from({ length: 10 }, (_, i) =>
      .34 - 12.83 * i / 9 + (i === 0 ? -.13 : i === 9 ? .07 : 0));
    for (const side of pair) {
      const mount = (x: number): Face => {
        const y = park + (entryFlight.x - x) * slope - .48;
        return (u, h, d = 0) => [
          x + (side * u + slope * h) / scale, y + (h - slope * side * u) / scale,
          side * (2.261 + .091 + d),
        ];
      };
      for (const [i, x] of stations.entries()) {
        socket(mount(x));
        if (i) channel(mount((stations[i - 1] + x) / 2), (stations[i - 1] - x) * scale);
      }
    }
    const group = k.group();
    group.name = 'North Bund Water Drop | spandrel and escalator lights';
    return group;
  },
};
