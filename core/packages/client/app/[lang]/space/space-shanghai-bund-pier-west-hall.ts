import { CircleGeometry, CylinderGeometry } from 'three';
import { front, localFace, panel, type Face } from './space-shanghai-block';
import { boarding, lawn, lobby, pairs, rect, type West } from './space-shanghai-bund-pier-west-kit';
import type { Vec3 } from './space-state';

// Brushed airport seats have one bent shell per place, a common spine
// and a polished loop only at each end of the row.
function seats(k: West, f: Face, y: number, places: number) {
  const {m,lines,strut} = k;
  const bend = [[.368,.438],[.316,.481],[.14,.462],[-.089,.436],[-.147,.451],[-.191,.509],
    [-.273,.821],[-.329,1.004],[-.366,1.034],[-.394,1.012]];
  const pitch=.613, half=places*pitch/2;
  for (let i=0;i<places;i++) {
    const u=(i+.5)*pitch-half;
    for (let j=1;j<bend.length;j++) {
      const [z,h]=bend[j-1], [v,t]=bend[j];
      const a=f(u-.278,y+h,z), b=f(u+.278,y+h,z), c=f(u+.278,y+t,v), d=f(u-.278,y+t,v);
      lines(m.enamel).quad(a,b,c,d);
      for (const sign of pairs) strut(f(u+sign*.278,y+h,z),f(u+sign*.278,y+t,v),.028,m.nickel);
    }
    strut(f(u,y+.405,-.112),f(u,y+.324,.025),.108,m.machinery);
  }
  strut(f(-half,y+.342,0),f(half,y+.342,0),.106,m.truss);
  for (const s of pairs) {
    const leg = s*(half-.353);
    for (const n of pairs) {
      strut(f(leg,y+.344,0),f(leg,y+.054,n*.337),.085,m.nickel,.062);
      strut(f(leg,y+.022,n*.304),f(leg,y+.022,n*.394),.084,m.rubber,.044);
    }
    const path = [[.031,.342],[.228,.621],[.202,.715],[.109,.751],[-.151,.748],[-.248,.682],[0,.338]];
    lines(m.nickel).chain(path.map(([v,h])=>f(half*s,y+h,v)),.044,6);
  }
}

function ceiling(k: West) {
  const {g,m,disk,strut} = k;
  // Flat luminous centres surrounded by a larger flared metal reflector,
  // as in the terminal's photographs of the underground passenger hall.
  const rows = [
    [-4.08,-14,18],[-1.764,-16,21],[.552,-16,21],[2.868,-12,17],[5.184,-3,12],
  ];
  for (const lower of [true,false]) {
    const high = lower ? boarding-.355 : lawn-.412;
    // Recessed acoustical rafts stop on the inboard side of the voids.
    const start = lower ? -15.26 : -8.51;
    const end = lower ? 4.05 : 15.36;
    k.slab(rect(start,end,-4.771,3.693),high+.013,.102,m.panels);
    for (let x=start+.32;x<end;x+=1.267) {
      strut([x,high-.093,-4.77],[x,high-.093,3.69],.044,m.machinery,.021);
    }
    for (const [z,west,east] of rows) {
      for (let x=west;x<east;x+=2.53) {
        if (lower && x>4.37 && x<14.12 && z>-3.27 && z<2.1) continue;
        if (!lower && x<-8.35 && z<-1.34) continue;
        if (x>15.22 && z<-2 || x<-8.7 && x>-11.55 && z>-1 && z<1) continue;
        if (x>-.725 && x<2.49 && z>3.07) continue;
        const y=high-.382;
        strut([x,high,z],[x,y,z],.047,m.machinery);
        g.add(new CylinderGeometry(.228,.555,.141,16,1,true),m.satin,[x,y+.024,z]);
        g.add(new CylinderGeometry(.289,.555,.042,16,1,true),m.enamel,[x,y-.0255,z]);
        g.add(new CircleGeometry(.29,16).rotateX(Math.PI/2),m.lamp,[x,y-.005,z]);
      }
    }
    strut([-18.84,high-.119,-4.979],[19.76,high-.119,-4.979],.084,m.vermilion,.084,8);
    for (let x=-16.62;x<20;x+=3.5) {
      strut([x,high-.188,-4.979],[x,high,-4.979],.031,m.truss);
      disk([x,high-.185,-4.979],.074,.042,m.vermilion,8);
    }
  }
}

function lift(k: West) {
  const {m,g,strut,lightbox} = k;
  const x=-17.824, z=-3.85;
  const face=localFace(x,z+1.37,0);
  g.box([3.47,lawn-.831,2.746],[x,(lawn-.831)/2+lobby,z],m.panels);
  for (const [i,y] of [lobby,boarding].entries()) {
    const cut = i ? lawn-.412 : boarding-.35;
    for (const s of pairs) {
      panel(g,face,[.794,2.375,.048],[s*.407,y+1.191,.044],m.truss);
      panel(g,face,[.102,2.468,.112],[s*.855,y+1.235,.058],m.nickel);
      panel(g,face,[.77,cut-y,.095],[s*1.316,(cut+y)/2,.049],m.pale);
    }
    panel(g,face,[1.822,.147,.131],[0,y+2.44,.065],m.nickel);
    panel(g,face,[.281,.411,.101],[1.161,y+1.136,.113],m.navy);
    panel(g,face,[.112,.07,.032],[1.161,y+1.138,.171],m.lamp);
    panel(g,face,[2.212,.59,.114],[0,y+2.845,.066],m.navy);
    lightbox(face,m.led,[-.554,y+2.832,.133],i?'2':'1',.242,.382);
    lightbox(face,m.led,[.28,y+2.837,.133],'LIFT',.813,.195);
    strut(face(-1.712,cut-.123,.114),face(1.712,cut-.123,.114),.05,m.led);
  }
}

function service(k: West) {
  const {g,m,lightbox} = k;
  const desk=localFace(18.568,2.529,-Math.PI/2);
  panel(g,desk,[2.76,1.043,.746],[0,lobby+.523,0],m.panels);
  for (let i=0;i<13;i++) panel(g,desk,[.189,.824,.032],[(i-6)*.207,lobby+.562,.39],m.timber);
  panel(g,desk,[2.911,.082,.894],[0,lobby+1.06,.019],m.enamel);
  panel(g,desk,[2.749,.036,.063],[0,lobby+.986,.401],m.lamp);
  panel(g,desk,[.453,.098,.233],[0,lobby+1.144,-.083],m.truss);
  panel(g,desk,[.629,.388,.071],[0,lobby+1.359,-.046],m.navy);
  panel(g,desk,[.595,.342,.022],[0,lobby+1.359,-.087],m.inlay);
  panel(g,desk,[.577,.022,.206],[0,lobby+1.115,-.289],m.truss);
  for (let i=0;i<5;i++) {
    panel(g,desk,[.451,.009,.021],[-.04,lobby+1.129,-.354+i*.032],m.machinery);
    panel(g,desk,[.243,.013,.009],[-.09,lobby+1.429-i*.034,-.102],m.enamel);
  }
  panel(g,desk,[.112,.214,.011],[.191,lobby+1.351,-.102],m.floor);
  panel(g,desk,[.107,.026,.017],[.218,lobby+1.499,-.004],m.jade);
  // Low document trays and a clear literature holder flank the screen.
  for (const y of [1.128,1.205]) {
    panel(g,desk,[.39,.066,.309],[.756,lobby+y,-.013],m.machinery);
    panel(g,desk,[.341,.017,.246],[.756,lobby+y+.033,-.025],m.enamel);
  }
  panel(g,desk,[.339,.226,.108],[-.839,lobby+1.217,.123],m.clear);
  for (let i=0;i<3;i++) {
    const u=-.936+i*.098;
    panel(g,desk,[.089,.212,.066],[u,lobby+1.286,.105],i===1?m.inlay:m.navy);
    panel(g,desk,[.079,.021,.018],[u,lobby+1.37,.136],m.amber);
  }
  panel(g,desk,[.734,.545,.048],[0,lobby+.583,.436],m.navy);
  lightbox(desk,m.led,[0,lobby+.588,.468],'i',.194,.397);

  // The orientation panel at the bottom faces people arriving from
  // the park. The one above the bridge faces the opposite direction.
  const jamb = front(k.survey[15],k.survey[9]);
  const gate: Face = (u,y,out=0) => jamb(u,y,out+.855);
  for (const [face,y,w] of [[localFace(16.37,-.61,-Math.PI/2),lobby,3.623],
    [gate,boarding,3.018]] as const) {
    panel(g,face,[w,.727,.144],[0,y+3.154,.077],m.navy);
    panel(g,face,[.654,.612,.019],[.401*w,y+3.154,.157],m.amber);
    lightbox(face,m.navy,[.401*w,y+3.159,.177],'1',.312,.484);
    lightbox(face,m.led,[-.36,y+3.149,.159],'BOARDING',w-.982,.264);
    for (const side of pairs) {
      const cap=y===lobby?boarding-.35:lawn-.412;
      k.strut(face(w*.341*side,y+3.499),face(w*.341*side,cap),.039,m.satin);
    }
  }
}

function waves(k: West) {
  const {m,lines} = k;
  for (const y of [lobby,boarding]) {
    const wave = (x: number,w: number): Vec3 => [x,y+.007,2.661+.61*Math.sin(.278*x+.5)+w];
    for (let i=0;i<44;i++) {
      const x = -11+i*.615;
      for (const [a,b] of [[-.362,.232],[.31,.393]]) {
        lines(m.inlay).quad(wave(x,a),wave(x,b),wave(x+.615,b),wave(x+.615,a));
      }
    }
  }
}

export function westHall(k: West) {
  ceiling(k);
  lift(k);
  service(k);
  waves(k);
  for (const x of [-11.17,-5.85,.42]) seats(k,localFace(x,-4.019,0),lobby,6);
  for (const x of [5.59,11.78]) {
    seats(k,localFace(x,4.779,Math.PI),lobby,5);
    seats(k,localFace(x,4.647,0),boarding,5);
  }
  seats(k,localFace(-10.091,1.481,.298),boarding,5);
  seats(k,localFace(17.57,1.744,-1.39),boarding,5);
  seats(k,localFace(.347,-3.792,0),boarding,5);
}
