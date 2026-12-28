import { between, front, length, offsetPoint, planPoint, scaled, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exterior } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// West Bund ART Tower, perforated wing louvres
// https://www.westbund.com/cn/index/NEWS-CENTER/2023-0313.html
// Only the two wings framing the east approach. Use the uncut returns of
// alibabaXBlades, in the frame of refine_alibaba_districts.py's author_x.
type Wing = [outline: Plan, floors: number, lean: Point, corners: number[]];
const riverWings: Wing[] = [
  [[[34,-34],[50,-29],[48,-8],[29,-16]], 10, [2,-4], [1,2]],
  [[[28,-4],[45,6],[25,31],[11,10]], 11, [-3,3], [0,1]],
];

export const westAliXCraft: ShanghaiSite = {
  key: 'alibabaXMitres', ways: [], requires: [863990764],
  build(lots, material) {
    const { finish, complete } = exterior('Art Tower X east mitres', [-3955,9730], 0, lots, material);
    const sheet = finish('perforated returns', 0xd9dfe0, .46, .427, .02, 'expanded');
    const rib = finish('tapered corner splices', 0x858f94, .53, .41, .012);
    for (const [outline, floors, [dx,dz], corners] of riverWings) {
      const centre = outline.reduce<Point>((p,q) => [p[0]+q[0]/4,p[1]+q[1]/4], [0,0]);
      const plan = scaled(outline, .966, centre);
      const ring = [plan[3], ...plan, plan[0]];
      const level = (k: number) => k ? 5.5 + (k-1)*4.2 : 0;
      const fraction = (k: number) => {
        const t = level(k)/level(floors);
        return 1.9*Math.min(t, .52-(t-.52)*.35);
      };
      for (const corner of corners) {
        const i = corner+1, p = ring[i], prev = ring[i-1], next = ring[i+1];
        // The original straight blades stop square at the glass corner.
        // Their folded sleeves already meet from 412 to 598 mm outwards.
        const a = planPoint(front(prev,p), -length(prev,p)/2, .412);
        const b = planPoint(front(p,next), length(p,next)/2, .412);
        const joint = offsetPoint(ring, i, -.412);
        const run = length(p,joint), ux = (joint[0]-p[0])/run, uz = (joint[1]-p[1])/run;
        for (let k=0; k<floors; k++) for (let j=0; j<7; j++) {
          // Interpolate between actual storey rings even across the change of lean.
          const f = (j+.35)/7, y = level(k)*(1-f)+level(k+1)*f;
          const t = fraction(k)*(1-f)+fraction(k+1)*f;
          const at = ([x,z]: Point, h: number): Vec3 => [x+dx*t,y+h,z+dz*t];
          // Reverse the upper winding and UV direction together so openings align.
          sheet.quad(at(p,-.029),at(a,-.029),at(joint,-.029),at(b,-.029),.1,.1,.512,.512);
          sheet.quad(at(b,.034),at(joint,.034),at(a,.034),at(p,.034),.512,.1,.1,.512);

          // Estimated 64 mm heel tapers to a 38 mm cap over the existing lip.
          const section = (d: number, half: number, low: number, high: number) => {
            const [x,z] = between(p,joint,d/.412);
            const l: Point = [x-uz*half,z+ux*half], r: Point = [x+uz*half,z-ux*half];
            return [at(l,low),at(r,low),at(r,high),at(l,high)];
          };
          const heel = section(.013,.032,-.056,.056);
          const fold = section(.396,.031,-.047,.048);
          const tip = section(.607,.019,-.022,.016);
          rib.quad(heel[3],heel[2],heel[1],heel[0]);
          for (let s=0; s<4; s++) {
            const r = (s+1)%4;
            rib.quad(heel[s],heel[r],fold[r],fold[s]);
            rib.quad(fold[s],fold[r],tip[r],tip[s]);
          }
          rib.quad(tip[0],tip[1],tip[2],tip[3]);
        }
      }
    }
    return complete();
  },
};
