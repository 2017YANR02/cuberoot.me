import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { level, type FlightKit } from './space-shanghai-pearl-orbit-kit';

type Cut=[height:number, centre:number, halfWidth:number, halfDepth:number, bevel:number];

// Loft the asymmetric seat, shoulder pads and footrest through their
// changes of rake. Adjacent rings share the same eight-sided section.
function cushion(mat:Members,f:Face,u:number,profile:Cut[]) {
  const section=([h,w,x,z,d]:Cut):Vec3[]=>[
    [-x+d,-z],[x-d,-z],[x,-z+d],[x,z-d],[x-d,z],[-x+d,z],[-x,z-d],[-x,-z+d],
  ].map(([a,b])=>f(u+a,h,w+b));
  let low=section(profile[0]);
  for(let i=2;i<8;++i)mat.triangle(low[0],low[i-1],low[i]);
  for(let i=1;i<profile.length;++i) {
    const high=section(profile[i]);
    for(let j=0;j<8;++j) {
      const k=(j+1)%8;
      mat.quad(low[j],high[j],high[k],low[k]);
    }
    low=high;
  }
  for(let i=2;i<8;++i)mat.triangle(low[0],low[i],low[i-1]);
}

// Static, parked hardware. Counts, colours and clearances are illustrative.
export function chair(k:FlightKit,face:Face,u:number,w:number,earth=false) {
  const {m,pin,box}=k;
  const f:Face=(x,h,d=0)=>face(u+x,level+h,w+d);
  const accent=earth?m.orange:m.blue;
  cushion(m.enamel,f,0,[
    [.553,0,.251,.267,.078],[.614,.002,.346,.337,.091],[.738,.005,.36,.354,.092],
    [.811,.011,.33,.336,.088],
  ]);
  cushion(m.seat,f,0,[
    [.783,.023,.298,.312,.053],[.874,.049,.309,.318,.073],[.92,.087,.264,.256,.092],
  ]);
  cushion(m.plate,f,0,[
    [.726,-.227,.293,.087,.033],[.973,-.249,.351,.136,.057],
    [1.446,-.331,.36,.135,.072],[1.779,-.376,.292,.099,.053],
    [1.951,-.397,.211,.081,.054],[2.002,-.404,.164,.051,.028],
  ]);
  cushion(m.seat,f,0,[
    [.866,-.122,.228,.074,.047],[1.073,-.158,.276,.093,.042],
    [1.426,-.204,.305,.096,.053],[1.638,-.267,.259,.088,.045],
  ]);
  cushion(m.rubber,f,0,[
    [1.635,-.304,.181,.075,.034],[1.685,-.287,.225,.109,.039],
    [1.863,-.302,.213,.103,.048],[1.931,-.333,.159,.068,.037],
  ]);
  for(const side of [-1,1]) {
    cushion(accent,f,side*.3,[
      [.758,.041,.057,.279,.021],[.932,.052,.078,.296,.031],
      [1.141,.084,.059,.203,.026],[1.189,.078,.044,.163,.027],
    ]);
    box(m.rubber,f,[.112,.037,.31],[side*.3,1.186,.085]);
    // The hinged restraint is open. Tube, padded segment and grip are
    // joined to the pivot, separate from the cushion and back shell.
    const arm=[f(side*.281,1.547,-.319),f(side*.281,1.735,-.236),
      f(side*.264,1.84,-.064),f(side*.241,1.838,.169),f(side*.203,1.743,.307)];
    m.steel.chain(arm,.054,8);
    m.rubber.chain(arm.slice(1,4),.089,8);
    pin(m.steel,f(side*.26,1.56,-.336),f(side*.389,1.56,-.336),.084,12);
    pin(accent,f(side*.385,1.56,-.336),f(side*.399,1.56,-.336),.05,10);
    m.rim.strut(f(side*.228,.598,.204),f(side*.228,.231,.51),.067);
    m.rim.strut(f(side*.228,.231,.506),f(side*.228,.23,.767),.062);
    box(m.steel,f,[.036,.049,.383],[side*.297,.267,.637]);
  }
  pin(m.rubber,f(-.214,1.743,.307),f(.214,1.743,.307),.042,10);
  box(m.rim,f,[.608,.063,.349],[0,.227,.636]);
  for(let i=0;i<5;++i)box(m.rubber,f,[.54,.017,.018],[0,.262,.502+i*.063]);
  box(m.lens,f,[.417,.272,.039],[0,1.284,-.46]);
  box(accent,f,[.279,.052,.021],[0,1.296,-.482]);
  box(m.steel,f,[.271,.139,.405],[0,.525,-.032]);
}

export function arms({m,pin,box}:FlightKit,face:Face) {
  const f:Face=(u,h,w=0)=>face(u,level+h,w);
  // Two banks on low cantilevered spines. The aisle is behind the frame.
  for(const side of [-1,1]) {
    const centre=side*2.161;
    box(m.rim,f,[3.867,.245,.312],[centre,.416,14.083]);
    box(m.steel,f,[3.882,.067,.34],[centre,.322,14.082]);
    box(m.rubber,f,[3.766,.055,.104],[centre,.533,14.112]);
    for(const u of [centre-1.472,centre+1.472]) {
      box(m.rim,f,[.507,.133,1.084],[u,.065,13.18]);
      box(m.steel,f,[.36,.83,.34],[u,.459,13.106]);
      for(const t of [-1,1]) {
        const x=u+t*.157;
        m.rim.strut(f(x,.73,13.105),f(x,.399,14.059),.107,4,.149);
        m.steel.strut(f(x,.254,13.295),f(x,.342,13.929),.074);
      }
      pin(m.steel,f(u-.245,.739,13.111),f(u+.245,.739,13.111),.133,14);
      pin(m.silver,f(u-.219,.412,14.068),f(u+.219,.412,14.068),.102,12);
      box(m.rubber,f,[.285,.294,.552],[u,.213,13.191]);
    }
    // Pivot frame and electrical cabinet at the end of each row.
    const u=side*4.58;
    box(m.rim,f,[.747,.159,1.967],[u,.081,13.736]);
    box(m.steel,f,[.589,.946,1.15],[u,.572,13.524]);
    box(m.louvre,f,[.47,.482,.048],[u,.582,12.945]);
    box(m.enamel,f,[.727,.116,1.171],[u,1.056,13.524]);
    box(m.lens,f,[.487,.211,.123],[u,1.198,13.045]);
    for(let i=0;i<4;++i) box(i===0?m.aqua:m.blue,f,[.057,.054,.021],[u-.154+i*.103,1.201,12.974]);
    pin(m.steel,f(side*3.976,.464,14.087),f(u,.464,14.087),.097,12);
    pin(m.rim,f(side*4.139,.464,14.087),f(side*4.306,.464,14.087),.169,12);
    m.rubber.chain([f(u,.168,14.344),f(u,.254,14.47),f(side*4.213,.237,14.448),
      f(side*4.036,.343,14.21)],.059,8);
  }
}
