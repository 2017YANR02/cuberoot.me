import * as THREE from 'three';
import { front, panel, wall, type Face, type Plan } from './space-shanghai-block';
import { L, axis, field, mix, pi, roofLine, tau, type OrbitKit } from './space-shanghai-west-orbit-kit';

const floor=L+.032, center=15.58;
const height=3.301, width=5.203, rear=12.488;
const faceV=18.444;

// The translucent linings show silhouettes of split leaves and fans.
// Vary the distance behind the glass so the stems never share a plane.
function botanical(k:OrbitKit,f:Face,w:number,seed:number){
  const {g,m,batch}=k;
  panel(g,f,[w,height,.099],[0,floor+height/2,-.036],m.scrim);
  const n=Math.max(3,Math.round(w/.746));
  for(let i=0;i<n;i++){
    const x=-w/2+(i+.482)*w/n;
    const y=floor+.385+.237*Math.sin(i*1.763+seed);
    for(let j=0;j<3;j++){
      const a=.804*Math.sin(seed+i*2.134+j*1.963);
      const z=.023+.013*j+.0041*(i%3), reach=.48+.22*Math.cos(seed+2.839*i+1.23*j);
      const width=Math.min(.76,w*.5-.015-Math.abs(x));
      const stalk=(.632+.251*Math.sin(i*1.727+j*2.171))*(j===2?1.29:1);
      const at=(tx:number,ty:number)=>f(x+width*tx,y+ty,z);
      const p=at(0,0), r=at(.403*Math.sin(a),stalk*.763);
      batch(m.groove).strut(p,r,.007);
      const tone=(seed+i+j)%3===0?m.jade:j===1?m.moss:m.grass;
      if(j===0){
        // Broad leaf, with alternating notches in its two outer edges.
        const blade=(t:number,d:number)=>at(.403*Math.sin(a)+.347*t*Math.sin(a)+d*Math.cos(a),
          stalk*.763+.793*t*Math.cos(a)-d*Math.sin(a));
        for(let l=0;l<8;l++){
          const dx=(t:number)=>.011+.241*Math.sin(t*pi)**.55;
          const t=l/8,b=(l+1)/8;
          batch(tone).quad(blade(t,-dx(t)*.549),blade(t,dx(t)*.549),
            blade(b,dx(b)),blade(b,-dx(b)));
        }
      } else for(let l=-6;l<=6;l++){
        const angle=a*.667+l*.194;
        const atRay=(t:number,d:number)=>at(.403*Math.sin(a)+.544*(t*Math.sin(angle)+d*Math.cos(angle)),
          stalk*.763+reach*(t*Math.cos(angle)-d*Math.sin(angle)));
        batch(tone).quad(r,atRay(.561,.054),atRay(1.033,0),atRay(.544,-.054));
      }
    }
  }
  batch(m.glass).quad(f(-w/2,floor,.078),f(w/2,floor,.078),f(w/2,floor+height,.078),f(-w/2,floor+height,.078));
  panel(g,f,[w,.056,.073],[0,floor+.076,.063],m.warm);
  for(let i=1;i<5;i++)panel(g,f,[.009,height,.013],[w*(i/5-.5),floor+height/2,.082],m.silver);
}

function chair(k:OrbitKit,u:number,v:number,yaw:number){
  const {m,batch,box}=k;
  const at=(x:number,h:number,z:number):[number,number,number]=>[
    u+Math.cos(yaw)*x-Math.sin(yaw)*z,floor+h,v+Math.sin(yaw)*x+Math.cos(yaw)*z];
  const seat=at(0,.461,0);
  box(...seat,.497,.084,.473,m.hide,yaw);
  const rear=at(0,.692,.248);
  k.g.add(new THREE.BoxGeometry(.497,.428,.079).rotateX(.178).rotateY(-yaw),m.hide,rear);
  for(let i=0;i<5;i++){
    const point=at(0,.535+i*.073,.178+i*.013);
    box(...point,.467,.009,.012,m.groove,yaw);
    box(...at(0,.535+i*.073,.269+i*.013),.463,.006,.014,m.groove,yaw);
  }
  for(const s of [-1,1]){
    const arc=[at(s*.256,.437,-.113),at(s*.256,.641,-.123),
      at(s*.257,.657,.196),at(s*.258,.898,.282)];
    batch(m.silver).chain(arc,.022);
    batch(m.walnut).strut(at(s*.253,.442,.173),at(s*.253,.895,.274),.036);

  }
  batch(m.steel).strut(at(0,.077,0),at(0,.418,0),.076,6);
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    const end=at(.274*Math.cos(a),.057,.274*Math.sin(a));
    batch(m.silver).strut(at(0,.12,0),end,.031,4,.023);
    k.drum(end[0],end[2],floor+.004,end[1]+.014,.039,m.steel,6);
  }
}

function setting(k:OrbitKit) {
  const {m,box}=k;
  const middle=(h:number,w:number,d:number,t:number,mat:THREE.Material)=>
    box(0,floor+h,center,w,t,d,mat);
  middle(.344,5.529,1.219,.688,m.groove);
  middle(.703,6.219,2.348,.075,m.hide);
  middle(.745,5.822,1.377,.013,m.walnut);
  middle(.79,3.001,.321,.082,m.bronze);
  middle(.83,2.968,.288,.027,m.moss);
  for(let i=0;i<41;i++){
    const a=.656*i;
    k.g.add(new THREE.SphereGeometry(1,6,4).scale(.088,.035+.026*Math.sin(a)**2,.099),
      i%4===0?m.moss:m.grass,[(i-20)*.07,floor+.852,center+Math.cos(a*2.731)*.054]);
  }
  for(const side of [-1,1]){
    // Five occupied positions on each long side in the installed view.
    // The slat-backed chairs stop clear of both ends of the table.
    for(let i=-2;i<=2;i++){
      const x=i*.978;
      chair(k,x,center+1.415*side,side>0?0:pi);
      box(x,floor+.757,center+.59*side,.256,.014,.109,m.steel);
      k.drum(x+.088,center+.59*side,floor+.764,floor+.778,.036,m.silver,8);
    }
    box(side*2.697,floor+.757,center,.099,.014,.249,m.steel);
  }
}

export function boardroom(k:OrbitKit){
  const {m,g,plate,box,batch}=k;
  const approx=Math.asin(width/19.095);
  const arc:Plan=field(17).map(i=>{const a=pi/2+mix(-approx,approx,i/16);return axis(a,roofLine(a)-.123);});
  plate([[-width,rear],[width,rear],...arc],floor,m.fabric);
  plate([[-width,rear],[width,rear],...arc],floor+height,m.pearl,true);
  wall(g,arc,floor+height,floor+4.064,m.groove);
  const left=front([-width,rear],[-width,faceV]);
  const right=front([width,faceV],[width,rear]);
  botanical(k,left,faceV-rear,13);
  botanical(k,right,faceV-rear,24);
  panel(g,left,[2.49,1.411,.131],[.012,floor+1.633,.184],m.steel);
  panel(g,left,[2.421,1.35,.019],[.012,floor+1.633,.26],m.dark);
  for(const side of [-1,1]){
    const a=side*1.084,b=side*width;
    const f=front([Math.max(a,b),rear],[Math.min(a,b),rear]);
    botanical(k,f,Math.abs(b-a),side*7);
    box(side*1.128,floor+1.596,rear,.185,3.195,.336,m.walnut);
    const x=side*4.337;
    box(x,floor+height/2,faceV,1.754,height,.36,m.travertine);
    for(let i=0;i<8;i++){
      const t=side*3.553+(i-3.5)*.083;
      box(t,floor+height/2,faceV-.136-(i%2)*.083,.09,height,.172,m.hide);
    }
  }
  box(0,floor+3.532,rear,2.294,.689,.324,m.walnut);
  box(0,floor+3.013,faceV,10.402,.625,.232,m.groove);
  for(let i=-3;i<=3;i++)box(i*1.08,floor+1.333,faceV,.024,2.686,.043,m.bronze);
  batch(m.glass).quad([-3.264,floor,faceV],[3.264,floor,faceV],[3.264,floor+2.728,faceV],[-3.264,floor+2.728,faceV]);
  for(const side of [-1,1]) {
    // Twin continuous lights curve over the conference table.
    const curve=(f:number,offset:number):[number,number,number]=>[
      (f-.5)*10.408,floor+height-.093,center+side*(1.412+.633*Math.sin(pi*f))+offset];
    k.strip(m.light,28,t=>[curve(t,.085),curve(t,-.085)]);
    k.strip(m.groove,28,t=>{
      const [x,y,z]=curve(t,side*.09);
      return [[x,y-.083,z],[x,y+.093,z]];
    },side<0);
    k.strip(m.pearl,28,t=>{
      const [u,h,v]=curve(t,side*.089);
      return [[u,h-.083,v],[u,h-.159,v+side*.584]];
    },side>0);
    for(let i=0;i<8;i++){
      const [u,h,v]=curve((i+.5)/8,-side*.346);
      k.drum(u,v,h+.046,h+.096,.033,m.light,6);
    }
  }
  setting(k);
}
