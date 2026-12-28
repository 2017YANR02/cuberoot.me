import * as THREE from 'three';
import { localFace, onFace, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { entrance, gallery, upper, front, landing, wellFront, lin, pi, sides, type AmpireRoom } from './space-shanghai-ampire-explore-kit';

// Preserved red stair on the central west axis. The half landing has one
// middle flight and two narrower return flights. Each has its own soffit,
// not a closed wedge. The rosettes are visible from the storey below.
const steps=14, outer=2.286, middle=.92, inside=1.02, back=-17.963;
const midRail=.853, returnRail=1.096;

function panelledSoffit(k: AmpireRoom,f: Face,w: number,h: number) {
  const {m,part,frame,skin,g} = k;
  const r=Math.min(w*.323,.435);
  part(f,m.red,0,0,.005,w-.054,h-.064,.024);
  for (const s of sides) {
    part(f,m.vermilion,s*(w/2-.052),0,.032,.034,h-.07,.036);
    const lo=r+.12,a=h/2-.127,b=(a+lo)/2;
    for (const t of sides) {
      const x=t*(w-.175)/4;
      frame(f,m.claret,x,b*s,.022,(w-.276)/2,a-lo,.046,.021);
      frame(f,m.vermilion,x,b*s,.045,(w-.276)/2-.036,a-lo-.036,.028,.029);
    }
  }
  for (const [R,d,z,mat] of [[r,.034,.037,m.claret],[r-.029,.022,.062,m.vermilion],
    [r-.073,.016,.055,m.red]] as const)
    onFace(g,f,new THREE.TorusGeometry(R,d,4,21).translate(0,0,z),mat);
  for (let i=0;i<16;i++) {
    const a=i*pi/8;
    const p = (r0: number,t: number): Point => [r0*Math.sin(a+t),r0*Math.cos(a+t)];
    skin(f,m.vermilion,[p(.042,-.061),p(r-.12,-.114),p(r-.094,0),p(r-.12,.114),p(.042,.061)],.018,.037);
  }
  onFace(g,f,new THREE.SphereGeometry(.072,10,6).scale(1,1,.57).translate(0,0,.053),m.red);
}

function newel(k: AmpireRoom,x: number,y: number,z: number,direction: number,carve: boolean) {
  const {box,m,skin,part} = k;
  box(m.red,x,y+.459,z,.142,1.026,.142);
  for (const [h,w,t,mat] of [[.064,.181,.163,m.claret],[.157,.161,.043,m.red],
    [.933,.166,.045,m.vermilion],[.981,.211,.061,m.claret],[1.021,.191,.032,m.red],
    [1.054,.218,.035,m.vermilion]] as const) box(mat,x,y+h,z,w,t,w);
  if (!carve) return;
  const f = localFace(x,z,direction>0?0:pi);
  for (const s of sides) {
    part(f,m.vermilion,s*.043,y+.512,.073,.011,.638,.015);
    for (const t of sides) {
      const tip=y+.539+t*.336;
      const edge=(u:number,h:number):Point=>[s*u,tip-h*t];
      skin(f,m.vermilion,[edge(.008,0),edge(.061,.013),edge(.039,.032),edge(.062,.047),
        edge(.026,.053),edge(.052,.096),edge(.031,.089),edge(.054,.162),edge(.013,.106)],.071,.016);
    }
  }
}

// A twisted square spindle catches four ribbons of light at grazing angles.
// End faces are buried in the square sockets above and below it.
function twist(k: AmpireRoom,x: number,y: number,z: number) {
  const {m,cast} = k;
  for (const [v,h] of [[.158,.184],[.796,.154]]) {
    const socket=new THREE.CylinderGeometry(.0385,.0385,h,4,1,true,pi/4);
    const flat=socket.toNonIndexed();
    flat.computeVertexNormals();
    cast(flat,m.red,x,y+v,z);
    socket.dispose();
  }
  const count=10;
  const geo=new THREE.PlaneGeometry(1,1,4,count);
  const p=geo.getAttribute('position');
  for (let i=0;i<p.count;i++) {
    const v=Math.floor(i/5)/count,a=-(i%5)*pi/2-v*3.25*pi;
    const r=.034+.004*Math.cos(2*pi*v);
    p.setXYZ(i,r*Math.cos(a),.746-v*.51,r*Math.sin(a));
  }
  // Face normals on the four helical strips must remain independent.
  const facets=geo.toNonIndexed();
  facets.computeVertexNormals();
  cast(facets,m.vermilion,x,y,z);
  geo.dispose();
}

function railing(k: AmpireRoom,x: number,y0: number,z0: number,y1: number,z1: number) {
  const {m,rod,g,skin} = k;
  const slope=(y1-y0)/(z1-z0);
  for (const [h,w,d,mat] of [[.016,.125,.167,m.red],[.106,.109,.043,m.claret],
    [.847,.091,.074,m.claret],[.892,.123,.058,m.red],[.936,.107,.038,m.vermilion]] as const)
    rod(mat,[x,y0+h,z0],[x,y1+h,z1],w,false,d);
  for (const t of [0,1])
    newel(k,x,lin(y0,y1,t),lin(z0,z1,t),t===0?Math.sign(z0-z1):Math.sign(z1-z0),true);
  const n=4;
  for (let i=0;i<n;i++) {
    const t=(i+.5)/n, z=lin(z0,z1,t), h=lin(y0,y1,t)+.479;
    const oval = new THREE.TorusGeometry(1,.107,4,16);
    const q=oval.getAttribute('position');
    for (let j=0;j<q.count;j++) {
      const u=q.getX(j)*.197,v=q.getY(j)*.314;
      q.setXYZ(j,-q.getZ(j)*.293,h+v+slope*u,z+u);
    }
    oval.computeVertexNormals();
    g.add(oval,m.vermilion,[x,0,0]);
    const f:Face=(a,b,d=0)=>[x-d,h+b+slope*a,z+a];
    for (const sign of sides) {
      const points:Plan = [[0,.018],[.047,.077],[.019,.133],[.023,.317],[-.023,.317],
        [-.018,.129],[-.049,.074]];
      skin(f,m.red,points.map(([u,v])=>[u,v*sign]),-.023,.046);
    }
    skin(f,m.vermilion,[[-.112,0],[-.047,-.041],[0,-.031],[.043,-.039],[.105,0],
      [.048,.039],[0,.027],[-.05,.043]],-.037,.074);
    for (const dt of [-.336,.336,.438]) {
      if (i===n-1 && dt>.4) continue;
      const s=t+dt/n;
      twist(k,x,lin(y0,y1,s),lin(z0,z1,s));
    }
  }
}

function run(k: AmpireRoom,x: number,w: number,y0: number,y1: number,centre: boolean) {
  const {m,skin,box,rod} = k;
  const z0=centre?wellFront:landing,z1=centre?landing:wellFront;
  const sign=Math.sign(z1-z0),r=(y1-y0)/steps,pitch=(z1-z0)/steps;
  const outline:Plan=[[z0,y0-.182]];
  for (let i=0;i<steps;i++) {
    const z=z0+i*pitch,h=y0+(i+1)*r;
    outline.push([z,h-.032],[z-.018*sign,h-.032],[z-.018*sign,h-.009],[z-.01*sign,h]);
    // Cap each tread against its own section of the inclined soffit.
    // Triangulating the entire sawtooth at once connects collinear
    // nosings several steps apart, which collapse at Float32 precision.
    const span:Plan=[[z,h-r-.182],...outline.slice(-4),[z+pitch,h],[z+pitch,h-.182]];
    for (const side of sides)
      skin(localFace(x+side*w/2,0,-side*pi/2),m.red,span.map(([a,b])=>[-side*a,b]),0);
    if (i<steps-1) outline.push([z+pitch,h]);
    box(m.vermilion,x,h-.017,z-.015*sign,w-.025,.023,.013);
  }
  outline.push([z1,y1],[z1,y1-.182]);
  outline.push(outline[0]);
  const edge=(side:number)=>outline.map(([z,y]):[number,number,number]=>[x+side*w/2,y,z]);
  ribbon(k.g,edge(sign),edge(-sign),m.red);
  for (const s of sides) {
    const u=x+s*(w/2-.027);
    rod(m.claret,[u,y0-.072,z0],[u,y1-.072,z1],.083,false,.148);
    rod(m.vermilion,[u,y0-.15,z0],[u,y1-.15,z1],.078,false,.024);
  }
  if (!centre || y0>entrance) {
    const h=Math.hypot(z1-z0,y1-y0),c=Math.abs(z1-z0)/h,s=sign*(y1-y0)/h;
    const f:Face=(u,v,d=0)=>[x+u,(y0+y1)/2-.182+v*s-d*c,(z0+z1)/2+v*c+d*s];
    panelledSoffit(k,f,w-.13,h-.048);
  }
}

function halfLanding(k: AmpireRoom,h:number) {
  const {box,m,rod} = k;
  const depth=landing-back;
  box(m.red,0,h-.093,(landing+back)/2,2*outer,.186,depth);
  box(m.claret,0,h-.169,landing+.003,outer*2+.038,.073,.122);
  const f:Face=(u,v,d=0)=>[u,h-.19-d,(landing+back)/2+v];
  for (let i=-2;i<=2;i++) for (const sign of sides)
    k.frame(f,m.vermilion,i*.865,sign*.478,.012,.785,.858,.048,.034);
  for (const side of sides) {
    const x=side*(midRail+returnRail)/2;
    box(m.red,x,h+.717,landing,.252,.092,.099);
    for (const v of [.09,.91]) rod(m.claret,[x-.122,h+v,landing],[x+.122,h+v,landing],.056);
  }
}

function wallAtLanding(k: AmpireRoom) {
  const {m,box,g,flat,part,rod} = k;
  const shape=new THREE.Shape([[-2.33,.33],[2.33,.33],[2.33,13.203],[-2.33,13.203]].map(([x,y])=>new THREE.Vector2(x,y)));
  // Original sash geometry is retained. The two glass planes use the
  // same offset at the back of its jamb as the old opaque material.
  for (const [a,b,w,r,d] of [[3.286,6.825,1.677,.8385,.34],[7.974,10.357,1.699,0,.35]]) {
    const loop: Plan=[[-w/2,a],[w/2,a]];
    const n=r?22:1;
    for(let i=0;i<=n;i++) loop.push([w/2*Math.cos(pi*i/n),b-r+r*Math.sin(pi*i/n)]);
    shape.holes.push(new THREE.Path(loop.map(([x,y])=>new THREE.Vector2(x,y))));
    flat(front,m.glass,0,(a+b)/2,-18.45+d+.012,w+.036,b-a+.038);
    box(m.dark,0,a-.039,-17.957,w+.18,.085,.345);
    for (const s of sides) box(m.claret,s*(w/2+.046),(a+b-r)/2,-17.929,.112,b-r-a,.075);
    if (r) {
      const arc=new THREE.TorusGeometry(r+.037,.054,5,22,pi);
      g.add(arc,m.claret,[0,b-r,-17.921]);
      g.add(new THREE.TorusGeometry(.367,.019,5,20),m.dark,[0,b-r,-18.012]);
      for (const s of sides) rod(m.dark,[s*.367,b-r,-18.012],[s*.367,b-r-.654,-18.012],.031);
      box(m.dark,0,b-r-.354,-18.012,w-.104,.036,.037);
    } else box(m.claret,0,b+.021,-17.929,w+.214,.098,.073);
    for (const side of sides) {
      const x=1.78*side,y=a+1.046;
      box(m.ink,x,y,-17.919,.137,.238,.11);
      k.cylinder(m.ink,x,y,-17.825,.076,.201,10);
      for (const t of sides) k.cylinder(m.glow,x,y+t*.103,-17.825,.065,.017,10);
      k.bounce(x,y+.092,-17.777,.86,1.46);
      part(front,m.vermilion,x,y-.153,-17.939,.189,.029,.118);
    }
  }
  g.add(new THREE.ExtrudeGeometry(shape,{depth:.124,bevelEnabled:false}),m.rust,[0,0,-18.078]);
}

function endRail(k: AmpireRoom) {
  const {m,box} = k;
  const z=wellFront+.071;
  for (const s of sides) newel(k,s*.862,upper,z,1,false);
  for (const [h,w,d] of [[.115,.15,.093],[.918,.095,.137],[.977,.032,.108]])
    box(m.red,0,upper+h,z,1.748,w,d);
  for (let i=-5;i<=5;i++) twist(k,i*.141,upper,z);
}

export function stair(k:AmpireRoom) {
  const {box,m} = k;
  const height=13.2-entrance,depth=wellFront-back;
  for (const s of sides) {
    const x=s*2.339;
    box(m.rust,x,entrance+height/2,(wellFront+back)/2,.118,height,depth);
    for (const h of [entrance,gallery,upper])
      box(m.red,x-s*.069,h+.101,(wellFront+back)/2,.044,.227,depth);
  }
  wallAtLanding(k);
  for (const [lower,top] of [[entrance,gallery],[gallery,upper]]) {
    const mid=(lower+top)/2;
    halfLanding(k,mid);
    run(k,0,middle*2,lower,mid,true);
    for (const s of sides) {
      run(k,s*(outer+inside)/2,outer-inside,mid,top,false);
      railing(k,s*midRail,lower+.088,wellFront+.025,mid,landing);
      railing(k,s*returnRail,top,wellFront,mid+.098,landing);
    }
  }
  // Closed, turn-ended lowest tread. The first two posts sit on the
  // semicircular returns rather than floating over a clipped rectangle.
  for (const s of sides) {
    k.cylinder(m.red,s*.909,entrance+.079,wellFront-.134,.172,.157,14);
    k.cylinder(m.vermilion,s*.909,entrance+.153,wellFront-.134,.186,.016,14);
  }
  endRail(k);
  box(m.claret,0,13.115,(wellFront+back)/2,4.67,.141,depth+.083);
  const top:Face=(a,b,d=0)=>[a,13.044-d,(wellFront+back)/2+b];
  for (const i of [-1,0,1]) for (const j of [-1,0,1])
    k.frame(top,m.red,i*1.406,j*2.095,.022,1.315,1.984,.081,.046);
}
