import { BoxGeometry, CylinderGeometry, type Material } from 'three';
import { block, onFace, panel } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { face, sides } from './space-shanghai-pearl-museum-kit';

// Green tram in the early transport gallery. The photographs show metal
// grilles, a roped perimeter and visitor warnings. The scissor spacing,
// enamel colours and placement on the two public-facing gates are estimates.
// https://www.cissmun.org/shanghai-tours-1
// https://www.trip.com/guide/attraction/oriental-pearl-tower.html
// https://ak-d.tripcdn.com/images/350p180000013nknx7CD2_W_1440_810_Q80.webp

// Raised enamel strokes, read left to right from the visitor rope. The
// shared city sign font lacks 内, 触 and 摸. Use one lettering style for both.
const strokes = {
  勿: [[3,0,2,2,0,4],[2,2,9,2,8.6,8.7,8,10,6.4,9.7],[4.5,2,3.3,5.2,1,7.3],[7.1,2,6,5.8,4.8,8,2.8,10]],
  入: [[3.1,.3,4.6,1.6,5.7,4.5,7,7,9.5,9.7],[4.9,3.1,4,5.5,2.6,7.9,.3,9.8]],
  内: [[.8,10,.8,2.3,9,2.3,9,9.9,7.2,9.9],[5,0,4.8,4,4,6,2.2,7.9],[4.7,4.6,7.6,7.6]],
  触: [[1.7,0,.2,2.4],[1.4,.9,3.8,.9,2.7,2.9],[.9,3,4.5,3,4.5,10,3.3,10],
    [1,3,1,7,.3,10],[1,5.1,4.5,5.1],[1,7.2,4.5,7.2],[2.7,3,2.7,8.7],
    [5.9,2.5,9.4,2.5,9.4,5.9,5.9,5.9,5.9,2.5],[7.6,0,7.6,9],[5.4,9.7,9.5,8.8],[8.8,7.3,10,10]],
  摸: [[0,2.5,3.3,2.5],[1.9,0,1.9,9.8,.5,9.8],[0,6.5,3.4,5.2],[3.5,1.2,10,1.2],
    [5.2,0,5.2,2.3],[8.3,0,8.3,2.3],[4.4,3,9,3,9,5.9,4.4,5.9,4.4,3],[4.4,4.5,9,4.5],
    [3.4,7.4,10,7.4],[6.8,5.9,6.4,8,5.2,9.3,3.4,10],[7,7.5,8.3,9.1,10,10]],
};

export const pearlRoomDetail: ShanghaiSite = {
  key: 'pearlRoomDetail',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Pearl Museum tram gates', [-365,1280], lots, material);
    const frame = finish('Green steel', 0x224742, .36, .41, .26);
    const iron = finish('Polished scissor bars', 0x7e8883, .53, .34, .24);
    const brass = finish('Aged brass', 0xba9254, .54, .32, .31);
    const enamel = finish('Claret plates', 0x9c3026, .17, .39, .33);
    const ivory = finish('Ivory lettering', 0xffedc2, .08, .43, .56);
    // Same tangent as festivalTram. The left and right platforms are
    // bounded by a 2.0965 m saloon edge and a handrail at 2.945 m.
    const f = face(63.4, 22.287, true);
    const bar = (m: Material, x: number, y: number, u: number, v: number, d: number, w: number, depth: number) => {
      const part = new BoxGeometry(Math.hypot(u-x,v-y)+w*.39,w,depth);
      onFace(g, f, part.rotateZ(Math.atan2(v-y,u-x)).translate((x+u)/2,(y+v)/2,d), m);
    };
    const pin = (x: number, y: number, d: number, r: number) =>
      onFace(g, f, new CylinderGeometry(r,r,.014,8).rotateX(Math.PI/2).translate(x,y,d), brass);
    for (const s of sides) {
      const centre = 2.506*s;
      for (const x of [2.094,2.918]) panel(g,f,[.052,.772,.05],[s*x,1.543,.981],frame);
      for (const y of [1.181,1.895]) {
        panel(g,f,[.827,.052,.049],[centre,y,.977],frame);
        panel(g,f,[.816,.012,.015],[centre,y,1.005],brass);
      }
      for (const y of [1.254,1.82]) {
        g.add(new CylinderGeometry(.034,.034,.093,10), brass, f(s*2.945,y,.974));
        panel(g,f,[.125,.061,.036],[s*2.09,y,.998],brass);
        pin(s*2.09,y,1.018,.017);
      }
      // Clip the links to the four bays, with a separate plane for each
      // direction so the pivot heads sit on the outer crossing.
      const x = (i: number) => s*(2.11 + .198*i);
      const h = (t: number) => 1.193 + .684*t;
      for (let i=-1; i<4; i++) {
        const a=Math.max(0,i), b=Math.min(4,i+2);
        const p=(a-i)/2, q=(b-i)/2;
        bar(iron,x(a),h(p),x(b),h(q),.972,.024,.014);
        bar(iron,x(a),h(1-p),x(b),h(1-q),.985,.024,.014);
      }
      for (let i=0; i<4; i++) {
        for (const t of [.25,.75]) pin(x(i+.5),h(t),.996,.017);
      }
      panel(g,f,[.833,.044,.022],[centre,1.535,1],frame);
      panel(g,f,[.654,.27,.02],[centre,1.535,1.015],brass);
      panel(g,f,[.635,.253,.013],[centre,1.535,1.028],enamel);
      for (const end of sides) pin(centre+end*.296,1.535,1.036,.011);
      const label = s<0 ? ['勿','入','内'] as const : ['勿','触','摸'] as const;
      label.forEach((letter,j) => {
        const left=centre+(j-1)*.189-.078;
        let layer=0;
        for (const path of strokes[letter]) {
          for (let i=2; i<path.length; i+=2) {
            bar(ivory,left+.0156*path[i-2],1.622-.0174*path[i-1],
              left+.0156*path[i],1.622-.0174*path[i+1],1.0355+.000065*layer++,.013,.012);
          }
        }
      });
    }
    return group();
  },
};
