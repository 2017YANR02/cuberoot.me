import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { floor, pi, sides, type Foyer, type Frame } from './space-shanghai-bund-service-interior-kit';
import type { Vec3 } from './space-state';

const roundPower = (x: number, exp: number) => Math.sign(x)*Math.pow(Math.abs(x),exp);

// A loose back cushion with a flattened seam and two compressed corners.
// Its seam follows the same deformed equator as the filling.
function pillow({ m }: Foyer, f: Frame, width: number, high: number, seed: number) {
  const geo = new THREE.SphereGeometry(1,22,12);
  const points = geo.getAttribute('position');
  const soft = (x: number, y: number, z: number): Vec3 => {
    const u = roundPower(x,.403), v = roundPower(y,.436);
    const fold = Math.sin(u*9.17+seed*2.119+v*2.58)*.012 + .006*Math.sin(u*16.52+v*7.6);
    return [u*width*.5+.012*v, v*high*.5+fold*v*v+.01*u,
      roundPower(z,.651)*.144-.047*v+u*u*.036+fold*u*u];
  };
  for (let i=0;i<points.count;i++)
    points.setXYZ(i,...soft(points.getX(i),points.getY(i),points.getZ(i)));
  geo.computeVertexNormals();
  f.add(m.linen,geo);
  const welt = Array.from({length:24},(_,i)=>soft(Math.sin(pi*i/12),Math.cos(pi*i/12),0));
  f.tube(m.wool,welt,.0052,32,true);
}

function boxSeat(k: Foyer, f: Frame, places: number, seed: number) {
  const {m,contact} = k;
  const body = places===1 ? m.wool : m.leather;
  const width = places*.786+.211;
  contact(f.at(0,0,0),.79,places===1?.704:1.35);
  // Four narrow dark legs, including the inward return below each foot.
  for (const s of sides) for (const e of sides) {
    const u=s*(width/2-.092);
    f.bar(m.ink,[u,0,e*.299],[u,.223,e*.279],.029,false);
    f.box(m.umber,u,.018,e*.299,.032,.036,.036);
    if (e>0) f.box(m.ink,u,.184,0,.025,.035,.603);
    f.box(m.gold,u,.176,e*.276,.035,.007,.051);
  }
  f.box(m.ink,0,.204,-.018,width-.092,.047,.677);
  f.box(body,0,.273,-.014,width-.035,.139,.768,.044);
  f.box(body,0,.502,-.348,width,.496,.166,.061);
  for (const s of sides) {
    f.box(body,s*(width-.116)/2,.39,.018,.115,.332,.74,.038);
    f.box(body,s*(width-.116)/2,.544,.021,.121,.07,.728,.028);
  }
  for (let seat=0;seat<places;seat++) {
    const u = .782*(seat-(places-1)/2);
    f.box(m.linen,u,.379,.056,.756,.145,.617,.062);
    const edge: Vec3[] = [];
    for (let j=0;j<4;j++) for (let t=0;t<4;t++) {
      const a = (j+t/3)*pi/2;
      edge.push([u+(j===0||j===3?.312:-.312)+.067*Math.cos(a),.404,
        .056+(j<2?.244:-.244)+.066*Math.sin(a)]);
    }
    f.tube(m.wool,edge,.0046,32,true,4);
    pillow(k,f.place(u,.593,-.169,.015*Math.sin(seed+seat)),.739,.344,seed+seat);
  }
}

// Lower tan chairs have a continuous shell curling down into the arms.
// The several radial profiles keep a rounded lip, a hollow back and a
// thin pinched return above the black sled base.
function tub({m,contact}: Foyer, f: Frame) {
  contact(f.at(0,0,0),.584,.612);
  const profile = [[-.049,0],[.013,0],[.033,.078],[.042,.869],[.031,.975],
    [.013,1],[-.034,.997],[-.062,.942],[-.074,.247],[-.058,.052]];
  const xyz: number[] = [], indices: number[] = [], piping: Vec3[] = [];
  const sections=22, n=profile.length;
  for (let i=0;i<=sections;i++) {
    const angle = (i/sections-.5)*pi, s=Math.sin(angle), c=Math.cos(angle);
    const u=.369*roundPower(s,.62), v=.23-.576*roundPower(c,.723);
    const low=.249+.038*s*s, h=.514-.323*Math.abs(s)**3;
    for (const [j,[r,y]] of profile.entries()) {
      const p: Vec3 = [u+r*s,low+y*h,v-r*c-.056*y*c];
      xyz.push(...p);
      if (j===5) piping.push(p);
      if (i===sections) continue;
      const a=i*n+j, b=i*n+(j+1)%n;
      indices.push(a,b,b+n,a,b+n,a+n);
    }
  }
  for (const side of sides) {
    const first = side<0 ? 0 : sections*n, centre = xyz.length/3;
    xyz.push(side*.369,.287+.191*.407,.23);
    for (let j=0;j<n;j++) {
      const a=first+j, b=first+(j+1)%n;
      if (side>0) indices.push(centre,a,b);
      else indices.push(centre,b,a);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(xyz.length*2/3),2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  f.add(m.leather,geo);
  f.tube(m.wool,piping,.005,26,false,4);
  // Narrow the back edge to follow the chair's wraparound leather shell.
  const pad = new RoundedBoxGeometry(.619,.163,.589,1,.078);
  const pos = pad.getAttribute('position');
  for (let i=0;i<pos.count;i++) {
    const depth = .5-pos.getZ(i)/.589;
    pos.setX(i,pos.getX(i)*(1-.30*depth*depth));
  }
  pad.computeVertexNormals();
  f.add(m.wool,pad,0,.339,.067);
  f.box(m.ink,0,.244,-.009,.505,.031,.482);
  for (const side of sides) {
    const x=.244*side;
    f.tube(m.ink,[[x,.256,-.175],[x*1.179,.04,-.281],[x*1.175,.012,-.245],
      [x*1.168,.012,.258],[x*1.111,.038,.284],[x,.248,.195]],.013,17,false,6);
    f.box(m.chrome,x,.232,0,.031,.019,.425);
  }
}

function table({m,contact}: Foyer, f: Frame, radius: number) {
  contact(f.at(0,0,0),radius*1.3,radius*1.3);
  f.disc(m.umber,0,.389,0,radius,.034,32);
  f.disc(m.pearl,0,.411,0,radius-.008,.024,32);
  f.add(m.gold,new THREE.TorusGeometry(radius-.003,.006,5,32).rotateX(pi/2),0,.416);
  for (let i=0;i<3;i++) {
    const face=f.place(0,0,0,2*pi*i/3);
    face.bar(m.ink,[radius*.818,.008,0],[radius*.687,.395,0],.025,false);
    face.bar(m.ink,[radius*.725,.355,0],[0,.358,0],.02,false);
    face.disc(m.gold,radius*.816,.016,0,.017,.032,8);
  }
  f.lathe(m.china,0,0,[[.06,.422],[.075,.431],[.081,.48],[.079,.521],[.062,.562],
    [.059,.569],[.065,.574],[.065,.58],[.053,.58],[.052,.56],[.061,.522]],18);
  f.disc(m.umber,0,.543,0,.051,.031,14);
  for (let i=0;i<9;i++) {
    const stem=f.place(0,.55,0,2.39996*i);
    const u=.068+.047*Math.sin(16.23*i), h=.093+.081*Math.cos(8.051*i);
    stem.bar(m.green,[0,0,0],[u,h,0],.004,false);
    const leaf=new THREE.SphereGeometry(1,7,4).scale(.052,.012,.023).rotateZ(h*3.31-.291);
    stem.add(i%2?m.green:m.shoots,leaf,u,h);
  }
}

export function seating(k: Foyer) {
  const { east } = k;
  const spot = (x: number, d: number, yaw=0) => east.place(x,floor,-d,yaw);
  boxSeat(k,spot(-9.811,8.228,pi-.087),1,1);
  boxSeat(k,spot(-9.816,10.629,.116),1,4);
  tub(k,spot(-8.493,9.267,pi*.528));
  table(k,spot(-9.699,9.443),.387);
  boxSeat(k,spot(-10.441,14.282,-pi/2),2,5);
  table(k,spot(-9.341,14.246),.363);
  tub(k,spot(-8.319,13.574,pi*.572));
  tub(k,spot(-8.313,14.935,pi*.423));
}
