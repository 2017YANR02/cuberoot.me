import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Elevation } from './space-xuhui-media-bays';
import { plot } from './space-xuhui-plot';
import { plaza, right } from './space-xuhui-survey';

// Norbuland west drop-off, street photograph from Sohu Focus
// https://q3.itc.cn/images01/20250711/0a1e2c9bba3240118fc93e88cc7445eb.jpeg
// Fold depths, joints and fixings are estimates against the original marquee.
const centre: Point = [-185.45,432.5];

function canopyEdge(f: Elevation) {
  // Follow the three exposed edges of the 25.948 m cap in marquee().
  // Both bevels turn the corners without overlapping end plates. Keep the
  // dark reveal below the cap and the original recessed soffit lights clear.
  const profile = [
    [6.367,-.083], [6.326,-.083], [6.326,.034], [6.352,.061],
    [6.611,.061], [6.631,.037], [6.631,-.083],
  ];
  const rings = profile.map(([y,out]) => {
    const x = 25.948/2+out, front = 4.199+8.236/2+out;
    return [f.pt(-x,y,.211),f.pt(-x,y,front),f.pt(x,y,front),f.pt(x,y,.211)];
  });
  for (let j=1; j<rings.length; j++) {
    const a = rings[j-1], b = rings[j];
    for (let i=0; i<3; i++) f.p.quad('satin',a[i],a[i+1],b[i+1],b[i]);
  }
}

function portal(f: Elevation) {
  // Both jambs sit beyond the 21.884 m door assembly. Break the outer
  // panels around each existing diagonal support rooted at y = 4.261 m.
  const foot = plaza+.021, trimFoot = foot+.012;
  for (const s of [-1,1]) {
    f.block('liner',s*11.434,(foot+5.125)/2,.621,.802,5.125-foot,.186);
    f.block('satin',s*11.117,(trimFoot+5.08)/2,.761,.161,5.08-trimFoot,.139);
    for (const [lo,hi] of [[plaza+.095,2.38],[2.404,4.023],[4.546,5.076]]) {
      f.block('satin',s*11.519,(lo+hi)/2,.729,.602,hi-lo,.113);
    }
  }
  // Between the existing doorway light and the illuminated lettering.
  f.block('satin',0,5.148,.678,23.69,.114,.319);

  // The upper curtain has eleven panes. Centre the seals on their 15 mm
  // joints, with small metal plates where the horizontal rails cross them.
  const bay = 2.323, low = 6.98, high = 11.628;
  for (const y of [low,(low+high)/2,high]) {
    // Bury the rail ends 10 mm inside the outer seals to avoid flush end faces.
    f.block('liner',0,y,.568,11*bay+.024,.046,.093);
    for (let j=0; j<=11; j++) {
      f.block('satin',(j-5.5)*bay,y,.625,.123,.103,.045);
    }
  }
  for (let j=0; j<=11; j++) {
    f.block('liner',(j-5.5)*bay,(low+high)/2,.558,.044,high-low,.07);
  }
}

export const westShoreNobu: ShanghaiSite = {
  key: 'westBundMediaNobuMarquee', ways: [], requires: [863990738],
  build: plot('Norbuland west entrance trim', centre, p => {
    p.paint('satin',0xc3b6a2,.58,.33,.024);
    const axis = new Elevation(p,...centre,-.014);
    const west = axis.side(-65.17/2+1.04,0,right);
    const entrance = west.side(-1.258,.245);
    canopyEdge(entrance);
    portal(entrance);
  }),
};
