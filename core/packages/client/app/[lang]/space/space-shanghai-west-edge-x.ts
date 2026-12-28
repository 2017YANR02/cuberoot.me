import { front, length, scaled, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exterior, solid } from './space-shanghai-west-campus-detail';

// Xuhui district's 2020 Art Tower photos, including the oblique close-up
// https://m.thepaper.cn/baijiahao_9917546 (97/961/17.jpg)
// https://www.westbund.com/cn/index/NEWS-CENTER/2023-0313.html
// The repeated dark fixings beneath the aluminium wings are visible. The
// gusset profile, fasteners and 220 mm bearing width are inferred, sized
// against alibabaXBlades' 32 mm support and 598 mm projection.
export const westEdgeX: ShanghaiSite = {
  key: 'westEdgeX', ways: [], requires: [863990764],
  build(lots, material) {
    const { finish, complete } = exterior('Art Tower X river fixings', [-3955,9730], 0, lots, material);
    const bearing = finish('cast aluminium', 0x9da6a9, .55, .34, .021);
    const washer = finish('graphite washers', 0x404951, .46, .54, .01);
    const head = finish('stainless heads', 0xd6d8d6, .68, .26, .029);
    // East face of the ten-storey wing only. The centre and lean are in
    // the authored parent frame. Follow the actual first-floor supports.
    const [a,b] = scaled([[50,-29],[48,-8]], .966, [40.25,-21.75]);
    const wall = front(a,b), span = length(a,b), panes = Math.round(span/1.5);
    const profile: Point[] = [[-.036,.408],[-.036,.549],[-.056,.549],[-.142,.479],[-.142,.408]];
    for (let j=0; j<7; j++) {
      const y = 5.5*(j+.35)/7;
      for (let i=1; i<panes; i+=2) {
        const offset = (.5-i/panes)*span;
        const at: Face = (u,h,d) => {
          const [x,,z] = wall(offset+u,0,d);
          const t = 1.9*(y+h)/(5.5+9*4.2);
          return [x+2*t,y+h,z-4*t];
        };
        // A shoe engages the return from below. The bevel stops short
        // of its front edge and wraps the end of the existing cleat.
        solid(bearing, at, [0,-.030,.478], [.22,.029,.166]);
        const left = profile.map(([h,d]) => at(-.025,h,d));
        const right = profile.map(([h,d]) => at(.025,h,d));
        for (let k=0; k<profile.length; k++) {
          const next = (k+1)%profile.length;
          bearing.quad(left[k],left[next],right[next],right[k]);
          if (k>0 && next) {
            bearing.triangle(left[0],left[next],left[k]);
            bearing.triangle(right[0],right[k],right[next]);
          }
        }
        for (const side of [-1,1]) {
          const boss = (m: typeof head, start: number, end: number, radius: number, n: number) => {
            const p = (k: number, u: number) => {
              const angle = side*k*2*Math.PI/n;
              return at(side*u, -.093+radius*Math.cos(angle), .463+radius*Math.sin(angle));
            };
            const centre = at(side*end,-.093,.463);
            for (let k=0; k<n; k++) {
              m.quad(p(k,start),p(k+1,start),p(k+1,end),p(k,end));
              m.triangle(centre,p(k,end),p(k+1,end));
            }
          };
          boss(washer,.024,.031,.024,10);
          boss(head,.030,.044,.017,6);
        }
      }
    }
    return complete();
  },
};
