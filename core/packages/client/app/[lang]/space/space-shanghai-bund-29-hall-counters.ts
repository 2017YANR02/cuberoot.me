import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { move, pair, seq } from './space-bund-indochine-kit';
import { axis, marble, type HallKit } from './space-shanghai-bund-29-hall-kit';

// Curved chairs visible on the public side of the counters in the
// conservation photograph. The open back leaves the inlay in view.
function chair(k: HallKit, f: Face) {
  const { g, box, m, cushion, thread }=k;
  for (const s of pair) {
    const x=s*.232;
    thread(f,[[s*.251,marble,-.252],[s*.216,.71,-.209],[x,1.021,-.235],
      [s*.261,1.213,-.288]],.028,m.mahogany,6,5);
    thread(f,[[s*.241,marble,.244],[s*.221,.634,.213],[x,.777,.221],
      [s*.226,.977,.175]],.027,m.teak,5,5);
    thread(f,[[x,1.018,-.249],[s*.265,1.029,-.016],[x,.974,.231]],.027,m.teak,5,5);
    box(f,x,.718,.004,.043,.083,.463,m.mahogany);
    for (const z of [-.252,.244]) {
      const u=s*(z>0 ? .241 : .251);
      g.add(new THREE.CylinderGeometry(.028,.025,.044,6),m.brass,f(u,marble+.02,z));
    }
  }
  box(f,0,.722,.211,.455,.097,.054,m.teak);
  box(f,0,.724,-.206,.464,.074,.053,m.mahogany);
  cushion(f,0,.797,.001,.481,.107,.481,.046);
  cushion(f,0,1.082,-.249,.466,.211,.061,.028,m.leather,-.193);
  thread(f,[[-.267,1.181,-.273],[0,1.216,-.307],[.267,1.181,-.273]],.037,m.teak,6,6);
}

const sill = 1.221, head = 3.264, slot = .147;

function desk(k: HallKit, f: Face, i: number) {
  const { m,box,place,g }=k;
  // Project the writing surface towards the waiting chairs and keep
  // its supports out of the knee space.
  box(f,0,1.172,.152,1.523,.063,.439,m.mahogany);
  box(f,0,1.216,.157,1.566,.053,.463,m.ink);
  box(f,0,1.18,.372,1.526,.019,.018,m.brass);
  for (const s of pair) {
    g.beam(f(.564*s,.882,-.016),f(.564*s,1.158,.312),.042,m.bronze,.063);
    box(f,.564*s,.985,-.008,.089,.364,.047,m.mahogany);
  }
  box(f,0,1.246,.166,.683,.009,.334,m.leather);
  if (i%3!==1) {
    const paper=move(f,-.059,.164,(i-1.26)*.061);
    box(paper,0,1.253,0,.276,.006,.184,m.creamPaper);
    box(paper,-.123,1.257,.001,.008,.003,.176,m.cord);
  }
  g.add(new THREE.CylinderGeometry(.058,.068,.027,10),m.brass,f(.504,1.255,.177));
  place(f,new THREE.CylinderGeometry(.008,.015,.173,7).rotateZ(-.316),
    [.527,1.346,.177],m.ink);
  // Laminated screen with a shallow transfer opening above the cap.
  for (const s of pair) {
    box(f,.944*s,(sill+head)/2,-.766,.067,head-sill+.015,.114,m.mahogany);
    k.pane(f,s*1.344,(sill+head)/2,-.798,.78,head-sill,m.lowIron);
    k.pane(f,s*.582,sill+slot/2,-.797,.671,slot,m.lowIron);
  }
  k.pane(f,0,(sill+slot+head)/2,-.797,1.843,head-sill-slot,m.lowIron);
  box(f,0,sill+slot,-.79,.504,.021,.059,m.brass);
  box(f,0,sill+.012,-.625,.481,.026,.489,m.brass);
  box(f,0,sill+.026,-.612,.403,.006,.414,m.ink);
  box(f,.629,sill+.027,-.423,.187,.056,.211,m.ink);
  place(f,new THREE.BoxGeometry(.177,.067,.129).rotateX(.418),[.629,sill+.094,-.433],m.bronze);
  // The red display strip is intentionally blank. There is no fabricated
  // branch announcement or customer information.
  box(f,0,3.487,-.497,1.584,.282,.082,m.ink);
  box(f,0,3.474,-.452,1.35,.051,.012,m.cord);
  // The rear worktop continues inboard of the teller ledge.
  box(f,0,1.157,-1.859,2.74,.064,.756,m.umber);
  for (const h of [-1,1]) box(f,h*1.209,.747,-1.835,.069,.829,.644,m.mahogany);
  box(f,.616,1.211,-1.84,.409,.047,.276,m.ink);
  box(f,.616,1.398,-1.815,.059,.343,.097,m.bronze);
  box(f,.616,1.594,-1.832,.592,.362,.059,m.ink);
  box(f,.616,1.603,-1.864,.541,.295,.006,m.bronze);
  box(f,.618,1.204,-2.094,.48,.031,.155,m.ink);
  chair(k,move(f,-.016,1.014,Math.PI+(i-1.52)*.083));
  const seat=move(f,.463,-2.672,.121*Math.cos(i*2.54));
  k.cushion(seat,0,.828,0,.473,.111,.457,.047);
  box(seat,0,.603,0,.081,.427,.081,m.bronze);
  box(seat,0,.942,-.229,.075,.393,.068,m.bronze);
  k.cushion(seat,0,1.206,-.241,.447,.411,.104,.044,m.leather,-.117);
  for (const j of seq(5)) {
    const angle=j*2*Math.PI/5;
    g.beam(seat(0,.461,0),seat(.27*Math.cos(angle),.364,.27*Math.sin(angle)),.043,m.ink,.055);
  }
}

// A small woven knot hangs from a hook on the entrance end panel in the
// July 2025 documentary photograph. No temporary event merchandise.
function knot(k: HallKit, f: Face) {
  const { m, g, thread, box }=k;
  box(f,0,3.418,.097,.056,.066,.053,m.brass);
  for (const s of pair) {
    g.beam(f(0,3.418,.114),f(s*.09,3.188,.111),.009,m.cord);
    for (const j of seq(5)) {
      const r=(j-2)*.044;
      g.beam(f(s*(.121+r),3.054+.127-r,.148+.005*s),f(s*(-.121+r),3.054-.127-r,.148+.005*s),.022,m.cord);
    }
    thread(f,[[s*.143,3.17,.127],[s*.261,3.058,.14],
      [s*.144,2.94,.123],[s*.043,2.798,.126],[s*.028,2.699,.133]],.014,m.cord,9);
  }
  k.lathe(f,0,2.486,.126,[[.053,0],[.024,.188],[.046,.224],[.012,.259]],m.cord,7);
}

export function tellers(k: HallKit, f: Face) {
  const { box, m, course }=k;
  for (const side of pair) {
    const counter=move(f,side*4.6235,axis,side*Math.PI/2);
    // The original distant-view cap was 1.473 m above the marble. Keep
    // its alignment and plan, but bring it to a seated service height.
    box(counter,0,.763,-.748,14.79,.846,1.45,m.mahogany);
    box(counter,0,.406,-.749,14.822,.156,1.548,m.ink);
    box(counter,0,sill-.034,-.716,14.834,.068,1.554,m.ink);
    box(counter,0,sill-.091,-.009,14.757,.041,.091,m.teak);
    for (const i of seq(12))
      k.field(counter,(i-5.5)*1.218,.79,-.023,1.102,.524,.049,.029,m.teak);
    box(counter,0,3.549,-.632,14.81,.57,.34,m.mahogany);
    box(counter,0,3.289,-.476,14.847,.062,.104,m.teak);
    course(counter,0,3.768,-.492,14.949,[
      [0,-.362],[0,.064],[.061,.069],[.107,.117],[.144,.116],[.219,.228],
      [.254,.237],[.28,-.422],
    ],m.teak);
    for (const i of [-2,-1,0,1,2]) {
      const u=i*3.6585;
      box(counter,u,(head+sill)/2,-.728,.211,head-sill+.029,.452,m.mahogany);
      box(counter,u,sill+.114,-.709,.268,.241,.527,m.teak);
      box(counter,u,3.201,-.701,.277,.153,.524,m.teak);
      k.field(counter,u,2.289,-.502,.154,1.574,.019,.017,m.teak);
    }
    for (const s of pair) {
      const end=move(f,side*5.395,axis+s*7.458,s>0?0:Math.PI);
      box(end,0,2.093,-.056,1.645,3.546,.181,m.mahogany);
      box(end,0,3.856,-.011,1.787,.171,.308,m.teak);
      box(end,0,3.964,-.004,1.841,.077,.366,m.mahogany);
      k.field(end,0,2.533,.036,1.38,2.29,.061,.029,m.teak);
      k.field(end,0,.896,.036,1.38,.686,.051,.029,m.teak);
      if (s===1 && side===1) knot(k,end);
    }
    for (const i of seq(4)) desk(k,move(counter,(i-1.5)*3.6585),i);
  }
}
