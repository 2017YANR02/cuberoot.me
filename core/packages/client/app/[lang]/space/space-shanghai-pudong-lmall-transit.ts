import { type Batch, type Frame, type Shop, signs } from './space-shanghai-pudong-lmall-kit';
import { bankHalf, deck, express, expressCut, shortBank } from './space-shanghai-pudong-lmall-levels';

// Joined folded treads avoid coplanar box ends. Non-moving flights double
// as real pedestrian stairs. The pale alloy return wraps under the truss.
function flight(k: Shop, f: Frame, run: number, rise: number) {
  const {m}=k, {p,line,box}=f;
  const count=Math.ceil(rise/.18);
  const half=.647, dy=rise/count, dz=run/count;
  for (let i=0;i<count;i++) {
    const a=i*dz,b=(i+1)*dz,t=(i+1)*dy;
    m.frame.quad(p(-half,t-dy,a),p(-half,t,a),p(half,t,a),p(half,t-dy,a));
    const strip=(mat: Batch,l: number,r: number) =>
      mat.quad(p(-half,t,l),p(-half,t,r),p(half,t,r),p(half,t,l));
    strip(m.brass,a,a+.019);
    strip(m.bright,a+.019,b);
  }
  for (const side of signs) {
    const plane = (mat: Batch, x: number, base: number, top: number, a=0,b=run) => {
      const l=p(x,base+a*rise/run,a), r=p(x,base+b*rise/run,b);
      const L=p(x,top+a*rise/run,a), R=p(x,top+b*rise/run,b);
      if (side>0) mat.quad(l,L,R,r);
      else mat.quad(l,r,R,L);
    };
    const rim=.733*side, beam=.895*side;
    plane(m.clear,rim,.08,1.076);
    plane(m.sky,beam,-.836,.068);
    plane(m.ink,-half*side,-.017,.19);
    plane(m.ice,beam+side*.002,.068,.117);
    line(m.frame,[rim,.123,0],[rim,rise+.123,run],.199,4,.18);
    line(m.ink,[rim,1.071,0],[rim,rise+1.071,run],.095,4,.082);
    line(m.sky,[beam,-.814,0],[beam,rise-.814,run],.071,4,.104);
    for (const [z,y,d] of [[0,0,-1],[run,rise,1]]) {
      box(m.frame,rim,y+.117,z+d*.351,.204,.215,.713);
      box(m.ink,rim,y+1.074,z+d*.284,.098,.084,.621);
      const a=z+d*.565,b=z+d*.834;
      line(m.ink,[rim,y+1.07,a],[rim,y+.807,b],.092,4,.077);
      line(m.ink,[rim,y+.807,b],[rim,y+.374,b],.092,4,.077);
      line(m.ink,[rim,y+.374,b],[rim,y+.177,a],.092,4,.077);
      m.clear.quad(p(rim,y+.11,z),p(rim,y+1.04,z),p(rim,y+1.04,a),p(rim,y+.11,a));
      m.clear.quad(p(rim,y+.11,a),p(rim,y+1.04,a),p(rim,y+.807,b),p(rim,y+.374,b));
    }
  }
  m.ceiling.quad(p(-.895,-.835,0),p(.895,-.835,0),p(.895,rise-.835,run),p(-.895,rise-.835,run));
}

// Horizontal barriers guard the portions of the long through-cut which
// have no boarding point. At 5F the southern end remains open.
function guard(k: Shop, f: Frame, a: number, b: number, ends: [number,number,number][]) {
  const {m}=k,{box,p}=f;
  for (const d of signs) {
    const x=d*(bankHalf+.038);
    m.clear.quad(p(x,.038,a),p(x,1.116,a),p(x,1.116,b),p(x,.038,b));
    box(m.bright,x,1.127,(a+b)/2,.084,.063,b-a);
    box(m.frame,x,.063,(a+b)/2,.109,.124,b-a+.021);
  }
  for (const [z,left,right] of ends) {
    f.sheet(m.clear,left,right,.035,1.119,z);
    box(m.bright,(left+right)/2,1.127,z,right-left+.08,.064,.082);
    box(m.frame,(left+right)/2,.063,z,right-left+.09,.123,.105);
  }
}

export function circulation(k: Shop) {
  const {spacing,x,start,end}=shortBank;
  const run=end-start;
  for (let n=1;n<10;n++) {
    const y=deck(n),rise=deck(n+1)-y;
    // The first pair extends 2.2 m under the tall first-floor soffit.
    const extra=n===1?2.2:0;
    for (const d of signs) {
      flight(k,k.frame(x+d*spacing/2,y,d>0?start-extra:end+extra,d>0?0:Math.PI),run+extra,rise);
    }
  }
  // At a change of storey the two short escalators at each end meet
  // side-by-side. On 10F guard the unused halves of the two landings.
  for (let n=2;n<=10;n++) guard(k,k.frame(x,deck(n),0),start,end,
    n===10 ? [[start,0,bankHalf],[end,-bankHalf,0]] : []);
  const e=express;
  for (const d of signs) {
    flight(k,k.frame(e.x+d*e.spacing/2,deck(1),e.start),e.end-e.start,deck(5)-deck(1));
  }
  for (let n=2;n<=5;n++) {
    const [a,b]=expressCut(n);
    const ends: [number,number,number][]=[[a,-bankHalf,bankHalf]];
    if (n<5) ends.push([b,-bankHalf,bankHalf]);
    guard(k,k.frame(e.x,deck(n),0),a,b,ends);
  }
}
