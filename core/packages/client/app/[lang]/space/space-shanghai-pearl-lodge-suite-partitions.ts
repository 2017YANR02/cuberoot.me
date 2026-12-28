import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import { suite, southEnd, eastEnd } from './space-shanghai-pearl-lodge-suite-plan';
import { cove, type Room } from './space-shanghai-pearl-lodge-suite-craft';

const {west,north,ceiling,shaft,sleeve,partition,jambs:[left,right]}=suite;

function corridor(k:Room) {
  const {m,box,trim,slab}=k;
  // Both returns meet a cylindrical jacket. Sink the cut ends 12 mm
  // into that lining, well outside the structural concrete.
  const east=(v:number):Point=>[shaft-Math.sqrt((sleeve-.012)**2-v*v),v];
  const south=(u:number):Point=>[u,shaft*Math.sin(pi/3)-Math.sqrt((sleeve-.012)**2-(shaft/2+u)**2)];
  const w=left-west-.04;
  box(m.plaster,left-w*.5,ceiling*.5,north,w,ceiling,.08);
  slab(m.plaster,[[right,north-.04],east(north-.04),east(north+.04),[right,north+.04]],0,ceiling);
  slab(m.plaster,[[west-.04,north-.04],[west+.04,north-.04],south(west+.04),south(west-.04)],0,ceiling);
  const westLength=southEnd-north-.082;
  trim(m.walnut,west+.049,.043,north+.039+westLength/2,.024,.086,westLength);
  trim(m.walnut,left-w*.5,.043,north+.048,w-.04,.086,.022);
  for(const [a,b] of [[west+.064,left-.071],[right+.071,eastEnd-.091]]) {
    trim(m.bronze,(a+b)*.5,.044,north-.05,b-a,.088,.02);
    trim(m.washed,(a+b)*.5,2.59,north-.044,b-a,.064,.014);
  }
  // The pocket jamb is clear from the stair landing to the wardrobe.
  const centre=(left+right)/2;
  box(m.plaster,centre,2.385,north,right-left,.53,.08);
  for(const s of both) {
    const x=s<0?left-.022:right+.022;
    trim(m.bronze,x,1.067,north,.047,2.134,.121);
    trim(m.gold,x-s*.021,1.052,north-.052,.011,2.104,.02);
    trim(m.washed,x+s*.033,1.086,north-.044,.026,2.172,.02);
  }
  trim(m.bronze,centre,2.098,north,right-left+.094,.048,.129);
  trim(m.gold,centre,2.122,north-.058,right-left+.119,.014,.011);
  trim(m.walnut,centre,.004,north,right-left,.008,.106);
  // Open leaf on the room side and a short lip with a recessed grip.
  trim(m.washed,left-.564,1.044,north+.072,1.167,2.058,.038);
  trim(m.bronze,left+.018,1.044,north+.081,.013,2.045,.049);
  trim(m.bronze,left-.063,1.006,north+.097,.046,.21,.014);
  trim(m.walnut,left-.063,1.006,north+.104,.026,.175,.003);
  trim(m.bronze,left-.02,2.117,north+.085,2.401,.067,.093);
  trim(m.glow,centre,2.089,north+.127,right-left+.037,.014,.01);
  trim(m.satin,left-.149,1.182,north-.052,.116,.173,.023);
  trim(m.piano,left-.149,1.205,north-.066,.099,.103,.007);
  trim(m.glow,left-.149,1.143,north-.071,.033,.008,.005);
}

function wetWall(k:Room) {
  const {m,trim,place}=k;
  const depth=Math.sqrt(6.705**2-partition**2);
  const a=2.596,b=3.668;
  for(const [lo,hi] of [[north+.04,a],[b,depth]]) {
    trim(m.plaster,partition,1.324,(lo+hi)/2,.088,2.648,hi-lo);
    trim(m.bronze,partition-.041,.047,(lo+hi)/2,.028,.094,hi-lo-.02);
  }
  trim(m.plaster,partition,2.431,(a+b)/2,.088,.438,b-a);
  trim(m.silver,partition,2.203,(a+b)/2,.129,.048,b-a+.092);
  trim(m.silver,partition,.012,(a+b)/2,.106,.022,b-a-.013);
  for(const side of [a,b])trim(m.silver,partition,1.104,side,.111,2.207,.027);
  // Two overlapping sliders park on the dry side of the WC return.
  place(partition-.062,0,a-.278,pi/2,()=>{
    for(let i=0;i<=1;i++) {
      k.pane(-i*.076,1.114,i*.038,.547,2.132);
      for(const s of both)trim(m.silver,s*.271-i*.076,1.113,i*.038,.016,2.147,.032);
      for(const y of [.061,2.175])trim(m.bronze,-i*.076,y,i*.038,.552,.032,.028);
    }
    trim(m.silver,.225,1.077,.026,.043,.192,.054);
    trim(m.piano,.225,1.077,.054,.022,.137,.008);
  });
  // The full-height mirror directly behind the grey lounge chair has
  // a pair of folded returns and a fine dark frame.
  place(partition-.045,0,4.681,pi/2,()=>{
    const outline=(a:number,b:number):Point[]=>[
      [-a,.221],[a,.221],[a,b-.164],[a-.007,b-.1],[a-.033,b-.045],
      [a-.079,b-.017],[a-.153,b],[-a+.153,b],[-a+.079,b-.017],
      [-a+.033,b-.045],[-a+.007,b-.1],[-a,b-.164],
    ];
    k.face(m.walnut,outline(.787,2.413),.023,.047);
    k.face(m.mirror,outline(.762,2.393),.048);
    for(const s of both) {
      trim(m.silver,s*.273,1.302,.049,.007,2.166,.011);
      place(s*.681,0,.049,-s*.153,()=>{
        trim(m.frost,s*.041,1.266,0,.078,2.067,.009);
        trim(m.silver,s*.082,1.27,.001,.011,2.04,.017);
      });
    }
    trim(m.bronze,0,.22,.038,1.592,.024,.043);
  });
}

function windowDetails(k:Room) {
  const {m,slab,rod,strip}=k;
  const polar=(angle:number,r:number):Point=>[r*Math.cos(angle),r*Math.sin(angle)];
  // The common shell supplies the glazing, dark uprights and sills.
  // Only the interior shadow gap, roller box and gathered fabric sit here.
  for(const [a,b,r] of [[31.29,55.29,6.372],[58.64,88.6,6.315]]) {
    const at=(t:number,radius:number)=>polar((a+t*(b-a))*pi/180,radius);
    const loop=(inner:number,outer:number)=>
      [...samples(15,t=>at(t,inner)),...samples(15,t=>at(t,outer)).reverse()];
    slab(m.plaster,loop(r,6.658),2.442,.207);
    slab(m.bronze,loop(r+.041,6.517),2.431,.014);
    slab(m.glow,loop(r+.028,r+.063),2.427,.014);
    slab(m.grey,loop(6.518,6.582),2.346,.101);
    slab(m.walnut,loop(6.511,6.589),2.337,.016);
    for(let j=0;j<4;j++) {
      const [x,z]=at(j/4,6.475),[X,Z]=at((j+1)/4,6.475);
      rod(m.silver,[x,2.404,z],[X,2.404,Z],.015,.015,false);
    }
  }
  for(const [centre,spread,waves] of [[86,5.08,8],[60.218,2.37,4]]) {
    const curtain=(u:number,high:boolean,reverse:boolean):[number,number,number]=>{
      const t=reverse?1-u:u;
      const a=(centre+(t-.5)*spread*(high?.887:1))*pi/180;
      const wave=2*pi*waves*t;
      const [x,z]=polar(a,6.435+.065*Math.sin(wave)+.014*Math.sin(2*wave+.448));
      return [x,high?2.417:.025+.014*(.6+.4*Math.cos(wave)),z];
    };
    for(const side of [false,true]) {
      // The reverse hem is 4 mm behind the front fabric.
      strip(m.grey,waves*8,(u,high)=>{
        const [x,y,z]=curtain(u,high,side);
        return [x+(side?.002:0),y,z+(side?.004:0)];
      });
    }
  }
}

export function partitions(k:Room) {
  corridor(k);
  wetWall(k);
  windowDetails(k);
  for(const [x,z] of [[2.792,2.484],[1.252,3.61],[.224,4.725],[2.757,5.018],[4.115,3.044],[4.432,4.192]])
    cove(k,x,z,x>4);
}
