import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';
import type { BureauKit } from './space-shanghai-banks31-laobaidu-bureau-kit';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const both = [-1, 1] as const, right = -Math.PI / 2;

type Bay = { u: number; v: number; w: number; d: number; h: number; face: number };
type Kit = Pick<BureauKit, 'ivory' | 'charcoal' | 'aluminium' | 'enamel' | 'site' | 'frame' | 'at' | 'box'>;
export function carRow(k: Kit, cars: Bay[]) {
  // The reused static car template measures X along the chassis.
  // Align the tyres with the apron at 16 mm above the site datum.
  const { ivory, charcoal, aluminium, enamel, frame, box } = k;
  const axis: Face = (u, y, v = 0) => frame(-v, y + .045, u);
  parkedCars({
    granite: aluminium, track: enamel,
    box(m, u, y, v, w, h, d, f = axis) { box(m, f, u, y - h / 2 - .029, v, w, h, d); },
  }, ivory, charcoal, cars.map(({ u, v, d, w, h, face }) => ({ x: v, z: -u, d, w, h, face })), axis);
  // Both dark inner volumes fit behind the detailed skin. At distance
  // the thin end faces disappear first. Up to five cars share one
  // material to keep both the waist and the cabin in the simplified scene.
  const core = new Members(k.site.g, k.site.finish('Parked car interiors', 0x303b46, .137, .53, .017));
  for (const { u, v, d, w, h, face } of cars) {
    function band(y: number, cut: number, rear: number, front: number) {
      const r = (w - cut) / 2, b = v - face * (d / 2 - rear), t = v + face * (d / 2 - front);
      return [frame(u - face * r, y, b), frame(u + face * r, y, b),
        frame(u + face * r, y, t), frame(u - face * r, y, t)];
    }
    function shell(a: ReturnType<typeof band>, b: ReturnType<typeof band>) {
      core.quad(a[0], a[1], a[2], a[3]);
      core.quad(b[3], b[2], b[1], b[0]);
      for (let i = 0; i < 4; i++) core.quad(a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]);
    }
    shell(band(.269, .413, .238, .226), band(.895, .276, .217, .298));
    shell(band(.88, .388, .537, 1.122), band(h - .093, .582, h > 1.6 ? .741 : 1.161, 1.871));
    for (const s of both) {
      const x = u + s * w / 2;
      box(charcoal, frame, x, .963, v + face * .676, .155, .061, .084);
      box(aluminium, frame, x + s * .083, .989, v + face * .671, .214, .102, .125);
      for (const j of both) {
        box(aluminium, frame, x - s * .016, .827, v + j * .677, .048, .048, .189);
        const wheel = k.at(u + s * .96, v + j * (d / 2 - .823), right * s);
        const rim = (i: number, r: number, out: number) => {
          const a = 2 * Math.PI * i / 7;
          return wheel(r * Math.cos(a), .345 + r * Math.sin(a), out);
        };
        for (let i = 0; i < 7; i++) {
          charcoal.triangle(wheel(0, .345, .005), rim(i, .149, .005), rim(i + 1, .149, .005));
          aluminium.quad(rim(i, .169, .012), rim(i + .193, .169, .012),
            rim(i + .356, .042, .015), rim(i, .042, .015));
        }
        sheet(aluminium, wheel, .308, .382, -.037, .037, .017);
      }
      const f = k.at(u, v + s * d / 2, s > 0 ? 0 : Math.PI);
      sheet(charcoal, f, .454, .612, -.189, .189, .061);
      for (const j of both)
        sheet(aluminium, f, .571, .588, j * .153 - .009, j * .153 + .009, .066);
      if (s === face) {
        sheet(charcoal, f, .596, .793, -.271, .271, .026);
        for (const y of [.647, .721]) sheet(aluminium, f, y, y + .019, -.261, .261, .032);
        for (const j of both) {
          const x = j * .556;
          sheet(charcoal, f, .598, .612, x - .224, x + .224, .027);
          sheet(aluminium, f, .722, .754, x - .181, x + .178, .028);
        }
      }
    }
    box(charcoal, frame, u, .364, v + face * (d / 2 - .019), w * .825, .063, .096);
  }
  core.flush();
}
