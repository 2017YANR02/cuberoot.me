import * as THREE from 'three';
import { ribbon } from './space-shanghai-block';
import { centre, count, east, north, pier, sides, soffit, south, tau, west, type Hall } from './space-shanghai-bund-news-hall-kit';
import type { Vec3 } from './space-state';

// A shallow saucer fits below the existing mezzanine windows. The curved
// shell is real, with small gilded smalti supplied by the Bund interior
// finish. Only bands, gores and applied plasterwork need extra geometry.
const radius=3.032;
const rise=(r:number)=>5.18-.91*(r/radius)**2;
const polar=(a:number,r:number,y:number):Vec3=>[r*Math.sin(a),y,centre+r*Math.cos(a)];

export function goldDome(k:Hall) {
  const { g,m,ring,box,turn,light,bar,oval }=k;
  const ceiling=new THREE.Shape();
  ceiling.moveTo(north,east-centre);
  ceiling.lineTo(south,east-centre);
  ceiling.lineTo(south,west-centre);
  ceiling.lineTo(north,west-centre);
  ceiling.closePath();
  // One sample per angle. A second sample at 2*pi is almost coincident
  // with the first and collapses when packed into the Float32 mesh.
  const eye=new THREE.Path(count(96).map(i=>{
    const a=tau*i/96;
    return new THREE.Vector2(radius*Math.cos(a),radius*Math.sin(a));
  }));
  ceiling.holes.push(eye);
  g.add(new THREE.ShapeGeometry(ceiling,48).rotateX(Math.PI/2),m.lime,[0,soffit,centre]);
  const circle=(r:number,drop=0)=>count(97).map(i=>polar(i*tau/96,r,rise(r)-drop));
  // Construct the intrados with one continuous profile from centre to rim.
  turn(m.leaf,0,centre,count(15).map(i=>{
    const r=.266+(radius-.266)*i/14;
    return [r,rise(r)];
  }),96);
  for(const [lo,hi,mat] of [
    [.413,.473,m.amber],[.498,.518,m.gold],[.647,.678,m.amber],
    [2.454,2.497,m.amber],[2.553,2.582,m.bronze],[2.735,2.784,m.amber],
    [2.827,2.873,m.gold],[2.906,2.991,m.amber],
  ] as const) ribbon(g,circle(hi,.009),circle(lo,.009),mat);
  // Taper the radial joints toward the crown. A slender leaf in each
  // sector returns into the inner band, with a lozenge at the perimeter.
  const ray=(a:number,r0:number,r1:number,width:number,fixed:boolean)=>{
    const edge=(side:number)=>count(9).map(i=>{
      const t=i/8, r=r0+(r1-r0)*t;
      const amplitude=fixed ? .0075/r : width*(.055+.945*Math.sin(Math.PI*t)**.72);
      return polar(a+side*amplitude,r,rise(r)-(fixed?.012:.015));
    });
    ribbon(g,edge(-1),edge(1),fixed?m.bronze:m.amber);
  };
  for(const i of count(32)) {
    const angle=tau*i/32;
    ray(angle,.694,2.438,0,true);
    const half=angle+tau/64;
    ray(half,.701,1.47+.197*(i%2),.043,false);
    const p=(a:number,r:number)=>polar(half+a,r,rise(r)-.019);
    ribbon(g,[p(-.036,2.66),p(.001,2.741)],[p(-.001,2.579),p(.036,2.66)],m.amber);
  }
  // Lathe profiles wind from above the ceiling toward the room on the
  // inside face. The plaster rolls bridge the square soffit to the dome.
  turn(m.bianco,0,centre,[[3.009,4.319],[2.996,4.251],[2.987,4.203],
    [2.946,4.184],[2.927,4.151],[2.935,4.117],[2.964,4.102],
    [3.063,4.105],[3.111,4.159],[3.171,4.176],[3.233,4.247],[3.274,4.317]],96);
  ring(m.bronze,0,4.099,centre,2.958,3.068,true,96);
  ring(m.gold,0,4.094,centre,2.985,3.039,true,96);
  ring(m.opal,0,4.156,centre,3.106,3.138,true,96);
  for(const i of count(56)) {
    const a=i*tau/56;
    const [x,y,z]=polar(a,3.19,4.192);
    box(m.lime,x,y,z,.113,.106,.147,0,a);
    if(i%4===0) {
      const q=polar(a,2.886,4.294);
      light(...q,.148);
    }
  }
  // The four plaster spandrels occupy the corners outside the ring.
  for(const sx of sides) for(const sz of sides) {
    const x=sx*2.662,z=centre+sz*2.662;
    ring(m.shadow,x,4.292,z,0,.411,true,24);
    ring(m.bianco,x,4.271,z,.342,.398,true,24);
    ring(m.gold,x,4.258,z,.324,.344,true,24);
    for(const i of count(8)) {
      const a=i*tau/8;
      g.add(new THREE.SphereGeometry(1,7,4).scale(.052,.037,.119).rotateY(a),
        m.lime,[x+.187*Math.sin(a),4.251,z+.187*Math.cos(a)]);
    }
    oval(m.bianco,x,4.231,z,.111,.082,.111,0,8,4);
  }
  // A short bronze suspension and opaline bowl leave the vault legible
  // from the entrance and do not interrupt the view of the relief.
  turn(m.bronze,0,centre,[[.072,4.886],[.125,4.964],[.135,5.025],[.265,5.096],
    [.311,5.104],[.332,5.151],[.318,5.204]],32);
  ring(m.gold,0,4.884,centre,0,.076,true,24);
  k.drum(m.bronze,0,4.418,centre,.028,.957,.028,12);
  for(const i of count(6)) {
    const a=tau*i/6, top=polar(a,.086,4.941),bot=polar(a,.433,3.997);
    bar(m.bronze,top,bot,.018,true);
    bar(m.gold,polar(a,.423,3.998),polar(a,.253,3.748),.013,true);
    oval(m.gold,...bot,.026,.046,.026,0,7,4);
  }
  turn(m.opal,0,centre,[[.073,3.704],[.156,3.723],[.271,3.765],[.365,3.847],
    [.419,3.937],[.428,3.978]],36);
  ring(m.opal,0,3.973,centre,0,.417,false,36);
  turn(m.bronze,0,centre,[[.407,3.917],[.438,3.926],[.443,3.946],[.424,3.951],
    [.426,3.987],[.441,3.992],[.441,4.012],[.421,4.018]],36);
  turn(m.gold,0,centre,[[.019,3.609],[.038,3.636],[.039,3.67],[.104,3.699],
    [.117,3.723],[.092,3.735]],24);
  oval(m.bronze,0,3.605,centre,.023,.027,.023);
  light(0,4.055,centre,.84);
  light(0,3.548,centre,.43);
}

// Four short entablatures, not a second room above the entrance.
export function ceilingBeams(k:Hall) {
  const {m,box,spot}=k;
  for(const side of sides) {
    const z=centre+side*pier;
    for(const [height,w,depth,mat] of [
      [4.182,.266,.235,m.lime],[4.063,.292,.061,m.bianco],
      [4.021,.312,.025,m.shadow],[3.985,.272,.051,m.lime],
      [3.957,.211,.014,m.bronze],
    ] as const) {
      box(mat,0,height,z,2*pier+w,depth,w);
      box(mat,side*pier,height,centre,w,depth,2*pier-w+.005);
    }
    for(const x of [-3.941,-2.23,2.23,4.431,6.314]) spot(x,centre+side*4.224,soffit,.052);
    for(const dz of [-1.697,0,1.697]) spot(side*4.262,centre+dz,soffit,.048);
    // Paired beams continue over the passage along the signed side.
    box(m.lime,5.569,4.189,z,4.219,.224,.213);
    box(m.bianco,5.551,4.062,z,4.208,.049,.243);
    box(m.lime,-4.275,4.192,z,1.61,.223,.219);
    box(m.bianco,-4.278,4.059,z,1.634,.054,.24);
    spot(6.364,centre+side*1.422,soffit,.063);
  }
}
