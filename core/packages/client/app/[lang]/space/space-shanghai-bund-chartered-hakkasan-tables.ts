import { both, pi, seq, type Finish, type Frame, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';
import { chair, banquette, crescent } from './space-shanghai-bund-chartered-hakkasan-seats';
import { basket, flowers, goblet, plant, setting, teapot, votive } from './space-shanghai-bund-chartered-hakkasan-service';
import { diningDrum, pendant } from './space-shanghai-bund-chartered-hakkasan-lighting';

function round(k:Room,x:number,z:number,r:number,h:number,finish:Finish) {
  const {m,cone,spin}=k;
  const n=r>1?34:20;
  spin([x,0,z],[[r*.571,.003],[r*.558,.062],[r*.277,.141],[r*.233,h-.108],[r*.438,h-.056]],m.lacquer,n/2);
  cone([x,.073,z],r*.531,.026,m.bronze,r*.492,n/2,true);
  cone([x,h-.053,z],r*.977,.036,m.gold,r*.986,n,true);
  cone([x,h-.023,z],r,.046,finish,r,n);
}

function riverTables(k:Room) {
  const {m,frame}=k;
  for (const x of [-11.347,-4.96,4.96]) {
    const z=2.458,r=.667,top=.751;
    const f=frame(x,z);
    crescent(k,f);
    round(k,x,z,r,top,m.stone);
    for(const s of both) {
      const a=pi+s*.584;
      const [u,,v]=f.at(.965*Math.sin(a),0,.965*Math.cos(a));
      chair(k,frame(u,v,-a),m.cream,true);
      setting(k,frame(x,z,-a),r,top);
      setting(k,frame(x,z,s*.736),r,top);
      pendant(k,x+s*.433,z+s*.216,2.444+s*.215,.141);
    }
    pendant(k,x+.169,z+.058,2.149,.192);
    flowers(k,f.at(-.101,top,-.078));
    votive(k,f.at(.149,top,-.127));
    if(x<0)goblet(k,f.at(.088,top,.149),true);
  }
  // A pair of small low tables either side of the centre window. The line
  // between them is left empty for the vista onto the opposite bank.
  for(const s of both) {
    const x=1.539*s,z=2.865;
    round(k,x,z,.341,.582,m.plum);
    goblet(k,[x-.063,.582,z+.093],true);
    votive(k,[x+.121,.582,z-.059]);
    chair(k,frame(x+s*.042,z+.583,-s*.33),m.mint,true);
  }
  plant(k,7.546,4.182);
  plant(k,-7.899,4.161);
}

function suiteTable(k:Room) {
  const {m,frame,cone,disc}=k;
  const x=11.347,z=4.194,r=1.342,top=.777;
  round(k,x,z,r,top,m.plum);
  for(const i of seq(10)) {
    const a=i*pi/5+.021;
    const chairX=x+1.647*Math.sin(a),chairZ=z+1.647*Math.cos(a);
    chair(k,frame(chairX,chairZ,-a),m.cream,true);
    setting(k,frame(x,z,-a),r,top,true);
  }
  // Dark service ring, thin glass turntable and a visible centre bearing.
  cone([x,.792,z],.237,.038,m.bronze,.213,20);
  cone([x,.821,z],.848,.021,m.crystal,.848,32);
  cone([x,.818,z],.852,.013,m.gold,.852,32,true);
  disc([x,.834,z],.298,m.blue,24);
  flowers(k,[x,.835,z],true);
  basket(k,[x-.519,.833,z-.154],0);
  basket(k,[x+.439,.833,z+.379],1);
  basket(k,[x+.132,.833,z-.514],2);
  teapot(k,frame(x-.401,z+.368,.527),.834);
  for(const s of both)votive(k,[x+.663*s,top,z-.68*s]);
  diningDrum(k,x,z);
  plant(k,9.174,1.559);
  plant(k,13.465,1.53);
  plant(k,13.621,7.156);
  // Cupboard by the pocket doors, with the attendant's second tea set.
  teapot(k,frame(10.56,8.254,.209),.948);
  for(const px of [9.792,10.034,10.276]) {
    cone([px,.995,8.293],.048,.091,m.china,.068,9,true);
    disc([px,1.025,8.293],.064,m.china,9);
  }
  for(const s of both) {
    const px=12.636+s*.357;
    for(const i of seq(3))cone([px,.967+i*.027,8.283],.117,.027,m.china,.161,12);
  }
}

function four(k:Room,f:Frame,tea:boolean) {
  const {m}=k;
  const h=.762;
  f.box(0,.047,0,1.038,.091,.593,m.lacquer);
  for(const s of both)f.box(s*.419,.384,0,.134,.676,.492,m.plum);
  f.box(0,.704,0,1.486,.069,.924,m.bronze);
  f.box(0,.741,0,1.514,.042,.959,m.lacquer);
  for(const s of both) {
    const [u,,v]=f.at(s*.386,0,.799);
    chair(k,k.frame(u,v,f.yaw),m.teal);
    for(const j of both) {
      const [x,,z]=f.at(s*.381,0,0);
      setting(k,k.frame(x,z,f.yaw+(j===1?pi:0)),.479,h,tea);
    }
  }
  const [x,,z]=f.at(0,0,-.951);
  banquette(k,k.frame(x,z,f.yaw),3,2.348,m.teal);
  if(tea) {
    const [u,,v]=f.at(0,0,-.284);
    teapot(k,k.frame(u,v,f.yaw),h);
  }
  else flowers(k,f.at(.012,h,.014));
  votive(k,f.at(0,h,.328));
}

function diningBays(k:Room) {
  for(const s of both)for(const i of [-1,0,1]) {
    const x=4.48*i,z=15.046+s*2.37;
    four(k,k.frame(x,z,s>0?pi:0),i===0);
    pendant(k,x+.148,z,2.237,.239,false);
    const [u,,v]=k.frame(x,z).at(-.011,0,.021);
    if(i===0)basket(k,[u,.762,v],s<0?0:2);
  }
}

export function dine(k:Room) {
  riverTables(k);
  suiteTable(k);
  diningBays(k);
}
