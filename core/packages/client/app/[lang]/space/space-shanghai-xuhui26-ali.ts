import { front, length, offsetPoint, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { artWings } from './space-shanghai-west-campus';
import { exterior, fold } from './space-shanghai-west-campus-detail';

// The west bank's seven Art Tower wings are not numbered in the survey.
// The north elevation uses the detailed section without assigning a unit.
// Photographs: https://m.thepaper.cn/baijiahao_9917546
// Perforated aerofoils: https://www.westbund.com/cn/index/NEWS-CENTER/2023-0313.html
// The courtyard photograph 202303141732381106 shows two solid courses
// over short clerestory lights. Their section is estimated around the
// existing 430 mm blades and alibabaXBlades' 598 mm lips, in metres.
const underside: Point[] = [
  [-.025,.097],[-.063,.131],[-.083,.329],[-.066,.417],[-.017,.506],
];
const upper: Point[] = [[.024,.112],[.054,.146],[.061,.355],[.021,.493]];
const bearing: Point[] = [[-.021,.137],[-.12,.297],[-.026,.425]];
// Two distinct pressings straddle the first blade above each slab.
// On the near left wall of 202303141732381106 each bright strip fills
// roughly 14 of 24 pixels between adjacent blades. Keep the shadow gap.
const skirt: Point[] = [
  [-.054,.042],[-.26,.332],[-.221,.446],[.072,.446],[.108,.394],[.064,.042],
];
const head: Point[] = [
  [.222,.47],[.282,.492],[.328,.455],[.578,.455],[.607,.399],[.595,.136],
];

const level = (k: number) => k ? 5.5+(k-1)*4.2 : 0;
function inset(corners: Plan) {
  const centre = corners.reduce<Point>((p,q) => [p[0]+q[0]/4,p[1]+q[1]/4], [0,0]);
  return scaled(corners,.966,centre);
}
function lean(floors: number) {
  const height = level(floors);
  return (y:number) => 1.9*Math.min(y/height,.52-(y/height-.52)*.35);
}

// author_x offsets the existing 8 × 7 m mechanical enclosure by 40%
// of the lean vector. artTower keeps it at the unshifted centroid.
export function artRoof(index: number, blender: boolean) {
  const [corners, floors, [dx,dz]] = artWings[index];
  const plan = inset(corners), y = level(floors), t = lean(floors)(y);
  const base = blender ? .4 : 0;
  const centre = plan.reduce<Point>((p,q) => [p[0]+q[0]/4,p[1]+q[1]/4], [dx*base,dz*base]);
  let edge = plan.map<Point>(([x,z]) => [x+dx*t-centre[0], z+dz*t-centre[1]]);
  // Two party walls lean across these roofs. Clip against the taller
  // wing at this level, before setting out the terrace perimeter.
  const neighbour = index===1 ? [0,1] : index===3 ? [4,0] : undefined;
  if (neighbour) {
    const [wing,k] = neighbour;
    const [corners,n,[mx,mz]] = artWings[wing];
    const wall = inset(corners), [x,z] = wall[k];
    const width = length(wall[k],wall[k+1]), s = lean(n)(y);
    const nx = (wall[k+1][1]-z)/width, nz = (x-wall[k+1][0])/width;
    const gap = ([a,b]: Point) =>
      (a+centre[0]-x-mx*s)*nx + (b+centre[1]-z-mz*s)*nz - .46;
    const cut: Plan = [];
    edge.forEach((a,i) => {
      const b = edge[(i+1)%edge.length], da = gap(a), db = gap(b);
      if (da>=0) cut.push(a);
      if (da*db<0) {
        const f = da/(da-db);
        cut.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
      }
    });
    edge = cut;
  }
  return { centre, y, edge };
}

const north = artWings[1];
function northFace() {
  const [corners,floors,[dx,dz]] = north;
  const [a,b] = inset(corners), drift = lean(floors);
  const wall = front(a,b), span = length(a,b), pitch = span / Math.round(span/1.5);
  const face = (y: number, incline=0): Face => {
    const shift = drift(y);
    return (u,h,d) => {
      const [x,,z] = wall(u,0,d);
      const t = shift+h*incline;
      return [x+dx*t,y+h,z+dz*t];
    };
  };
  return { span, pitch, floors, face, drift };
}

function northSpandrels(trim: Members) {
  const { span, pitch, floors, face, drift } = northFace();
  // The first clear pair starts beyond the west party joint. End the
  // last pair just inside the east mitre, short of the corner mullion.
  for (let k=1; k<floors; k++) {
    const y = level(k), prev = level(k-1);
    const next = level(k+1), gap = (y-prev)/7;
    // Dividers follow the straight junction between these two floors,
    // even where the direction of lean changes inside the storey.
    const vent = face(y,(drift(y)-drift(prev))/(y-prev));
    const above = face(y,(drift(next)-drift(y))/(next-y));
    const top = -.65*gap-.126, bottom = -1.65*gap+.096;
    for (let i=3; i<=19; i+=2) {
      const u = span/2-(i+1)*pitch;
      const end = i===19 ? .08 : .026;
      fold(trim,vent,u-pitch+end,u+pitch-.026,skirt);
      fold(trim,above,u-pitch+end,u+pitch-.026,head);
      // The two rails engage the existing 32 mm vertical plates.
      const l = u-pitch+(i===19 ? end : .009), r = u+pitch-.009;
      fold(trim,vent,l,r,[[bottom,.31],[bottom+.046,.31],[bottom+.046,.267]]);
      fold(trim,vent,l,r,[[top-.054,.267],[top-.054,.31],[top,.31]]);
      for (const x of [l+.026,u,r-.026]) {
        trim.quad(vent(x-.026,bottom+.046,.31),vent(x+.026,bottom+.046,.31),
          vent(x+.026,top-.054,.31),vent(x-.026,top-.054,.31));
      }
    }
  }
}

// Elsewhere two bent sheets span a full run. The original vertical fins
// divide them into panels. Use the same mitres and party clearances as
// the existing alibabaXBlades, including the two sides facing the court.
function wingSpandrels(trim: Members) {
  for (const wing of artWings) {
    const [corners,floors,[dx,dz],runs] = wing;
    const plan = inset(corners), ring = [plan[3],...plan,plan[0]];
    const drift = lean(floors);
    for (const [i,cutA,cutB] of runs) {
      if (wing===north && i===0) continue;
      const a = plan[i], b = plan[(i+1)%4], width = length(a,b), wall = front(a,b);
      const rail = (end:number, cut:number, u:number, d:number): Point => {
        if (!cut) return offsetPoint(ring,end,-d);
        const [x,,z] = wall(u,0,d);
        return [x,z];
      };
      const course = (d:number) => [
        rail(i+1,cutA,width/2-cutA,d), rail(i+2,cutB,cutB-width/2,d),
      ];
      const [backA,backB] = course(.173), [edgeA,edgeB] = course(.393);
      for (let k=1; k<floors; k++) {
        const y = level(k), shift = drift(y);
        for (const upper of [false,true]) {
          const other = level(k+(upper ? 1 : -1));
          const incline = (drift(other)-shift)/(other-y);
          const bottom = upper ? .312 : -.218, top = upper ? .581 : .074;
          const at = ([x,z]: Point,h:number): [number,number,number] => {
            const t = shift+h*incline;
            return [x+dx*t,y+h,z+dz*t];
          };
          const left = at(edgeA,bottom), right = at(edgeB,bottom);
          trim.quad(at(backA,bottom-.035),left,right,at(backB,bottom-.035));
          trim.quad(left,at(edgeA,top),at(edgeB,top),right);
        }
      }
    }
  }
}

export const xuhuiAliCourses: ShanghaiSite = {
  key: 'xuhuiAliCourses', ways: [], requires: [863990764],
  build(lots, material) {
    const { finish, complete } = exterior('Art Tower paired courses', [-3955,9730], 0, lots, material);
    const trim = finish('pressed spandrels', 0xe0dfd6, .29, .425, .023);
    northSpandrels(trim);
    wingSpandrels(trim);
    return complete();
  },
};

export const xuhuiAliLouvers: ShanghaiSite = {
  key: 'xuhuiAliLouvers', ways: [], requires: [863990764],
  build(lots, material) {
    const { finish, complete } = exterior('Art Tower north wing', [-3955,9730], 0, lots, material);
    // The shared expanded-metal shader uses the city lighting uniform.
    const screen = finish('folded mesh', 0xc4cbcb, .42, .45, .012, 'expanded', true);
    const shoe = finish('shade brackets', 0x6b757a, .46, .39);
    const { span, pitch, face } = northFace();
    // From below, each light shelf exposes a folded return. At desk
    // height the opposing top surface is visible through the glass too.
    // All five lower storeys sit below the first change of inclination.
    for (let k=0; k<5; k++) {
      const base = level(k);
      for (let j=0; j<7; j++) {
        const at = face(base+(j+.35)*(level(k+1)-base)/7);
        // The west party joint cuts the first 4.2 m from the original
        // blade. The remaining odd mullions already carry vertical fins.
        for (let i=3; i<=19; i+=2) {
          const u = span/2-i*pitch;
          const left = u-2*pitch+(i===19 ? .08 : .031);
          fold(screen,at,left,u-.031,underside);
          if (k===3) fold(screen,at,left,u-.031,upper);
          // A tapered bearing crosses the gap between the two trays.
          // Its back and ends tuck into the host blade instead of adding
          // a second strip over the existing continuous nose.
          const l = u-.056, r = u+.056;
          fold(shoe,at,l,r,bearing);
          const end = (x:number) => bearing.map(([h,d])=>at(x,h,d));
          const L = end(l), R = end(r);
          shoe.triangle(L[0],L[1],L[2]);
          shoe.triangle(R[2],R[1],R[0]);
        }
      }
    }
    return complete();
  },
};
