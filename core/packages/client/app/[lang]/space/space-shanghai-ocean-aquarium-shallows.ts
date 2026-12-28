import type { Plan, Point } from './space-shanghai-block';
import { arc, box, column, deck, disk, edge, frame, line, pt, span, type Kit, type Station } from './space-shanghai-ocean-aquarium-kit';
import { billabong, third, upper } from './space-shanghai-ocean-aquarium-layout';
import { boulder, fan, grouper, ray, shoal } from './space-shanghai-ocean-aquarium-marine';
import { jellyCylinder, koiPool, tank } from './space-shanghai-ocean-aquarium-exhibits';

function riverTube(q:Kit,f:Station,len:number,asia:boolean) {
  const {m}=q;
  const y=(s:number)=>asia?billabong.elev(s):third;
  const n=asia?7:9,r=asia?1.43:1.471;
  const p=(t:number,a:number,d=0)=>f(t,y(t)+.948+(1.446+d)*Math.sin(a),(r+d)*Math.cos(a));
  for(let i=0;i<=n;i++){
    const t=len*i/n;
    const start=i===0||i===n;
    const half=start?.086:.026;
    for(let j=0;j<16;j++){
      const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
      (start?m.navy:m.steel).quad(p(t-half,a,-.021),p(t-half,b,-.021),p(t+half,b,-.021),p(t+half,a,-.021));
      if(!start||i===0) {
        const u=t+len/n;
        m.glass.quad(p(t,a),p(t,b),p(u,b),p(u,a));
      }
      if(start){
        const c=(v:number)=>f(t,y(t)+2.846,(r+.022)*Math.cos(v));
        m.deep.quad(p(t,a),p(t,b),c(b),c(a));
      }
    }
    if(start)for(const s of [-1,1])m.deep.quad(f(t,y(t),s*r),f(t,y(t)+2.843,s*r),
      f(t,y(t)+2.843,s*2.77),f(t,y(t),s*2.77));
  }
  const offset=asia?2.13:2.945;
  for(const s of [-1,1]) {
    const v=r*s;
    const b=(t:number,h:number,d:number)=>f(t,y(t)+h,s*d);
    m.navy.quad(b(0,0,r),b(0,.951,r),b(len,.951,r),b(len,0,r));
    m.water.quad(b(0,.186,offset),b(0,2.761,offset),b(len,2.761,offset),b(len,.186,offset));
    for(const t of [.158,.87,.947])m.steel.strut(f(0,y(0)+t,v),f(len,y(len)+t,v),.047);
    if(!asia)m.belt.strut(f(0,y(0)+.818,v*.869),f(len,y(len)+.818,v*.869),.084,8);
    const steps=asia?11:16;
    for(let j=0;j<steps;j++){
      const t=len*(j+.5)/steps;
      boulder(q,f,t,y(t)+.502,s*(offset-.28),asia?.39:.784,j*3+len+s);
      if(j%2)fan(q,f,t,y(t)+.648,s*(offset-.401),.731,j+s,true);
      if(j%5===2&&!asia) {
        const p=b(t,2.82,offset-.377);
        for(let k=0;k<3;k++)m.wood.chain([p,b(t-.234+k*.114,2.353,1.839),b(t+.215*k,1.439,2.132)],.065+.017*k,6);
      }
      if(j%3===1)grouper(q,f,t,y(t)+1.697+.221*Math.sin(j),s*(asia?1.782:2.077),asia?.378:.741,s>0?.104:3.094,j%2?'gold':'shark',asia?.213:.013);
      for(let k=0;k<4;k++)shoal(q,f,t+.147*Math.cos(j*k),y(t)+1.749+.187*k+.25*Math.sin(j*7),s*(1.643+.044*k),.216,3.11,'silver');
    }
  }
  deck(asia?m.surf:m.water,f,0,len,-offset,offset,y(0)+2.779,y(len)+2.779);
  for(let j=0;j<27;j++){
    const t=len*(j+.5)/27;
    const z=.74*Math.cos(j*.494);
    m.cyan.triangle(f(t,y(t)+2.718,z),f(t+.315,y(t+.315)+2.721,z+.276),f(t+.311,y(t+.311)+2.72,z+.204));
  }
  if(asia) {
    ray(q,f,len*.408,y(len*.408)+2.61,-.25,.726,.019,.61);
    for(let i=0;i<15;i++){
      const t=(i+1)*len/17;
      shoal(q,f,t,y(t)+2.551,.946*Math.cos(3*i),.284,3.15,'gold',-.236);
    }
  }
}

function partition(q:Kit,ring:Plan,h:number,top:number,cool=false) {
  const {m}=q;
  edge(cool?m.slate:m.deep,ring,h,top);
  for(const y of [h+.126,top-.197])line(cool?m.cyan:m.steel,ring,y,.036);
  for(const p of ring)m.steel.strut(pt(p,h),pt(p,top),.044);
}
function spots({m}:Kit,lights:Plan,y:number,cool=false) {
  for(const [x,z] of lights){
    const f=frame(x,z);
    disk(m.steel,f,0,y-.061,0,.228,12);
    disk(cool?m.cyan:m.pearl,f,0,y-.069,0,.159,12);
    column(m.navy,f,0,0,y-.065,y,.227,12);
  }
}

export function rivers(q:Kit) {
  const {m}=q;
  koiPool(q);
  tank(q,[.097,-13.928],[.097,-7.302],third,'sturgeon',1.124);
  const glass=span([-2.11,-18.937],[-13.9,-18.566]);
  riverTube(q,glass.f,glass.len,false);
  tank(q,[-23.121,-13.56],[-23.121,-6.78],third,'rainforest',1.85);
  tank(q,[-19.32,-4.52],[-19.32,-10.77],third,'rainforest',1.831);
  const down=span(billabong.a,billabong.b);
  riverTube(q,down.f,down.len,true);
  const rings=[arc(1.49,2.621,3.419,-.479,5.228,36),arc(1.49,2.621,3.762,-.458,5.246,36)];
  for(const [i,ring] of rings.entries()){
    line(i?m.steel:m.cyan,ring,11.462,.062);
    if(!i)line(m.navy,ring,11.533,.102);
  }
  partition(q,[[10.74,9.601],[8.31,6.456],[7.75,5.212],[7.424,3.13],[6.518,1.887]],third,11.61);
  for(const x of [-3.874,4.82]){
    const f=frame(x,5.921);
    for(let j=0;j<6;j++){
      const a=.547*j;
      m.wood.strut(f(a*.186,third,0),f(a*.266,11.61,.179*Math.sin(j)),.071,6);
      fan(q,f,a*.155,third+.09,.202,1.02+.238*Math.cos(j),j*1.199,true);
    }
  }
  spots(q,[[9.91,12.09],[7.826,9.473],[4.691,6.093],[-1.891,5.037],[-1.815,.418],[1.567,-2.53],
    [1.6,-5.208],[2.16,-8.103],[2.16,-12.25],[1.55,-15.83],[.138,-18.89],[-16.479,-18.72],
    [-19.931,-16.52],[-21.784,-12.36],[-21.79,-8.27],[-21.736,-3.489],[-21.463,1.19],[-20.92,5.76],[-17.94,7.24]],11.61);
}

export function coasts(q:Kit) {
  const {m}=q;
  tank(q,[-21.61,-11.09],[-21.61,-3.49],upper,'rainforest',1.84);
  tank(q,[-11.35,-12.6],[-16.814,-15.34],upper,'nile',1.996);
  tank(q,[-4.61,-3.9],[-10.33,-9.659],upper,'lake',1.822);
  tank(q,[-15.11,-6.519],[-8.98,-.834],upper,'lake',1.357);
  tank(q,[-3.84,7.88],[-1.02,3.17],upper,'mekong',1.547);
  tank(q,[-6.55,4.58],[-11.4,6.7],upper,'mekong',1.844);
  tank(q,[-9.74,18.738],[-1.481,18.738],upper,'seal',1.715);
  tank(q,[6.208,25.987],[13.216,26.923],upper,'penguin',2.159);
  tank(q,[3.31,11.59],[7.171,16.11],upper,'coral',1.538);
  tank(q,[8.01,11.934],[5.684,6.814],upper,'coral',1.941);
  tank(q,[5.31,5.514],[4.95,-1.013],upper,'coral',1.588);
  partition(q,[[-21.487,-12.45],[-19.264,-14.769],[-17.034,-15.503]],upper,8.275);
  partition(q,[[-11.183,-12.629],[-10.225,-9.509]],upper,8.275);
  partition(q,[[-17.734,-9.088],[-15.08,-6.506]],upper,8.275);
  partition(q,[[-8.974,-.86],[-6.445,1.334],[-6.341,4.879]],upper,8.275);
  partition(q,[[-11.401,6.7],[-14.824,9.478],[-14.973,13.614],[-11.476,17.335],[-9.775,18.683]],upper,8.275,true);
  partition(q,[[-1.494,18.736],[1.041,19.957],[6.191,25.976]],upper,8.275,true);
  partition(q,[[-7.212,12.995],[-.785,13.87],[3.476,15.507],[9.302,21.098]],upper,8.275,true);
  partition(q,[[13.238,26.922],[15.566,25.456],[16.118,23.936],[15.755,21.637],
    [12.828,18.358],[8.154,12.217]],upper,8.275,true);
  partition(q,[[1.243,9.211],[-.635,2.284],[-.607,.096]],upper,8.275);
  const jelly:Point[]=[[-.943,-1.51],[4.971,-3.86],[.521,-9.25],[-6.54,-9.57],[-6.094,-13.449],
    [-3.072,-17.638],[2.195,-19.863],[5.462,-14.702],[7.941,-20.995],[10.767,-16.574]];
  for(const [i,[x,z]] of jelly.entries())jellyCylinder(q,x,z,upper,.836+.204*Math.cos(2*i),i);
  partition(q,[[-1.449,-5.292],[-4.371,-6.511],[-6.81,-7.838],[-7.711,-13.235],
    [-6.341,-17.983],[-3.458,-20.797],[3.374,-22.59],[11.237,-22.981],[14.93,-23.569]],upper,8.275);
  partition(q,[[5.617,-3.788],[3.564,-7.474],[2.145,-11.781],[6.753,-12.84],[13.769,-14.47]],upper,8.275);
  for(let i=0;i<10;i++){
    const t=i*.708;
    const a=frame(3.674+t,19.091+t*.813,.682);
    const c=i%3===0?m.silver:i%3===1?m.cyan:m.surf;
    c.chain([a(0,upper,-1.575),a(0,7.752,-1.575),a(0,8.068,-1.294),a(0,8.183,.057),
      a(0,8.064,1.381),a(0,7.69,1.515),a(0,upper,1.515)],.061);
  }
  spots(q,[[-19.35,-5.969],[-18.975,-10.37],[-15.537,-11.559],[-12.727,-8.718],[-9.553,-5.806],
    [-6.125,-2.475],[-3.557,1.75],[-4.79,5.533],[-8.474,7.934],[-11.478,11.272],[-10.47,15.338],[-6.628,16.543],[-2.818,16.295],
    [11.81,24.381],[14.167,22.763],[10.82,17.463],[6.776,13.533],[4.562,9.918],[3.131,4.617],[2.624,-.41],
    [-.614,-6.823],[-3.181,-11.726],[-1.339,-15.347],[2.199,-17.09],[5.91,-18],[10.507,-19.387],[15.311,-21.083]],8.276,true);
  for(const [x,z,angle] of [[-16.6,-5.321,.57],[-12.915,9.415,-.362],[-.307,3.46,-1.214],[6.251,-2.311,.921]]){
    const f=frame(x,z,angle);
    box(m.steel,f,0,upper+.604,0,.114,1.207,.096);
    box(m.deep,f,0,upper+1.226,0,.756,.357,.063);
    box(m.cyan,f,0,upper+1.259,.037,.539,.032,.012);
    box(m.warm,f,-.086,upper+1.192,.037,.354,.017,.012);
  }
}
