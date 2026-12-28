import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, planPoint, wall, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { orient, pair, rectPlan, seq } from './space-shanghai-bund-hyatt-kit';
import { base, fittings, folds, quarter, type Suite } from './space-shanghai-hyatt-sky-suite-craft';
import { bathroom, door, rear, roomOutline, sash, top } from './space-shanghai-hyatt-sky-suite-plan';
import { hall, teaBar } from './space-shanghai-hyatt-sky-suite-entry';
import { bedroom, lounge } from './space-shanghai-hyatt-sky-suite-room';
import { bath } from './space-shanghai-hyatt-sky-suite-bath';

// Keep the curved room floor on the original 16 chords. Inset the tiled
// and carpeted fields, subdividing them for the existing vertex-light pass.
function enclosure(s: Suite) {
  const { f,wing,m,g,cap,box,over,wallPanels,brass }=s;
  const floor=roomOutline(wing,f), clear=top+.094;
  const fields=[
    {x:-.058,z:-1.76,w:7.49,d:3.14,n:26,k:11},
    {x:.145,z:1.31,w:7.79,d:2.72,n:28,k:10},
    {x:0,z:3.627,w:5.65,d:1.813,n:20,k:7},
  ];
  cap(floor,base,m.wool,fields.map(a=>rectPlan(f,a.x,a.z,a.w,a.d)));
  for(const a of fields) {
    for(const i of seq(a.n))for(const j of seq(a.k))
      over(f,a.x+a.w*((i+.5)/a.n-.5),0,a.z+a.d*((j+.5)/a.k-.5),a.w/a.n,a.d/a.k,m.wool);
  }
  cap(floor,base+top,m.ivory,[],true);
  wall(g,floor,base-.115,base,m.bronze);
  wall(g,floor,base+top,base+.031+clear,m.oak);
  const pier=(a: number,b: number) => {
    const A=floor[a], B=floor[b], plane=orient(front(A,B),0,0,0,base);
    box(plane,0,clear/2,0,length(A,B)+.012,clear,.108,m.wood);
  };
  pier(16,17); pier(17,18); pier(19,20); pier(20,21); pier(22,0);
  wallPanels(orient(f,-5.032,(rear-.30)/2,-quarter),3.25,5,top,m.marble);
  wallPanels(orient(f,4.102,(rear-2.28)/2,quarter),1.302,2,top,m.oak);
  for (const [a,b] of [[-5.09,door-.626],[door+.626,4.16]]) {
    const x=(a+b)/2;
    box(f,x,clear/2,rear,b-a,clear,.123,m.wood);
    wallPanels(orient(f,x,rear+.062),b-a,Math.ceil((b-a)/.69),top,m.oak);
  }
  // Hard stone edge and a slim light under the clerestory. Opaque piers
  // remain in the west host, lined here with full-length gathered curtains.
  for(const i of seq(16)) {
    const a=wing.arc[i], b=wing.arc[i+1], width=length(a,b);
    const face=orient(front(b,a),0,0,0,base);
    box(face,0,.074,.055,width+.003,.15,.114,m.bronze);
    box(face,0,.155,.076,width+.002,.018,.098,brass);
    box(face,0,.177,.041,width-.019,.026,.076,m.wood);
    box(face,0,3.009,.117,width+.004,.169,.237,m.ivory);
    box(face,0,2.936,.238,width+.002,.028,.032,brass);
    box(face,0,2.946,.263,width-.012,.012,.023,m.opal);
    box(face,0,2.899,.135,width-.014,.04,.052,m.bronze);
    if(i%4===2) {
      box(face,0,1.529,.029,width-.023,2.823,.046,m.oak);
      for(const d of pair)folds(s,orient(face,d*.271,.193),.547,2.872,5,s.silk);
    } else if(i%2===1)s.lamp(face(0,2.813,.423),.135);
  }
}

// The outside balustrade and the standing ledge already belong to the
// host. Do not cap over them. The open leaf parks beside the fixed leaf.
function balcony(s: Suite) {
  const { wing,m,box,face,brass }=s;
  const a=wing.bank.at(-2)!,b=wing.bank.at(-1)!;
  const run=length(a,b), half=run/2;
  const panel:Face=orient(wing.outside(a,b),0,sash,0,base);
  for(const d of pair) {
    box(panel,d*(half-.039),1.575,0,.072,3.144,.112,m.bronze);
    box(panel,d*(half-.095),1.573,-.055,.024,3.127,.021,brass);
  }
  for(const y of [.141,2.59,3.054])box(panel,0,y,.006,run-.017,.063,.128,m.bronze);
  box(panel,0,1.357,-.007,.056,2.437,.093,m.bronze);
  face(panel,0,2.613,3.048,run-.087,0,m.clear);
  // Positive local u points toward the rear of the hotel.
  face(panel,half/2,.17,2.566,half-.072,.002,m.clear);
  box(panel,.098,1.354,-.113,.061,2.43,.064,m.bronze);
  box(panel,half-.104,1.354,-.113,.058,2.43,.064,m.bronze);
  for (const y of [.203,2.518])box(panel,half/2,y,-.113,half-.185,.053,.061,m.bronze);
  face(panel,half/2,.229,2.497,half-.193,-.113,m.clear);
  for (const y of [.974,1.226])box(panel,.094,y,-.181,.025,.025,.118,brass);
  box(panel,.094,1.102,-.237,.024,.32,.025,brass);
  box(panel,0,.059,-.151,run-.036,.117,.132,m.wood);
  box(panel,0,.107,-.235,run-.102,.015,.064,brass);
  // End the private balcony at its own bay, leaving the adjacent one intact.
  box(panel,half-.035,1.597,.418,.055,2.982,.844,m.bronze);
  box(panel,-half+.031,.544,.417,.051,.899,.817,m.clear);
  box(panel,-half+.031,.993,.412,.058,.049,.835,brass);
  box(panel,-half+.031,.557,.814,.063,.932,.056,m.bronze);
  folds(s,orient(panel,.936,-.281,Math.PI),.369,2.934,4,s.silk);
}

// A wet-room floor follows the same arc as the bath. The upholstered
// wall behind the bed separates the dressing passage from the panorama.
function divider(s: Suite) {
  const { f,m,box,brass,wallPanels }=s;
  const screen=orient(f,bathroom,0,-quarter);
  const end=4.768;
  for (const [a,b] of [[rear,-1.904],[-.795,.172],[1.563,end]]) {
    const z=(a+b)/2;
    if(a>1) {
      box(screen,-z,1.353,0,b-a,2.673,.042,m.clear);
      for(const d of pair)
        box(screen,-z,d===1?2.595:.091,0,b-a,.069,.053,m.bronze);
    } else {
      box(screen,-z,1.401,0,b-a,2.835,.131,m.wood);
      wallPanels(orient(screen,-z,.069),b-a,2,2.715,m.oak);
    }
  }
  for (const z of [-1.91,-.783,.161,1.568,end]) {
    box(f,bathroom,1.357,z,.19,2.716,.072,m.wood);
    box(f,bathroom+.098,1.357,z,.012,2.71,.019,brass);
  }
  box(f,bathroom,2.909,(rear+end)/2,.221,.403,end-rear+.062,m.oak);
  box(f,bathroom+.116,2.748,(rear+end)/2,.019,.03,end-rear,m.opal);
  box(f,bathroom-.082,1.365,2.278,.049,2.682,1.327,m.clear);
  for(const z of [1.621,2.917])box(f,bathroom-.083,1.366,z,.077,2.689,.036,brass);
  box(f,bathroom+.009,1.06,1.653,.039,.377,.025,brass);
  for(const y of [.921,1.199])box(f,bathroom-.039,y,1.653,.129,.019,.024,brass);
  const wet:Plan=[planPoint(f,-5.041,rear+.074),planPoint(f,bathroom,rear+.074),
    planPoint(f,bathroom,4.933),...s.wing.arc.slice(11),planPoint(f,-5.041,-.373)];
  s.cap(wet,base+.017,m.marble);
  const panel=orient(f,-.405,-.709);
  box(panel,0,1.548,0,3.37,3.154,.165,m.wood);
  wallPanels(orient(panel,0,.084),3.364,4,top,m.oak);
  wallPanels(orient(panel,0,-.087,Math.PI),3.363,5,top,m.oak);
  box(panel,1.64,1.531,.005,.087,3.079,.239,m.wood);
  box(panel,1.692,1.531,.005,.019,3.082,.093,brass);
}

export function hyattSkySuite(lots: Lot, material: MaterialFactory, font: Font) {
  const room=fittings(lots,material,font);
  enclosure(room);
  balcony(room);
  divider(room);
  hall(room);
  teaBar(room);
  bedroom(room);
  lounge(room);
  bath(room);
  return room.finish();
}
