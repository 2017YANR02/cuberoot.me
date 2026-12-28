import { at, coreAxis, turn, type Dining } from './space-shanghai-pearl-dining-kit';
import type { Vec3 } from './space-state';

const top = .755;
const seatY = .458;
function chair(k:Dining) {
  const {m,rect,cap,sides}=k;
  // Tapered feet and an open horseshoe back, bowing away from the seat.
  for(const x of [-1,1])for(const z of [-1,1]) {
    sides(m.ash,rect(x*.201,0,z*.212,.03,.032),rect(x*.183,.405,z*.179,.043,.041));
  }
  const seat=rect(0,seatY,-.008,.456,.438);
  sides(m.leather,rect(0,.402,-.008,.427,.404),seat);
  cap(m.leather,seat);
  const profile=[
    [-.219,.444,-.17,.445,.167],[-.251,.727,-.201,.708,.164],
    [-.218,.842,-.151,.784,.187],[0,.878,0,.808,.231],
    [.218,.842,.151,.784,.187],[.251,.727,.201,.708,.164],
    [.219,.444,.17,.445,.167],
  ];
  let last:Vec3[]|undefined;
  for(const [x,y,u,v,z] of profile) {
    const bend:Vec3[]=[[x,y,z-.022],[u,v,z-.022],[u,v,z+.022],[x,y,z+.022]];
    if(last)sides(m.ash,last,bend);
    last=bend;
  }
}

function banquette(k:Dining) {
  const {m,box,rect,sides,cap}=k;
  box(m.ash,0,.175,.003,1.39,.35,.466,0);
  for(const s of [-1,1]){
    box(m.leather,s*.382,.402,-.016,.756,.112,.491,1);
    const lower=rect(s*.382,.424,.214,.756,.125), upper=rect(s*.382,1.094,.3,.756,.105);
    sides(m.wine,lower,upper);
    cap(m.wine,upper);
    box(m.ash,s*.782,.504,.004,.048,.319,.518,1);
    box(m.brass,s*.782,.67,.005,.049,.012,.504,1);
  }
}

// A linen place mat, raised china rim, folded napkin, paired cutlery and glass.
function setting(k:Dining,glass:boolean) {
  const {m,rect,circle,cap,quad,triangle,cylinder}=k;
  cap(m.mat,rect(0,top+.003,0,.545,.358));
  const dish=circle(-.02,top+.012,.013,.084,.084,10);
  const lip=circle(-.02,top+.024,.013,.114,.114,10);
  cap(m.china,dish);
  for(let j=0;j<10;j++) {
    const n=(j+1)%10;
    quad(m.china,dish[j],dish[n],lip[n],lip[j]);
  }
  for(const x of [.153,.172])cap(m.chrome,rect(x,top+.007,.013,.011,.232));
  // Folded diagonal facets read as two peaks at seated eye height.
  const v=(x:number,y:number,z:number):Vec3=>[x-.02,top+.013+y,z+.01];
  const h=v(-.041,.143,-.048), p=v(.067,.104,-.022);
  const a=v(-.062,0,.044), b=v(.06,0,.042), c=v(.053,0,-.056), d=v(-.053,0,-.054);
  triangle(m.wine,a,b,h); triangle(m.wine,b,p,h); triangle(m.wine,p,b,c);
  triangle(m.wine,d,h,p); triangle(m.wine,d,p,c); triangle(m.wine,d,a,h);
  if(glass) {
    cylinder(m.gem,-.172,top+.061,-.112,.032,.032,.114,8,0,1.24);
    cap(m.chrome,circle(-.172,top+.005,-.112,.037,.037,8));
  }
}

function square(k:Dining,index:number,booth:boolean) {
  const {m,place,box,cap,rect}=k;
  box(m.black,0,.027,0,.802,.054,.412,1);
  box(m.chrome,0,.38,0,.349,.66,.147,0);
  box(m.ash,0,top-.044,0,1.473,.042,.795);
  box(m.wood,0,top-.012,0,1.514,.024,.854,1);
  cap(m.brass,rect(0,top+.002,0,.014,.838));
  for(const sign of [-1,1]) {
    const heading=sign===1?0:Math.PI;
    if(booth)place(0,0,sign*.696,heading,()=>banquette(k));
    for(const u of [-.372,.372]) {
      if(!booth)place(u,0,sign*.663,heading,()=>chair(k));
      place(u,0,sign*.227,heading,()=>setting(k,index%3===0 || index%9===4));
    }
  }
  if(index%3===1) {
    box(m.black,0,top+.069,0,.158,.135,.082,1);
    box(m.mat,0,top+.154,.001,.136,.036,.013,1);
  }
}

function banquet(k:Dining) {
  const {station,place,m,cylinder}=k;
  cylinder(m.ash,0,.022,0,.46,.46,.044,16,1);
  cylinder(m.wood,0,.364,0,.264,.264,.64,14,0,1.22);
  cylinder(m.wood,0,top-.035,0,.986,.986,.07,32);
  cylinder(m.chrome,0,top+.02,0,.276,.276,.04,16,0);
  cylinder(m.glass,0,top+.054,0,.479,.479,.023,28);
  for(let i=0;i<10;i++) {
    station(i*turn/10,1.265,()=>place(0,0,0,-Math.PI/2,()=>chair(k)));
    station(i*turn/10,.764,()=>place(0,0,0,-Math.PI/2,()=>setting(k,true)));
  }
  cylinder(m.brass,0,.921,0,.068,.068,.198,10,1,.78);
  for(let i=0;i<10;i++) {
    const a=i*turn/10, y=1.135+.058*Math.cos(3*a);
    k.bar(m.green,[0,.995,0],at(.126,a,y),.009);
    station(a,.126,()=>cylinder(i%3?m.red:m.china,0,y,0,.045,.048,.07,6,3,1.15));
  }
  cylinder(m.red,0,1.153,0,.076,.073,.089,7);
}

// Two concentric rows of four-place tables surround the fixed buffet.
// Five four-tops give way to two ten-place dining rooms on the east side.
export function placeTables(k:Dining) {
  const {station}=k;
  for(let i=3;i<54;i++)
    station(coreAxis+(i+.5)*turn/54,20.06,()=>square(k,i,false));
  for(let i=2;i<36;i++)
    station(coreAxis+(i+.5)*turn/36,16.55,()=>square(k,i+54,i%5===2 || i%6===4));
  for(const a of [5,15])
    station(coreAxis+a*turn/360,19.21,()=>banquet(k));
}
