import * as THREE from 'three';
import { localFace, panel, type Face, type Plan } from './space-shanghai-block';
import { cx, floor, type Kit } from './space-shanghai-bund13-kit';

const pi=Math.PI;
const signs=[-1,1];

export function liftDoor(k:Kit,face:Face,offset:number,n:number) {
  const {g,m,draw}=k;
  const box=(mat:THREE.Material,u:number,y:number,d:number,w:number,h:number,t:number)=>
    panel(g,face,[w,h,t],[offset+u,y,d],mat);
  box(m.black,0,1.503,.037,1.558,2.415,.078);
  box(m.navy,0,2.715,.076,1.638,.165,.133);
  box(m.caramel,0,2.882,.039,.695,.103,.078);
  for(const s of signs){
    box(m.navy,.717*s,1.512,.101,.128,2.425,.137);
    box(m.silver,.326*s,1.484,.079,.636,2.297,.031);
    box(m.caramel,.302*s,1.485,.097,.009,2.255,.007);
    box(m.limestone,.021*s,1.495,.098,.007,2.252,.008);
  }
  box(m.gold,0,.32,.094,1.469,.028,.208);
  box(m.navy,.854,1.505,.023,.091,.291,.043);
  for(const y of [1.444,1.561])box(m.gold,.854,y,.057,.042,.044,.021);
  const digits:Plan[]=[
    [[-.036,.051],[0,.082],[0,-.077]],
    [[-.044,.046],[-.028,.075],[.009,.078],[.042,.059],[.043,.028],[-.046,-.068],[.047,-.068]],
    [[-.046,.075],[.041,.075],[-.013,.01],[.031,0],[.044,-.032],[.037,-.066],[-.005,-.083],[-.046,-.067]],
    [[.025,-.081],[.025,.076],[-.046,-.023],[.051,-.023]],
  ];
  draw((a,b,h=0)=>face(offset+a,3.129+b,h)).line(m.navy,digits[n-1],.017,.021);
}

function headphones(k:Kit,x:number,z:number,flip:boolean){
  const {g,m,box}=k;
  const f=localFace(x,z,pi/2);
  const slab=(mat:THREE.Material,u:number,y:number,d:number,w:number,h:number,t:number)=>
    panel(g,f,[w,h,t],[u,y,d],mat);
  slab(m.navy,0,floor+.018,0,.586,.036,.487);
  slab(m.silver,0,floor+1.047,0,.523,2.032,.36);
  slab(m.shadow,0,floor+1.026,.183,.465,1.973,.008);
  slab(m.strip,.231,1.362,.188,.011,1.934,.013);
  slab(m.black,0,1.855,.223,.093,.12,.103);
  const centre=flip?-.025:.025;
  const points=Array.from({length:9},(_,j)=>new THREE.Vector3(...f(centre+.126*Math.cos(j*pi/8),
    1.716+.15*Math.sin(j*pi/8),.275)));
  g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),12,.016,6),m.black);
  for(const s of signs) {
    const u=centre+s*.128;
    slab(m.black,u,1.707,.272,.033,.067,.024);
    const cup=(r:number,d:number,off:number,mat:THREE.Material)=>
      g.add(new THREE.CylinderGeometry(r*.89,r,d,16).rotateX(pi/2),mat,f(u+s*off,1.65,.27));
    cup(.072,.046,.009,m.navy);
    cup(.061,.026,.036,m.black);
    cup(.033,.007,.052,m.caramel);
    cup(.066,.033,-.032,m.black);
  }
  const cable=[f(centre+.128,1.607,.27),f(.059,1.225,.281),f(-.084,.667,.355),
    f(-.059,.457,.327),f(.035,.45,.285),f(.082,.736,.192)];
  g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cable.map(p=>new THREE.Vector3(...p))),18,.004,5),m.black);
  const card=k.draw((u,v,h=0)=>f(u,v,.189+h));
  card.rect(m.ivory,0,1.158,.325,.373,.003);
  // A miniature elevation of the clock tower on the listening card.
  card.rect(m.sky,0,1.174,.306,.296,.005);
  card.rect(m.ochre,0,1.119,.219,.142,.006);
  card.rect(m.sail,0,1.224,.076,.094,.007);
  card.disc(m.navy,0,1.24,.033,.033,.009);
  card.disc(m.milk,0,1.24,.027,.027,.011);
  card.line(m.black,[[0,1.258],[0,1.24],[.014,1.238]],.004,.0125);
  for(let j=-3;j<=3;j++)card.rect(m.navy,j*.03,1.117,.016,.104,.009);
  box(m.black,x-.011,2.376,z,.357,.008,.517);
}

// The wall telephone with a green dial in Shanghai LOOK's listening
// exhibit. The digits are omitted at this scale, the ten finger wells remain.
function telephone(k:Kit) {
  const {m,g}=k;
  const f=localFace(cx-6.218,3.231,-pi/2);
  const slab=(mat:THREE.Material,u:number,y:number,d:number,w:number,h:number,t:number)=>
    panel(g,f,[w,h,t],[u,y,d],mat);
  slab(m.silver,0,1.237,0,.974,1.858,.353);
  slab(m.strip,0,1.728,.182,.971,.901,.014);
  slab(m.ivory,0,.814,.18,.956,.909,.011);
  slab(m.black,0,.336,0,.983,.057,.386);
  slab(m.navy,0,1.638,.203,.372,.58,.04);
  slab(m.black,0,1.621,.272,.342,.532,.121);
  slab(m.caramel,0,1.369,.351,.308,.023,.045);
  slab(m.shadow,.014,1.472,.334,.251,.103,.012);
  slab(m.silver,.014,1.472,.343,.217,.085,.011);
  slab(m.black,.014,1.477,.351,.189,.014,.013);
  const rotary=k.draw((u,v,h=0)=>f(u,1.721+v,.342+h));
  rotary.shape(m.black,[[-.175,.114],[-.122,.225],[.114,.225],[.177,.114]],.007);
  for(const x of [-.084,0,.084])rotary.disc(m.ivory,x,.183,.014,.014,.011);
  const disk=(radius:number,d:number,h:number,mat:THREE.Material) =>
    g.add(new THREE.CylinderGeometry(radius*.998,radius,h,34).rotateZ(-pi/2),mat,f(0,1.721,d));
  disk(.156,.362,.061,m.black);
  disk(.127,.402,.025,m.sea);
  disk(.06,.417,.017,m.black);
  disk(.047,.429,.009,m.ivory);
  for(let j=0;j<10;j++){
    const a=.756+j*.487,x=.097*Math.cos(a),y=.097*Math.sin(a);
    rotary.disc(m.navy,x,y,.0217,.0217,.074);
    rotary.disc(m.ivory,x,y,.0163,.0163,.075);
    rotary.disc(m.black,x,y,.006,.006,.076,7);
  }
  rotary.disc(m.navy,0,0,.009,.009,.093);
  slab(m.silver,.091,1.667,.433,.096,.017,.028);
  slab(m.navy,-.204,1.796,.294,.107,.036,.069);
  // Curved Bakelite earpiece, with the two cupped ends towards the body.
  const curve=(points:number[][],radius:number,segments:number,sides:number)=>{
    const path=points.map(([u,v,w])=>new THREE.Vector3(...f(u,v,w)));
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),segments,radius,sides),m.black);
  };
  curve([[-.204,1.811,.304],[-.26,1.783,.341],[-.269,1.703,.357],
    [-.267,1.523,.345],[-.222,1.467,.305]],.022,16,9);
  for(const y of [1.812,1.463]) {
    g.add(new THREE.CylinderGeometry(.039,.061,.077,18).rotateZ(-pi/2),m.black,f(-.217,y,.293));
    g.add(new THREE.CylinderGeometry(.064,.062,.017,18).rotateZ(-pi/2),m.navy,f(-.217,y,.253));
  }
  const lead=Array.from({length:103},(_,j)=>{
    const t=j/102,angle=t*pi;
    return [-.219-.064*Math.sin(angle)+.167*t*t+.009*Math.cos(44*angle),
      1.437-.406*Math.sin(angle)-.078*t,.298+.009*Math.sin(44*angle)];
  });
  curve(lead,.005,134,5);
  k.light(f(0,1.919,.241));
}

function bench(k:Kit){
  const {box,g,m}=k;
  const x=cx-6.128,z=6.242;
  for(let j=-2;j<=2;j++)box(m.wood,x+.092*j,.743,z,.084,.067,2.424);
  for(const a of [-1.044,.012,1.039]){
    box(m.black,x,.68,z+a,.45,.074,.061);
    for(const s of signs){
      box(m.wood,x+s*.179,.507,z+a,.054,.351,.062);
      box(m.gold,x+s*.179,.32,z+a,.057,.026,.066);
    }
  }
  // The dark freestanding display and the small cream reading lamp appear
  // on the north side of the foyer in the tourism bureau's 2025 image.
  box(m.milk,x-.565,1.727,z+.395,.064,.898,1.966);
  box(m.black,x-.524,1.729,z+.395,.022,.823,1.895);
  for(const s of signs){
    for(const a of signs)g.beam([x-.567,1.306,z+.395+s*.736],[x-.552+a*.228,.317,z+.395+s*.846],.024,m.ivory);
  }
  const a=x+.047,b=z-1.545;
  k.spin(m.caramel,a,floor,b,[[.171,.002],[.17,.029],[.063,.044],[.028,.082],
    [.014,.106],[.013,1.212],[.043,1.236],[.042,1.272]],18);
  k.spin(m.strip,a,floor,b,[[.201,1.209],[.208,1.222],[.113,1.498],[.112,1.504]],22);
  for(const [r,y] of [[.207,1.218],[.113,1.504]])
    g.add(new THREE.TorusGeometry(r,.005,4,22).rotateX(pi/2),m.gold,[a,floor+y,b]);
  g.add(new THREE.SphereGeometry(.068,10,6),m.wick,[a,floor+1.325,b]);
  k.light([a,floor+1.24,b]);
}

function planting(k:Kit){
  const {box,m,draw}=k;
  for(const s of signs){
    const x=cx+s*5.425,z=9.228;
    box(m.navy,x,.447,z,1.763,.274,.305);
    box(m.black,x,.572,z,1.803,.048,.327);
    for(let i=-3;i<=3;i++){
      const u=x+.208*i;
      for(let j=0;j<7;j++){
        const a=i*1.42+j*2.399,c=Math.cos(a),sn=Math.sin(a);
        const face=draw((t,v,h=0)=>[u+c*t+sn*h,v,z+sn*t-c*h]);
        const blade=.118+.049*Math.sin(j*1.6),y=.745+.126*Math.cos(i+j*1.17);
        face.petal(j%3?m.leaf:m.sea,[0,.566],[blade,y+.045],.088,.006,.035);
        face.line(m.leaf,[[0,.571],[blade*.49,y-.04],[blade,y+.04]],.009,.029);
      }
    }
  }
}

export function memories(k:Kit) {
  const {box,m}=k;
  for(let i=0;i<5;i++)headphones(k,cx+5.714+(i%2)*.086,2.694+i*.916,i%2===1);
  telephone(k);
  bench(k);
  planting(k);
  // Paired sets of translucent and red memory blocks. Open sides preserve
  // the route around the origin lamp to the lift hall.
  for(const s of signs) {
    const x=cx+s*1.227,z=7.915;
    for(let i=-1;i<=1;i++){
      const h=i===0?.946:s===1&&i===1?1.28:.482;
      const u=x+i*.394;
      const v=z+.192*Math.sin(i+s);
      const surface=s===1?m.ivory:i===0?m.red:m.rust;
      box(m.clear,u,floor+h/2,v,.379,h,.393);
      // Split the stacks into transparent upper and opaque lower sections.
      const base=s===1?.203:h*.735;
      box(surface,u,floor+base/2,v,.363,base,.373);
      const leaves=Math.ceil((h-base)/.24);
      for(let j=0;j<leaves;j++) {
        const y=floor+base+j*(h-base)/leaves;
        box(surface,u,y+.008,v,.372,.014,.378);
        box(m.milk,u,y+.057,v+.039,.191,.075,.023);
        box(m.mist,u,y+.065,v+.021,.106,.026,.011);
      }
      box(m.silver,u,floor+.021,v,.383,.034,.396);
      box(s===1?m.ivory:m.red,u,floor+h+.006,v,.372,.014,.389);
      for(const e of signs)box(m.silver,u+e*.181,floor+h/2,v-.199,.006,h,.007);
    }
  }
}
