import { localFace } from './space-shanghai-block';
import { lobby, sides, west, type Expo } from './space-shanghai-expo-center-kit';
import type { Vec3 } from './space-state';

// Civic auditorium in conference configuration. Song Yongmin and Zhang
// Kuisheng's acoustic section gives a 42 m fan, 39 m stage opening,
// 20 m deep platform, 50 m rear width and 22 m clear ceiling.
// https://m.fx361.com/news/2010/0210/13845032.html
const back = 40.8, apron = back+42, front = apron+20;
const rearLevel = lobby+3.68;
const spread = (x:number) => 25-(x-back)*5.5/42;
const crown = (x:number,z:number) => {
  const t=z/(Math.max(19.5,spread(x))-.16);
  return lobby+22-2.58*t*t-.00154*(x-72)**2;
};

function auditoriumShell(k:Expo) {
  const {m,box,slab,pane,sign}=k;
  // The two banks of stairs from the atrium lead straight into the
  // cross aisle, keeping the rise at the front of the room near zero.
  for(const s of sides) {
    const z=s*7.2;
    for(let i=0;i<22;i++) {
      const x=33+7.29*i/22;
      const y=lobby+(i+1)*3.68/22;
      k.tread(m.felt,x,x+7.29/22,z-1.83,z+1.83,y,y-lobby+.036);
      m.bronze.strut([x+.036,y+.006,z-1.81],[x+.036,y+.006,z+1.81],.018);
    }
    slab(m.felt,40.29,41.2,z-1.83,z+1.83,rearLevel,3.769);
    box(m.walnut,36.784,8.924,z,7.82,.247,3.784);
    for (const dz of [-1.856,1.856]) {
      box(m.oak,36.79,5.301,z+dz,7.604,7.178,.14);
      m.warm.strut([33.023,lobby+.288,z+dz*.953],[40.41,rearLevel+.288,z+dz*.953],.053);
      m.white.strut([33.1,8.761,z+dz*.922],[40.61,8.761,z+dz*.922],.075);
      m.bronze.strut([33,lobby+1.139,z+dz*.941],[40.298,rearLevel+1.139,z+dz*.941],.062,6);
    }
    box(m.walnut,33,6.491,z,.281,4.834,3.693);
    box(m.warm,32.852,4.076,z,.084,.076,3.775);
    for(const dz of [-1.733,1.733]) {
      const f=localFace(33.38,z+dz,0);
      pane(m.red,f,0,1.861,lobby+1.121,lobby+3.412,0);
      m.bronze.strut(f(.283,lobby+1.32,.091),f(.283,lobby+2.108,.091),.047);
    }
    sign(m.white,west,'红厅',z,5.474,-32.849,1.849,.886);
    sign(m.bronze,west,'RED HALL',z,4.684,-32.843,2.227,.317);
    for(let j=0;j<3;j++) box(m.white,34.81+2.04*j,8.775,z,.134,.077,2.211);
  }
  const segments=[[-25.01,-9.051],[-5.349,5.349],[9.051,25.01]];
  for (const [a,b] of segments) {
    box(m.walnut,33.23,5.24,(a+b)/2,.511,7.025,b-a);
    box(m.oak,40.617,5.241,(a+b)/2,.354,7.027,b-a-.012);
    const count=Math.floor((b-a)/.67);
    for(let j=0;j<count;j++) {
      const z=a+(j+.5)*(b-a)/count;
      m.oak.strut([32.926,lobby,z],[32.926,8.781,z],.196,4,.165);
    }
  }
  box(m.shell,36.843,15.664,0,7.921,13.694,50.13);
  box(m.metal,40.885,17.371,0,.121,2.167,34.017);
  for(let j=-8;j<=8;j++) box(m.bronze,41.01,17.375,j*1.977,.112,2.178,.068);

  // Coved ceiling facets follow the taper of the room. The nine light
  // bands bend down the side walls, leaving the balcony sightlines clear.
  for(let i=0;i<9;i++) {
    const start=back+(front-back)*i/9, end=back+(front-back)*(i+1)/9;
    const x=(start+end)/2;
    const ceiling=(u:number,v:number,offset=0):Vec3=>{
      const z=(Math.max(spread(u),19.5)-.158)*v;
      return [u,crown(u,z)+offset,z];
    };
    for(let j=0;j<18;j++) {
      const a=(j-9)/9,b=(j-8)/9;
      m.shell.quad(ceiling(start,a),ceiling(end,a),ceiling(end,b),ceiling(start,b));
      m.recess.quad(ceiling(start+.116,a,-.041),ceiling(start+.167,a,-.041),
        ceiling(start+.167,b,-.041),ceiling(start+.116,b,-.041));
      m.bronze.quad(ceiling(x-.349,a,-.052),ceiling(x+.344,a,-.052),
        ceiling(x+.344,b,-.052),ceiling(x-.349,b,-.052));
      m.white.quad(ceiling(x-.208,a,-.078),ceiling(x+.205,a,-.078),
        ceiling(x+.205,b,-.078),ceiling(x-.208,b,-.078));
      // Round pin spots recessed through the shell.
      for(const dx of [-2.14,2.14]){
        const sx=x+dx, sz=(a+b)*.5*(Math.max(19.5,spread(sx))-.158);
        const rim=(j:number,r:number,h:number):Vec3=>{
          const u=sx+r*Math.cos(j*Math.PI/3),z=sz+r*Math.sin(j*Math.PI/3);
          return [u,crown(u,z)-h,z];
        };
        for(let j=0;j<4;j++){
          m.recess.triangle(rim(0,.294,.047),rim(j+1,.294,.047),rim(j+2,.294,.047));
          m.warm.triangle(rim(0,.174,.069),rim(j+1,.174,.069),rim(j+2,.174,.069));
        }
      }
    }
    for(const sign of sides){
      const wall=(u:number,y:number,d=0):Vec3=>[u,y,sign*(Math.max(19.5,spread(u))-.152-d)];
      m.shell.quad(wall(start,lobby),wall(end,lobby),ceiling(end,sign,.07),ceiling(start,sign,.07));
      m.oak.quad(wall(start,lobby,.07),wall(end,lobby,.07),wall(end,7.121,.07),wall(start,7.121,.07));
      const top=ceiling(x,sign,0)[1];
      for(const dz of [-1.79,1.79]) {
        const u=x+dz, h=ceiling(u,sign,-.16)[1];
        m.bronze.strut(wall(u,7.094,.075),wall(u,h,.075),.115);
      }
      m.bronze.quad(wall(x-.344,7.102,.063),wall(x+.344,7.102,.063),wall(x+.344,top,.063),wall(x-.344,top,.063));
      m.warm.quad(wall(x-.143,7.272,.095),wall(x+.143,7.272,.095),wall(x+.143,top,.095),wall(x-.143,top,.095));
      for(const y of [lobby+.21,6.848,7.216,11.347,15.483]) {
        m.bronze.strut(wall(start,y,.096),wall(end,y,.096),.095);
      }
      // Splayed acoustic returns below the cream upper panels.
      for(let j=0;j<6;j++) {
        const u=start+j*(end-start)/6;
        m.walnut.quad(wall(u,2.053,.123),wall(u,6.843,.123),
          wall(u+.91,6.843,.208),wall(u+.91,2.053,.208));
      }
    }
  }
}

// The seats form shallow sweeps on each level. Span the common supports
// between aisle edges. Model the folded cushion and back individually.
function seating(k:Expo) {
  const {m,slab}=k;
  // Public fixed-seat inventory, distinct from nominal event capacity.
  // The exact distribution by row is estimated inside this tapered shell.
  // https://www.ztpiao.cn/cg3264.html
  const desks=[59,59,61,61,61,61,63,63,63,63,63,65,65,65,65,67]; // 1,004
  const stalls=[...desks,68,69,69,70,71,71,72,72,73,74,74,75]; // 1,862
  const dressCircle=[68,69,69,70,70,71,71,72,74]; // 634
  const upperCircle=[64,65,65,67,67]; // 328
  const seatRow=(x:number,y:number,total:number,tier:boolean,desk:boolean) => {
    const middle=total%2 ? 21 : 22, wings=(total-middle)/2;
    const outer=8.23+wings*(tier?.536:.55);
    const at=(u:number,z:number,h:number):Vec3=>[x+u+z*z*(tier?.0033:.00117),y+h,z];
    const banks=[[-outer,-8.23,wings],[-6.102,6.102,middle],[8.23,outer,wings]];
    for(const [a,b,seats] of banks) {
      const w=(b-a)/seats;
      const strip=(part:typeof m.felt,u:number,v:number,h:number,t:number)=>{
        part.quad(at(u,a,h),at(v,a,t),at(v,b,t),at(u,b,h));
      };
      strip(m.recess,-.185,.281,.344,.336);
      strip(m.recess,-.109,-.109,0,.361);
      if(desk) {
        strip(m.oak,.397,.724,.764,.764);
        strip(m.walnut,.706,.706,.76,.182);
        strip(m.bronze,.398,.398,.721,.759);
      }
      for(let j=0;j<seats;j++) {
        const z=a+(j+.5)*w, l=z-.459*w,r=z+.459*w;
        const ll=at(-.145,l,.357),lr=at(-.145,r,.357);
        const tl=at(-.255,l+.027,1.011),tr=at(-.255,r-.027,1.011);
        m.garnet.quad(ll,tl,tr,lr);
        m.garnet.quad(at(-.125,l,.439),at(.31,l,.439),at(.31,r,.439),at(-.125,r,.439),0,.42,1,.42);
        m.red.quad(at(.31,l,.439),at(.297,l,.339),at(.297,r,.339),at(.31,r,.439));
        m.walnut.quad(at(-.192,l,.633),at(.25,l,.631),at(.25,l,.358),at(-.127,l,.354));
        if (!tier) {
          m.garnet.quad(tl,at(-.35,l+.027,.984),at(-.35,r-.027,.984),tr,0,1,1,1);
          m.red.quad(at(-.35,l+.027,.984),at(-.232,l,.341),at(-.232,r,.341),at(-.35,r-.027,.984));
          m.bronze.quad(at(-.177,l,.639),at(.24,l,.639),at(.24,l-.039,.639),at(-.177,l-.039,.639));
        }
      }
    }
  };
  // Lower cross aisle under the balcony and two side aisles up to it.
  slab(m.felt,41.2,44.13,-24.55,24.55,rearLevel,3.684);
  const count=stalls.length, pitch=1.269;
  for(let j=0;j<count;j++){
    const x=44.13+(count-1-j)*pitch,y=lobby+(rearLevel-lobby)*j/count;
    const w=spread(x)-.234;
    k.tread(m.felt,x,x+pitch,-w,w,y,.252+(y-lobby));
    seatRow(x+.442,y,stalls[j],false,j<desks.length);
    for(const s of sides) {
      const z=s*7.19;
      m.warm.strut([x+pitch-.038,y+.007,z-.145],[x+pitch-.038,y+.007,z+.145],.019);
    }
  }
  // Upper tiers are curved cantilevered shells with an inset line of light.
  for (const [inventory,start,y] of [[dressCircle,53.01,8.945],[upperCircle,48.693,13.117]] as const) {
    const rows=inventory.length, rise=.306;
    const p=(z:number,d:number,h:number):Vec3=>[start+d+z*z*.0033,y+h,z];
    for(let i=0;i<22;i++) {
      const a=(i-11)*2.075,b=(i-10)*2.075;
      m.shell.quad([40.76,y-.579,a],[40.76,y-.579,b],p(b,.026,-.592),p(a,.026,-.592));
      m.shell.quad(p(a,.024,-.593),p(b,.024,-.593),p(b,.13,.423),p(a,.13,.423));
      m.glass.quad(p(a,.13,.423),p(b,.13,.423),p(b,.177,.912),p(a,.177,.912));
      m.bronze.strut(p(a,.13,.423),p(b,.13,.423),.079);
      m.warm.quad(p(a,.068,-.283),p(b,.068,-.283),p(b,.079,-.204),p(a,.079,-.204));
      m.bronze.strut(p(a,.177,.866),p(b,.177,.866),.121);
      for(const s of [.49,.819]) {
        const z=a+(b-a)*s;
        m.white.quad(p(z-.149,-1.451,-.602),p(z+.149,-1.451,-.602),
          p(z+.149,-1.74,-.602),p(z-.149,-1.74,-.602));
      }
    }
    for(let j=0;j<rows;j++) {
      const dx=-j*1.116, h=j*rise;
      for(let i=0;i<8;i++){
        const a=(i-4)*5.7,b=(i-3)*5.7;
        m.red.quad(p(a,dx,h),p(b,dx,h),p(b,dx-1.116,h),p(a,dx-1.116,h));
        m.walnut.quad(p(a,dx-1.116,h),p(a,dx-1.116,h+rise),p(b,dx-1.116,h+rise),p(b,dx-1.116,h));
      }
      seatRow(start+dx-.651,y+h,inventory[j],true,false);
    }
    const rear=start-rows*1.116;
    slab(m.walnut,40.806,rear+.09,-22.499,22.499,y+rows*rise,.233+rows*rise);
  }
}

function dais(k:Expo) {
  const {m,slab,box}=k;
  const stage=lobby+1.106;
  slab(m.oak,apron,front,-19.465,19.465,stage,1.129);
  for (const s of sides) {
    for(let i=0;i<7;i++){
      const x=apron-(7-i)*.365, y=lobby+(i+1)*1.106/7;
      k.tread(m.felt,x,x+.365,13.43*s-1.73,13.43*s+1.73,y,y-lobby+.045);
      m.bronze.strut([x+.058,y+.009,13.43*s-1.681],[x+.058,y+.009,13.43*s+1.681],.021);
    }
    for (let j=0;j<32;j++) {
      const z=s*(12.691+j*.207);
      m.red.quad([98.7,stage,z],[98.7,20.24,z],[98.1,20.24,z+s*.125],[98.1,stage,z+s*.125]);
      m.garnet.quad([98.1,stage,z+s*.125],[98.1,20.24,z+s*.125],
        [98.7,20.24,z+s*.207],[98.7,stage,z+s*.207]);
    }
    // Hangers fastened to the curved acoustic shell, with a rigid
    // spine linking the splayed loudspeaker modules.
    m.metal.strut([86.341,16.87,s*17.572],[86.341,crown(86.341,s*17.572)+.051,s*17.572],.133);
    m.metal.strut([86.562,16.721,s*17.572],[88.073,13.267,s*17.572],.177);
    for(let j=0;j<5;j++) {
      box(m.recess,86.341+j*.365,16.762-j*.846,s*17.572,.652,.788,.51);
    }
    box(m.walnut,84.257,stage+.538,s*9.719,.752,1.092,1.083);
    box(m.bronze,84.18,stage+1.116,s*9.719,.946,.083,1.174);
    for(const a of [-.24,.24]) m.metal.strut([83.976,stage+1.172,s*9.719+a],[84.276,stage+1.504,s*9.719+a],.036,6);
  }
  box(m.red,99.734,12.037,0,1.848,18.58,39.14);
  box(m.metal,98.34,10.377,0,.327,13.796,25.704);
  box(m.blue,98.148,10.377,0,.096,13.268,25.146);
  // Original abstract river graphic. No event-specific projection or logos.
  for(const [j,ink] of [m.bronze,m.white,m.glass,m.silver].entries()){
    const p=(i:number,h:number):Vec3=>{
      const z=12.47*(i/20-1);
      return [98.035-j*.016,7.236+.77*Math.sin(z*.37+j*.77)+.329*j+h,z];
    };
    for(let i=0;i<40;i++) ink.quad(p(i,0),p(i+1,0),p(i+1,.065+j*.025),p(i,.065+j*.025));
  }
  k.sign(m.white,west,'上海世博中心',0,12.109,-98.067,12.42,1.803);
  k.sign(m.silver,west,'SHANGHAI EXPO CENTER',0,10.29,-98.062,12.153,.722);
  for(let j=0;j<3;j++) {
    const x=85.73+j*2.119, w=14-j*1.584;
    const y=stage+j*.265;
    if (j) slab(m.felt,x-.864,x+1.167,-w-.414,w+.414,y,.261*j);
    box(m.oak,x,y+.761,0,.823,.098,w*2);
    box(m.walnut,x-.326,y+.43,0,.117,.666,w*2-.067);
    box(m.bronze,x-.395,y+.588,0,.028,.03,w*2-.09);
    for(let z=-w+.615;z<w;z+=1.089) {
      box(m.garnet,x+.87,y+.584,z,.24,.862,.666);
      box(m.shell,x-.132,y+.889,z,.122,.16,.386);
    }
  }
}

export function expoRedHall(k:Expo) {
  auditoriumShell(k);
  seating(k);
  dais(k);
}
