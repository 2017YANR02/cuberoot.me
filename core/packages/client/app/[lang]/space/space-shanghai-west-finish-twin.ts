import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade } from './space-xuhui-elements';
import { tau } from './space-xuhui-kit';
import { plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';
import { stations, twins } from './space-xuhui-twins-layout';

// Ctrip, view past the gold lion towards the W tower entrance:
// https://dimg04.c-ctrip.com/images/1mc4912000gidmb2v9208.jpg
// The underside has a ring of narrow, dark radial dividers immediately
// outside the luminous diffuser. Estimate three per existing canopy facet.
const west = twins.find(t => t.key === 'westBundTwinWest')!;

export const westFinishTwin: ShanghaiSite = {
  key: 'westBundMgmCanopyFins', ways: [], requires: west.ways,
  build: plot('AI Tower W MGM canopy soffit', west.center, p => {
    const ring = stations(west);
    const face = facade(p, ...ring[16].base, heading(ring[18].base, ring[13].base));
    p.paint('patinated bronze', 0x54382b, .61, .28, .125);
    // Use the portico's actual 48 chords. The fins engage its underside
    // at 4.563 m and stop inside the projecting MGM plaque at v=14.9025.
    const rim = .897, tip = .892, inner = .819, center = 11.96;
    const count = 48;
    for (let i = 0; i < count; i++) {
      const a = tau * i / count, b = tau * (i + 1) / count;
      const ax = 6.774 * Math.sin(a), az = 3.23 * Math.cos(a);
      const bx = 6.774 * Math.sin(b), bz = 3.23 * Math.cos(b);
      const edge = (x: number, z: number, h: number, r: number) => face.at(x*r, h, center + z*r);
      // A turned bronze edge closes the tips, with a narrow brass return.
      const l = edge(ax, az, 4.448, rim), r = edge(bx, bz, 4.448, rim);
      const u = edge(ax, az, 4.448, rim-.009), v = edge(bx, bz, 4.448, rim-.009);
      p.quad('patinated bronze', l, r, edge(bx,bz,4.571,rim), edge(ax,az,4.571,rim));
      p.quad('patinated bronze', v, u, edge(ax,az,4.571,rim-.009), edge(bx,bz,4.571,rim-.009));
      p.quad('brass', l, u, v, r);
      for (let j = 0; j < 3; j++) {
        const t = (j + .5) / 3, x = ax + (bx-ax)*t, z = az + (bz-az)*t;
        const mid = (inner + tip) / 2;
        face.box('patinated bronze', x*mid, 4.512, center + z*mid,
          Math.hypot(x,z)*(tip-inner), .118, .032, Math.atan2(z,x));
      }
    }
  }),
};
