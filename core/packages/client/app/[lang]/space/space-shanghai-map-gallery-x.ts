import * as THREE from 'three';
import { panel, ribbon, type Plan, type Point, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { cx, cz, eastX, fabric, floors, north, pi, rect, surface, west, type Kit } from './space-shanghai-map-gallery-kit';

// The openings are paired at the extreme ends of the two cross walls.
// The broad opening beside the escalators occurs on the first floor only.
function observationRail(k:Kit, f:Face, start:number, end:number, y:number, depth:number) {
  const {g,m}=k;
  const count=Math.ceil((end-start)/2.13), step=(end-start)/count;
  const rail=(x:number,h:number,w:number,t:number,d:number) =>
    panel(g,f,[w,t,d],[x,y+h,depth],m.steel);
  for(let i=0;i<=count;i++) rail(start+i*step,.515,.046,1.034,.072);
  for(const h of [.058,1.004]) rail((start+end)/2,h,end-start+.041,.048,.068);
  panel(g,f,[end-start+.052,.021,.089],[(start+end)/2,y+1.039,depth],m.silver);

  // Real open welded mesh. Thin strips share a material and face both
  // directions, with the two sets of wires offset through the rail.
  for(let j=0;j<count;j++) {
    const l=start+j*step+.022, r=l+step-.044;
    const wires=Math.ceil((r-l)/.067);
    for(let i=1;i<wires;i++) {
      const u=l+(r-l)*i/wires;
      ribbon(g,[f(u-.0042,y+.076,depth),f(u-.0042,y+.991,depth)],
        [f(u+.0042,y+.076,depth),f(u+.0042,y+.991,depth)],m.steel);
    }
    for(let i=1;i<14;i++) {
      const h=y+.079+i*.0644;
      ribbon(g,[f(l,h,depth+.005),f(r,h,depth+.005)],
        [f(l,h+.0084,depth+.005),f(r,h+.0084,depth+.005)],m.steel);
    }
  }
}

function tower(k:Kit) {
  const {g,m}=k;
  const h=26.845, s=.56, w=2.018;
  g.box([s,h-floors[0],17],[west-s/2,(h+floors[0])/2,cz],m.cool);
  g.box([s,h-2.565,17],[eastX+s/2,(h+2.565)/2,cz],m.cool);
  const end:Face=(z,y,d=0)=>[eastX+d,y,cz-z];
  observationRail(k,end,-8.462,8.462,floors[0],.108);
  for(const [d,y] of [[.08,2.572],[.244,2.571],[.405,2.57]]) {
    panel(g,end,[16.98,.053,.062],[0,y,d],m.steel);
  }
  for(const side of [-1,1]) {
    const f:Face=(u,y,out=0)=>[cx+side*u,y,cz+side*(8.5+out)];
    panel(g,f,[17-2*w,h-floors[0],s],[0,(h+floors[0])/2,s/2],m.cool);
    for(const sign of [-1,1]) {
      const u=sign*(8.5-w/2);
      // A coped corner return continues behind the observation port.
      panel(g,f,[s,h-floors[0],s-.008],[sign*(8.5+s/2),(h+floors[0])/2,s/2],m.cool);
      for(let i=0;i<floors.length;i++) {
        const y=floors[i], top=floors[i+1]??h, lintel=y+3.263;
        panel(g,f,[w,top-lintel,s],[u,(top+lintel)/2,s/2],m.cool);
        for(const edge of [-1,1]) {
          panel(g,f,[.035,3.263,.117],[u+edge*(w/2-.014),y+1.6315,.438],m.silver);
          panel(g,f,[.049,3.26,.022],[u+edge*(w/2-.026),y+1.63,.514],m.steel);
        }
        panel(g,f,[w,.042,.114],[u,lintel-.013,.434],m.silver);
        panel(g,f,[w,.023,.086],[u,y+.01,.16],m.steel);
        observationRail(k,f,u-w/2+.034,u+w/2-.034,y,.078);
      }
    }
  }
  // The existing city pavement is continuous. Show the northwest lifting
  // table docked at street level without cutting a pit through that terrain.
  const x=west+3.295,z=north+3.295;
  g.box([6.5,.025,6.5],[x,.146,z],m.silver);
  g.box([6.397,.011,6.397],[x,.162,z],m.hall);
  for(const side of [-1,1]) for(const a of [-2.48,2.48]) {
    g.box([.166,.017,.071],[x+a,.173,z+side*3.094],m.steel);
  }
}

function rig(k:Kit) {
  const {g,m}=k;
  // Diffusion blinds and a service grid sit below the old roof slab. Their
  // projection is the existing 13.49 x 16.06 m rooflight, with no second roof.
  g.box([16.986,.09,16.985],[cx,26.779,cz],m.dark);
  for(let i=0;i<8;i++) for(let j=0;j<5;j++) {
    g.box([13.49/8-.048,.053,16.06/5-.062],
      [cx+(i-3.5)*13.49/8,26.706,cz+(j-2)*16.06/5],m.sky);
  }
  for(let i=-4;i<=4;i++) {
    const x=cx+i*13.49/8;
    g.box([.077,.303,16.22],[x,26.528,cz],m.steel);
    g.box([.163,.032,16.21],[x,26.367,cz],m.dark);
  }
  for(let j=-2.5;j<=2.5;j++) {
    const z=cz+j*16.06/5;
    g.box([16.972,.193,.083],[cx,26.269,z],m.dark);
    g.box([16.952,.048,.175],[cx,26.159,z],m.steel);
  }
  for(const x of [-7.49,7.49]) {
    for(let i=0;i<3;i++) {
      g.add(new THREE.CylinderGeometry(.108,.108,16.58,10).rotateX(pi/2),m.steel,
        [cx+x+(i-1)*.282,26.003,cz]);
    }
  }
  for(const d of [-6,-3,0,3,6]) {
    const z=cz+d;
    for(const s of [-1,1]) {
      const x=cx+s*6.66;
      g.box([.102,.601,.131],[x,25.909,z],m.dark);
      for(let i=0;i<4;i++) {
        const u=cx+s*6.66+i*.35;
        g.beam([u,25.636,z],[u+.35,25.986,z],.033,m.steel);
        g.beam([u+.35,25.636,z],[u,25.986,z],.033,m.steel);
      }
    }
    for(const y of [25.634,25.985]) g.box([16.42,.065,.081],[cx,y,z],m.steel);
    for(let j=-3;j<=3;j++) {
      const x=cx+j*2;
      g.box([.17,.16,.184],[x,25.537,z],m.dark);
      g.add(new THREE.CylinderGeometry(.101,.144,.283,8,1,true),m.dark,[x,25.34,z]);
      g.add(new THREE.CircleGeometry(.116,8).rotateX(pi/2),m.lamp,[x,25.194,z]);
    }
  }
  for(const s of [-1,1]) for(const t of [-1,1]) {
    const x=cx+s*4.13,z=cz+t*6;
    g.box([.484,.312,.32],[x,25.405,z],m.steel);
    for(const a of [-.108,.108]) g.beam([x+a,25.36,z],[x+a,24.857,z],.028,m.dark);
    g.add(new THREE.TorusGeometry(.113,.024,5,11,1.68*pi).rotateZ(pi*.52),m.steel,[x,24.782,z]);
  }
}

// A static exhibition study. Two opposite postures of a humpback meet a
// suspended ocean chart. The cloth shapes, stitching and cartography here
// are procedural, with no artwork images or recorded audio in the scene.
const sea = 6.09;
type Mammal = { x:number; z:number; jaw:number; tail:number; yaw:number; scale:number };
const ascending:Mammal={x:-2.92,z:-2.89,jaw:16.82,tail:1.773,yaw:-.367,scale:1};
const descending:Mammal={x:2.87,z:2.84,jaw:1.17,tail:14.63,yaw:.663,scale:.905};
const profile = [[0,.081],[.036,.446],[.087,.748],[.15,1.144],[.236,1.479],[.34,1.581],
  [.421,1.532],[.522,1.283],[.651,.852],[.762,.59],[.876,.409],[.938,.343],[1,.484]];

function radius(t:number) {
  for(let i=1;i<profile.length;i++) {
    const [a,r]=profile[i-1], [b,q]=profile[i];
    if(t<=b) return r+(q-r)*(t-a)/(b-a);
  }
  return .484;
}

function point(a:Mammal,t:number,u:number,v:number):Vec3 {
  const co=Math.cos(a.yaw), si=Math.sin(a.yaw);
  u=a.scale*(u+.29*Math.sin(6.15*t)-.12);
  v=a.scale*(v-.71*(2*t-1)**3+.155*Math.sin(4*t));
  return [cx+a.x+co*u-si*v,a.jaw+(a.tail-a.jaw)*t,cz+a.z+si*u+co*v];
}

function whale(k:Kit,a:Mammal) {
  const {g,m}=k;
  const width=(t:number)=>pi*(.685+.147*Math.sin(4.91*t)-.087*Math.cos(11*t));
  const hoop=(theta:number,t:number,offset=0):Vec3=>{
    const r=radius(t)+offset;
    return point(a,t,Math.sin(theta)*r,Math.cos(theta)*r*(1.087-.124*Math.cos(5.79*t)));
  };
  surface(g,m.midnight,23,33,(u,t)=>hoop((2*u-1)*width(t),t));
  // Upper frame is left exposed where the textile does not close.
  for(let j=0;j<19;j++) {
    const t=j/18, w=width(t);
    surface(g,m.steel,9,1,(u,v)=>hoop(w+u*2*(pi-w),t+.00163*(v-.5),.008));
  }
  for(const s of [-1,-.5,0,.5,1]) {
    surface(g,m.steel,1,27,(u,t)=>hoop(pi+s*(pi-width(t))+.026*(u-.5)/radius(t),t,.011));
  }
  for(let i=-5;i<=5;i++) {
    surface(g,i%3 ? m.indigo : m.steel,1,16,(u,v)=>{
      const t=.043+v*.456;
      return hoop((i+.11*(u-.5))*(.166+.127*Math.cos(4.12*t)),t,.017);
    });
  }
  for(const s of [-1,1]) {
    const eye=hoop(s*1.718,.223,.055);
    g.add(new THREE.IcosahedronGeometry(.101,1),m.steel,eye);
    g.add(new THREE.IcosahedronGeometry(.074,1),m.dark,hoop(s*1.718,.223,.106));
    g.add(new THREE.IcosahedronGeometry(.025,0),m.ivory,hoop(s*1.735,.221,.182));
    for(let i=0;i<10;i++) {
      const t=.041+.0141*i;
      g.add(new THREE.IcosahedronGeometry(.034+.007*(i%3)),m.silver,hoop(s*(width(t)-.084),t,.022));
    }
    // The high pectorals of the rising animal and the lower, more swept
    // pair on the diving animal remain clear of the horizontal fabric.
    const fin=(v:number,t:number):Vec3=>{
      const a0=2*pi*v, sweep=Math.sin(pi*t);
      const w=.018+(.601+.118*sweep)*(1-t)**.47;
      const scallop=.046*Math.cos(15*pi*t)*Math.max(0,Math.cos(a0));
      const h=(a.jaw>a.tail ? .273+.197*t : .214+.068*t)+w*Math.cos(a0)*.073;
      return point(a,h,s*(1.017+3.871*t+.21*sweep),.184-.372*t+.296*sweep+.36*w*Math.sin(a0)+scallop);
    };
    surface(g,m.midnight,9,16,fin);
    surface(g,m.indigo,2,14,(u,v)=>{
      const p=fin(.174+u*.092,v*.978);
      p[0]-=.012*Math.sin(a.yaw); p[2]+=.012*Math.cos(a.yaw);
      return p;
    });
    for(let j=0;j<6;j++) g.add(new THREE.IcosahedronGeometry(.033),m.ivory,fin(.026,.35+.098*j));
    const fluke=(v:number,t:number):Vec3=>{
      const a0=2*pi*v;
      const w=.021+.53*(1-t)**.45+.25*Math.sin(pi*t);
      const h=.995+.059*t+.034*Math.sin(2*t*pi)+w*Math.cos(a0)*.057;
      return point(a,h,s*(.011+3.038*t),.352*Math.sin(3.27*t)+Math.sin(a0)*w*.292);
    };
    surface(g,m.midnight,10,17,fluke);
    surface(g,m.ivory,4,17,(v,t)=>{
      const p=fluke(.108+v*(.205+.056*Math.sin(t*14)),.269+.702*t);
      p[0]-=.014*Math.sin(a.yaw); p[2]+=.014*Math.cos(a.yaw);
      return p;
    });
    for(let j=0;j<11;j++) {
      g.add(new THREE.IcosahedronGeometry(.024+.012*(j%3)),j%4?m.steel:m.ivory,fluke(.753,.36+.057*j));
    }
    for(const p of [fluke(.255,.884),fin(.005,.864),hoop(s*2.052,.151),hoop(s*1.891,.55)]) {
      // Tension wires continue to the next overhead batten.
      const z=cz+Math.max(-2,Math.min(2,Math.round((p[2]-cz)/3)))*3;
      g.beam(p,[p[0],25.651,z],.012,m.steel);
    }
  }
}

function chart(k:Kit) {
  const {g,m}=k;
  const ring=(offset:number):Plan=>Array.from({length:144},(_,i)=>{
    const a=2*pi*i/144;
    const r=6.67+.454*Math.sin(2*a)+.236*Math.sin(8*a)+.204*Math.cos(13*a)+.106*Math.sin(23*a)+.091*Math.cos(41*a)+offset;
    return [cx+r*Math.cos(a),cz+r*Math.sin(a)];
  });
  const holes=[ascending,descending].map(a=>{
    const t=(sea-a.jaw)/(a.tail-a.jaw), [x,,z]=point(a,t,0,0);
    const r=radius(t)*a.scale*1.12+.302;
    return Array.from({length:40},(_,i):Point=>[x+r*Math.cos(i*pi/20),z+r*Math.sin(i*pi/20)]);
  });
  const edges=rect(cx-8.232,cz-8.232,cx+8.232,cz+8.232);
  const contours=[ring(.294),ring(.104),ring(.037),ring(-.246)];
  fabric(g,m.sand,edges,sea,[contours[0]]);
  for(let i=0;i<3;i++) fabric(g,[m.amber,m.saffron,m.cyan][i],contours[i],sea,[contours[i+1]]);
  // The pale and dark dye marks share exact edges with the surrounding
  // sheet, so the underside reads as fabric from the long 1F opening.
  const dye:Plan[]=[];
  for(const [x,z,w,h] of [[3.71,-2.11,1.14,.52],[-3.57,1.612,1.05,.821],[-1.64,3.68,.83,1.155],
    [1.41,-3.416,1.018,.915],[-1.743,.091,.682,.47],[1.05,1.072,.413,.296]]) {
    const patch=(s:number):Plan=>Array.from({length:36},(_,i)=>{
      const t=2*pi*i/36;
      const r=s*(1+.139*Math.sin(3*t+x)+.093*Math.sin(7*t+z)+.042*Math.cos(11*t));
      return [cx+x+w*r*Math.cos(t),cz+z+h*r*Math.sin(t)];
    });
    const a=patch(1), b=patch(.894), c=patch(.641);
    dye.push(a);
    fabric(g,m.cyan,a,sea,[b]);
    fabric(g,m.indigo,b,sea,[c]);
    fabric(g,m.azure,c,sea);
  }
  fabric(g,m.azure,contours[3],sea,[...holes,...dye]);
  for(const path of holes) for(let i=0;i<path.length;i++) {
    const [x,z]=path[i], [u,v]=path[(i+1)%path.length];
    g.beam([x,sea,z],[u,sea,v],.027,m.ivory);
  }
  // Migration threads remain visible on both faces of the hanging map.
  for(const s of [-1,1]) {
    const route=(u:number,v:number,band:number):Vec3=>{
      const x=-4.191+u*8.17;
      return [cx+s*(x+.02*v),sea+.019*s,
        cz+s*(2.29-.646*x+.612*Math.sin(5.64*u)+band*.074+.046*v)];
    };
    for(let j=0;j<4;j++) surface(g,j===2?m.saffron:m.amber,32,1,(u,v)=>route(u,v,j));
    for(let j=0;j<3;j++)surface(g,j===1?m.ivory:m.amber,44,1,(u,v)=>{
      const x=9.86*u-4.93;
      return [cx+s*x,sea+.011*s,cz+s*(.508-.59*x+.213*Math.sin(u*15)+.091*j+.049*v)];
    });
  }
  for(const side of [-1,1]) for(let i=-4;i<=4;i++) {
    const axis=i*1.966;
    g.beam([cx+axis,sea,cz+side*8.232],[cx+axis,26.302,cz+side*8.03],.012,m.steel);
    g.beam([cx+side*8.232,sea,cz+axis], [cx+side*8.118,
      Math.abs(i)===4?26.282:25.632,cz+(Math.abs(i)===4?Math.sign(i)*8.03:Math.round(axis/3)*3)],.012,m.steel);
  }
  for(const p of edges) {
    const q=edges[(edges.indexOf(p)+1)%4];
    g.beam([p[0],sea,p[1]],[q[0],sea,q[1]],.052,m.steel);
  }
}

export function centralGallery(k:Kit) {
  tower(k);
  rig(k);
  chart(k);
  whale(k,ascending);
  whale(k,descending);
}
