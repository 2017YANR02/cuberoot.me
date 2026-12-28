import * as THREE from 'three';
import { front, onFace, sides, wall, type Face } from './space-shanghai-block';
import { dining, height, offset, pair, pi, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { moulding } from './space-shanghai-bund-river-hotel-shaft';

function grill(k: RiverHotel,f: Face,x: number,w: number,open: boolean) {
  const {g,m,flat,box,lip}=k;
  const lo=dining+.151, split=dining+3.584, hi=74.917;
  const spring=hi-1.297, rise=1.009;
  flat(f,w+.014,split-lo,[x,(lo+split)/2,-.203],open?m.clear:m.display);
  flat(f,w+.014,hi-split,[x,(hi+split)/2,-.203],m.night);
  for(const v of pair) {
    box(f,[.104,hi-lo,.122],[x+v*w/2,(lo+hi)/2,-.169],m.iron);
    flat(f,.038,split-lo,[x+v*w*.286,(lo+split)/2,-.17],m.iron);
  }
  for(const y of [lo+.672,split-.863,spring]) box(f,[w,.067,.099],[x,y,-.153],m.iron);
  lip(f,w,.493,.329,[x,split+.009,.062],m.iron,'sill');
  lip(f,w,.068,.189,[x,split-.178,.11],m.zinc,'sill');
  // Dark arched spandrels under the continuous metal eave. The extrusion
  // also forms the soffit at the top of each recessed arch.
  const cap=new THREE.Shape();
  cap.moveTo(-w/2,hi);
  for(let i=0;i<=10;i++) {
    const a=i*pi/10;
    cap.lineTo(-w/2*Math.cos(a),spring+rise*Math.sin(a));
  }
  cap.lineTo(w/2,hi);
  cap.closePath();
  const geo=new THREE.ExtrudeGeometry(cap,{bevelEnabled:false,depth:.293,steps:1});
  onFace(g,f,geo.translate(x,0,-.186),m.iron);
  for(let i=-2;i<=2;i++) {
    const t=i*.34, h=rise*Math.sqrt(1-t*t);
    flat(f,.036,h,[x+w*t/2,spring+h/2,-.132],m.zinc);
  }
}

export function crown(k: RiverHotel) {
  const {g,m,box,lip,lantern}=k;
  g.extrude({points:offset(lantern,.274)},67.581,dining-67.581,m.rust);
  const counts=[7,2,3,2,2,1,6,3];
  sides(lantern,(a,b,side,span)=>{
    const f=front(a,b),n=counts[side],pitch=span/n;
    const width=pitch*(side===5?.597:.729);
    for(let i=0;i<n;i++){
      const x=pitch*(i-(n-1)/2);
      grill(k,f,x,width,side===1 || side===2 || side===3);
    }
    for(let i=0;i<=n;i++) {
      const end=i===0||i===n;
      const w=(pitch-width)*(end?.5:1);
      const x=i===0?(w-span)/2:i===n?(span-w)/2:pitch*(i-n/2);
      box(f,[w,6.94,.466],[x,dining+3.397,-.231],m.pier);
      const shaft=4.211;
      lip(f,w+.016,shaft,.16,[x,dining+shaft/2+.281,.129],m.stone,'pier');
      for(const [y,d,h] of [[.201,.266,.288],[.425,.206,.155],[4.36,.153,.151],[4.521,.203,.173],[4.734,.257,.254]]) {
        lip(f,w+(end?0:.177),h,d+.029,[x,dining+y,d],m.trim,'sill');
      }
      lip(f,.163,1.943,.19,[x,73.975,.145],m.iron,'pier');
    }
    const count=Math.ceil(span/.738);
    for (let i=0;i<count;i++) {
      const x=span*((i+.5)/count-.5);
      g.beam(f(x,74.877,.121),f(x,76.184,2.235),.033,m.zinc,.036);
    }
  });
  moulding(k,lantern,[
    [.568,67.79,m.trim],[.591,67.996,m.rust],[.55,68.113,m.trim],[.423,68.14,m.zinc],
    [.418,68.29,m.trim],[-.47,68.306,m.trim],
  ]);
  g.extrude({points:lantern},71.512,.338,m.zinc);
  // The roof is a folded metal plate. The underside rises toward the
  // projecting lip and the exterior ribs follow the bevel, even at bends.
  moulding(k,lantern,[
    [-.281,74.826,m.zinc],[.112,74.837,m.iron],[.151,74.92,m.edge],[2.32,76.25,m.trim],
    [2.342,76.312,m.edge],[2.351,76.421,m.zinc],[2.352,76.486,m.iron],[1.987,76.534,m.zinc],
  ]);
  const roof=offset(lantern,2.002);
  g.extrude({points:roof},76.483,.082,m.zinc);
  wall(g,roof,76.561,height,m.iron);
  wall(g,offset(roof,-.077),height,76.559,m.zinc);
  wall(g,roof,height,height,m.zinc,offset(roof,-.077));
  for(let i=0;i<18;i++){
    const x=-15.29+i*1.724;
    g.box([.053,.052,13.051],[x,76.584,8.5],m.iron);
  }
}

