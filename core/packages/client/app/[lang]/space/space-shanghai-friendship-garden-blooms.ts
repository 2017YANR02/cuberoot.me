import type { Vec3 } from './space-state';
import { bedding } from './space-shanghai-garden';
import { leaf, type Plants } from './space-xuhui-botany';
import { tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { polar, polar3 } from './space-xuhui-survey';

// Spring flowering colours along the two sides of the shaded walk.
// https://m.thepaper.cn/newsDetail_forward_33025854
// https://www.chinadailyhk.com/hk/article/632586
const colours = [0x95abef, 0xb7a2df, 0xefadc6, 0xe7edda];

// A flower head has a shallow fluted cup and individual four-sepal
// florets. The cup connects the florets to the stem even when seen
// against the sky from the level of the path.
function head(p: Plot, centre: Vec3, r: number, hue: number, close: boolean) {
  const [x,y,z] = centre;
  const a = tau*p.random(), n = close ? 8 : 4;
  const crown: Vec3 = [x,y+(close ? .69 : .74)*r,z];
  const lower: Vec3 = [x,y-.48*r,z];
  const edge = (t: number) => polar3(x,z,r*(.9+.08*Math.cos(3*t)),t,y+.09*r*Math.cos(4*t));
  const k = (close ? 'sepal-' : 'cluster-')+hue;
  for (let i=0; i<n; i++) {
    const t = a+tau*i/n, u = t+tau/n;
    const b = edge(t), c = edge(u);
    if (!close) {
      // Fold each coarse lobe independently, with a scalloped edge.
      // A shared central apex alone makes the distant bloom read as a cone.
      const v = (t+u)/2;
      const lobe = polar3(x,z,1.063*r,v,y+r*(.147+.15*Math.cos(v*3)));
      const ridge = polar3(x,z,.69*r,v,y+r*(.62+.09*Math.sin(v*2)));
      p.quad(k,lower,c,lobe,b);
      p.quad(k,ridge,b,lobe,c);
      p.tri(k,c,crown,ridge);
      p.tri(k,ridge,crown,b);
      continue;
    }
    p.tri(k,c,b,lower);
    p.tri(k,b,c,crown);
    // Tip the outer whorl outwards. Inner flowers face upwards.
    const angle = t+Math.PI/n;
    const [sx,sz] = polar(0,0,1,angle);
    for (const outer of [true,false]) {
      if (!outer && i%2) continue;
      const radius = outer ? .82 : .38;
      const onCup = (i: number) => crown[i]+radius*((b[i]+c[i])*.5-crown[i]);
      const u = onCup(0), v = onCup(1), w = onCup(2);
      const tilt = outer ? .83 : .34, yaw = tau*p.random();
      const paint = p.random()<.24 ? 'sepal-'+((hue+1)%colours.length) : k;
      const tip = (t: number, s: number): Vec3 => {
        const along = Math.cos(t)*s, across = Math.sin(t)*s;
        const out = Math.cos(tilt)*along+.13*s*s;
        return [u+r*(sx*out+sz*across), v+r*(.41*s*s-Math.sin(tilt)*along), w+r*(sz*out-sx*across)];
      };
      for (let j=0; j<4; j++) {
        const q = yaw+j*Math.PI/2;
        p.quad(paint,[u,v,w],tip(q-.71,.303),tip(q,.446),tip(q+.71,.303));
      }
    }
  }
}

export function hydrangeas(p: Plot, plants: Plants) {
  colours.forEach((c,i) => {
    p.surface('sepal-'+i,'tepal',c,0,.84,.019,true);
    bedding(p.paint('cluster-'+i,c,0,.89,.047));
  });
  p.surface('hydrangea-leaf','foliar',0x589242,0,.91,.008,true);

  // Wide, opposed, folded leaves under the flower heads in the near
  // border. Farther down the promenade the shared botanical atlas carries
  // the understory, with small three-dimensional clusters above it.
  return (x: number, z: number, h: number, hue: number, close: boolean) => {
    const a = tau*p.random();
    plants.bush(x,0,z,h*.74,h*.88,false);
    const count = close ? 4 : 3;
    for (let j=0; j<count; j++) {
      const t = a+j*2.4, reach = j ? (.23+.23*p.random())*h : 0;
      const bud = polar3(x,z,reach,t,h*(j ? .68+.23*p.random() : 1.03));
      const r = (.128+.064*p.random())*h;
      p.beam('hydrangea-leaf',[x,-.018,z],bud,close ? .011 : .016,3);
      if (close) {
        for (const sign of [-1,1]) {
          const level = .61+.14*p.random();
          const [u,v,w] = polar3(x,z,reach*level,t,bud[1]*level);
          const angle = t+sign*1.17, spread = h*(.19+.09*p.random());
          const mid = polar3(u,w,spread*.56,angle,v+spread*.46);
          const end = polar3(u,w,spread,angle,v+spread*.19);
          for (const d of [-1,1]) {
            const side = polar3(u,w,spread*.59,angle+d*.52,v+spread*.25);
            p.quad('hydrangea-leaf',mid,[u,v,w],side,end);
          }
        }
      }
      head(p,bud,r,p.random()<.8 ? hue : (hue+1)%colours.length,close);
    }
    const [u,v] = polar(x,z,.53*h,a+.85);
    plants.tuft(leaf.blade,u,0,v,.44,h*.41,2);
  };
}
