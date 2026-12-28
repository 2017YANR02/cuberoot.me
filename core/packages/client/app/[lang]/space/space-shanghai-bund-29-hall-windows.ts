import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import { move, pair, seq } from './space-bund-indochine-kit';
import { glazing, marble, type HallKit } from './space-shanghai-bund-29-hall-kit';

const spring = 4.939, head = 6.224, r = .93;
const inner = .89;

// The masonry already has arch stones and a steel sash on the street side.
// Join a bevelled, stained inner casing to that sash across the full reveal.
function windowLight(k: HallKit, wall: Face, exterior: Face, u: number) {
  const { box, place, arch, relief, m } = k;
  const f = move(wall,u);
  k.pane(exterior,-u,3.0805,-.251,1.884,3.803,m.lowIron);
  place(exterior,new THREE.CircleGeometry(.944,22,0,Math.PI),[-u,spring,-.245],m.lowIron);

  const arc = seq(23).map((i): Point=>[r*Math.cos(i*Math.PI/22),spring+r*Math.sin(i*Math.PI/22)]);
  // The spandrel only covers the area above this semicircle.
  relief(f,[[-r,head],[r,head],...arc],
    -.47,.47,m.cream);
  for (const [radius,width,z,depth,finish] of [
    [.828,.113,-.577,.603,m.mahogany],
    [.873,.151,.014,.097,m.mahogany],
    [.864,.043,.103,.033,m.teak],
    [1.021,.044,-.009,.103,m.teak],
    [1.067,.023,-.007,.057,m.mahogany],
  ] as const) {
    arch(f,0,spring,z,radius,width,depth,finish,16);
    for (const sign of pair) {
      box(f,sign*(radius+width/2),(1.243+spring)/2,z+depth/2,width,spring-1.239,depth,finish);
    }
  }
  // The segment over the meeting stile and the large horizontal transom
  // follow the reverse photograph taken at the bank in July 2025.
  box(f,0,3.058,-.316,.138,3.672,.499,m.mahogany);
  box(f,0,3.091,-.056,.046,3.611,.032,m.teak);
  box(f,0,5.344,-.329,.059,.868,.486,m.mahogany);
  box(f,0,4.897,-.301,1.873,.214,.607,m.mahogany);
  box(f,0,4.795,.033,1.936,.045,.088,m.teak);
  box(f,0,4.978,.028,1.989,.046,.078,m.teak);
  for (const sign of pair) {
    box(f,sign*.424,4.669,-.218,.762,.122,.318,m.mahogany);
    box(f,sign*.424,1.421,-.202,.771,.134,.338,m.mahogany);
    for (const y of [1.606,4.444]) box(f,sign*.8,y,-.023,.045,.098,.059,m.brass);
    box(f,sign*.071,2.313,-.038,.074,.28,.044,m.bronze);
    box(f,sign*.12,2.378,.017,.154,.027,.041,m.brass);
  }
  relief(f,[[-.089,5.993],[-.132,6.214],[.132,6.214],[.089,5.993]],.012,.141,m.mahogany);
  box(f,0,6.209,.096,.309,.057,.235,m.teak);
  for (const i of [-1,0,1]) box(f,.062*i,6.108,.151,.028,.14,.021,m.teak);

  // Low fan-coil cabinets are shown in the conservation sections.
  // The vented fronts face the room and contain no invented equipment.
  box(f,0,.806,.155,2.264,.914,.386,m.mahogany);
  box(f,0,.413,.164,2.351,.143,.439,m.teak);
  box(f,0,1.263,-.108,2.441,.082,1.107,m.teak);
  box(f,0,1.213,.387,2.405,.042,.069,m.sapwood);
  for (const sign of pair) {
    const x=sign*.548;
    k.field(f,x,.845,.347,.996,.591,.058,.029,m.teak);
    k.pane(f,x,.85,.351,.824,.445,m.ink);
    for (const j of seq(6))
      k.strip(f,x,.664+.074*j,.371,.817,.032,.049,m.teak,'x');
    box(f,x-sign*.384,1.123,.381,.067,.025,.037,m.brass);
  }
}

// Inverted bronze brackets sit on the pilasters, between the transoms.
// Their light cones are geometry only and do not create a live light.
function bracket(k: HallKit, f: Face, u: number) {
  const { m, box, place, g } = k;
  box(f,u,4.418,.216,.118,.301,.072,m.bronze);
  box(f,u,4.401,.299,.058,.056,.193,m.bronze);
  place(f,new THREE.CylinderGeometry(.179,.022,.434,6),[u,4.553,.409],m.opal);
  place(f,new THREE.CylinderGeometry(.202,.192,.06,8),[u,4.79,.409],m.bronze);
  place(f,new THREE.CylinderGeometry(.045,.024,.082,7),[u,4.312,.409],m.brass);
  for (const i of seq(4)) {
    const angle = i*Math.PI/2;
    g.beam(f(u,4.279,.409),f(u+.197*Math.cos(angle),4.783,.409+.197*Math.sin(angle)),.017,m.bronze);
  }
}

function pilaster(k: HallKit, f: Face, u: number) {
  const { box, m }=k;
  box(f,u,3.95,.072,.583,7.228,.258,m.cream);
  box(f,u,.772,.084,.659,.884,.324,m.cream);
  box(f,u,.399,.117,.729,.107,.347,m.marble);
  box(f,u,1.232,.092,.693,.089,.37,m.flutes);
  box(f,u,7.052,.129,.614,.109,.324,m.flutes);
  box(f,u,7.198,.132,.681,.197,.337,m.cream);
  box(f,u,7.342,.136,.796,.095,.38,m.flutes);
  box(f,u,7.447,.153,.921,.123,.437,m.cream);
  k.volutes(f,u,7.184,.322,.295,.128,m.cream,m.flutes);
  bracket(k,f,u);
}

export function sideWindows(k: HallKit, exterior: Face) {
  // This transformation is intentionally per flank. The two actual OSM
  // edges diverge by 104 mm across the depth of the building.
  const f=move(exterior,0,-inner,Math.PI);
  const { box, m }=k;
  const span=23.503, bottom=1.222;
  box(f,0,(head+7.634)/2,-.207,span,7.634-head,.414,m.cream);
  box(f,0,(marble+bottom)/2,-.21,span,bottom-marble,.42,m.cream);
  let left=-span/2;
  for (const [i,u] of [...glazing,span/2+r].entries()) {
    const right=u-r, x=(left+right)/2;
    box(f,x,(head+bottom)/2,-.216,right-left,head-bottom,.432,m.cream);
    if (i<glazing.length) windowLight(k,f,exterior,u);
    left=u+r;
  }
  for (const x of [-9.99,-6.67,-3.334,0,3.334,6.67,9.99]) pilaster(k,f,x);
  for (const sign of pair) {
    const u=sign*10.966;
    box(f,u,.851,.042,1.276,1.028,.105,m.mahogany);
    box(f,u,1.391,.059,1.306,.096,.166,m.teak);
    k.field(f,u,.883,.095,1.042,.648,.046,.029);
  }
  box(f,0,7.458,.043,span,.103,.181,m.flutes);
  box(f,0,7.535,.087,span,.074,.237,m.cream);
}

export function sideFloors(k: HallKit, f: Face) {
  const { box, m }=k;
  // The marble central aisle with ceramic meander is already provided by
  // indochineFinish. Only the timber strips under the window seats are new.
  for (const side of pair) {
    box(f,side*6.127,.341,-16.49,.143,.026,22.81,m.marble);
    for (const i of seq(20)) {
      const x=side*(6.299+.204*i), step=2.837, start=-27.85;
      let a=start;
      for (let j=0;a<-5.12;j++) {
        const b=Math.min(-5.12,start+step*(j+1)-.57*(i%4));
        box(f,x,.343,(a+b)*.5,.202,.017,b-a-.003,(i*11+j*7)%5===0?m.teak:m.umber);
        a=b;
      }
    }
  }
}
