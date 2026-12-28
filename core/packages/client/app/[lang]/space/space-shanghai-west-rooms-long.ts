import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { museumKit, roof, type Finish, type Museum } from './space-shanghai-long-museum-kit';
import type { Vec3 } from './space-state';

// The two rows of short, round-ended service slots above the main stair,
// separate from the long lighting tracks. See Hufton + Crow, view 024:
// https://www.huftonandcrow.com/images/uploads/AD_Long_Museum_West_Bund_Hufton%2BCrow_024.jpg
// and the stair in https://www.gooood.cn/long-museum-west-bund-deshaus.htm
// Four pairs, 0.48 x 0.16 m, estimated from the 720 mm spine and the
// vault span. Only the visible fittings are modelled. Their function and
// the concealed installations cannot be established from the photographs.
function stairSlot(k: Museum, u: number, side: number, paired: boolean) {
  const { m } = k;
  // Use the actual sixth-to-seventh chord in museumVaults, not the smooth
  // ellipse. Both ends of the bezel must bed into the same concrete face.
  const a = 6 * Math.PI / 24, b = 7 * Math.PI / 24;
  const rise = 2.78, reach = 4.76;
  const dy = rise * (Math.sin(b) - Math.sin(a));
  const dv = reach * (Math.cos(a) - Math.cos(b));
  const span = Math.hypot(dy, dv);
  const y = roof - .65 - rise * (1 - Math.sin(a)) + dy / 2;
  const v = 8.3 + side * (.36 + reach * (1 - Math.cos(a)) + dv / 2);
  const point = (x: number, along: number, depth: number): Vec3 =>
    [u + side*x, y + (along*dy - depth*dv)/span, v + side*(along*dv + depth*dy)/span];

  // Shallow raised return and dark inset face suggest the shadow of the
  // opening without cutting or replacing the original concrete triangles.
  const rim = (r: number, depth: number) => {
    const vertices: Vec3[] = [];
    for (const end of [1, -1]) for (let i=0; i<=7; i++) {
      const t = i*Math.PI/7;
      vertices.push(point(end*r*Math.cos(t), end*(.16+r*Math.sin(t)), depth));
    }
    return vertices;
  };
  const back = rim(.08, -.006), edge = rim(.08, .009);
  const lip = rim(.071, .015), inset = rim(.061, .004);
  for (let i=0; i<back.length; i++) {
    const j = (i+1)%back.length;
    m.dark.triangle(point(0,0,-.006), back[j], back[i]);
    m.ash.quad(back[i], back[j], edge[j], edge[i]);
    m.ash.quad(edge[i], edge[j], lip[j], lip[i]);
    m.dark.quad(lip[i], lip[j], inset[j], inset[i]);
    m.black.triangle(point(0,0,.004), inset[i], inset[j]);
  }

  // White downturned tip at the low end. The first bay also shows a
  // wider circular cap near the opposite end of the slot.
  const head = (station: number, profile: [number, number, Finish][]) => {
    const [x,h,z] = point(0,station,.004);
    const section = (i: number, j: number): Vec3 => {
      const [d,r] = profile[i], t = j*Math.PI/5;
      return [x + r*Math.cos(t), h-d, z + r*Math.sin(t)];
    };
    const last = profile.length - 1;
    for (let j=0; j<10; j++) {
      m.zinc.triangle([x,h-profile[0][0],z],section(0,j+1),section(0,j));
      for (let i=1; i<=last; i++) {
        profile[i][2].quad(section(i-1,j),section(i-1,j+1),section(i,j+1),section(i,j));
      }
      m.white.triangle([x,h-profile[last][0],z],section(last,j),section(last,j+1));
    }
  };
  head(-.144, [[-.021,.022,m.zinc],[.047,.022,m.zinc],[.052,.036,m.white],
    [.086,.036,m.white],[.094,.029,m.white],[.097,.018,m.zinc],[.104,.016,m.white]]);
  if (paired) head(.148, [[-.033,.049,m.zinc],[.036,.049,m.white],[.042,.055,m.white],
    [.054,.053,m.white],[.059,.041,m.zinc],[.066,.038,m.white],[.077,.022,m.white]]);
}

export const westRoomsLong: ShanghaiSite = {
  key: 'longMuseumStairSlots', ways: [], requires: ['relation/9653742'],
  build(lots, material, font) {
    const k = museumKit(lots, material, font);
    for (let i=0; i<4; i++) for (const side of [-1,1]) {
      stairSlot(k, 32.48 + (i+.5)*6.09, side, i===0);
    }
    const group = k.group();
    group.name = 'Long Museum West Bund | Stair vault service fittings';
    return group;
  },
};
