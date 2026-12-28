import { between, localFace, panel, type Face, type Point } from './space-shanghai-block';
import { at, lawn, pairs, type West } from './space-shanghai-bund-pier-west-kit';
import type { Vec3 } from './space-state';

function chaise(k: West, frame: Face) {
  const {m,strut,lines,g} = k;
  const bent = [[-.955,.789],[-.389,.349],[.013,.329],[.55,.391],[.893,.334]];
  for (const s of pairs) {
    const path=bent.map(([v,h])=>frame(.327*s,lawn+h,v));
    lines(m.timber).chain(path,.059,4,false,.074);
    for (const t of pairs) {
      strut(frame(s*.309,lawn+.336,t*.167),frame(s*.309,lawn+.02,t*.562),.043,m.truss);
    }
  }
  for (let i=1;i<bent.length;i++) {
    const [a,b]=bent[i-1], [c,d]=bent[i];
    const surface = (u: number,t: number) => frame(u,lawn+b+t*(d-b)+.018,a+t*(c-a));
    lines(m.linen).quad(surface(-.303,0),surface(-.303,1),surface(.303,1),surface(.303,0));
    for (const v of [-.182,.182]) {
      strut(surface(v,0),surface(v,1),.016,m.satin,.044);
    }
  }
  panel(g,frame,[.601,.085,.143],[0,lawn+.784,-.863],m.linen);
}

function umbrella(k: West, x: number, z: number, r: number) {
  const {m,disk,strut,lines} = k;
  const height=lawn+2.698;
  disk([x,lawn+.056,z],.342,.121,m.truss);
  disk([x,lawn+1.36,z],.044,2.727,m.nickel,10);
  disk([x,lawn+.704,z],.612,.064,m.timber,16);
  disk([x,height+.046,z],.063,.113,m.timber,8);
  const pole: Vec3=[x,height,z];
  const fan = (j: number,radius: number,drop: number): Vec3 => {
    const a=j*Math.PI/4;
    return [x+radius*Math.cos(a),height-drop,z+radius*Math.sin(a)];
  };
  for (let j=0;j<8;j++) {
    const a=fan(j,r*.536,.177), b=fan(j+1,r*.536,.177), c=fan(j,r,.481), d=fan(j+1,r,.481);
    lines(m.linen).triangle(pole,b,a);
    lines(m.linen).quad(a,b,d,c);
    lines(m.linen).quad(c,d,fan(j+1,r,.566),fan(j,r,.566));
    strut(fan(0,0,.539),a,.031,m.timber);
    strut(a,c,.035,m.satin);
  }
  for (const side of pairs) {
    const seat=localFace(x+side*.973,z,Math.PI/2*side);
    panel(k.g,seat,[.493,.074,.456],[0,lawn+.455,0],m.timber);
    panel(k.g,seat,[.493,.333,.054],[0,lawn+.714,-.192],m.linen);
    for (const n of pairs) {
      strut(seat(n*.18,lawn+.013,.2),seat(n*.18,lawn+.44,-.19),.032,m.truss);
      strut(seat(n*.18,lawn+.013,-.2),seat(n*.18,lawn+.44,.19),.032,m.truss);
    }
  }
}

export function westRoof(k: West) {
  const {m, hull:{ring}, screen,strut} = k;
  // On the 2025 aerial view the grass deck is bordered in silver,
  // with a low glass rail and a row of recliners looking to Pudong.
  const parapet = ring.map<Point>(([x,z])=>[x*.992,z*.974]);
  for (let i=0;i<parapet.length;i++) {
    const a=parapet[i], b=parapet[(i+1)%parapet.length];
    strut(at(a,lawn+.094),at(b,lawn+.094),.162,m.satin,.248);
    strut(at(a,lawn+.24),at(b,lawn+.24),.166,m.nickel,.045);
    screen(a,b,lawn+.234,lawn+1.116);
    strut(at(a,lawn+1.124),at(b,lawn+1.124),.069,m.satin);
    strut(at(a,lawn+.145),at(a,lawn+1.102),.048,m.nickel);
    if (i%3===1) {
      k.bar(between(a,b,.16),between(a,b,.84),lawn+.156,.035,.027,m.lamp,.084);
    }
  }

  for (let i=0;i<9;i++) {
    const x=-6.84+2.276*i;
    const z=3.71+.172*x-.011*x*x;
    chaise(k,localFace(x,z,.351-.019*x));
  }
  for (let i=0;i<3;i++) chaise(k,localFace(13.81+i*1.48,2.47-i*.312,-.211));
  umbrella(k,-5.971,-2.782,1.924);
  umbrella(k,4.323,-2.932,1.69);
  // The narrow metal seam is visible along the straight inland chord.
  strut([-16.01,lawn+.008,-.424],[20.86,lawn+.008,-.424],.054,m.satin,.015);
}
