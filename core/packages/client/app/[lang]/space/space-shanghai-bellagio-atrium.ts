import * as THREE from 'three';
import { localFace, onFace, panel, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { axis, gallery, pane, type Hotel } from './space-shanghai-bellagio-kit';
import type { Vec3 } from './space-state';

// Above the gallery a four-storey event court sits behind the reception.
// Three LED surfaces show a permanent, original star-and-river composition.
// This is relief on the screens, with no web images or animated materials.
function moon(h:Hotel, f:Face, u:number,v:number,r:number,depth:number, bright:boolean) {
  const {g,m}=h;
  const color=bright?m.amber:m.aqua;
  const circle=(a:number,b:number,d:number,mat:THREE.Material)=>{
    const ring=new THREE.RingGeometry(a,b,r>.6?26:9).translate(u,v,d);
    onFace(g,f,ring,mat);
  };
  const core=new THREE.CircleGeometry(r*.628,r>.6?25:7).translate(u,v,depth+.02);
  onFace(g,f,core,m.lamp);
  circle(.636*r,r,depth+.017,color);
  if (r>.24) circle(1.061*r,1.139*r,depth+.008,m.aqua);
}

function painting(h:Hotel) {
  const {g,m}=h, f=localFace(-9.377,axis,-Math.PI/2);
  panel(g,f,[8.487,15.677,.281],[0,gallery+7.736,-.218],m.black);
  panel(g,f,[7.991,15.284,.237],[0,gallery+7.591,-.108],m.gold);
  pane(g,f,7.671,14.966,[0,gallery+7.474,.034],m.azure);
  // Broken bands spiral out of a gold sun. Restore the horizon to the
  // correct foreground with the darker shapes placed closest to the hall.
  const sky=(u:number,v:number,d=.048)=>f(u,gallery+v,d);
  for (let i=0;i<18;i++) {
    const arc=(dr:number): Vec3[]=>Array.from({length:29},(_,j)=>{
      const t=j/28,a=t*4.358+i*2.39996;
      const r=1.163+.105*i+.414*t+.064*Math.cos(5*a)+dr;
      return sky(r*Math.cos(a)-.061,10.33+r*Math.sin(a),.057+.0018*i);
    });
    ribbon(g,arc(0),arc(.05+.022*(i%3)),[m.aqua,m.lamp,m.blue,m.aqua,m.amber,m.aqua][i%6]);
  }
  moon(h,f,-.05,gallery+10.291,1.555,.113,true);
  for(let i=0;i<22;i++) {
    const u=(i%2===0?1:-1)*(2.744+.092*(i%10));
    const v=5.529+(i*5.646)%8.79;
    moon(h,f,u,gallery+v,.051+.057*(i%3),.107,i%3===1);
  }
  for(let i=0;i<14;i++) {
    const row=(v:number):Vec3[]=>Array.from({length:23},(_,j)=>{
      const u=(j-11)*.344;
      return sky(u,1.381+i*.377+.397*Math.sin(u*1.34-.247*i)+.117*Math.sin(j*1.346)+v,.132+.002*i);
    });
    ribbon(g,row(.158),row(0),i%3===0?m.blue:m.aqua);
  }
  for(let i=-14;i<=14;i++) {
    const x=i*.263;
    const base=2.233+.211*Math.sin(i*.39);
    const height=i===-4?3.557:i===1?3.296:i===5?2.677:.624+((i+15)*.7923)%1.297;
    pane(g,f,.277,height+.4,[x,gallery+base+(height-.4)/2,.179],m.blue);
    for(let k=0;k<3;k++) pane(g,f,.12,.037,[x,gallery+base+k*.329,.193],k===0?m.amber:m.aqua);
    if (i===-4) {
      for(const lift of [1.351,2.583]) {
        const bulb=new THREE.CircleGeometry(lift<2?.343:.235,12).translate(x,gallery+base+lift,.187);
        onFace(g,f,bulb,m.blue);
      }
      pane(g,f,.046,1.169,[x,gallery+base+height+.521,.193],m.blue);
    }
    for (let row=0;row<4;row++) {
      const length=.091+.261*Math.sin(i*2.114+row*1.555)**2;
      pane(g,f,length,.105,[x,gallery+.319+row*.426+.093*Math.sin(i+row),.203+.002*i],row%2?m.aqua:m.blue);
    }
  }
}

function portal(h:Hotel,x:number,reverse:boolean) {
  const {g,m}=h;
  const f=localFace(x,axis,reverse?Math.PI/2:-Math.PI/2);
  const border=(d:number):Plan=>{
    const w=4.683+d;
    return [[-w,0],[-w,11.444+d*.4],[-2.582-d*.397,13.545+d],[2.582+d*.397,13.545+d],[w,11.444+d*.4],[w,0]];
  };
  const path=(d:number,depth:number)=>border(d).map(([u,v])=>f(u,gallery+v,depth));
  const strip=(d:number,width:number,depth:number,mat:THREE.Material)=>{
    ribbon(g,path(d+width,depth),path(d,depth),mat);
  };
  ribbon(g,path(1.651,-.546),path(0,-.546),m.black);
  ribbon(g,path(0,-.567),path(1.651,-.567),m.black);
  ribbon(g,path(0,0),path(0,-.557),m.gold);
  ribbon(g,path(1.651,-.56),path(1.651,0),m.black);
  strip(0,1.651,.004,m.iron);
  strip(.119,1.406,.019,m.azure);
  strip(.08,.028,.047,m.lamp);
  strip(1.556,.031,.047,m.gold);
  const a=border(.12),b=border(1.52);
  for(let i=0;i<5;i++) {
    const point=(t:number,offset:number):Point=>{
      const along=(p:Plan,j:number)=>p[i][j]+t*(p[i+1][j]-p[i][j]);
      return [along(a,0)*(1-offset)+along(b,0)*offset,along(a,1)*(1-offset)+along(b,1)*offset];
    };
    for(let j=0;j<6;j++) {
      const curve=(d:number):Vec3[]=>Array.from({length:15},(_,k)=>{
        const t=k/14,r=.081+j*.153+.067*Math.cos(t*9.773+j*.539)+d;
        const [u,v]=point(t,r);
        return f(u,gallery+v,.038+j*.003);
      });
      ribbon(g,curve(.049),curve(0),j%3===0?m.blue:m.aqua);
    }
    const count=i===0||i===4?5:2;
    for(let j=0;j<count;j++) {
      const [u,v]=point((j+.527)/count,.509+.122*Math.sin(j*3.9+i));
      moon(h,f,u,gallery+v,.18+.131*Math.sin(j*5.48+i)**2,.075,(i+j)%2===0);
    }
  }
}

function loggias(h:Hotel) {
  const {g,m}=h;
  for(const side of [-1,1]) {
    const z=axis+side*9.62;
    const f=localFace(4.815,z,side>0?Math.PI:0);
    panel(g,f,[29.679,17.076,.689],[0,gallery+8.442,-.284],m.ivory);
    for (let j=-3;j<=3;j++) {
      const u=j*3.931;
      panel(g,f,[3.614,3.74,.13],[u,gallery+2.09,.108],m.walnut);
      panel(g,f,[3.411,3.53,.192],[u,gallery+2.09,.136],m.black);
      panel(g,f,[.051,3.382,.145],[u,gallery+2.064,.204],m.gold);
      for (const s of [-1,1]) panel(g,f,[.046,1.153,.09],[u+s*.162,gallery+1.771,.257],m.gold);
    }
    panel(g,f,[29.267,.427,3.412],[0,gallery+4.333,1.636],m.marble);
    panel(g,f,[29.287,.129,.138],[0,gallery+4.061,3.084],m.lamp);
    panel(g,f,[29.327,.155,.263],[0,gallery+4.495,3.361],m.gold);
    panel(g,f,[29.172,.117,.179],[0,gallery+5.755,3.319],m.iron);
    pane(g,f,29.23,1.248,[0,gallery+5.163,3.334],m.glass);
    for (let i=-8;i<=8;i++) panel(g,f,[.074,1.223,.094],[1.751*i,gallery+5.135,3.298],m.gold);
    // Fan-folded silk above both balconies.
    for (let k=0;k<14;k++) {
      const band=(v:number,depth:number)=>Array.from({length:21},(_,i)=>f(
        (i-10)*1.461,gallery+6.071+.719*k+v+.107*(i%2),.121+depth,
      ));
      ribbon(g,band(.419,.207),band(0,0),m.flax);
      ribbon(g,band(.724,0),band(.419,.207),m.ivory);
    }
  }
}

export function atrium(h:Hotel) {
  const {g,m}=h;
  const x=4.795;
  g.box([29.253,.293,19.537],[x,gallery-.151,axis],m.marble);
  for (const sign of [-1,1]) {
    for (const [u,w] of [[2.26,.087],[2.57,.22],[3.476,.962],[5.437,.706]]) {
      g.box([29.249,.016,w],[x,gallery+.003,axis+sign*u],m.black);
    }
    g.box([29.247,.018,.076],[x,gallery+.009,axis+sign*2.817],m.gold);
    g.box([.259,16.932,6.399],[19.469,13.76,axis+sign*6.575],m.marble);
  }
  g.box([.324,12.967,7.246],[19.339,15.728,axis],m.ivory);
  g.box([.368,17.093,19.394],[-9.934,13.757,axis],m.marble);
  g.box([29.6,.256,19.527],[x,22.174,axis],m.ivory);
  g.box([27.324,.197,4.56],[x,21.994,axis],m.lamp);
  for (let i=-8;i<=8;i++) g.box([.15,.158,4.633],[x+i*1.706,21.877,axis],m.iron);
  for (let i=-2;i<=2;i++) g.box([27.638,.142,.114],[x,21.892,axis+i*1.137],m.iron);
  for(const sign of [-1,1]) {
    g.box([28.426,.319,.246],[x,21.823,axis+sign*2.485],m.black);
    g.box([28.429,.049,.078],[x,21.678,axis+sign*2.673],m.lamp);
  }
  loggias(h);
  painting(h);
  portal(h,-4.076,false);
  portal(h,14.71,false);
}
