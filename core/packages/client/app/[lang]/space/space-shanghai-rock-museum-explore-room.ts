import { pair, rect } from './space-bund-rock-museum-kit';
import type { Plan } from './space-shanghai-block';
import { carpet, face, slab, type Library } from './space-shanghai-rock-museum-explore-kit';

function lobby(k: Library) {
  const {m,box,sheet,print} = k;
  // West circulation core. Keep the public floor beside the stair clear.
  const west=face(0,6.16,0,slab);
  for(const s of pair) {
    box(west,3.732*s,1.702,0,4.226,3.402,.166,m.plaster);
    box(west,s*1.635,1.273,0,.054,2.542,.193,m.shadow);
    box(west,s*.886,1.271,0,.042,2.539,.047,m.shadow);
    sheet(west,s*1.248,1.268,0,.687,2.492,m.glass);
    // Open leaves sit against the sidelights. The doorway remains 1.70 m wide.
    sheet(west,s*1.299,1.258,.061,.823,2.46,m.glass);
    box(west,s*1.693,1.258,.061,.038,2.48,.039,m.metal);
    box(west,s*1.551,1.132,.114,.022,.321,.091,m.shadow);
    box(west,s*1.234,.039,.014,.758,.049,.111,m.metal);
  }
  box(west,0,2.968,0,3.237,.856,.168,m.plaster);
  box(west,0,2.529,0,3.248,.054,.193,m.metal);
  box(west,0,.011,-.066,3.251,.022,.158,m.shadow);
  const lift=face(-2.875,4.693,-Math.PI/2,slab);
  box(lift,0,1.702,-.075,2.764,3.409,.147,m.plaster);
  box(lift,0,1.125,.011,1.518,2.25,.034,m.shadow);
  for(const s of pair) {
    box(lift,.339*s,1.093,.034,.672,2.187,.024,m.metal);
    box(lift,.712*s,1.097,.068,.063,2.192,.121,m.tube);
    box(lift,.339*s,.013,.113,.674,.021,.141,m.shadow);
    box(lift,.382*s,.019,.185,.752,.016,.033,m.metal);
  }
  box(lift,0,2.231,.065,1.489,.067,.123,m.metal);
  box(lift,0,2.434,.015,.317,.206,.035,m.seat);
  print(lift,'6',0,2.433,.035,.072,.107,m.light);
  box(lift,1.032,1.111,.016,.105,.358,.045,m.metal);
  box(lift,1.032,1.127,.044,.076,.063,.023,m.seat);
  box(lift,1.032,1.125,.059,.051,.043,.011,m.white);
  for(const s of pair) {
    const x=1.266*s;
    k.cyl([x,25.252,-4.706],.141,.236,m.white,.141,12);
    k.cyl([x,25.123,-4.706],.127,.023,m.light,.127,12);
  }
}

// Staff-only areas are enclosed to the plan lines. The reference does
// not show the contents of the archives, kitchenette or plant room.
function closures(k: Library) {
  const {m,box}=k;
  for(const s of pair) {
    const wall=face(0,21.55,0);
    box(wall,s*4.631,1.696,0,2.422,3.396,.147,m.plaster);
    const inner=face(s*3.429,22.801,s*Math.PI/2);
    box(inner,0,1.697,-.074,2.535,3.398,.149,m.plaster);
    box(inner,s*.099,1.134,.015,.943,2.262,.049,m.shadow);
    box(inner,s*.099,1.103,.043,.871,2.191,.021,m.seat);
    for(const y of [.525,1.098,1.672]) box(inner,s*.099,y,.055,.869,.009,.006,m.shadow);
    box(inner,s*.428,1.047,.085,.041,.053,.056,m.tube);
    box(inner,s*.381,1.047,.118,.136,.029,.017,m.tube);
  }
  const east=face(0,24.047);
  box(east,-4.308,1.696,0,3.075,3.395,.162,m.plaster);
  box(east,3.08,1.696,.003,.765,3.39,.156,m.plaster);
  box(east,-2.788,1.696,-.987,.155,3.393,2.107,m.plaster);
  box(east,2.746,1.696,-1.046,.093,3.39,2.13,m.plaster);
  for(const x of [-1.954,0,1.954]) {
    k.cyl([x,25.274,-23.583],.126,.194,m.white,.126,12);
    k.cyl([x,25.164,-23.583],.105,.029,m.light,.105,12);
  }
}

export function libraryRoom(k: Library) {
  const {g,m}=k;
  const points:Plan=[[-5.826,-6.216],[5.826,-6.216],[5.826,-21.534],[3.459,-21.534],
    [3.459,-24.078],[2.707,-24.078],[2.707,-26.054],[-2.713,-26.054],
    [-2.713,-23.99],[-3.452,-23.99],[-3.452,-21.539],[-5.826,-21.539]];
  const holes=[rect(-2.079,-22.064,2.079,-7.901)];
  g.extrude({points,holes},slab-.001,carpet-slab+.001,m.wool);
  // A real, supported finish over the old terrazzo. Stop at each threshold.
  g.box([3.172,carpet-slab,.126],[0,(slab+carpet)/2,-6.188],m.metal);
  k.box(face(0,26.124),0,.042,0,1.228,.094,.18,m.metal);
  lobby(k);
  closures(k);
}
