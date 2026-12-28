import type { Material } from 'three';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { ends, office as floor, pi, type Kit } from './space-shanghai-insurance-tower-kit';
import { officePlan } from './space-shanghai-insurance-tower-shaft';
import { liftDoors, liftLanding, planter } from './space-shanghai-insurance-tower-fixtures';

const height=2.7;
const ceiling=floor+height;

// The plan's opposing lift banks stand to the south of the services.
// The passage runs between the banks and opens onto both circulation
// spines. Low-rise shafts have no doors on this sample office level.
function core(k: Kit) {
  const { m, box }=k;
  box(m.marble,[24.164,height,9.04],[-3.438,floor+height/2,0]);
  box(m.marble,[3.172,height,9.04],[13.934,floor+height/2,0]);
  liftLanding(k,10.496,floor,0,0);
  for (const s of ends) {
    const x=10.496+s*1.852;
    for (const v of [-2.772,0,2.772]) liftDoors(k,x,floor,v,s*pi/2,true);
    for (const [u,w] of [[-3.438,24.165],[13.934,3.172]]) {
      box(m.black,[w,.123,.042],[u,floor+.059,s*4.537]);
      box(m.paint,[w,.153,.069],[u,ceiling-.08,s*4.533]);
    }
    for (const u of [-11.18,-7.855,-4.98,-1.583,2.155,5.124]) {
      box(m.wood,[1.081,2.284,.097],[u,floor+1.141,s*4.546]);
      box(m.steel,[.897,2.148,.04],[u,floor+1.069,s*4.609]);
      box(m.black,[.045,.273,.066],[u+.311,floor+1.076,s*4.661]);
    }
    for (let i=0; i<12; i++) {
      const x=-14.84+i*2.678;
      box(m.steel,[1.787,.05,.144],[x,ceiling-.017,s*5.426]);
      box(m.cool,[1.658,.039,.101],[x,ceiling-.043,s*5.426]);
    }
    for (const x of [-13.923,-3.011,7.844,13.602])
      box(m.vent,[1.187,.021,.161],[x,ceiling-.004,s*4.893]);
  }
}

function partitions(k: Kit) {
  const { m, box, bar, glass }=k;
  // The frame ends at every door jamb. There is no continuous transparent
  // collision plane across the openings in either of the two corridors.
  const pane = (a: Point,b: Point) => {
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.87);
    glass(m.clear,a,b,floor,ceiling);
    for (const [h,d] of [[.053,.093],[1.08,.026],[2.594,.114]])
      bar(h===1.08?m.rim:m.wood,[a[0],floor+h,a[1]],[b[0],floor+h,b[1]],.069,d);
    for (let i=0; i<=n; i++) {
      const x=a[0]+i*(b[0]-a[0])/n, v=a[1]+i*(b[1]-a[1])/n;
      bar(i===0||i===n?m.wood:m.steel,[x,floor,v],[x,ceiling,v],i===0||i===n?.073:.042);
    }
  };
  for (const s of ends) {
    const v=s*6.404;
    for (const [a,b] of [[-17.626,-14.641],[-12.897,-.943],[.943,12.897],[14.641,17.626]]) pane([a,v],[b,v]);
    for (const x of [-13.769,0,13.769]) {
      box(m.wood,[1.877,.249,.117],[x,ceiling-.121,v]);
      box(m.shadow,[.047,.443,.079],[x+.987,floor+1.11,v+s*.04]);
    }
    // Glass meeting rooms return into solid mullions in all four bays.
    for (const e of ends) {
      pane([e*10.343,s*6.498],[e*10.343,s*15.079]);
      pane([e*17.611,s*6.499],[e*17.611,s*11.608]);
    }
    pane([18.142,s*.961],[18.142,s*11.814]);
    box(m.wood,[.119,.224,.952],[18.142,ceiling-.112,s*.475]);
  }
}

function ceilingAndSills(k: Kit) {
  const { box, slab, bar, glass, m }=k;
  const plan=officePlan();
  slab(m.carpet,plan,floor-.215,floor);
  slab(m.paint,plan,ceiling,ceiling+.239);
  for (let i=0; i<plan.length; i++) {
    const [u,v]=plan[i], [x,z]=plan[(i+1)%plan.length];
    const inset=(a: number,b: number): Point => [a*.996,b*.994];
    glass(m.paint,inset(u,v),inset(x,z),floor-.019,floor+.631);
    bar(m.steel,[u,floor+.645,v],[x,floor+.645,z],.285,.087);
    bar(m.rim,[u,ceiling-.113,v],[x,ceiling-.113,z],.264,.227);
  }
  for (const s of ends) {
    for (const v of [7.981,10.957,13.867]) for (let i=-2; i<=2; i++) {
      box(m.steel,[3.062,.057,.105],[i*3.924,ceiling-.022,s*v]);
      box(m.cool,[2.961,.04,.077],[i*3.924,ceiling-.051,s*v]);
    }
    for (const e of ends) for (const x of [12.67,15.37])
      box(m.cool,[.083,.044,5.591],[x*e,ceiling-.026,s*11.51]);
    for (const v of [-8.166,-5.444,-2.722,0,2.722,5.444,8.166]) {
      const length=Math.abs(v)>7 ? 3.161 : 5.7;
      box(m.cool,[length,.05,.093],[s*(18.629+length/2),ceiling-.023,v]);
    }
    for (const v of [-1.931,1.931])
      box(m.steel,[.71,height,.773],[s*26.152,floor+height/2,v]);
    // Staggered drops leave the view from seated eye level unobstructed.
    for (let i=-7; i<7; i++) {
      const x=(i+.5)*1.52;
      const drop=.183+.48*Math.pow(Math.cos(i*1.22+s*.39),2);
      box(m.paint,[1.478,drop,.036],[x,ceiling-drop/2-.019,s*14.991]);
      box(m.steel,[1.486,.039,.044],[x,ceiling-.023-drop,s*14.986]);
    }
    // Perimeter columns read as dark stalks behind the curved glazing.
    for (const a of [-1.016,-.57,.57,1.016]) {
      const x=s*(14.17+11.594*Math.cos(a)), z=11.594*Math.sin(a);
      box(m.paint,[.597,height,.574],[x,floor+height/2,z],a*s);
    }
  }
}

// Keep the furniture dimensions in a local frame. The same chair can
// tuck under a straight desk or turn towards the curved bay windows.
function furniture(k: Kit, x: number, v: number, turn=0) {
  const { m, box, bar }=k;
  const c=Math.cos(turn), s=Math.sin(turn);
  const at=(u: number, h: number, z: number): Vec3 => [x+c*u-s*z,floor+h,v+s*u+c*z];
  const item=(mat: Material,size: Vec3,u: number,y: number,z: number) =>
    box(mat,size,at(u,y,z),turn);
  function chair(u: number, z: number, back: number, blue=false) {
    item(blue?m.fabric:m.steel,[.497,.109,.474],u,.472,z);
    // A gently reclined, bowed shell and two rails above the swivel.
    // Omit the hidden panels under the upholstered seat.
    const shell=k.parts(blue?m.fabric:m.rim);
    const p=(w: number,h: number,front: number) =>
      k.point(...at(u+w,h,z+back*(.175+.203*(h-.476)+.861*(.051-w*w)+.052*front)));
    for (const s of ends) {
      const f=s*back, l=-.242*f, r=.242*f;
      shell.quad(p(l,.493,s),p(0,.493,s),p(0,.934,s),p(l*.956,.909,s));
      shell.quad(p(0,.493,s),p(r,.493,s),p(r*.956,.909,s),p(0,.934,s));
      shell.quad(p(l*.956,.909,s),p(0,.934,s),p(0,.934,-s),p(l*.956,.909,-s));
      shell.quad(p(r*.956,.909,s),p(r,.493,s),p(r,.493,-s),p(r*.956,.909,-s));
    }
    bar(m.steel,at(u,.112,z),at(u,.447,z),.093);
    for (const sx of ends) for (const sz of ends) {
      const l=u+sx*.249, v=z+sz*.214;
      bar(m.steel,at(u,.163,z),at(l,.067,v),.059);
      const tyre=k.parts(m.black);
      const wheel=(i: number,side: number) => {
        const a=2*pi*i/5;
        return k.point(...at(l+side*.024,.034-.034*Math.cos(a),v+.034*Math.sin(a)));
      };
      for (let i=0; i<5; i++) {
        tyre.quad(wheel(i,-1),wheel(i,1),wheel(i+1,1),wheel(i+1,-1));
        if (i>0 && i<4) for (const side of ends)
          tyre.triangle(wheel(0,side),wheel(side>0?i+1:i,side),wheel(side>0?i:i+1,side));
      }
    }
    for (const side of ends) {
      const a=u+side*.237;
      bar(m.steel,at(a,.452,z+.068*back),at(a,.644,z+.123*back),.044);
      item(blue?m.shadow:m.rim,[.058,.058,.359],a,.645,z+back*.051);
    }
  }
  function table(width: number, depth: number, meeting=false) {
    item(m.wood,[width,.063,depth],0,.731,0);
    if (meeting) {
      for (const e of ends) {
        item(m.wood,[.407,.71,depth*.699],e*width*.329,.341,0);
        item(m.steel,[.479,.049,depth*.766],e*width*.329,.029,0);
      }
      item(m.shadow,[width*.614,.016,.117],0,.766,0);
    } else {
      for (const s of ends) {
        const a=width*.5-.117;
        for (const e of ends) item(m.paint,[.069,.693,.084],s*a,.352,e*(depth*.5-.099));
        item(m.steel,[.082,.073,depth-.113],s*a,.673,0);
      }
      item(m.paint,[width-.182,.312,.042],0,.902,0);
    }
  }
  const computer=(u: number, z: number, side: number) => {
    item(m.steel,[.114,.179,.106],u,.848,z);
    item(m.shadow,[.569,.357,.049],u,1.106,z);
    item(m.fabric,[.517,.298,.023],u,1.113,z+.024*side);
    item(m.black,[.365,.026,.136],u,.778,z+.315*side);
    item(m.steel,[.071,.038,.109],u+.295*side,.779,z+.289*side);
  };
  return { item, chair, table, computer };
}

function deskRow(k: Kit, x: number, z: number, n: number, turn: number) {
  const { chair, table, computer }=furniture(k,x,z,turn);
  table(n*1.39,1.424);
  for (let i=0; i<n; i++) {
    const u=(i-(n-1)/2)*1.39;
    for (const s of ends) {
      chair(u,s*1.087,s);
      computer(u,s*.201,s);
    }
  }
}

function meeting(k: Kit, x: number, v: number, n: number) {
  const { item, table, chair }=furniture(k,x,v,pi/2);
  table(n*.966,1.43,true);
  for (const s of ends) {
    for (let j=0; j<n; j++) chair((j-(n-1)/2)*.966,s*1.106,s,true);
    for (const d of [-.561,.654]) {
      item(k.m.paint,[.271,.018,.178],d,.777,s*.437);
      item(k.m.brass,[.152,.019,.016],d+.009,.796,s*.431);
    }
  }
}

function lounge(k: Kit, x: number, v: number, turn: number) {
  const { item }=furniture(k,x,v,turn);
  const { m }=k;
  item(m.fabric,[2.741,.39,.874],0,.261,-.845);
  item(m.fabric,[2.741,.647,.162],0,.516,-1.21);
  for (const s of ends) {
    item(m.fabric,[.145,.379,.716],s*1.307,.452,-.827);
    item(m.fabric,[1.188,.096,.666],s*.607,.473,-.828);
    item(m.paint,[.51,.071,.49],s*.698,.437,1.437);
    item(m.paint,[.51,.422,.066],s*.698,.642,1.644);
    item(m.steel,[.309,.045,.358],s*.698,.03,1.447);
    item(m.steel,[.086,.394,.071],s*.698,.224,1.447);
    item(m.black,[.167,.399,.413],s*.471,.202,.327);
  }
  item(m.wood,[1.473,.058,.675],0,.418,.327);
  item(m.paint,[.357,.054,.227],-.219,.479,.346);
}

function offices(k: Kit) {
  const { m, box }=k;
  // Park side reception and the workroom opposite, facing the east
  // service court. Keep a continuous clear path through the centre.
  for (const x of [-7.743,-2.727,2.727,7.743]) deskRow(k,x,-10.923,3,pi/2);
  for (const x of [-7.702,7.702]) deskRow(k,x,10.967,3,pi/2);
  for (const v of [-5.43,0,5.43]) deskRow(k,-20.621,v,2,pi/2);
  meeting(k,13.798,-11.596,4);
  meeting(k,21.666,0,6);
  // A low credenza anchors the display against the side of the meeting
  // room, on the solid pier beyond the glass corridor partition.
  box(m.white,[.366,.704,3.609],[16.387,floor+.365,-13.694]);
  box(m.wood,[.451,.087,3.738],[16.363,floor+.724,-13.694]);
  box(m.steel,[.361,.29,.489],[16.746,floor+1.617,-13.694]);
  box(m.shadow,[.217,1.263,2.24],[16.508,floor+1.619,-13.694]);
  box(m.fabric,[.037,1.157,2.122],[16.394,floor+1.63,-13.694]);
  for (const e of ends) {
    box(m.black,[.024,.416,.024],[16.19,floor+.391,-13.69+e*.631]);
    box(m.steel,[.047,.034,.241],[16.174,floor+.622,-13.69+e*1.023]);
  }
  box(m.steel,[.15,.307,.443],[18.179,floor+1.537,-3.297]);
  box(m.shadow,[.177,1.202,2.219],[18.289,floor+1.505,-3.297]);
  box(m.fabric,[.095,1.051,2.073],[18.361,floor+1.506,-3.297]);
  box(m.paint,[.077,1.198,2.173],[18.208,floor+1.472,3.466]);
  for (const s of ends) planter(k,20.383,floor,s*7.831,1.755,true);
  lounge(k,-14.249,11.134,pi);
  lounge(k,14.249,11.134,pi);
  lounge(k,1.174,12.266,pi);
  box(m.black,[3.631,1.063,.654],[-2.514,floor+.527,8.229]);
  box(m.marble,[3.813,.117,.836],[-2.514,floor+1.07,8.189]);
  box(m.marble,[2.439,.863,.162],[-2.981,floor+.511,7.836]);
  box(m.steel,[.741,.074,.153],[-1.274,floor+.241,7.873]);
  box(m.wood,[3.592,.072,.814],[-2.466,floor+.729,8.91]);
  box(m.steel,[.182,.76,.798],[-.736,floor+.37,8.91]);
  box(m.wood,[.49,.749,.729],[-3.937,floor+.37,8.91]);
  const desk=furniture(k,-2.553,8.621);
  desk.chair(0,.983,1,true);
  desk.computer(0,.21,1);
  planter(k,-4.062,floor+1.126,8.248,.631,true);
  planter(k,4.641,floor,13.479,1.704,true);
  planter(k,-4.462,floor,13.318,1.486,true);
  const director=furniture(k,-14.207,-11.952);
  director.table(2.251,.966,true);
  director.chair(0,-.947,-1,true);
  director.computer(.347,-.219,-1);
  for (const s of ends) director.chair(s*.59,1.029,1,true);
  planter(k,-12.296,floor,-14.321,1.399,true);
  box(m.wood,[.693,1.143,4.112],[-16.43,floor+.554,-9.51]);
  for (let i=0; i<6; i++)
    box(m.steel,[.046,.977,.022],[-16.062,floor+.528,-11.488+i*.657]);
}

export function insuranceOffice(k: Kit) {
  ceilingAndSills(k);
  core(k);
  partitions(k);
  offices(k);
}

