import * as THREE from 'three';
import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { bob, ceiling, deck, end, pitch, sill, type Wellness } from './space-shanghai-regent-wellness-kit';

// Three existing outer bays have two fixed lights each. Each flower fan
// sits behind the existing frame and clear pane, not over the old curtains.
function frenchWindow(k: Wellness, width: number) {
  const { m, board, rod, tube, strip } = k;
  const spring = 1.842, radius=width/2-.128;
  for(const u of [-1,0,1]) {
    const x = u*(width/2-.063);
    board(m.bronze,x,1.59,.056,.051,3.165,.076);
    board(m.gold,x,1.582,.099,.013,3.15,.013);
  }
  for(const h of [.291,.949,spring,3.114]) {
    board(m.bronze,0,h,.063,width-.034,.044,.087);
    board(m.gold,0,h,.109,width-.053,.012,.009);
  }
  for(const s of both) {
    board(m.smoke,s*radius*.522,1.04,.056,.023,1.558,.041);
    board(m.bronze,s*radius,.965,.064,.029,1.764,.037);
  }
  const arc=(a: number,r: number,z=.104):Vec3=>[Math.cos(a)*r,spring+Math.sin(a)*r,z];
  strip(m.bronze,22,(t,outer)=>arc((1-t)*pi,radius+(outer?.038:-.029)));
  tube(m.gold,samples(14,t=>arc(t*pi,radius,.116)),.012,22);
  strip(m.bronze,14,(t,outer)=>arc((1-t)*pi,outer?.372:.344));
  for(let n=1;n<8;n++) {
    const a=n*pi/8;
    rod(m.smoke,arc(a,.36),arc(a,radius),.017,.016,false);
  }
  // Paired translucent folds pulled away from the middle of the window.
  for(const s of both) {
    const hem=(t:number,high:boolean):Vec3=>[
      s*(width/2-.249+.232*t),high?3.181:.099+.013*Math.cos(t*7*pi),
      .155+.042*Math.sin(7*pi*t)+.015*Number(high),
    ];
    strip(m.silk,17,(t,h)=>hem(s>0?t:1-t,h));
    board(m.bronze,s*(width/2-.139),1.343,.174,.228,.048,.101);
  }
}

function moss(k: Wellness,x: number,z: number,seed: number,r: number,h: number) {
  const {m,board,ball,add} = k;
  const center=deck+h;
  board(m.smoke,x,(center+ceiling)/2,z,.009,ceiling-center,.009);
  k.disc(m.bronze,x,ceiling-.017,z,.061,.038,.061,.92,9);
  ball(m.leaf,x,center,z,r*.951,r,r*.974,11);
  // Small folded blades catch the window from different directions. Some
  // upper leaves are buried, exposing only their tips above the moss.
  const pos:number[]=[],uv:number[]=[];
  const tri=(a:Vec3,b:Vec3,c:Vec3) => {
    pos.push(...a,...b,...c);
    uv.push(0,0,.3,.5,1,1);
  };
  const count=Math.round(181*r);
  for(let i=0;i<count;i++) {
    const n=seed*100+i,theta=n*2.3999643,ny=2*(i+.5)/count-1;
    const d=Math.sqrt(1-ny*ny),cs=Math.cos(theta),sn=Math.sin(theta);
    const l=(.175+.264*bob(n))*r,w=(.061+.041*bob(n+7))*r;
    const p=(u:number,v:number,t:number): Vec3 => [
      cs*(d*r+v)+sn*u,
      ny*r+t,
      sn*(d*r+v)-cs*u,
    ];
    const root=p(0,-.036,.016),left=p(-w,.24*l,-.23*l),right=p(w,.24*l,-.23*l);
    const ridge=p(0,.34*l,-.251*l),tip=p(.018*Math.sin(n),.53*l,-l);
    tri(root,ridge,left); tri(root,right,ridge);
    tri(left,ridge,tip); tri(tip,ridge,right);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  add(m.sprout,geo,x,center,z);
}

function lounger(k: Wellness) {
  const {m,board,box,rod,disc,add,tube} = k;
  const cushion=.694;
  // Low teak shoes, bowed support and a second hinged upholstered leaf.
  for(const s of both) {
    const x=.334*s;
    tube(m.walnut,[[x,.057,-.687],[x,.284,-.652],[x,.307,-.206],[x,.273,.28],
      [x,.294,.747],[x,.049,.809]],.034,14);
    tube(m.walnut,[[x,.294,-.206],[x,.402,-.41],[x,.591,-.61],[x,.742,-.937]],.029,9);
    for(const z of [-.693,.808])disc(m.bronze,x,.025,z,.048,.05,.048,.834,8);
    rod(m.bronze,[x,.275,-.728],[x,.627,-.756],.028,.028,false);
  }
  for(let i=0;i<10;i++)board(m.walnut,0,.303,-.246+.119*i,.685,.037,.077);
  box(m.linen,0,.394,.364,cushion,.141,1.257,.054);
  box(m.linen,0,.621,-.539,cushion,.155,.836,.059,.61);
  box(m.aqua,0,.817,-.618,.538,.167,.307,.072,.67,.042);
  for(const s of both) {
    const x=s*.334;
    tube(m.olive,[[x,.419,.94],[x,.421,.435],[x,.418,-.251],[x,.443,-.301],
      [x,.59,-.478],[x,.822,-.815]],.008,12);
  }
  box(m.silk,-.018,.501,.633,.553,.068,.345,.029);
  const roll=new THREE.CylinderGeometry(.082,.082,.537,15).rotateZ(pi/2);
  add(m.silk,roll,-.018,.612,.663);
  for(const s of both) {
    const q=.269*s-.018;
    add(m.linen,new THREE.TorusGeometry(.044,.006,4,14).rotateY(pi/2),q,.612,.663);
  }
}

function lantern(k: Wellness,x:number,z:number) {
  const {m,board,disc,ring} = k;
  board(m.smoke,x,.029,z,.281,.054,.281);
  board(m.smoke,x,.416,z,.242,.041,.242);
  for(const a of both)for(const b of both)board(m.smoke,x+.106*a,.223,z+.106*b,.016,.382,.016);
  disc(m.glow,x,.215,z,.086,.295,.086,.89,12);
  ring(m.bronze,x,.467,z,.072,.009,.091,true,12);
}

// In the wet corridor fan-shaped warm lights stand proud of a dark polished
// green wall. The original lobby panelling on the other side remains intact.
function scallop(k: Wellness) {
  const {m,board,rod,strip} = k;
  const point=(angle:number,r:number,z:number): Vec3=>[Math.sin(angle)*r,Math.cos(angle)*r,z];
  const a=(u:number)=>2.136*(u-.5);
  strip(m.glow,16,(u,outer)=>point(a(u),outer?.559:.153,.061));
  strip(m.bronze,16,(u,outer)=>point(a(u),outer?.58:.537,.074));
  for(let j=0;j<=8;j++) {
    const angle=a(j/8);
    rod(m.bronze,point(angle,.145,.072),point(angle,.566,.072),.013,.022,false);
  }
  board(m.bronze,0,.092,.076,.208,.196,.102);
  board(m.gold,0,-.039,.104,.075,.124,.061);
}
export function poolGallery(k: Wellness) {
  const { m, board, place, pane } = k;
  for(let j=0;j<3;j++) {
    place(sill,(4.61+.147)/2,end+pitch*(j+.5),-pi/2,()=>pane(0,0,0,pitch,4.61-.147));
    for(const n of [.25,.75])place(sill,deck,end+pitch*(j+n),-pi/2,()=>frenchWindow(k,pitch/2));
  }
  k.m.sprout.side=THREE.DoubleSide;
  for(let j=0;j<4;j++) {
    const z=-6.46+j*5.306;
    moss(k,-21.642,z-.714,21+j,.311+.071*bob(j),2.426);
    moss(k,-21.938,z-.017,42+j,.217+.023*bob(j+39),2.188);
    moss(k,-21.559,z+.497,33+j,.177+.069*bob(j+19),2.571);
    place(-21.771,deck,z,j%2?pi:0,()=>lounger(k));
    place(-21.67,deck,z+1.35,0,()=>lantern(k,0,0));
  }
  const near = -4.019, far = 15.635;
  const spacing=(far-near)/5;
  for(let j=0;j<5;j++) {
    const z=near+spacing*(j+.5);
    board(m.jadeWall,-15.652,2.799,z,.092,3.221,spacing-.014);
    board(m.bronze,-15.654,2.801,z-spacing/2,.096,3.199,.019);
    board(m.silver,-15.706,1.392,z,.021,.028,spacing-.01);
    board(m.bronze,-15.709,4.186,z,.093,.143,spacing-.009);
    board(m.glow,-15.731,4.252,z,.106,.036,spacing-.035);
    place(-15.708,2.699,z,pi/2,()=>scallop(k));
    k.recessed(-16.177,ceiling,z-.717);
    k.recessed(-16.177,ceiling,z+.717);
  }
  board(m.glow,-20.023,ceiling-.076,-11.019,1.003,.026,.112);
}
