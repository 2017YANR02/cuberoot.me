import { pavement as grade } from './space-bund-service-kit';
import type { Foyer } from './space-shanghai-bund-service-interior-kit';

// Connect the host's three low treads to the clear strip in ECADI's
// photograph towards the Oriental Pearl. Its pavement is at the same
// -0.44 m datum as the Bund. Leave the south face of No. 15 untouched.
export function courtyard({m, court:f, east}: Foyer) {
  const end = 36.846, edge = 4.327, lip = .817, start = 1.017;
  // Local fit of the existing frontage segment No. 15-1 node 7 to No. 15
  // node 2. The north side is parallel within 62 mm in 39 metres. The
  // clearance to the bank at our closest point is just over a metre.
  const toe = (n: number) => -5.766-.07978*n;
  f.slab(m.sill,[[toe(.002),.002],[0,.002],[0,start],[end,start],
    [end,edge],[toe(edge),edge]], grade-.186,grade-.005);
  f.box(m.sill,end/2,grade-.101,(start+lip)/2,end,.158,start-lip);

  // The stone flags are individually laid here; the arcade and the long
  // covered passage retain all of the original shell paving.
  const cuts=[.009,.857,1.724,2.59,3.454,edge];
  for (let j=0;j<5;j++) {
    const u=cuts[j]+.003, v=cuts[j+1]-.003;
    for (let i=0;i<5;i++) {
      const a=i/5, b=(i+1)/5;
      f.slab(m.flags,[[toe(u)*b+.003,u],[toe(u)*a-.003,u],[toe(v)*a-.003,v],[toe(v)*b+.003,v]],
        grade-.03,grade);
    }
  }
  const n=31, pitch=end/n;
  for (let i=0;i<n;i++) {
    const s=(i+.5)*pitch;
    for (let col=0;col<4;col++) {
      const w=(edge-start)/4;
      f.box(m.flags,s,grade-.016,start+(col+.5)*w,pitch-.006,.032,w-.006);
    }
    // The gap beneath the riser is kept dark and slotted at the outlets.
    f.box(m.sill,s,grade-.018,.863,pitch-.007,.033,.088);
    f.box(m.sill,s,grade-.017,.994,pitch-.008,.032,.043);
    f.box(m.ink,s,grade-.021,.94,pitch-.013,.016,.068);
    if (i%4===2) for (let j=0;j<15;j++)
      f.box(m.sill,s+(j-7)*.038,grade-.01,.941,.014,.016,.079);
  }
  f.box(m.sill,0,grade-.024,2.57,.019,.035,3.487);
  // At the open end the two final treads of the arcade turn the corner.
  // Their leading edges meet neither the curtain wall nor the street.
  for (let r=0;r<2;r++) {
    const level=.002+grade*(r+1)/3;
    const x=11.728+r*.343;
    east.box(m.sill,x,(grade+level)/2-.043,-3.391,.345,level-grade+.026,4.644);
    for (let j=0;j<5;j++) {
      const d=1.066+(j+.5)*.931;
      east.box(m.flags,x,level-.02,-d,.35,.04,.923);
      east.box(m.sill,x+.13,level-.003,-d,.014,.01,.864);
    }
  }
}
