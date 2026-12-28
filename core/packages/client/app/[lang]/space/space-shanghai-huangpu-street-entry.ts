import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { box, foot, mezzanine, pair, pane, run, shifted, type House } from './space-shanghai-huangpu-street-kit';
import { stairStart } from './space-shanghai-huangpu-street-stair';

const top=6.393, centre=3.631;

// The district's restoration scheme shows the brass lift between two runs
// of chestnut stairs, with the dark outer case extending through the ceiling.
function lift(k: House) {
  const {m}=k, f=shifted(k.east.f,centre);
  const d=stairStart-.063, width=2.025;
  box(m.wood,f,0,(top+foot)/2,d-1.23,width,top-foot,2.46);
  for (const s of pair) {
    for (const i of run(17))
      box(m.oak,f,s*width/2,3.288,d-.088-i*.143,.018,6.138,.009);
    m.wood.strut(f(s*.956,5.786,d-.267),f(s*1.541,6.309,d-.267),.126);
    m.wood.strut(f(s*.956,6.293,d-.267),f(s*1.618,6.293,d-.267),.13);
  }
  for (const level of [foot,mezzanine]) {
    const head=level+2.117;
    box(m.brass,f,0,level+1.065,d+.031,1.595,2.13,.057);
    for (const s of pair) {
      box(m.iron,f,s*.836,level+1.152,d+.092,.084,2.315,.14);
      box(m.wood,f,s*.923,level+1.178,d+.109,.093,2.352,.203);
      box(m.oak,f,s*.912,level+.138,d+.157,.159,.276,.205);
    }
    // The criss-cross relief is fixed to a closed door. The lift itself
    // is not a teleport or an extra opening in the walkable floor.
    for (const i of run(11)) {
      const x=-.76+i*.152;
      box(m.iron,f,x,level+1.061,d+.072,.017,2.113,.029);
      if (i<10) for (const h of [.033,.438,1.296,1.698]) {
        for (const s of pair) {
          const a=x+.076+s*.076, b=x+.076-s*.076;
          m.iron.strut(f(a,level+h,d+.072+s*.01),f(b,level+h+.39,d+.072+s*.01),.016);
        }
      }
    }
    box(m.iron,f,0,head+.053,d+.094,1.806,.139,.187);
    box(m.wood,f,0,head+.175,d+.086,1.838,.179,.113);
    for (const i of run(12)) {
      const p=(j: number) => f(.896*Math.cos(Math.PI*j/12),head+.219+.161*Math.sin(Math.PI*j/12),d+.109);
      const q=(j: number) => f(.896*Math.cos(Math.PI*j/12),head+.214,d+.109);
      m.wood.quad(q(i),p(i),p(i+1),q(i+1));
      m.oak.strut(p(i),p(i+1),.044);
    }
    const h=head+.153, theta=level===foot?2.71:2.23;
    for (const j of run(16)) {
      const at=(u: number,r: number)=>f(r*Math.cos(u),h+r*Math.sin(u),d+.158);
      const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
      m.iron.triangle(f(0,h,d+.158),at(a,.174),at(b,.174));
      m.brass.strut(at(a,.178),at(b,.178),.021);
    }
    m.brass.strut(f(0,h,d+.18),f(.137*Math.cos(theta),h+.137*Math.sin(theta),d+.18),.017);
    box(m.brass,f,.912,level+1.197,d+.242,.111,.237,.043);
    box(m.iron,f,.912,level+1.208,d+.267,.049,.059,.024);
  }
}

function plasterArch(k: House) {
  const {m}=k, f=shifted(k.east.f,k.east.w/24,-7.764);
  const spring=2.347, head=3.393, half=1.143;
  for (const s of pair) {
    box(m.lime,f,s*1.325,(foot+head)/2,0,.362,head-foot,.332);
    box(m.wood,f,s*1.299,foot+.449,.034,.348,.895,.375);
    box(m.oak,f,s*1.301,foot+.916,.035,.401,.075,.412);
    for (const [y,h,w] of [[2.153,.051,.416],[2.226,.102,.493],[2.344,.095,.589]])
      box(m.sill,f,s*1.294,y,0,w,h,.421);
    const volute=run(15).map(i=>{
      const t=i*.483, r=.115-i*.0068;
      return f(s*(1.311+r*Math.cos(t)),2.059+r*Math.sin(t),.199);
    });
    m.sill.chain(volute,.037,5);
  }
  const p=(i: number,d: number,r=0) => {
    const a=Math.PI*i/18;
    return f((half+r)*Math.cos(a),spring+(.647+r)*Math.sin(a),d);
  };
  const h=(i: number,d: number)=>f(half*Math.cos(Math.PI*i/18),head,d);
  for (const i of run(18)) {
    m.lime.quad(p(i,.166),h(i,.166),h(i+1,.166),p(i+1,.166));
    m.lime.quad(p(i+1,-.166),h(i+1,-.166),h(i,-.166),p(i,-.166));
    m.lime.quad(p(i,-.166),p(i,.166),p(i+1,.166),p(i+1,-.166));
    for (const s of pair) m.sill.strut(p(i,s*.164,.046),p(i+1,s*.164,.046),.081,6);
  }
}

function lamp(k: House, x: number, y: number, d: number) {
  const {g,m,east:{f}}=k;
  g.add(new THREE.CylinderGeometry(.238,.218,.065,14),m.iron.material,f(x,y-.031,d));
  g.add(new THREE.CylinderGeometry(.215,.222,.023,14),m.brass.material,f(x,y-.073,d));
  g.add(new THREE.SphereGeometry(1,12,4,0,2*Math.PI,Math.PI/2,Math.PI/2).scale(.195,.119,.195),
    m.lamp.material,f(x,y-.083,d));
  g.add(new THREE.CylinderGeometry(.046,.027,.034,9),m.brass.material,f(x,y-.205,d));
}

// Private doors stay closed. The street and stair routes share one entrance
// gallery with panelled skirts, cornices and the restored doorway scrolls.
function gallery(k: House) {
  const {m,east:{f}}=k;
  const frame=(x: number,z: number,angle: number): Face => {
    const at=localFace(x,z,angle);
    return (u,y,d=0)=>f(...at(u,y,d));
  };
  const low=mezzanine-.164;
  function partition(wall: Face, w: number, b: number,t: number, dressed = true) {
    box(m.lime,wall,0,(b+t)/2,-.068,w,t-b,.136);
    if (!dressed) return;
    box(m.wood,wall,0,b+.477,.017,w,.949,.039);
    for (const [h,v,o] of [[.095,.148,.042],[.898,.039,.051],[.968,.073,.061]])
      box(m.wood,wall,0,b+h,o,w-.003,v,o*1.32);
    const count=Math.max(2,Math.round(w/.192));
    for (let i=1;i<count;i++)
      pane(m.oak,wall,i*w/count-w/2-.004,i*w/count-w/2+.004,b+.181,b+.875,.038);
    box(m.sill,wall,0,t-.126,.023,w-.004,.117,.061);
    box(m.lime,wall,0,t-.05,.049,w-.012,.096,.131);
  }
  // Widths here use the Jinshan street axis. Positive x points north.
  partition(frame(.591,-3.932,-Math.PI/2),7.711,foot,low);
  partition(frame(3.503,-3.931,Math.PI/2),7.727,foot,low);
  partition(frame(6.553,-7.911,Math.PI),6.146,foot,low);
  partition(frame(.591,-9.079,-Math.PI/2),2.628,foot,top,false);
  partition(frame(.591,-13.231,-Math.PI/2),5.691,foot,top,false);
  partition(frame(6.641,-13.183,Math.PI/2),5.712,foot,top,false);
  partition(frame(6.828,-13.238,-Math.PI/2),5.764,foot,low);
  partition(frame(9.622,-11.918,Math.PI/2),8.382,foot,low);
  partition(frame(9.622,-11.912,Math.PI/2),8.367,mezzanine,top);
  partition(frame(6.828,-13.233,-Math.PI/2),5.768,mezzanine,top);
  partition(frame(5.076,-7.915,Math.PI),9.149,mezzanine,top);
  // These panels are soffits as well as the second-floor tread surface.
  box(m.wood,f,5.071,(mezzanine+low)/2,(stairStart-.034)/2,9.212,mezzanine-low,-stairStart-.034);
  box(m.wood,f,8.233,(mezzanine+low)/2,(stairStart-16.18)/2,2.872,mezzanine-low,16.18+stairStart);
  box(m.lime,f,5.093,low-.038,(stairStart-.065)/2,9.135,.076,-stairStart-.065);
  box(m.lime,f,8.246,low-.038,(stairStart-15.994)/2,2.865,.076,15.994+stairStart);
  const floor=(x: number,d: number,w: number,length: number) =>
    box(m.tile,f,x,foot-.012,d,w,.047,length);
  floor(2.038,-3.929,2.938,7.861);
  floor(5.125,-9.096,9.08,2.466);
  floor(8.249,-13.152,2.729,5.596);
  for (const s of pair)
    box(m.wood,f,2.036+s*1.142,foot+.016,-4.108,.049,.013,7.525);
  // The mailbox fronts are closed and carry no names or apartment numbers.
  box(m.wood,f,3.399,1.691,-4.716,.217,1.146,2.049);
  for (const i of run(4)) for (const j of run(5)) {
    const y=1.281+i*.271, d=-5.496+j*.396;
    box(m.oak,f,3.276,y,d,.034,.246,.374);
    box(m.iron,f,3.251,y+.051,d,.019,.033,.274);
    box(m.brass,f,3.243,y-.037,d-.101,.026,.041,.053);
  }
  // Fire riser beside the landing window in the published restoration views.
  m.fired.strut(f(.793,foot,-15.718),f(.793,top,-15.718),.055,7);
  m.fired.strut(f(.793,4.043,-15.718),f(.793,4.043,-10.408),.041,6);
  for (const [x,y,d] of [[2.051,low-.076,-2.331],[2.051,low-.076,-5.965],
    [3.533,low-.076,-9.108],[8.23,low-.076,-11.618],[8.23,low-.076,-14.754],
    [4.34,top,-9.334],[2.569,top,-14.807],[8.081,top,-13.807]])
    lamp(k,x,y,d);
}

export function entrance(k: House) {
  gallery(k);
  plasterArch(k);
  lift(k);
}
