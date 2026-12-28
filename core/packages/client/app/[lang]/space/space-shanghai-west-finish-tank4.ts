import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { fourth } from './space-shanghai-west-tank-plan';
import type { Vec3 } from './space-state';
import { offset, tau } from './space-xuhui-kit';
import { plot } from './space-xuhui-plot';
import { deg, polar, tankWays } from './space-xuhui-survey';

// The tilted cylindrical fitting, dark shoe and fine upright on the meadow rim:
// https://www.metalocus.es/sites/default/files/metalocus_open-architecture_tank_shanghai_30.jpg
// Scale from the 1.32 m slot and the 28 m drum in design/space/references/alibaba-xuhui.md.
// The 0.41 m barrel, 1.08 m overall height, tilt and bearing relative to the
// upper slot are photo estimates. The function of the fitting is uncertain.
export const westFinishTank4: ShanghaiSite = {
  key: 'tankFourRimFitting',
  ways: [],
  requires: tankWays,
  build: plot('TANK 4 meadow rim fitting', [fourth.x, fourth.z], p => {
    const { x, z, r, eave } = fourth;
    const t = -52 * deg;
    const [cx, cz] = polar(x, z, r - .044, t);
    const at = (u:number, h:number, v:number): Vec3 => {
      const [a, b] = offset(cx, cz, -t, u, v);
      return [a, eave + h, b];
    };
    // Seat the shoe across the existing rolled edge, clear of the deck.
    p.box('graphite', ...at(-.054,.047,0), .55,.091,.256,-t);
    p.box('zinc', ...at(-.26,.132,0), .104,.098,.117,-t);
    p.box('zinc', ...at(-.26,.623,0), .023,.914,.023,-t);
    p.box('chalk', ...at(0,.176,0), .177,.189,.242,-t);

    // The two cheeks straddle the casing and carry the transverse pivot.
    const cheek = [[-.047,.246],[.074,.246],[-.015,.488],[-.039,.517],
      [-.087,.517],[-.114,.48],[-.114,.448]];
    p.beam('zinc', at(-.063,.469,-.14), at(-.063,.469,.14), .062,8);
    for (const side of [-1,1]) {
      const face = (v:number) => cheek.map(([u,h]) => at(u,h,v));
      const lo = face(side*.109-.011), hi = face(side*.109+.011);
      for (let i=0; i<lo.length; i++) {
        const j = (i+1)%lo.length;
        p.quad('chalk', lo[i], lo[j], hi[j], hi[i]);
        if (i>0 && j>0) {
          p.tri('chalk', lo[0], lo[j], lo[i]);
          p.tri('chalk', hi[0], hi[i], hi[j]);
        }
      }
      const edge = (a:number) => at(-.063+.031*Math.cos(a),.469+.031*Math.sin(a),side*.14);
      for (let i=0; i<8; i++) {
        p.tri('zinc', at(-.063,.469,side*.14), edge(i*tau/8), edge((i+side)*tau/8));
      }
    }

    // Turn the stepped casing and inset face around the same inclined axis.
    const c = Math.cos(26*deg), s = Math.sin(26*deg);
    const tube = (d:number, radius:number, angle:number) => {
      const h = radius * Math.cos(angle);
      return at(d*c-h*s, .5+d*s+h*c, radius*Math.sin(angle));
    };
    const profile = [[-.198,.064],[-.15,.094],[.134,.094],[.142,.103],
      [.212,.103],[.212,.082],[.184,.082]];
    for (let i=0; i<12; i++) {
      const a = i*tau/12, b = (i+1)*tau/12;
      p.tri('chalk', tube(-.198,0,0), tube(-.198,.064,b), tube(-.198,.064,a));
      for (let j=1; j<profile.length; j++) {
        const [u,h] = profile[j-1], [v,k] = profile[j];
        p.quad(j<4?'chalk':'zinc', tube(u,h,a), tube(u,h,b), tube(v,k,b), tube(v,k,a));
      }
      p.tri('graphite', tube(.184,0,0), tube(.184,.082,a), tube(.184,.082,b));
    }
  }),
};
