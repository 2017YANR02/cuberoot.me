import * as THREE from 'three';
import { ribbon, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { levels, tau, type Atelier, type Finish } from './space-shanghai-aurora-museum-kit';
import { riverWindow } from './space-shanghai-aurora-museum-cafe';

const floor=levels[5];

// Small sculptural studies, distinguished by posture, drapery and stone.
// These are silhouettes for the gallery, not scans of the collection.
function figure(k:Atelier,x:number,z:number,seated:boolean,scale:number,wood=false) {
  const {g,m,box,egg,post}=k,y=floor+.673;
  const material=wood?m.walnut:m.loess,shade=wood?m.ink:m.basalt;
  const rim=wood?m.gold:m.limestone;
  const point=(u:number,h:number,v:number):Vec3=>[x+u*scale,y+h*scale,z+v*scale];
  const carved=(p:Vec3,size:Vec3,mat=material,angle=0,n=1) =>
    egg(point(...p),[size[0]*scale,size[1]*scale,size[2]*scale],mat,angle,n);
  const turn=(p:Point[],d:number,mat:Finish=material,n=20) => {
    const line=p.map(([r,h])=>new THREE.Vector2(r*scale,h*scale));
    g.add(new THREE.LatheGeometry(line,n).scale(1,1,d),mat,point(0,0,0));
  };
  const arm=(a:Vec3,b:Vec3,ra:number,rb:number) => {
    const p=new THREE.Vector3(...point(...a)), q=new THREE.Vector3(...point(...b));
    const shape=new THREE.CylinderGeometry(rb*scale,ra*scale,p.distanceTo(q),10);
    const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),q.clone().sub(p).normalize());
    g.add(shape,material,p.lerp(q,.5).toArray(),rotation);
  };
  const pad=(seated?1.05:.843)*scale;
  box(x,floor+.063,z,pad+.14,.118,pad*.817+.141,m.ink);
  box(x,floor+.378,z,pad,.516,pad*.817,m.teal);
  box(x,floor+.649,z,pad+.045,.048,pad*.817+.045,m.basalt);
  box(x+.179,floor+.496,z+pad*.4085+.017,.227,.122,.028,m.paper);
  post(x,y+.024*scale,z,.363*scale,.046*scale,material,22);
  turn([[.36,.045],[.336,.078],[.278,.116],[.281,.137],[.338,.153],[.352,.198]],1);
  k.disk(x,y+.198*scale,z,.351*scale,material,22);
  for(let i=0;i<14;i++){
    const a=i*tau/14;
    const leaf=new THREE.IcosahedronGeometry(1,0).scale(.067*scale,.072*scale,.026*scale).rotateY(a);
    g.add(leaf,rim,point(.306*Math.sin(a),.11,.306*Math.cos(a)));
  }

  const h=seated?.71:1.368;
  if(seated) {
    for(const sign of [-1,1]){
      carved([.195*sign,.316,0],[.322,.135,.243],material,-.034*sign);
      carved([.104*sign,.392,.157],[.218,.088,.110],material,.227*sign);
    }
    turn([[.326,.32],[.294,.421],[.199,.523],[.197,.653],[.258,.766],[.243,.842],
      [.121,.917],[.093,.93]],.692);
    const bracket=(radius:number,start:number,end:number,depth:number) => {
      g.add(new THREE.RingGeometry(start,end,36).scale(1,1.173,1),radius===1?m.gold:material,point(0,h+.343,depth));
    };
    bracket(0,.243,.427,-.175);
    bracket(1,.387,.395,-.169);
    bracket(1,.292,.301,-.169);
    for(let i=0;i<18;i++){
      const a=i*tau/18;
      carved([.36*Math.sin(a),h+.343+.421*Math.cos(a),-.153],[.015,.018,.012],rim,0,0);
    }
  } else {
    for(const sign of [-1,1]){
      carved([sign*.102,.235,.062],[.087,.056,.165],material,0);
      arm([sign*.097,.237,0],[sign*.094,.516,0],.051,.08);
    }
    turn([[.217,.329],[.245,.403],[.208,.706],[.217,.982],[.19,1.141],
      [.198,1.29],[.255,1.417],[.236,1.497],[.12,1.561],[.086,1.595]],.712);
    for(let i=0;i<7;i++) {
      const fold=(a:number):Vec3[] => Array.from({length:13},(_,j)=>{
        const t=(j-6)/6, slope=.037*t+.109*t*t;
        return point(.19*t,.45+i*.106+slope+a,.161*Math.sqrt(1-.721*t*t)+.008);
      });
      ribbon(g,fold(0),fold(.013),i===2&&wood?m.gold:shade);
    }
  }
  for(const s of [-1,1]){
    // One hand raised and one extended downward for the standing figure.
    // The seated figures meet both hands above the folded knees.
    const elbow:Vec3=[s*.307,h-.174,.029],wrist:Vec3=seated?[s*.089,h-.211,.243]:
      s<0?[s*.366,h+.011,.211]:[s*.307,h-.413,.157];
    carved([s*.236,h+.057,0],[.109,.122,.123]);
    arm([s*.227,h+.073,.008],elbow,.115,.08);
    carved(elbow,[.086,.085,.083]);
    arm(elbow,wrist,.078,.043);
    if(seated)carved([s*.048,h-.202,.229],[.097,.038,.061],material,.158*s);
    else {
      carved([wrist[0],wrist[1]-.065*s,wrist[2]],[.055,.092,.034],material,.149*s);
      for(let i=0;i<4;i++)carved([wrist[0]-.042+i*.024,wrist[1]-s*(.13+.013*Math.sin(i)),wrist[2]+.005],
        [.013,.05,.016],material,.053,0);
      carved([wrist[0]-.052*s,wrist[1]-.071*s,wrist[2]+.011],[.017,.044,.019],material,-.556,0);
    }
  }
  // Rounded ushnisha, long ears and a narrow incised brow.
  arm([0,h+.168,0],[0,h+.319,0],.085,.082);
  carved([0,h+.363,.011],[.138,.177,.147],material,0,2);
  carved([0,h+.463,-.015],[.149,.119,.152],shade);
  carved([0,h+.56,-.036],[.091,.076,.096],shade);
  carved([0,h+.337,.154],[.023,.041,.022]);
  carved([0,h+.291,.143],[.034,.008,.009],shade,0,0);
  carved([0,h+.412,.153],[.008,.011,.006],m.gold,0,0);
  for(const s of [-1,1]){
    carved([s*.136,h+.331,.003],[.026,.086,.033]);
    carved([s*.057,h+.372,.144],[.037,.008,.009],shade,.097*s,0);
    carved([s*.057,h+.391,.142],[.043,.009,.012],material,-.143*s,0);
  }
}

export function sculpture(k:Atelier) {
  const {m,box}=k;
  riverWindow(k,true);
  // A bench on the axis of the picture window looks across the Huangpu.
  // https://www.auroramuseum.cn/en/events/1025
  for(const [x,z,w] of [[-3.913,3.686,3.56]]){
    box(x,floor+.39,z,w,.099,.625,m.walnut);
    box(x,floor+.457,z,w-.035,.044,.594,m.oak);
    for(const s of [-1,1])box(x+s*w*.387,floor+.178,z,.163,.351,.518,m.ink);
  }
  for(const [x,z,w,d] of [[-4.852,-5.71,7.17,.29],[7.747,-5.73,6.914,.287],
    [-10.571,4.322,.312,13.476]]){
    box(x,floor+2.392,z,w,4.764,d,m.teal);
    box(x,floor+4.767,z,w+.15,.086,d+.151,m.track);
  }
  riverFragment(k);
  figure(k,-4.893,-3.52,true,1.514);
  figure(k,7.768,-3.49,false,1.292,true);
}

// Seated fragment silhouetted against the river, supported on an exposed
// pin. The glazed recess, slatted head and horizontal viewing bench share
// the proportions of the museum's 2025 event photograph.
function riverFragment(k:Atelier) {
  const {g,m,box,slab,egg,post}=k,x=-5.917,z=8.86,y=floor+.513;
  box(-2.188,floor+3.076,13.925,11.628,.759,.136,m.ink);
  for(let i=0;i<15;i++)box(-2.188,floor+2.731+i*.048,13.843,11.638,.019,.07,m.basalt);
  box(-.195,floor+2.511,13.524,.624,5.036,.796,m.limestone);
  slab(-7.942,-.509,12.278,13.949,floor+.161,.159,m.limestone);
  slab(-7.942,-.509,12.753,13.949,floor+.316,.157,m.limestone);
  slab(.123,3.652,12.278,13.949,floor+.161,.159,m.limestone);
  slab(.123,3.652,12.753,13.949,floor+.316,.157,m.limestone);
  box(-3.626,floor+.284,11.922,4.493,.563,.746,m.limestone);
  box(-3.626,floor+.672,11.914,4.475,.234,.69,m.ash);
  box(-3.626,floor+.794,11.919,4.496,.035,.727,m.alabaster);
  for(const side of [-1,1])box(-3.626+2.246*side,floor+.369,11.931,.017,.055,.051,m.track);
  box(x,floor+.081,z,1.346,.156,1.337,m.loess);
  box(x,floor+.238,z,.644,.172,.613,m.ink);
  post(x,floor+.436,z,.034,.241,m.ink,10);
  const torso:[number,number,number,number,number][]=[
    [.003,0,0,.133,.12],[.117,.004,.008,.209,.139],[.272,-.024,.034,.276,.196],
    [.409,-.029,.021,.34,.237],[.553,-.02,.044,.323,.224],[.686,0,.036,.249,.17],
    [.823,.017,.031,.248,.166],[1.036,.025,.079,.289,.177],[1.223,.028,.124,.317,.176],
    [1.373,.047,.172,.234,.165],[1.424,.062,.178,.122,.104]];
  const rows=torso.map(([h,u,v,a,b])=>Array.from({length:19},(_,i):Vec3=>{
    const t=i*tau/18;
    return [x+u+a*Math.sin(t),y+h+.013*Math.cos(t*2),z+v+b*Math.cos(t)];
  }));
  for(let i=1;i<rows.length;i++)ribbon(g,rows[i],rows[i-1],m.ochre);
  egg([x+.057,y+1.435,z+.204],[.117,.139,.113],m.ochre,0,1);
  egg([x+.09,y+1.521,z+.264],[.18,.229,.193],m.ochre,.261,2);
  egg([x+.221,y+1.519,z+.283],[.034,.126,.056],m.ochre,-.181,1);
  egg([x+.118,y+1.499,z+.426],[.026,.047,.033],m.ochre,.111,1);
  for(const s of [-1,1]) {
    egg([x+.205*s,y+.59,z+.226],[.155,.174,.335],m.ochre,-.18*s,1);
    egg([x+.211*s,y+.361,z+.497],[.128,.278,.113],m.ochre,-.021*s,1);
    egg([x+.306*s,y+1.205,z+.143],[.104,.135,.126],m.ochre,-.229*s,1);
    const line=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x+.316*s,y+1.222,z+.169),new THREE.Vector3(x+.349*s,y+.993,z+.22),
      new THREE.Vector3(x+.328*s,y+.895,z+.308),new THREE.Vector3(x+.249*s,y+.741,z+.495)]);
    g.add(new THREE.TubeGeometry(line,9,.063,7,false),m.ochre);
    egg([x+.254*s,y+.725,z+.494],[.064,.062,.101],m.ochre,0,1);
    for(const h of [.274,.321,.379])egg([x+.307*s,y+h,z+.452],[.029,.031,.111],m.ochre,.221*s);
  }
  for(const h of [.63,.704]){
    const band=(v:number)=>Array.from({length:13},(_,i):Vec3=>{
      const a=Math.PI*(i/12-.5);
      return [x+.282*Math.sin(a),y+h+.044*(1-Math.cos(a))+v,z+.028-.183*Math.cos(a)];
    });
    ribbon(g,band(.018),band(0),m.loess);
  }
  // Recessed aperture over the mount, aligned with the stone shoulder.
  box(x,25.377,z-.18,.339,.236,.298,m.ink);
  box(x,25.249,z-.18,.259,.024,.242,m.track);
}
