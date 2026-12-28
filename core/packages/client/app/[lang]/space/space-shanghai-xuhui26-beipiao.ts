import { Mesh } from 'three';
import { between, block, localFace, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bearing, deck, origin } from './space-shanghai-long-shore-survey';
import { Members } from './space-shanghai-tower-members';

// Beipiao's elevated conveyor walk, looking north along the river.
// Stainless fittings at both ends of each pane and joints in the timber:
// https://sghexport.shobserver.com/html/baijiahao/2022/06/22/777121.html
// Outer elevation and the two changes of direction above the quay:
// https://www.thepaper.cn/newsDetail_forward_12262555
// https://www.gooood.cn/gooood-idea-48.htm (aerials 11 and 12)
//
// Survey the first and last post on each uninterrupted run of longWharf.
// The mitres and spur openings give the two sides slightly different
// pitches. Reverse the inland runs so positive depth always faces the deck.
type Run = [first: Point, last: Point, posts: number];
const runs: Run[] = [
  // North crane approach, from the pier at v=-18.64 to the bend.
  [[121.76142,-17.21718],[119.00687,-.61486],10],
  [[114.55394,-2.85783],[117.01716,-17.70428],9],
  // Two spans between the museum and the riverside pavilion, v=53..78.25.
  [[113.93380,54.62500],[113.82607,76.97943],13],
  [[109.06240,77.72893],[109.18073,53.17600],14],
];

// The original 52 mm posts pass through the glass plane. A narrow arm
// bridges the two point fixings across the joint in the glass.
// Thickness, projection and spacing are estimated from photographs.
function clamp(steel: Members, joint: Members, at: Face, y: number) {
  const span = .113;
  // Keep the arm within the post's depth. Longer heads read as part
  // of the bottom channel when looking down from the edge of the deck.
  steel.strut(at(-span,y,.0125),at(span,y,.0125),.013,4,.011);
  for (const x of [-span,span]) {
    // A folded ridge catches the grazing light on both sides of the arm.
    const a = at(x-.022,y-.024,-.013), b = at(x+.022,y-.024,-.013);
    const c = at(x+.022,y+.024,-.013), d = at(x-.022,y+.024,-.013);
    const l = at(x-.014,y,.032), r = at(x+.014,y,.032);
    steel.quad(a,b,r,l);
    steel.triangle(b,c,r);
    steel.quad(c,d,l,r);
    steel.triangle(d,a,l);
    joint.quad(d,c,b,a);
  }
}

function shoe(steel: Members, at: Face, foot: boolean) {
  // The lower channel and the handrail light run continuously through
  // the posts. Leave the luminous strip clear.
  const ring = (h: number, r: number, lip: number) => [
    at(-r,deck+h,lip),at(r,deck+h,lip),at(r,deck+h,-.033),at(-r,deck+h,-.033),
  ];
  const a = foot ? ring(-.004,.068,.091) : ring(.979,.036,.038);
  const b = foot ? ring(.048,.062,.078) : ring(1.059,.044,.042);
  for (let i=0; i<4; i++) {
    const j = (i+1)%4;
    steel.quad(a[i],a[j],b[j],b[i]);
  }
  steel.quad(b[0],b[1],b[2],b[3]);
  steel.quad(a[3],a[2],a[1],a[0]);
}

function seam(m: Members, at: Face) {
  // Wrap the exposed faces of the original 86 by 72 mm timber cap.
  const end = (x: number) => [
    at(x,deck+1.097,.049),at(x,deck+1.17,.049),
    at(x,deck+1.17,-.049),at(x,deck+1.097,-.049),
  ];
  const a = end(-.011), b = end(.011);
  for (let i=1; i<4; i++) m.quad(a[i-1],b[i-1],b[i],a[i]);
  m.quad(a[0],a[1],a[2],a[3]);
  m.quad(b[3],b[2],b[1],b[0]);
}

export const xuhuiBeltRail: ShanghaiSite = {
  key: 'xuhuiBeltRail', ways: [], requires: [793718850,'relation/9653742'],
  build(lots, material) {
    const { g, finish, group } = block('Beipiao conveyor rail',origin,lots,material);
    const steel = new Members(g,finish('Glass fittings',0xbac2c2,.55,.36,.077));
    const joint = new Members(g,finish('Glazing pads and timber joints',0x40312c,.078,.64,.022));
    steel.material.userData.spaceShaderKey = 'xuhui-steel-v1';
    for (const [a,b,n] of runs) {
      const heading = Math.atan2(b[1]-a[1],b[0]-a[0]);
      for (let i=0; i<n; i++) {
        const at = localFace(...between(a,b,i/(n-1)),heading);
        shoe(steel,at,true);
        clamp(steel,joint,at,deck+.246);
        clamp(steel,joint,at,deck+.887);
        shoe(steel,at,false);
        if (i%3===1) seam(joint,at); // Spacing inferred from the timber lengths.
      }
    }
    for (const batch of [steel,joint]) batch.flush(geo => geo.rotateY(-bearing));
    const result = group();
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.castShadow = false;
    return result;
  },
};
