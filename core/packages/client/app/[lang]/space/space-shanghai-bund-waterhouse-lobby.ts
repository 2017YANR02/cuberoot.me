import {
  across, fourth, front, grade, pair, pi, second, southRoof, southRoom, third, type Face, type Hotel,
} from './space-shanghai-bund-waterhouse-kit';
import type { Vec3 } from './space-state';

// The light hanging in the old concrete void has a turned white spindle and
// eight scrolling arms. Keep the cable visible all the way to the joist.
function chandelier(k:Hotel) {
  const {m,beam,drum}=k;
  const x=26.34,z=-5.09;
  beam(m.iron,[x,5.747,z],[x,fourth-.36,z],.017,6);
  const p=[[4.172,.028],[4.292,.054],[4.354,.028],[4.44,.085],[4.51,.125],[4.614,.108],
    [4.698,.192],[4.83,.183],[4.912,.125],[5.122,.114],[5.231,.168],[5.361,.126],
    [5.53,.055],[5.624,.094],[5.716,.027]];
  for(let i=1;i<p.length;i++){
    const [y,r]=p[i-1],[v,s]=p[i];
    drum(m.milk,x,(y+v)/2,z,r,v-y,front,s,12,true);
  }
  for(const y of [4.137,5.773]){
    m.milk.chain(Array.from({length:12},(_,i)=>[x+.049*Math.cos(i*pi/6),y+.069*Math.sin(i*pi/6),z]),.021,4,true);
  }
  for(let i=0;i<8;i++) {
    const f=across(x,z,i*pi/4), y=5.136+.225*(i%2);
    const arm:Vec3[]=[[.107,4.711,0],[.237,4.606,0],[.369,4.625,0],[.447,4.706,0],[.451,4.801,0],
      [.448,y-.336,0],[.483,y-.178,0],[.58,y-.143,0],[.664,y-.179,0],[.707,y-.237,0],
      [.768,y-.229,0],[.803,y-.131,0],[.809,y,0]];
    for(let j=1;j<arm.length;j++) beam(m.milk,arm[j-1],arm[j],.043,6,f);
    beam(m.milk,[.106,4.838,0],[.272,4.937,0],.046,6,f);
    beam(m.milk,[.272,4.937,0],[.443,4.776,0],.043,6,f);
    drum(m.milk,.808,y,0,.036,.066,f,.078,8);
    drum(m.milk,.808,y+.097,0,.031,.139,f,.031,8,true);
    drum(m.lamp,.808,y+.194,0,.029,.064,f,.037,8,true);
    drum(m.lamp,.808,y+.28,0,.037,.116,f,.006,8,true);
  }
}

export function readingLamp(k:Hotel,x:number,b:number,z:number,r=.167) {
  const {m,beam,drum}=k;
  for(let j=0;j<3;j++) {
    const a=2*pi*j/3;
    beam(m.seam,[x+r*.65*Math.cos(a),b,z+r*.65*Math.sin(a)],[x,b+r*1.531,z],r*.177,4);
  }
  drum(m.bronze,x,b+r*1.423,z,.037,.176,front,.031,8);
  drum(m.shade,x,b+r*2.117,z,r,1.23*r,front,.731*r,14,true);
  drum(m.lamp,x,b+r*1.657,z,r*.731,.028,front,r*.731,10);
}

// The architects kept sections of the damaged substrate behind protective
// glass. Here the edge of the old brick is visible through the lime coat.
// Within the opening a few horizontal lengths of lath still cover the brick.
function protectedPlaster(k:Hotel,f:Face) {
  const {m,box,pane,beam,scar}=k;
  const l=5.767, r=8.422, b=1.302, t=3.149;
  scar(m.infill,f,7.103,2.21,.009,2.357,1.91,54);
  scar(m.soot,f,7.328,2.346,.013,1.877,1.711,43);
  scar(m.brick,f,7.229,2.359,.019,1.722,1.638,41);
  for(let i=0;i<9;i++){
    const u=6.624+(i%2)*.117, y=2.037+.077*i;
    const n=i===0||i===8?2:4;
    for(let j=0;j<n;j++){
      const x=u+.248*j;
      box((j+2*i)%5?m.brick:m.rust,x+.123,y,.016,.237,.065,.025,f);
    }
  }
  for(const [u,v,y] of [[6.181,6.942,2.472],[6.165,6.87,2.391],[6.186,6.67,2.305],
    [6.199,6.816,2.217],[6.207,6.765,2.13],[6.257,6.554,2.044]]){
    box(m.timber,(u+v)/2,y,.034,v-u,.052,.019,f);
    box(m.soot,u+.057,y,.045,.015,.014,.009,f);
  }
  scar(m.lime,f,6.131,2.289,.049,.357,1.403,25);
  scar(m.infill,f,7.808,2.165,.033,.394,.624,24);
  pane(m.clear,f,l,r,b,t,.093);
  for(const x of [l+.056,r-.056])for(const y of [b+.053,t-.053])
    beam(m.nickel,[x,y,0],[x,y,.116],.048,8,f);
  box(m.iron,(l+r)/2,b,.086,r-l,.017,.032,f);
  box(m.iron,(l+r)/2,t,.086,r-l,.017,.032,f);
}

function counter(k:Hotel) {
  const {m,box,wall,scar,beam}=k;
  const f=across(22.35,0,-pi/2);
  // Two openings are stacked above the same point on the reception counter.
  // The upper room gets a real view into the lobby, above the staff door.
  wall(f,.33,9.28,grade,southRoof,.209,m.render,[
    [.444,1.853,grade,2.708],[4.11,5.215,grade,2.635,m.milk],
    [.518,1.87,southRoom,southRoom+2.353,m.walnut],[4.057,5.344,5.117,7.733,m.clear],
  ],m.plaster);
  for(const y of [2.642,5.097,7.763]) box(m.milk,4.708,y,.031,1.361,.084,.133,f);
  for(const x of [4.048,5.357]) box(m.milk,x,6.425,.031,.079,2.714,.123,f);
  box(m.plaster,2.96,1.552,.061,1.631,2.598,.132,f);
  box(m.bronze,5.023,1.336,.016,.111,.044,.068,f);
  box(m.render,23.972,.751,-4.969,.879,1.022,6.372);
  box(m.lime,23.976,1.257,-4.965,.894,.081,6.416);
  box(m.soot,24.415,.314,-4.968,.042,.118,6.331);
  box(m.rust,24.012,1.319,-6.703,.93,.05,2.876);
  box(m.seam,23.996,1.355,-6.703,.902,.026,2.849);
  for(const z of [-2.12,-3.796,-4.241,-7.766])
    readingLamp(k,24.087,z<-5?1.369:1.298,z);
  box(m.iron,24.032,1.407,-6.626,.227,.064,.354);
  beam(m.iron,[24.041,1.446,-6.626],[24.037,1.578,-6.626],.048);
  k.soft(m.iron,24.051,1.607,-6.631,.063,.318,.47,.022,front,0,-.199);
  box(m.bronze,23.946,1.386,-5.643,.34,.031,.174);
  box(m.milk,23.944,1.408,-5.658,.118,.021,.135);
  // Irregular islands of old lime, exposed bricks, and original beam scars.
  for(const [x,y,w,h] of [[2.91,4.266,1.73,1.413],[3.18,6.82,1.42,1.431],
    [6.87,3.47,2.524,1.378],[7.51,6.86,2.717,1.314],[2.11,9.112,2.38,1.53],
    [4.738,8.545,1.895,.782],[1.105,3.742,1.08,.648],[3.114,2.887,1.25,.603]]){
    scar(m.soot,f,x,y,.012,w,h,26);
    scar(m.lime,f,x-.219,y+.117,.016,w*.53,h*.71,23);
  }
  for(const [x,y,w,h] of [[4.71,3.363,.733,.33],[8.279,7.245,1.192,.249],[5.858,7.73,.796,.21],[2.624,5.176,.831,.224]]){
    scar(m.soot,f,x,y,.023,w*1.377,h*1.37,19);
    scar(m.brick,f,x,y,.026,w,h,16);
    for(let i=0;i<3;i++) box(m.brick,x+(i-1)*w*.286,y,.036,w*.284,h*.322,.05,f);
  }
  for(let j=0;j<26;j++) {
    const x=.766+j*.303;
    if((x>3.9&&x<5.489)||(x<1.981&&j%2!==0))continue;
    const y=j%2===0?7.486:4.69;
    scar(j%3?m.infill:m.lime,f,x,y,.019+(j%5)*.003,.037+.034*(j%3),.231+(j%5)*.101,17);
  }
  for(const y of [3.402,3.511]) box(m.soot,4.662,y,.004,8.86,.046,.013,f);
  for(const [a,b] of [[.346,3.991],[5.414,9.107]]) box(m.soot,(a+b)/2,7.005,.004,b-a,.046,.013,f);
  protectedPlaster(k,f);
  // The weathering steel sits inboard of the retained wall. Close the
  // offset above the room window with the original concrete ring beam.
  box(m.soot,22.407,southRoof-.01,-4.736,.349,.156,9.042);
  // The black spot is the small half-dome security camera on a steel bracket.
  box(m.iron,2.039,2.807,.126,.031,.038,.251,f);
  k.drum(m.soot,2.04,2.795,.226,.053,.116,f,.084,8);
  for(const x of [22.62,24.661,27.433,29.117]) {
    box(m.iron,x,5.177,-8.844,.135,9.923,.161);
    box(m.iron,x,5.188,-8.756,.203,9.928,.036);
  }
  box(m.iron,26.011,3.348,-8.776,7.12,.119,.134);
  const end=across(22.35,-8.94);
  for(const [x,y,w,h] of [[.886,4.416,1.342,1.671],[.844,6.423,1.244,.362],[2.311,4.138,1.417,.237],
    [3.406,5.732,2.467,2.523],[4.143,6.193,1.72,.981],[5.51,7.733,.411,1.759],[4.937,8.09,.192,.64]]){
    scar(m.render,end,x,y,.009,w,h,48);
    scar(m.infill,end,x-.055,y+.068,.014,w*.673,h*.843,29);
    scar(m.soot,end,x+.063,y-.047,.019,w*.33,h*.553,24);
  }
  for(let j=0;j<29;j++){
    const x=.341+(j*.835264%1)*5.32, y=3.749+((j*.614)%1)*4.222;
    scar(j%3===1?m.render:m.infill,end,x,y,.023+j*.00032,.047+(j%4)*.073,.101+(j%5)*.127,12);
  }
  for(const x of [.245,2.311,3.722,5.29]){
    const a=x<1.2?3.569:4.478;
    hairlineCrack(k,end,x,a);
  }
  box(m.iron,26.313,.253,-.719,2.804,.024,.781);
  box(m.bronze,26.326,.27,-.349,2.792,.014,.024);
}

function hairlineCrack(k:Hotel,f:Face,x:number,y:number) {
  const q=(j:number,s:number)=>{
    const a=Math.cos(2.14*j+x*1.63), b=Math.cos(1.87*j+x*.97);
    return f(x+.062*a+.069*b+s*(.004+.003*b),y+.179*j,.037);
  };
  for(let j=0;j<9;j++) k.m.soot.quad(q(j,-1),q(j,1),q(j+1,1),q(j+1,-1));
}

function suspendedGalleries(k:Hotel) {
  const {m,box,beam,wall}=k;
  // The white walkway is a wedge in plan and a ramp in elevation. Both
  // edges meet the two inherited floor levels without a hidden threshold.
  const w=22.35, e=29.053, high=southRoom, low=second;
  const p:[number,number,number]=[w,high,-.347], q:[number,number,number]=[w,high,-1.867];
  const r:[number,number,number]=[e,low,-2.513], s:[number,number,number]=[e,low,-.347];
  const lift=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];
  m.lime.quad(p,s,r,q);
  m.plaster.quad(lift(p,-.249),lift(q,-.249),lift(r,-.249),lift(s,-.249));
  m.plaster.quad(lift(q,-.251),lift(q,1.054),lift(r,1.054),lift(r,-.251));
  const a:Vec3=[w,high,-1.758], b:Vec3=[e,low,-2.405];
  m.plaster.quad(a,b,lift(b,1.054),lift(a,1.054));
  m.plaster.quad(lift(q,1.054),lift(a,1.054),lift(b,1.054),lift(r,1.054));
  m.plaster.quad(lift(r,-.251),lift(r,1.054),lift(b,1.054),lift(b,-.251));
  beam(m.nickel,lift(a,1.061),lift(b,1.061),.039);
  // Return down the open side of the atrium. Leave a clear passage to the
  // landing at the far end. The upper gallery uses a vertical steel screen.
  box(m.lime,29.8365,second-.122,-4.8135,1.567,.244,8.933);
  box(m.plaster,29.111,second+.408,-5.842,.119,1.319,6.674);
  box(m.nickel,29.146,second+1.078,-5.844,.043,.039,6.68);
  box(m.iron,29.834,third-.127,-4.81,1.579,.254,8.912);
  box(m.seam,29.845,third+.017,-4.831,1.566,.048,8.893);
  for(const y of [third-.155,fourth-.461]) box(m.iron,29.038,y,-4.719,.126,.199,8.796);
  for(let i=0;i<53;i++) {
    const z=-.493-i*.161;
    box(m.iron,29.013,8.463,z,.064,3.043,.028);
  }
  for(let j=0;j<5;j++) {
    const z=-.594-j*1.985;
    box(m.iron,29.836,third-.331,z,1.621,.18,.134);
    box(m.iron,29.813,third-.216,z,1.626,.121,.198);
    k.drum(m.lamp,29.846,second-.266,z,.066,.033,front,.066,10);
  }
  for(const x of [22.713,28.818]) {
    box(m.iron,x,5.294,-.494,.172,10.098,.168);
    box(m.iron,x,5.294,-.367,.296,10.098,.095);
  }
  for(const z of [-.813,-2.983,-5.164,-7.346,-8.672]) {
    box(m.soot,26.454,9.904,z,8.187,.563,.264);
    box(m.iron,26.41,9.744,z,8.03,.126,.282);
    for(const x of [23.372,27.648]) k.drum(m.lamp,x,9.672,z,.068,.033,front,.068,10);
  }
  box(m.iron,26.37,9.62,-5.074,.313,.21,.274);
  box(m.lamp,26.411,3.433,-.507,4.421,.048,.077);
  box(m.iron,26.411,3.48,-.487,4.556,.065,.136);
  const side=across(30.62,-9.28,pi/2);
  // Passage into the lounge, then the door across to the corner room above.
  wall(side,0,8.951,grade,fourth,.191,m.lime,[
    [.178,3.826,grade,3.279],[4.541,6.396,grade,2.692,m.nickel,2],
    [.19,3.561,second,6.647],[4.541,6.396,second,6.233,m.nickel,2],
    [.19,3.561,third,9.917],[4.541,6.396,third,9.636,m.nickel,2],
  ]);
  for(const y of [grade,second,third]){
    box(m.iron,6.61,y+1.315,.011,.134,.351,.026,side);
    k.drum(m.lamp,5.48,y+2.667,.018,.047,.091,side,.047,8);
  }
  box(m.soot,31.63,5.252,-3.088,1.644,10.017,5.148);
  box(m.lime,31.62,5.304,-5.661,1.874,10.124,.112);
  box(m.lamp,29.141,3.249,-5.784,.046,.039,6.429);
  box(m.iron,29.165,3.284,-5.785,.101,.064,6.461);
}

function mainStair(k:Hotel) {
  const {m,box,beam}=k;
  box(m.soot,28.389,7.202,-18.06,.128,13.993,5.249);
  box(m.lime,31.592,7.236,-18.062,.126,14.066,5.186);
  box(m.render,29.986,7.29,-20.661,3.087,14.155,.173);
  for(const y of [grade,second,third]) {
    const rise=.17, depth=.31;
    const mid=y+1.7;
    box(m.soot,29.987,mid-.117,-19.61,3.086,.234,1.943);
    for(const side of pair) {
      const x=29.99+side*.771;
      for(let i=0;i<10;i++){
        const z=-15.54-(i+.5)*depth;
        const top=side<0?y+rise*(i+1):y+3.4-rise*(i+1);
        box(m.render,x,top-.091,z,1.539,.182,depth);
        box(m.soot,x,top-.029,z-side*.139,1.536,.052,.035);
        if(i%3===0) box(m.iron,29.99+side*.058,top+.459,z,.025,.94,.025);
      }
      const a=side<0?y+.987:y+4.24, b=mid+.873;
      beam(m.walnut,[29.99+side*.058,a,-15.57],[29.99+side*.058,b,-18.697],.062,6);
      beam(m.soot,[x,y+(side<0?-.058:3.162),-15.539],[x,mid-.113,-18.594],.137);
      box(m.lamp,x,mid+.681,-20.557,.412,.119,.048);
    }
    for(const dz of [-19.083,-20.183]) box(m.soot,29.989,mid-.23,dz,3.079,.276,.176);
  }
  // A balustrade protects the top of the final up-flight on level four.
  box(m.lime,29.219,fourth+.456,-15.494,1.556,.977,.128);
  box(m.iron,29.219,fourth+.964,-15.49,1.574,.044,.179);
}

export function hotelLobby(k:Hotel) {
  counter(k); suspendedGalleries(k); chandelier(k); mainStair(k);
  k.box(k.m.plaster,22.245,(grade+southRoof)/2,-9.21,.209,southRoof-grade,.14);
}
