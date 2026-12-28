import { ribbon } from './space-shanghai-block';
import { spanDeck } from './space-shanghai-walkway';
import { cabin, landing, pontoon, sides, type Berth, type Port } from './space-shanghai-bund-shiliupu-port-kit';

// Each end bears on a different quay segment. Keep the two hinges at the
// same height while the floating end and its stringers remain square.
function linkspan({g,m,line,rod}: Port, {frame:f,width,left,right}: Berth) {
  const end = width-.07;
  const legs = sides.map((side,i) => {
    const d = (i===0 ? left : right)+.64;
    const at = (t: number, y: number, inward = 0) =>
      f(side*(2.67-.39*t-inward),landing+.052+(pontoon-landing-.01)*t+y,d+(end-d)*t);
    line(at(0,-.316),at(1,-.316),m.slate,.245,.391);
    line(at(0,.114),at(1,.114),m.silver,.133,.222);
    line(at(0,1.18),at(1,1.18),m.shell,.138,.151);
    line(at(0,.77,.097),at(1,.77,.097),m.steel,.061);
    line(at(.013,1.135,-.077),at(.986,1.135,-.077),m.pool,.034,.051);
    rod(at(.006,.198,.071),at(.994,.198,.071),m.honey,.048,.044);
    const bays = Math.round((d-end)/3.3);
    for (let j=0;j<=bays;++j) {
      const t=j/bays;
      rod(at(t,-.144),at(t,1.178),m.silver,.085,.122);
      if (j===bays) break;
      rod(at(t,j%2 ? .18 : 1.144),at((j+1)/bays,j%2 ? 1.144 : .18),m.shell,.078);
    }
    ribbon(g,[at(0,.225),at(1,.225)],[at(0,1.118),at(1,1.118)],m.clear);
    return at;
  });
  const [a,b] = legs;
  spanDeck(g,m.nonslip,[a(0,0),a(1,0)],[b(0,0),b(1,0)],.195);
  for (const t of [0,1]) {
    line(a(t,-.19,-.206),b(t,-.19,-.206),m.slate,.32,.308);
    line(a(t,.008),b(t,.008),m.brass,.189,.019);
  }
  for (let i=1; i<6; ++i) {
    const t=i/6;
    line(a(t,.003),b(t,.003),m.steel,.061,.013);
  }
}

function entrance(port: Port, berth: Berth) {
  const { m,box,sign,ring } = port;
  const { frame:f,width:w,zone,index } = berth;
  const d=w-1.085;
  for (const side of sides) {
    box(f,m.slate,side*2.36,pontoon+1.612,d,.155,3.224,.216);
    box(f,m.silver,side*2.36,pontoon+.151,d,.253,.303,.32);
  }
  box(f,m.navy,0,pontoon+2.948,d,4.968,.702,.24);
  box(f,m.pool,0,pontoon+3.298,d,5.03,.062,.278);
  box(f,m.white,0,pontoon+2.584,d,4.49,.033,.083);
  // Pier and berth are separate fields on the suspended board.
  sign(f,m.white,String(zone+1),[-1.91,pontoon+2.96,d+.132],.44,.417);
  box(f,m.steel,-1.345,pontoon+2.947,d+.126,.023,.507,.022);
  sign(f,m.white,'0'+(index+1),[1.68,pontoon+2.96,d+.132],.856,.412);
  const arrow=(u:number,y:number)=>f(u,pontoon+y,d+.149);
  port.line(arrow(-.04,2.749),arrow(-.04,3.134),m.white,.061);
  for (const side of sides) port.line(arrow(side*.16-.04,2.99),arrow(-.04,3.15),m.white,.061);
  // The small green sign faces passengers returning to the bank.
  box(f,m.navy,0,pontoon+2.951,d-.144,1.77,.541,.086);
  const back=(x:number,y:number)=>f(x,pontoon+y,d-.203);
  port.rod(back(0,2.784),back(0,3.127),m.green,.068);
  for (const s of sides)port.rod(back(s*.142,2.993),back(0,3.127),m.green,.071);
  box(f,m.shell,-3.48,pontoon+.66,d,.875,1.311,.345);
  box(f,m.red,-3.48,pontoon+.707,d+.174,.829,1.064,.028);
  ring(f,-3.48,pontoon+.8,d+.241);
}

function landingStage(port: Port, berth: Berth, occupied: boolean) {
  const {m,box,slab,rail,drum,line,g} = port;
  const {frame:f,width:w,size} = berth;
  const h=size/2-.19;
  const deck = pontoon;
  const profile = (a:number,b:number,cut:number):[number,number][] => [
    [-a+cut,b],[a-cut,b],[a,b+cut],[a,w-b-cut],[a-cut,w-b],[-a+cut,w-b],[-a,w-b-cut],[-a,b+cut],
  ];
  slab(f,m.navy,profile(h-.121,.135,.695),deck-.201,1.618);
  slab(f,m.nonslip,profile(h,0,.531),deck,.214);
  box(f,m.tyre,0,.581,.076,2*h-1.18,.266,.342);
  box(f,m.shell,0,1.017,.119,2*h-1.4,.153,.096);
  box(f,m.honey,0,1.315,-.019,2*h-1.198,.048,.051);
  for (const side of sides) {
    const end=h-.41;
    const rear=w-.279;
    rail(f(side*2.384,deck,rear),f(side*end,deck,rear),1.15,2.52,m.shell,undefined,false);
    rail(f(side*end,deck,rear),f(side*end,deck,.344),1.15,2.66,m.shell,undefined,false);
    rail(f(side*end,deck,.344),f(side*1.391,deck,.344),1.08,2.45,m.steel,m.clear);
    const u=side*(h-2.2);
    box(f,m.slate,u,deck+.054,1.01,1.266,.109,.684);
    for (const dx of [-.315,.315]) drum(f,m.tyre,u+dx,deck+.261,1.01,.149,.353,.189,6);
    box(f,m.tyre,u,deck+.471,1.01,1.081,.121,.315);
    // A sliding pile collar keeps the floating platform clear of the quay
    // without tying the sloping ramp to the steel pile.
    drum(f,m.slate,side*(h-2.71),1.92,w+.568,.316,4.761,.316,10);
    drum(f,m.shell,side*(h-2.71),4.446,w+.568,.111,.345,.334);
    box(f,m.steel,side*(h-2.71),1.066,w+.28,1.167,.372,1.633);
    box(f,m.brass,side*(h-2.71),deck+.962,w+.563,.685,.154,.682);
    const count=Math.floor(size/11);
    for (let j=0;j<count;++j) {
      const x=side*(2.311+j*(h-3.58)/(count-1));
      box(f,m.tyre,x,.779,-.125,.384,1.244,.459);
    }
  }
  if (!occupied) {
    rail(f(-1.355,deck,.344),f(1.355,deck,.344),1.08,3,m.steel,m.clear);
  } else {
    // A hinged brow crosses the fenders to the open midships door.
    const a=f(-1.272,deck+.046,.466), b=f(1.272,deck+.046,.466);
    const c=f(-1.184,cabin+.04,-1.421), d=f(1.184,cabin+.04,-1.421);
    spanDeck(g,m.silver,[a,c],[b,d],.131);
    for (const [p,q] of [[a,c],[b,d]]) {
      rail(p,q,.999,2.612,m.steel,m.clear);
      line(p,q,m.brass,.101,.022);
    }
  }
  for (const side of sides) {
    const u=side*(h-3.31);
    const d=w*.55;
    drum(f,m.steel,u,deck+2.009,d,.057,4.033,.117);
    box(f,m.navy,u,deck+4.03,d,.491,.169,.542);
    box(f,m.white,u,deck+3.942,d,.441,.045,.491);
  }
}

export function buildBerth(port: Port, berth: Berth, occupied: boolean) {
  linkspan(port,berth);
  landingStage(port,berth,occupied);
  entrance(port,berth);
}
