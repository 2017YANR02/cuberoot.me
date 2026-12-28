import * as THREE from 'three';
import { onFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { bearing, west } from './space-bund-rock-lane-plan';
import { shrub } from './space-bund-rock-lane-garden';
import { sides, site, type Lane, type Mat } from './space-bund-rock-lane-kit';

const rotate = (f: Face, u: number, d: number, angle: number): Face => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (x,y,z=0) => f(u + c*x - s*z, y, d + s*x + c*z);
};
const along = (z: number, setback: number) => site(west(z) + setback,z,bearing(west,z));

function umbrella(h: Lane, f: Face, radius: number, fabric: Mat, height: number, vent: boolean, arm = 0) {
  const {g,m,rod,turn} = h;
  if (arm) {
    turn(f(arm,0),[[.114,0],[.111,.068],[.041,.124],[.033,height+.379]],m.iron,9);
    rod(f,[arm,height+.342,0],[0,height+.061,0],.047,m.iron);
    turn(f(0,0),[[.041,height-.598],[.024,height+.062]],m.iron,9);
  } else turn(f(0,0),[[.232,.003],[.217,.044],[.048,.073],[.027,.099],[.024,height+.034]],m.iron,10);
  turn(f(0,height,0),[[.076,-.04],[.062,.046],[.024,.085]],m.copper,9);
  const spoke = (i: number,t: number,y: number) =>
    f(Math.cos(i*Math.PI/4)*radius*t, y, Math.sin(i*Math.PI/4)*radius*t);
  // Each bay has a raised seam on both ribs and a slight sag at its
  // hem. The small upper fly is separated from the main shade.
  const sectors = 24;
  function course(r: number, y: number) {
    return Array.from({length:sectors+1},(_,i) => {
      const fold = i%3 === 0 ? 0 : .027 * r;
      return spoke(i/3,r - fold,height+y-fold);
    });
  }
  function canvas(r0: number, y0: number, r1: number, y1: number) {
    ribbon(g,course(r1,y1),course(r0,y0),fabric);
  }
  if (vent) {
    canvas(.028,.023,.263,-.086);
    canvas(.263,-.086,.262,-.111);
    canvas(.201,-.112,.482,-.179);
  } else canvas(.024,0,.482,-.179);
  canvas(.482,-.179,1,-.334);
  canvas(1,-.334,1,-.391);
  for (let i=0; i<8; i++) {
    g.beam(spoke(i,.016,height-.088),spoke(i,.992,height-.356),.019,m.iron);
    rod(rotate(f,0,0,i*Math.PI/4),[.009,height-.548,0],[radius*.41,height-.199,0],.016,m.iron);
  }
}

function bistro(h: Lane, f: Face, orange = false) {
  const {g,m,rod,turn}=h;
  const paint = orange ? m.orange : m.dark;
  // The pressed seats in front of Luneurs have a continuous bent hoop.
  // The chocolatier has exposed steel rods instead of a wooden seat.
  for (const s of sides) {
    for (const d of sides) rod(f,[s*.181,.002,d*.182],[s*.145,.428,d*.142],.026,paint);
    rod(f,[s*.142,.399,-.141],[s*.177,.722,-.19],.024,paint);
  }
  if (orange) {
    for (let j = -3; j <= 3; j++) {
      const x = j * .052;
      rod(f,[x,.44,.184],[x,.448,-.133],.021,m.orange);
      rod(f,[x,.448,-.133],[x,.789,-.216+x*x*.986],.019,m.orange);
    }
    for (const d of sides) rod(f,[-.174,.424,d*.131],[.174,.424,d*.131],.027,m.orange);
    rod(f,[-.184,.783,-.191],[.184,.783,-.191],.022,m.orange);
  } else {
    turn(f(0,0),[[.198,.403],[.207,.418],[.204,.449]],paint,12);
    turn(f(0,0),[[.193,.439],[.191,.461]],m.oak,12);
    const path = new THREE.CatmullRomCurve3([
      [-.169,.648,-.146],[-.196,.768,-.156],[-.152,.814,-.192],
      [0,.819,-.226],[.152,.814,-.192],[.196,.768,-.156],[.169,.648,-.146],
    ].map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    onFace(g,f,new THREE.TubeGeometry(path,10,.022,5,false),paint);
    rod(f,[-.169,.651,-.15],[.169,.651,-.15],.025,paint);
  }
}

function pedestal(h: Lane, f: Face, shaded = false) {
  const {m,rod,turn} = h;
  turn(f(0,0),[[.081,.027],[.089,.084],[.047,.161],[.033,.221],[.027,.637],[.064,.69],
    [.11,.706]],m.iron,9);
  for (let i=0; i<3; i++) {
    const foot = rotate(f,0,0,i*Math.PI*2/3);
    rod(foot,[.036,.103,0],[.204,.035,0],.043,m.iron,.059);
    turn(foot(.21,0),[[.039,0],[.042,.045],[.017,.065]],m.iron,6);
  }
  const r = shaded ? .372 : .334;
  turn(f(0,0),[[r-.019,.694],[r,.705],[r,.728],[r-.008,.732]],m.dark,16);
}

function service(h: Lane, f: Face) {
  const {g,m,turn,box} = h;
  turn(f(.128,0,.069),[[.059,.733],[.087,.744],[.083,.75]],m.white,12);
  turn(f(.128,0,.069),[[.033,.746],[.043,.802],[.048,.823]],m.white,12,false);
  turn(f(.128,0,.069),[[.044,.815],[.045,.818]],m.iron,12);
  g.add(new THREE.RingGeometry(.043,.048,12).rotateX(-Math.PI/2),m.white,f(.128,.823,.069));
  const handle = new THREE.TorusGeometry(.021,.005,4,9);
  onFace(g,f,handle.translate(.175,.784,.069),m.white);
  onFace(g,f,new THREE.SphereGeometry(1,8,4).scale(.018,.004,.012).translate(.053,.752,.066),m.steel);
  h.rod(f,[.051,.752,.069],[.044,.745,.179],.007,m.steel,.003);
  // Small folded number tent at the edge of the table.
  box(f,[-.112,.735,-.153],[.114,.005,.073],m.dark);
  for (const s of sides) onFace(g,f,new THREE.BoxGeometry(.114,.083,.004)
    .rotateX(-s*.431).translate(-.112,.774,-.153+s*.017),m.dark);
  for (const rise of [.785,.796]) onFace(g,f,new THREE.PlaneGeometry(.058,.0028)
    .rotateX(-.431).translate(-.112,rise,-.133-(rise-.774)*.46),m.white);
}

function bed(h: Lane,f: Face, length: number) {
  const {m,box} = h;
  box(f,[0,.34,0],[length,.597,.413],m.iron);
  for (const d of sides) {
    box(f,[0,.602,.21*d],[length+.016,.035,.034],m.dark);
    for (const u of sides) box(f,[(length*.5-.039)*u,.327,.209*d],[.028,.51,.024],m.dark);
  }
  for (const u of sides) box(f,[(length*.5-.151)*u,.045,0],[.14,.09,.339],m.dark);
  for (let i=0; i<7; i++) {
    const u = length*(i-3)/7;
    shrub(h,f,u,.699,Math.sin(i)*.057,.399,.273+.14*Math.cos(i*2.704),.446,i===1 || i===5);
  }
}

function picnic(h: Lane,f: Face, length: number) {
  const {m,box,plank} = h;
  // The café benches run out from the wall towards the granite bollards.
  for (const s of sides) {
    box(f,[s*length*.37,.35,0],[.064,.72,.566],m.iron);
    box(f,[s*length*.37,.045,0],[.065,.068,1.63],m.iron);
    for (const d of sides) box(f,[s*length*.37,.211,.662*d],[.065,.39,.115],m.iron);
  }
  for (let i=0; i<5; i++) plank(f,[0,.715,(i-2)*.12],[length,.062,.107]);
  for (const s of sides) {
    for (let i=-1; i<=1; i++) plank(f,[0,.424,s*.661+i*.102],[length,.059,.092]);
  }
}

// The Hong Kong Road cycle shop has three folded bikes in a low display
// and a cantilever parasol opposite the other window. Keep the shop door
// and the through route along the centre of the passage clear.
function cycleShop(h: Lane, canvas: Mat) {
  const {g,m,box,rod,plank,turn} = h;
  const f = site(-1507.8,951,-.078);
  box(f,[-4.561,.776,2.68],[2.904,.061,.739],m.dark);
  box(f,[-4.561,.385,2.331],[2.893,.747,.043],m.iron);
  for (const s of sides) {
    box(f,[-4.561+1.423*s,.375,2.682],[.061,.75,.737],m.iron);
    for (let i=0; i<7; i++) box(f,[-4.561+1.46*s,.378,2.39+.094*i],[.029,.745,.028],m.dark);
  }
  for (const [i,u] of [-5.431,-4.574,-3.692].entries()) {
    const bike = rotate(f,u,2.872,.118-.156*i);
    for (const s of sides) {
      const x = s*.076, d = s*.092;
      onFace(g,bike,new THREE.TorusGeometry(.193,.019,5,16).translate(x,.219,d),m.dark);
      onFace(g,bike,new THREE.TorusGeometry(.169,.009,4,14).translate(x,.219,d),m.steel);
      for (let j=0; j<4; j++) {
        const a = Math.cos(j*Math.PI/4)*.17, b = Math.sin(j*Math.PI/4)*.17;
        rod(bike,[x-a,.219-b,d],[x+a,.219+b,d],.005,m.iron);
      }
      rod(bike,[x,.219,d+s*.018],[.194,.507,d+s*.017],.035,i===1 ? m.copper : m.steel);
    }
    rod(bike,[-.194,.479,.128],[.203,.453,.127],.033,m.steel);
    rod(bike,[-.184,.462,.093],[.076,.224,.119],.028,m.steel);
    onFace(g,bike,new THREE.CylinderGeometry(.038,.038,.263,8)
      .rotateX(Math.PI/2).translate(.076,.219,.027),m.iron);
    rod(bike,[.153,.413,.12],[.218,.596,.097],.026,m.steel);
    box(bike,[.201,.599,.104],[.171,.05,.104],m.dark);
    rod(bike,[-.191,.467,.081],[-.242,.231,.158],.026,m.steel);
    box(bike,[-.24,.219,.147],[.142,.029,.047],m.iron);
  }
  turn(f(-4.631,0,2.555),[[.046,.79],[.033,2.867]],m.iron,8);
  const folds = (r: number,y: number) => Array.from({length:17},(_,i) => {
    const a = i * Math.PI / 8, radius = i%2 ? r*.683 : r;
    return f(-4.631+radius*Math.cos(a),y+(i%2)*.026,2.555+radius*Math.sin(a));
  });
  ribbon(g,folds(.411,1.111),folds(.139,2.372),canvas);
  ribbon(g,folds(.176,2.264),folds(.026,2.681),canvas);

  umbrella(h,rotate(f,3.331,2.589,0),1.504,canvas,2.538,true,1.481);
  pedestal(h,rotate(f,2.341,1.749,0));
  for (const [u,d,a] of [[1.671,1.704,-1.556],[3.057,1.731,1.67],[.752,2.244,-2.117]])
    bistro(h,rotate(f,u,d,a));
  box(f,[2.284,.204,2.747],[2.119,.412,.459],m.dark);
  for (let i=-7; i<=7; i++) box(f,[2.284+i*.138,.205,2.981],[.035,.394,.025],m.iron);
  for (let i=-1; i<=1; i++) plank(f,[2.284,.429,2.747+i*.16],[2.152,.046,.151]);
  box(f,[4.806,.382,2.759],[2.82,.302,.551],m.iron);
  for (const s of sides) {
    for (const d of sides) box(f,[4.806+1.377*s,.119,2.759+.243*d],[.036,.247,.035],m.iron);
    box(f,[4.806+1.377*s,.019,2.759],[.038,.037,.516],m.iron);
  }
  for (let i=-4; i<=4; i++)
    shrub(h,f,4.806+i*.303,.579,2.755+.05*Math.cos(i),.59,.56+Math.sin(i*1.8)*.146,.573,i%3===0);
}

export function cafes(h: Lane) {
  const {m,finish} = h;
  const charcoal = finish('charcoal canvas',0x302b30,.041,.843,.127);
  charcoal.side = m.wine.side = THREE.DoubleSide;
  cycleShop(h,charcoal);

  // Associate Mission Building, south of the main entrance.
  const chocolate = along(1016.62,2.19);
  umbrella(h,chocolate,1.379,charcoal,2.743,false);
  pedestal(h,chocolate,true);
  for (const a of [.24,2.92,4.69]) bistro(h,rotate(chocolate,Math.cos(a)*.667,Math.sin(a)*.667,a+Math.PI/2),true);
  for (const [z,w] of [[1023.6,1.864],[1026.12,1.901],[1032.9,1.817]]) {
    picnic(h,rotate(along(z,2.129),0,0,Math.PI/2),w);
  }

  // Four plum canopies and a row of raised metal planters north of the
  // National YWCA entrance. The opening in the planters is an aisle.
  for (const [i,z] of [1064.53,1067.33,1070.12,1072.94].entries()) {
    const f = along(z,2.282);
    umbrella(h,f,1.342,m.wine,2.733+.017*(i%2),true);
    pedestal(h,f,true);
    for (const a of [.087,3.24]) bistro(h,rotate(f,.69*Math.cos(a),.69*Math.sin(a),a+Math.PI/2-.135*i));
    if (i===2) service(h,f);
  }
  for (const z of [1063.85,1065.4,1066.96,1068.54,1070.1,1073.3]) bed(h,along(z,3.73),1.49);

  // Luneurs, around the south corner into the passage to the museum.
  const tables: Plan = [[1084.16,.065],[1086.61,-.147],[1089.12,.144]];
  for (const [z,a] of tables) {
    const f = along(z,2.014);
    pedestal(h,f);
    bistro(h,rotate(f,-.133,.64,Math.PI+a));
    bistro(h,rotate(f,.121,-.612,a));
    if (a<0) service(h,f);
  }
  for (const x of [-1475.1,-1478.16]) {
    const f = site(x,1094.45-(x+1470.7)*.113,-.113);
    pedestal(h,f);
    bistro(h,rotate(f,.621,.1,1.64));
    bistro(h,rotate(f,-.64,.057,-1.63));
  }
  // The long table and bench photographed at the westernmost pane of
  // the south alley use open steel frames, unlike the slab benches.
  const passage = site(-1490.94,1096.212,-.113);
  for (const [d,y,w] of [[0,.723,.646],[.607,.428,.369]]) {
    for (let i=-1; i<=1; i++) h.plank(passage,[0,y,d+i*w/3],[2.249,.042,w/3-.008]);
    for (const u of sides) {
      for (const l of sides) h.box(passage,[u*1.093,y*.486,d+l*(w*.5-.024)],[.039,y-.014,.04],m.steel);
      for (const t of [.019,y-.04]) h.box(passage,[u*1.093,t,d],[.043,.035,w-.008],m.steel);
    }
  }
}
