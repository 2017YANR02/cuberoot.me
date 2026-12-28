import * as THREE from 'three';
import { both, pi, seq, type Frame, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';

// An open Chinese fret. Make the stepped squares as through-holes with a
// solid return so the opposite booth and the blue-lit bar remain visible.
function loop(w:number,h:number,rim:number,d:number) {
  function corners(q:number) {
    return [[-w+q,-h+q],[w-q,-h+q],[w-q,h-q],[-w+q,h-q]].map(([x,y])=>new THREE.Vector2(x,y));
  }
  const shape=new THREE.Shape(corners(0));
  shape.holes.push(new THREE.Path(corners(rim).reverse()));
  return new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,-d/2);
}

function grille(k:Room,f:Frame,width:number,bays:number,long=false) {
  const {m}=k;
  f.box(0,.329,0,width,.654,.158,m.lacquer);
  f.box(0,.652,0,width+.018,.091,.191,m.bronze);
  f.box(0,3.132,0,width,.173,.199,m.lacquer);
  f.box(0,3.047,0,width-.025,.041,.206,m.bronze);
  const pitch=(width-.094)/bays;
  for(const i of seq(bays+1)) {
    const x=(i-bays/2)*pitch;
    const end=i===0||i===bays;
    f.box(x,end?1.61:1.847,0,end?.117:.074,end?3.22:2.415,end?.209:.098,m.lacquer);
    if(end)for(const s of both)f.box(x,1.855,s*.108,.033,2.222,.021,m.bronze);
  }
  for(const y of [1.466,2.242])f.box(0,y,0,width-.118,.067,.116,m.lacquer);
  for(const i of seq(bays)) {
    const x=(i+.5-bays/2)*pitch;
    for(const j of seq(3)) {
      const y=1.077+j*.778;
      const q=Math.min(.286,pitch*.337);
      const knot=loop(q,q,.047,.071).rotateZ(pi/4);
      knot.scale((pitch-.042)/(q*Math.SQRT2*2),.749/(q*Math.SQRT2*2),1);
      f.add(knot,x,y,0,m.lacquer);
      if((i+j)%2===0)f.add(loop(.178,.182,.028,.083),x,y,0,j===1?m.bronze:m.lacquer);
    }
    if(long)for(const s of both) {
      f.box(x,.355,s*.083,pitch-.084,.383,.019,m.plum);
    }
  }
}

function column(k:Room,x:number,z:number,side:number) {
  const {m,box}=k;
  box(x,1.861,z,.257,3.718,.267,m.lacquer);
  box(x,.216,z,.335,.428,.344,m.stone);
  box(x,3.247,z,.413,.194,.419,m.bronze);
  box(x,3.443,z,.484,.203,.487,m.lacquer);
  box(x,1.736,z+side*.148,.148,.932,.068,m.bronze);
  box(x,1.767,z+side*.239,.156,.62,.148,m.amberGlow);
  for(const s of both) {
    box(x,1.764+s*.313,z+side*.221,.193,.047,.21,m.gold);
    box(x+s*.081,1.768,z+side*.319,.018,.636,.022,m.lacquer);
  }
  k.bounce(x,1.792,z+side*.495,.364);
}

export function cage(k:Room) {
  const {box,frame,m}=k;
  for(const s of both) {
    const centre=15.046+s*2.535;
    for(const x of [-6.72,-2.24,2.24,6.72]) {
      grille(k,frame(x,centre,pi/2),2.879,3);
      column(k,x,centre-1.467*s,-s);
      column(k,x,centre+1.467*s,s);
      box(x,3.72,centre,.195,.217,4.893,m.lacquer);
    }
    for(const x of [-4.48,0,4.48]) {
      grille(k,frame(x,centre+1.467*s),4.262,5,true);
      // A luminous slit above the timber grid at each run of tables.
      box(x,3.355,centre+1.462*s,4.153,.083,.097,m.azure);
      box(x,3.515,centre+1.462*s,4.164,.095,.147,m.lacquer);
    }
    for(const i of seq(4)) {
      box(0,3.894,centre+(i-1.5)*.861,13.972,.124,.076,m.lacquer);
    }
  }
  for(const x of [-5.54,-3.425,-1.071,1.071,3.425,5.54]) {
    box(x,3.991,15.046,.093,.126,10.711,m.lacquer);
  }
  // The return face of the Ling Ling back bar lines the connecting aisle.
  for(const x of [-4.094,-2.047,0,2.047,4.094]) {
    const f=frame(x,9.515);
    f.box(0,1.566,0,1.954,3.132,.057,m.blue);
    f.add(loop(.878,1.329,.061,.079),0,1.571,.049,m.lacquer);
    for(const y of [.855,1.581,2.307]) {
      f.add(loop(.481,.481,.041,.039).rotateZ(pi/4),0,y,y===1.581?.108:.066,m.bronze);
    }
  }
}
