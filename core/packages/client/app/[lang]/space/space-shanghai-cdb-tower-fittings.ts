import { IcosahedronGeometry } from 'three';
import { localFace, type Face, type Point } from './space-shanghai-block';
import { pair, pi, type CdbKit, type Paint } from './space-shanghai-cdb-tower-kit';
import type { Vec3 } from './space-state';

// The arecas in the entrance photos are clusters of long, bowed fronds.
// Sweep the pinnae away from the midrib to keep a readable silhouette at eye height.
export function areca(k:CdbKit,x:number,y:number,z:number,size:number,seed:number) {
  const {m,drum,batch} = k;
  const h=.53*size;
  drum(m.black,x,y+h*.5,z,size*.337,h,size*.253,12);
  drum(m.bronze,x,y+h*.933,z,size*.35,h*.089,size*.35,12);
  const leaf=batch(m.palm);
  for (let i=0;i<7;i++) {
    const yaw=seed+i*2.399, f=localFace(x,z,yaw);
    const scale=.84+.206*Math.cos(i*.815+seed);
    const blade=(t:number,across=0,reach=0,drop=0) => f(across*size,
      y+h+size*(scale*(2.27*t-1.53*t*t)-drop), size*((.264+1.066*t)*t*(1.48-scale)+reach));
    const spine=Array.from({length:6},(_,j)=>blade(j/5));
    leaf.chain(spine,.016*size);
    for (let j=0;j<5;j++) {
      const t=.241+.142*j;
      for(const s of pair) {
        const w=s*(.154+.088*Math.sin(t*pi));
        leaf.quad(blade(t),blade(t+.082),blade(t+.051,w*.82,.155,.063),blade(t+.074,w,.184,.16));
      }
    }
    leaf.triangle(blade(.814,-.042),blade(.803,.042),blade(1,0,.143,.08));
  }
}

export function smallPlant(k:CdbKit,x:number,y:number,z:number,s:number) {
  k.drum(k.m.flax,x,y+.11*s,z,.149*s,.222*s,.109*s,8);
  for(let i=0;i<8;i++) {
    const a=i*2.39;
    const f=localFace(x,z,a);
    const p=(t:number,u:number,d:number)=>f(s*u,y+s*t,s*d);
    k.batch(k.m.palm).quad(p(.185,0,0),p(.358,-.073,.12),p(.462+.094*Math.sin(a),0,.241),p(.355,.068,.11));
  }
}

export function downlight(k:CdbKit,x:number,y:number,z:number,r=.114) {
  const {m,batch}=k;
  // Thin recessed circles face down into the room.
  for(let i=0;i<8;i++) {
    const a=i*pi/4, b=(i+1)*pi/4;
    const p=(t:number,s:number):Vec3=>[x+s*r*Math.cos(t),y,z+s*r*Math.sin(t)];
    batch(m.dark).quad(p(a,1.23),p(b,1.23),p(b,1),p(a,1));
    batch(m.lamp).triangle([x,y,z],p(a,1),p(b,1));
  }
}

export function lift(k:CdbKit,x:number,y:number,z:number,turn:number) {
  const {bar,m}=k;
  const f=localFace(x,z,turn);
  bar(m.black,f,0,y+1.277,.015,2.19,2.562,.134);
  for (const s of pair) {
    bar(m.silver,f,s*.403,y+1.123,.097,.779,2.245,.064,false);
    bar(m.bronze,f,s*.911,y+1.17,.127,.173,2.343,.238,false);
    bar(m.gold,f,s*.102,y+2.434,.108,.038,.067,.046,false);
  }
  bar(m.bronze,f,0,y+2.293,.143,1.956,.094,.227,false);
  bar(m.bronze,f,1.244,y+1.158,.082,.167,.44,.085);
  bar(m.lamp,f,1.244,y+1.206,.129,.055,.054,.015,false);
  bar(m.silver,f,1.244,y+1.107,.129,.056,.055,.015,false);
}

// Short lofts give the upholstery a rolled edge and let the back lean.
// All four rings use the same vertex order, with the last one facing up.
function cushion(k:CdbKit, mat:Paint, f:Face, u:number, y:number, out:number,
  w:number, h:number, d:number, lean=0) {
  const skin=k.batch(mat);
  const a=w/2,b=d/2,c=Math.min(a*.31,b*.38,.052);
  const plan: Point[]=[[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]];
  const ring=(t:number,inset:number)=>plan.map(([x,z]) =>
    f(u+x*(1-inset/a),y+h*(t-.5),out+z*(1-inset/b)-lean*(t-.5)));
  const bevel=Math.min(.027,c*.73,h*.21), inset=bevel*.83;
  const rings=[ring(0,inset),ring(bevel/h,0),ring(1-bevel/h,0),ring(1,inset)];
  const base=rings[0], top=rings[3];
  for(let j=0;j<3;j++) {
    const lo=rings[j],hi=rings[j+1];
    for (let i=0;i<8;i++) {
      const next=(i+1)%8;
      skin.quad(lo[i],hi[i],hi[next],lo[next]);
    }
  }
  for(let i=1;i<7;i++) {
    skin.triangle(base[0],base[i],base[i+1]);
    skin.triangle(top[0],top[i+1],top[i]);
  }
}

export function chair(k:CdbKit,x:number,y:number,z:number,turn:number,cloth:Paint) {
  const {bar,m,batch}=k;
  const f=localFace(x,z,turn);
  cushion(k,cloth,f,0,y+.444,0,.553,.106,.518);
  cushion(k,cloth,f,0,y+.731,-.264,.527,.544,.086,.098);
  bar(m.black,f,0,y+.196,0,.102,.392,.103);
  bar(m.black,f,0,y+.386,.003,.316,.035,.298);
  bar(m.black,f,0,y+.509,-.255,.121,.219,.092);
  k.drum(m.silver,x,y+.137,z,.062,.153,.062,8);
  for (const side of pair) {
    bar(m.black,f,.283*side,y+.622,-.043,.046,.043,.368);
    batch(m.black).strut(f(.263*side,y+.44,-.04),f(.283*side,y+.622,-.04),.032);
    batch(m.silver).strut(f(0,y+.067,0),f(side*.236,y+.021,.235),.043);
    batch(m.silver).strut(f(0,y+.062,0),f(side*.236,y+.022,-.235),.043);
  }
}

// Low arms and an upholstered back wrap one or more seat cushions.
export function sofa(k:CdbKit,x:number,y:number,z:number,angle:number,count:number,mat:Paint) {
  const {m,bar,batch}=k;
  const f=localFace(x,z,angle), w=count*.676+.293;
  bar(m.wood,f,0,y+.184,0,w-.072,.113,.786);
  cushion(k,mat,f,0,y+.538,-.347,w,.637,.208,.061);
  for (const side of pair) {
    for (const q of pair)
      batch(m.bronze).strut(f((w/2-.132)*side,y,.286*q),f((w/2-.145)*side,y+.181,.277*q),.067);
    cushion(k,mat,f,side*(w/2-.079),y+.413,.052,.158,.393,.652);
  }
  for (let i=0;i<count;i++) {
    const u=(i-(count-1)/2)*.676;
    cushion(k,mat,f,u,y+.345,.079,.653,.213,.61);
    cushion(k,mat,f,u,y+.639,-.19,.647,.408,.126,.078);
    bar(m.bronze,f,u,y+.408,.386,.614,.012,.014,false);
  }
}

function avenueTree(k:CdbKit,x:number,z:number,height:number,seed:number) {
  const {m,g,batch}=k;
  k.drum(m.wood,x,height*.313+.22,z,.092,height*.633,.18,7);
  for(let i=0;i<9;i++) {
    const t=seed+i*2.39, f=localFace(x,z,t), u=(i===0 ? 0:.225+.045*Math.cos(i))*height;
    const h=(i===0 ? .94:.713+.083*Math.cos(5*t))*height;
    const at=f(u,h);
    batch(m.wood).strut(f(0,height*.406),at,.103,6);
    g.add(new IcosahedronGeometry(1,1).scale(.226*height,.226*height,.243*height).rotateY(t),i%3===1?m.leaf:m.palm,at);
  }
}

function flag(k:CdbKit,x:number,y:number,z:number) {
  const {m,batch}=k;
  // 30 by 20 construction grid. The four smaller stars face the first.
  const point=(u:number,v:number,edge=0):Vec3=>[
    x-.0988*u,y-.101*v-.0041*u+.055*Math.sin(.278*u),
    z-.021*u+.085*Math.sin(.411*u+.106*v)*Math.min(u*.43,1)-edge,
  ];
  for(let i=0;i<15;i++) {
    for(let j=0;j<5;j++) {
      const u=i*2,v=j*4;
      batch(m.red).quad(point(u,v),point(u+2,v),point(u+2,v+4),point(u,v+4));
    }
  }
  for (const [u,v,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]) {
    const start=r===3?-pi/2:Math.atan2(5-v,5-u);
    for (const side of pair) {
      const vertex=(i:number)=>{
        const a=start+i*pi/5, d=r*(i%2 ? .382 : 1);
        return point(u+d*Math.cos(a),v+d*Math.sin(a),.021*side);
      };
      for (let i=0;i<10;i++)batch(m.gold).triangle(point(u,v,.021*side),vertex(i),vertex(i+1));
    }
  }
}

export function cdbGarden(k:CdbKit) {
  const {m,g,drum,box}=k;
  // Keep the centre aisle open from the footway to the sliding doors.
  for (const [x,z,width] of [[-18.079,-44.22,3.511],[-11.56,-44.22,4.124],[7.77,-43.63,13.48]]) {
    box(m.grey,x,.369,z,width,.332,1.997);
    box(m.leaf,x,.73,z,width-.156,.631,1.852);
    const count=Math.ceil(width/2.36);
    for (let j=0; j<count; j++) {
      const t=(j-(count-1)/2)*(width-1.81)/(count-1), a=1.21+.35*Math.sin(x*j);
      g.add(new IcosahedronGeometry(1,1).scale(.962,.472*a,.834).rotateY(t),
        j%3?m.palm:m.leaf,[x+t,.972,z-.006]);
    }
  }
  for(let i=0;i<5;i++) {
    const h=i===2?12.27:11.746;
    const x=6.08+1.95*i, z=-43.267;
    drum(m.silver,x,.64+h/2,z,.034,h,.087,8);
    drum(m.silver,x,h+.658,z,.067,.142,.067,8);
    if(i===2)flag(k,x,h+.595,z);
  }
  avenueTree(k,-21.82,-41.333,5.195,1.03);
  avenueTree(k,16.94,-40.374,5.6,2.851);
  for (const p of [[-21.82,-41.333],[16.94,-40.374]] as Point[])
    drum(m.grey,p[0],.314,p[1],.908,.23,.938,14);
  areca(k,-14.299,.69,-35.477,1.16,1.155);
  areca(k,8.314,.69,-35.477,1.16,2.229);
}
