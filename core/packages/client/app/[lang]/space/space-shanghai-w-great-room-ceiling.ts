import type { Face } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import { radial, tau, type Events } from './space-shanghai-w-great-room-kit';
import { east, entry, great, greatHead, lines, mega, megaHead, rear, split, west, wingHead } from './space-shanghai-w-great-room-plan';

// A gilded ring cup, suspended concentric lantern and individual faceted
// glass drops. Larger recesses stay within the three operable wall bays.
function chandelier(k: Events,f: Face,h: number,r: number,pendant=false) {
  const {disc,m,batch,turned}=k;
  const n=pendant?16:20;
  const depth=pendant?1.387:.784, y=h-depth;
  disc(f(0,h-.042),r,.079,m.brass,n);
  disc(f(0,h-.093),r*.922,.037,m.black,n);
  turned(f(0,h),[[r*.824,-.105],[r*.904,-.174],[r*.971,-.181],[r*.976,-.074]],m.gold,n);
  turned(f(0,h),[[r*.773,-.113],[r*.829,-.161],[r*.868,-.161]],m.amber,n);
  disc(f(0,y+.123),r*.594,.192,m.brass,n,r*.531);
  disc(f(0,y+.027),r*.508,.042,m.pearl,n);
  disc(f(0,y-.006),r*.331,.044,m.gold,n);
  disc(f(0,y-.042),r*.169,.054,m.amber,10);
  for(let i=0;i<n;i++) {
    const t=tau*i/n, angle=.58*tau/n;
    if(i%4===0) batch(m.brass).strut(radial(f,r*.463,h-.082,t),radial(f,r*.496,y+.192,t),.042);
    const p=(a: number,d: number,z: number)=>radial(f,r*d,z,t+a);
    const base=y-.363-.202*Math.cos(5*t), a=p(-angle/2,.538,y+.131), b=p(angle/2,.538,y+.131);
    const c=p(0,.509,base), d=p(0,.59,y-.157);
    batch(m.gold).triangle(a,b,d);
    batch(i%3===1?m.amber:m.pearl).triangle(a,d,c);
    batch(m.mirror).triangle(d,b,c);
    if(i%2===1) {
      const j=p(0,.434,y-.246), o=p(0,.379,y-.563);
      batch(m.pearl).triangle(p(-angle,.326,y+.019),j,o);
      batch(m.amber).triangle(j,p(angle,.326,y+.019),o);
    }
  }
}

function showCeiling(k: Events) {
  const {m,box,batch}=k;
  for(const x of lines.slice(1,-1)) {
    box(great,[.164,.067,34.746],[x,greatHead-.032,(entry+rear)/2],m.black);
    for(const u of [-.055,.055])box(great,[.038,.027,34.716],[x+u,greatHead-.075,(entry+rear)/2],m.mirror);
  }
  for(let i=0;i<3;i++) {
    const a=lines[i], b=lines[i+1], x=(a+b)/2;
    for(const z of [-42.592,-31.63,-20.668])chandelier(k,at(great,x,z),greatHead,i===2?3.791:3.581);
    for(const z of [-47.783,-37.147,-26.111,-15.591]) {
      box(great,[b-a-.417,.122,.334],[x,greatHead-.059,z],m.mirror);
      box(great,[b-a-.472,.096,.203],[x,greatHead-.089,z],m.black);
      for(let j=-3;j<=3;j++) {
        const u=x+j*(b-a)/8;
        box(great,[.412,.049,.146],[u,greatHead-.151,z],j%2?m.pearl:m.gold);
      }
    }
    for(const sign of [-1,1]) {
      const u=x+sign*(b-a)*.393;
      for(const z of [-42.592,-31.63,-20.668]) {
        box(great,[.462,.112,9.232],[u,greatHead-.044,z],m.silk);
        for(const d of [-.248,.248])batch(m.brass).strut(great(u+d,6.123,z-4.616),great(u+d,6.123,z+4.616),.067);
        for(const v of [-3.91,3.91])box(great,[.269,.064,.497],[u,6.068,z+v],sign<0?m.blue:m.pink);
      }
    }
  }
}

function meetingCeiling(k: Events) {
  const {box,m}=k;
  const mid=(west+east)/2;
  box(mega,[21.821,.114,.175],[mid,megaHead-.052,split],m.black);
  for(const z of [split-7.025,split+7.025]) {
    for(const s of [-1,1]) {
      box(mega,[20.441,.187,.312],[mid,4.413,z+s*6.145],m.silk);
      box(mega,[20.264,.068,.086],[mid,4.294,z+s*6.06],m.amber);
      for(let i=-2;i<=2;i++) {
        const x=mid+i*3.912;
        box(mega,[.209,.107,5.568],[x,4.453,z+s*2.953],m.brass);
        for(let j=0;j<4;j++) {
          const v=z+s*(.659+j*1.492);
          box(mega,[.164,.053,.384],[x,4.384,v],m.black);
          box(mega,[.111,.026,.242],[x,4.349,v],m.pearl);
        }
      }
    }
  }
}

export function ceiling(k: Events) {
  showCeiling(k);
  meetingCeiling(k);
  for(const [x,z] of [[-6.041,-8.518],[5.847,-5.626],[20.307,-5.151],[31.476,-2.89],
    [41.46,-3.117],[48.853,-1.492],[59.267,-1.928],[66.419,-2.963]]) {
    chandelier(k,at(great,x,z),x<14.852?wingHead:greatHead,1.392,true);
  }
  for(const [x,z] of [[-6.263,-8.027],[4.518,-5.945],[10.956,-6.131],[-19.763,-29.514],[-19.845,-38.813]]) {
    chandelier(k,at(mega,x,z),megaHead,1.132,false);
  }
}
