import * as THREE from 'three';
import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { pi, room, sequence, signs, type Dining } from './space-shanghai-bund05-kit';
import type { Vec3 } from './space-state';

const top=.764;
const {tableX:x,tableZ:z}=room;

function table(k:Dining) {
  const {m,disc,turn,shadow}=k;
  // A single bell pedestal supports the circular slab. A low brass
  // bearing lifts the central serving stone clear of the place settings.
  const p:Vec3=[x,.003,z];
  shadow(p,1.23);
  disc(m.black,[x,.028,z],.568,.05,56);
  turn(m.rose,p,[[.539,.036],[.542,.071],[.486,.373],[.463,.586],[.472,.654],[.666,.699]],64);
  turn(m.brass,p,[[.541,.068],[.543,.088],[.54,.094]],56);
  disc(m.walnut,[x,.706,z],1.147,.084,72,1.167);
  turn(m.brass,p,[[1.163,.724],[1.176,.733],[1.176,.745]],72);
  disc(m.rose,[x,top-.013,z],1.181,.026,80,1.179);
  disc(m.black,[x,top+.013,z],.419,.026,48);
  disc(m.brass,[x,top+.03,z],.436,.011,48);
  disc(m.dark,[x,top+.043,z],.611,.015,64);
  turn(m.brass,p,[[.61,top+.037],[.613,top+.042],[.613,top+.048]],64);
}

// The upholstered arm continues through the back, falling at both
// ends. Offset rings follow the same path at the lap and the welt.
function chair(k:Dining,f:Face,dist:number) {
  const {m,g,box,disc,shadow}=k;
  shadow(f(0,.003,dist),.327,.31);
  for (const sx of signs) for (const sz of signs) {
    const base=f(.203*sx,.018,dist+.201*sz);
    const hi=f(.154*sx,.397,dist+.129*sz);
    g.beam(base,hi,.037,m.walnut,.045);
    disc(m.brass,base,.023,.03,8,.026);
  }
  box(f,m.walnut,[0,.388,dist-.019],[.424,.061,.398],.024);
  box(f,m.tan,[0,.449,dist-.023],[.489,.122,.454],.054,.054);
  const angles=sequence(19).map(i=>(i/18-.5)*4.173);
  const point=(a:number,offset:number,t:number):Vec3=>{
    const lean=.193*t+.848;
    const high=.807-.144*Math.pow(Math.abs(a)/2.087,1.72);
    return f(Math.sin(a)*(.295+offset)*lean,.397+(high-.397)*t,
      dist+Math.cos(a)*(.258+offset)*lean+.023*t-.017);
  };
  const profile:Plan=[[-.039,.076],[-.023,.003],[.006,.019],[.021,.143],
    [.013,.868],[.009,.963],[-.009,1],[-.038,.965],[-.046,.804],[-.044,.283],[-.039,.076]];
  const rings=profile.map(([r,t])=>angles.map(a=>point(a,r,t)));
  for (let j=1;j<rings.length;j++) {
    ribbon(g,rings[j],rings[j-1],j===1 || j===2 ? m.walnut : m.tan);
  }
  for (const end of [0,angles.length-1]) {
    const edge=rings.slice(0,-1).map(r=>r[end]), p=point(angles[end],-.014,.485);
    const pos:number[]=[];
    for (const [i,a] of edge.entries()) {
      const b=edge[(i+1)%edge.length];
      if(end===0)pos.push(...a,...b,...p);
      else pos.push(...p,...b,...a);
    }
    const cap=new THREE.BufferGeometry();
    cap.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    cap.setAttribute('uv',new THREE.Float32BufferAttribute(pos.length/3*2,2));
    cap.computeVertexNormals();
    g.add(cap,m.tan);
  }
  k.tube(m.linen,angles.map(a=>point(a,-.009,1)),.0046,19,4);
}

function glass(k:Dining,p:Vec3) {
  const {m,turn,disc}=k;
  // Thin glass drawn as a single two-sided skin. Metal-bright lips keep
  // the bowl and the stem legible against a dark table or a bright window.
  turn(m.glass,p,[[.038,.002],[.038,.006],[.009,.013],[.004,.024],[.004,.084],
    [.012,.096],[.041,.112],[.047,.129],[.044,.157],[.037,.189]],12);
  turn(m.pewter,p,[[.037,.188],[.037,.19]],12);
  disc(m.pewter,[p[0],p[1]+.054,p[2]],.0016,.074,6);
}

function setting(k:Dining,f:Face,i:number) {
  const {m,box,disc,turn,attach}=k;
  const p=f(0,top,.985);
  disc(m.brass,f(0,top+.009,.985),.156,.015,24,.166);
  disc(m.blue,f(0,top+.019,.985),.161,.006,24);
  turn(m.white,p,[[.069,.022],[.096,.025],[.133,.034],[.137,.043],
    [.122,.044],[.084,.031],[.061,.03]],20);
  disc(m.white,f(0,top+.027,.985),.067,.008,16);
  // Napkin fold, clasp and the paired lacquered chopsticks.
  const roll=new THREE.CylinderGeometry(.028,.024,.179,10).rotateX(pi/2).rotateY(.087);
  attach(f,roll,[0,top+.064,.985],m.blue);
  attach(f,new THREE.CylinderGeometry(.03,.03,.023,12,1,true).rotateX(pi/2).rotateY(.087),
    [0,top+.064,.985],m.brass);
  box(f,m.white,[.185,top+.011,.937],[.059,.022,.021]);
  for (const s of signs) {
    const u=.185+s*.009;
    gStick(u,.861,1.104,.008,m.black);
    gStick(u,1.104,1.123,.009,m.brass);
  }
  function gStick(u:number,a:number,b:number,width:number,mat:THREE.Material) {
    const point=(z:number)=>f(u,top+.027-.041*(z-.933),z);
    k.g.beam(point(a),point(b),width,mat);
  }
  const q=f(.067,top,.724);
  disc(m.white,f(.067,top+.007,.724),.079,.014,14,.091);
  turn(m.white,q,[[.031,.013],[.031,.021],[.049,.036],[.061,.071],[.064,.077],
    [.059,.077],[.044,.039],[.014,.031]],14);
  disc(m.celadon,f(.067,top+.032,.724),.028,.004,12);
  turn(m.brass,q,[[.062,.074],[.065,.077],[.065,.079]],14);
  glass(k,f(-.131,top,.787));
  const menu=f(-.182,top+.003,1.081);
  if (i%2===0) {
    box(f,m.walnut,[-.182,top+.004,1.081],[.084,.007,.105]);
    box(f,m.linen,[-.182,menu[1]+.005,1.081],[.071,.004,.093]);
    for (const j of sequence(3))
      box(f,m.brass,[-.182,top+.0105,1.05+j*.014],[.052-.009*j,.0016,.004]);
  }
}

function centrepiece(k:Dining) {
  const {m,disc,turn,ellipse}=k;
  const y=top+.0505;
  const p:Vec3=[x,y,z];
  // Fluted brass bowl with a reserve of greens and small tangerines.
  disc(m.black,[x,y+.012,z],.155,.025,30);
  turn(m.brass,p,[[.127,.016],[.169,.031],[.198,.062],[.224,.113],[.217,.121],
    [.199,.112],[.184,.076],[.119,.033]],28);
  for (const h of [.067,.087,.107])
    turn(m.walnut,p,[[.17+h*.49,h],[.175+h*.49,h+.005]],28);
  for (const i of sequence(19)) {
    const a=i*2.4,d=.037*Math.sqrt(i);
    const u=x+d*Math.cos(a),v=z+d*Math.sin(a);
    const h=y+.201-.006*i;
    ellipse(i%3===1 ? m.vermilion : m.green,[u,h,v],[.049,.046,.045],1);
    ellipse(m.green,[u-.019,h+.034,v],[.065,.009,.028],0,a,.319);
  }
  for (const i of sequence(7)) {
    const a=i*2*pi/7;
    const q:Vec3=[x+.38*Math.sin(a),y,z+.38*Math.cos(a)];
    disc(m.white,[q[0],y+.014,q[2]],.105,.028,18,.134);
    turn(m.celadon,q,[[.133,.021],[.139,.031],[.134,.039],[.086,.029]],18);
    for (const j of sequence(5)) {
      const b=j*2*pi/5;
      const u=q[0]+.064*Math.cos(b),v=q[2]+.064*Math.sin(b);
      ellipse([m.linen,m.green,m.vermilion][i%3],[u,y+.051,v],[.033,.027,.046],1,b);
    }
  }
}

export function banquet(k:Dining) {
  table(k);
  for (const i of sequence(10)) {
    const a=(i+.5)*pi/5;
    const f=localFace(x,z,-a);
    chair(k,f,1.416+.034*Math.cos(a*3.72));
    setting(k,f,i);
  }
  centrepiece(k);
}
