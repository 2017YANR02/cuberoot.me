import * as THREE from 'three';
import { localFace, offsetPoint, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { rock } from './space-bund-huangpu-park-pond';
import { frame, seed, tau, type ParkKit } from './space-bund-huangpu-park-kit';

// Curved pergola behind the casting. The joists run radially, and the
// diamond-shaped plan at the west end wraps around a ring seat with rocks.
export function wisteria(k:ParkKit) {
  const {g,finish,light,deck,oak,glow,rail,post,spray,bench}=k;
  const gravel=huangpuParkFinish(finish('pebble walk',0x93897c,.036,.93,.063),'pebbles');
  const lilac=finish('wisteria flowers',0x9a7dae,.014,.846,.109);
  const origin=frame(-1217.4,1106.3);
  const radius=13.19,half=1.77,bays=10,lo=-.134,hi=2.169,level=.139;
  const curve=(t:number,r:number,y:number)=>{
    const a=lo+(hi-lo)*t/bays;
    return origin((radius+r)*Math.cos(a),y,(radius+r)*Math.sin(a));
  };
  const rand=seed(1973);
  const along=(a:Vec3,b:Vec3)=>localFace((a[0]+b[0])/2,(a[2]+b[2])/2,Math.atan2(b[2]-a[2],b[0]-a[0]));
  const wind=(f:Face)=>{
    let last=f(.107,0);
    for(let i=1;i<=9;i++) {
      const angle=i*1.12;
      const p=f(.12*Math.cos(angle),.343*i,.12*Math.sin(angle));
      g.beam(last,p,.063-.004*i,k.bark);
      last=p;
    }
  };
  function uprights(p:Vec3,index:number) {
    const f=localFace(p[0],p[2],index*2.37);
    post(f(0,.07),.122,3.083,oak,.118);
    if(index%3===0) wind(f);
    if(index%4!==1)return;
    g.add(new THREE.SphereGeometry(.119,8,5).scale(.59,1,.48),glow,f(0,2.368,.129));
    light.lamp(p,4.347,.248);
  }
  function lattice(a:Vec3,b:Vec3) {
    const f=along(a,b);
    const width=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const cells=Math.round(width/.169),step=width/cells;
    const u=(j:number)=>(j-cells/2)*step;
    rail(f(u(0),3.121),f(u(cells),3.121),.151,.185,oak,.042,true);
    for(const y of [2.759,2.889])rail(f(u(0),y),f(u(cells),y),.063,.034,oak,0,true);
    for(let i=1;i<cells;i++) {
      const depth=Math.max(0,4-Math.min(i,cells-i));
      const bottom=2.752-depth*.126;
      rail(f(u(i),bottom),f(u(i),3.039),.051,.031,oak,0,true);
      if(depth) {
        const dir=i<cells/2?-1:1;
        rail(f(u(i),bottom),f(u(i+dir),bottom),.049,.031,oak,.024,true);
      }
    }
  }

  // Racemes hang singly or in pairs. A varied four-lobed section keeps
  // the tips readable against the dark timber without a particle system.
  function flowers(p:Vec3) {
    const height=.229+rand()*.274;
    for(let i=0;i<4;i++) {
      const r=(1-.176*i)*.071;
      const angle=i*2.4+p[2];
      const q:Vec3=[p[0]+Math.cos(angle)*.029,p[1]-height*(i+.37)/4,p[2]+Math.sin(angle)*.029];
      g.add(new THREE.CylinderGeometry(r,.57*r,height*.327,5,1,true).rotateY(angle),lilac,q);
    }
  }
  function vine(a:Vec3,b:Vec3) {
    const f=along(a,b),length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    rail(f(-length/2,3.257),f(length/2,3.257),.088,.134,oak);
    for(let i=0;i<5;i++) {
      const u=length*((i+rand())/5-.5);
      const p=f(u,3.303,.083*rand());
      spray(p,rand()*tau,-.281+rand()*.861,.541+.583*rand());
      if(rand()<.37) spray(p,rand()*tau,-1.067,.418+.331*rand());
      if(rand()<.083) flowers(f(u,3.233,.036));
    }
  }

  const edges=(s:number):Plan=>Array.from({length:bays*4+1},(_,i)=>{
    const [x,,z]=curve(i/4,s,0);
    return [x,z];
  });
  const strip=[...edges(-half-.132),...edges(half+.132).reverse()];
  g.extrude({points:strip},-.035,level+.035,gravel);
  for(const s of [-1,1]) {
    const edge=edges(s*(half+.099));
    const rim=[...edge,...edge.map((_,i)=>offsetPoint(edge,i,.103*s)).reverse()];
    g.extrude({points:rim},.08,.118,k.pale);
    for(let i=0;i<=bays;i++) {
      const p=curve(i,s*half,0);
      uprights(p,i+(s>0?2:0));
      if(i===bays) continue;
      const q=curve(i+1,s*half,0);
      lattice(p,q);
      if(s>0?i%3===1:i===2||i===7) {
        const angle=lo+(hi-lo)*(i+.5)/bays;
        const r=curve(i+.5,s*(half-.34),0);
        bench(localFace(r[0],r[2],angle+s*Math.PI/2),level,1.862);
      }
    }
  }
  for(let i=0;i<=bays*10;i++)vine(curve(i/10,-half-.212,0),curve(i/10,half+.212,0));
  // Short sprays on the outer edge, and a broken inner border beside
  // the benches. Keep both approaches to the pergola clear.
  for(const s of [-1,1])for(let j=0;j<19;j++) {
    const t=(j+.59)*bays/19;
    if(t<.46||t>9.37)continue;
    const a=lo+t*(hi-lo)/bays+(s<0?Math.PI:0);
    const p=curve(t,s*(half+1.114),.105);
    if((j+(s>0?1:0))%3!==0)k.bush(p,.892,.593+rand()*.266,1.053,j%4===1?k.hedge:k.moss);
    for(let i=0;i<11;i++) {
      spray(curve(t+(rand()-.5)*.471,s*(half+.322+.313*rand()),.091),
        a+rand()*3.98-1.99,.333+rand()*.891,.373+rand()*.397);
    }
  }

  const end=curve(bays,0,0),r=half/Math.sin(Math.PI/8),distance=r*Math.cos(Math.PI/8);
  const cx=end[0]-distance*Math.sin(hi),cz=end[2]+distance*Math.cos(hi);
  const f=localFace(cx,cz,hi-Math.PI/2);
  const hub=(i:number,d:number,y:number)=>f(d*Math.cos((i-.5)*Math.PI/4),y,d*Math.sin((i-.5)*Math.PI/4));
  const floor:Plan=[];
  for(let i=0;i<8;i++) {
    const a=hub(i,r,0),b=hub(i+1,r,0);
    floor.push([a[0],a[2]]);
    if(i>1)uprights(a,i);
    if(i!==0&&i!==4)lattice(a,b);
    if(i===1||i===3||i===6) {
      const p=hub(i+.5,distance-.315,0);
      bench(localFace(p[0],p[2],hi+i*Math.PI/4),level,1.883);
    }
    if(i%2===0) {
      post(hub(i,1.442,.422),.105,2.84,oak);
      rail(hub(i,1.442,3.094),hub(i+2,1.442,3.094),.102,.176,oak,.072);
    }
    for(let j=0;j<8;j++) vine(hub(i+j/8,1.233,0),hub(i+j/8,r+.117,0));
  }
  g.extrude({points:floor},-.026,level+.026,gravel);
  post(f(0,.086),1.836,.427,oak,1.836,36);
  post(f(0,.491),1.882,.103,deck,1.882,36);
  post(f(0,.575),1.492,.058,k.moss,1.492,32);
  rock(k,f(.077,1.393,-.216),.535,1.069,.496);
  rock(k,f(-.191,.927,.539),.414,.533,.413);
  rock(k,f(.663,.863,.227),.263,.371,.354);
  for(let i=0;i<115;i++) {
    const a=i*2.398,r=.879+.57*rand();
    spray(f(r*Math.cos(a),.607,r*Math.sin(a)),a,.48+rand()*.82,.356+rand()*.351);
  }

  // These short runs meet the outer garden walks without a kerb across
  // the entrance. One goes to the diagonal drive, one toward Zhongshan Rd.
  function approach(entry:Face,depth:number,side:number,width:number) {
    const shape:Point[]=[[-width,0],[width,0],[width+side,depth],[-width+side,depth]];
    g.extrude({points:shape.map(([u,v])=>planPoint(entry,u,v))},-.063,.199,gravel);
  }
  const begin=curve(0,0,0);
  approach(localFace(begin[0],begin[2],lo+Math.PI),7.34,-5.533,1.81);
  const exit=hub(4.5,distance,0);
  approach(localFace(exit[0],exit[2],hi),11.217,.786,half);
}
