import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { localFace, type Face, type Point } from './space-shanghai-block';
import { frame, room, pi, sides, type JazzKit } from './space-bund-peace-jazz-kit';

// Long polished bar, suspended two-level rack and octagonal tables seen in
// SmartShanghai (2021) and Nomfluence (2025). Settings vary by seating area.
function stemware(k: JazzKit, f: Face, inverted: boolean, deep: boolean) {
  const { turn, m } = k;
  const outline: Point[] = [[.038,0],[.004,.008],[.004,.084]];
  if (deep) outline.push([.036,.102],[.044,.131],[.035,.184]);
  else outline.push([.051,.113],[.063,.127],[.064,.147]);
  turn(f, m.glass, 0, 0, 0, outline, 8, inverted ? pi : 0);
  if (!inverted)
    turn(f, deep ? m.vermilion : m.honey, 0, 0, 0, deep ?
      [[.005,.089],[.034,.105],[.04,.133],[.003,.133]] :
      [[.006,.089],[.048,.115],[.058,.125],[.003,.125]], 8);
}

function bottle(k: JazzKit, f: Face, i: number) {
  const { add, turn, cyl, m } = k;
  const glass = [m.green,m.walnut,m.piano,m.chestnut,m.piano,m.green,m.bronze][i % 7];
  const tall = i % 4 !== 0;
  const r = (tall ? .043 : .049) + .006*Math.sin(i*93);
  const h = (tall ? .325 : .238) + .037*Math.sin(i*2.31);
  const shoulder = h * (tall ? .579+.109*Math.cos(4.625*i) : .695);
  turn(f,glass,0,0,0,[[r,0],[r,shoulder],[.017,shoulder+.039],[.015,h]],7);
  cyl(f,i%4 ? m.bronze : m.vermilion,0,h,0,.018,.035,6);
  if (i%3===0)
    turn(f,m.gold,0,h-.057,0,[[.018,0],[.018,.017]],7);
  const wrap = new THREE.CylinderGeometry(r+.002,r+.002,h*(i%5===0 ? .356 : .259),7,1,true,-1.09,2.18);
  add(f, i%3===1 ? m.gold : i%5===0 ? m.ink : m.ivory, wrap,0,h*.351,0);
  const badge = i%5===0 ? m.trim : i%7<3 ? m.vermilion : m.walnut;
  const seal = i%4 ? new THREE.CircleGeometry(.011,6) : new THREE.PlaneGeometry(.017,.017).rotateZ(pi/4);
  add(f,badge,seal,0,h*.37,r+.004);
  add(f,badge,new THREE.PlaneGeometry(.032+.011*(i%2),.004),0,h*.305,r+.004);
}

function chalkboard(k: JazzKit, f: Face) {
  const { m, box, beam, line } = k;
  for (let i = 0; i < 7; i++) {
    const tile = frame(f,(i-3)*.714,2.87,.164);
    box(tile,m.ink,0,0,0,.66,.581,.031);
    const high = i%3===0;
    const width = high ? .136 : .101;
    for (const s of sides) {
      const d = s*width;
      if (i%3===1)
        line(tile,m.ivory,[[0,-.059,.019],[d,-.008,.019],[d*.92,.133,.019]],.004,4,3);
      else beam(tile,m.ivory,[high ? 0 : d*.867,-.063,.019],[d,.131,.019],.007,.005);
      beam(tile,m.ivory,[0,.132,.019],[d,.132,.019],.007,.005);
    }
    beam(tile,m.ivory,[0,-.062,.019],[0,-.17,.019],.007);
    beam(tile,m.ivory,[-.062,-.171,.019],[.062,-.171,.019],.006);
    if (high) beam(tile,m.ivory,[.006,-.028,.024],[.116,.203,.024],.007);
    box(tile,m.trim,-.021,.214,.021,.233,.009,.004);
    box(tile,m.trim,.015,-.217,.021,.287,.006,.004);
  }
}

export function counter(k: JazzKit) {
  const { m, box, sheet, add, turn, cyl, beam, line, light } = k;
  const bar = localFace(.324,13.361,pi);
  box(bar,m.oak,0,.46,.333,7.55,.871,.635);
  box(bar,m.piano,0,.912,.382,7.626,.058,.724);
  box(bar,m.oak,0,2.921,.061,5.602,.793,.159);
  chalkboard(k,bar);
  for (let i=-1; i<=1; i++) {
    const bay = frame(bar,i*1.806,0,.126);
    sheet(bay,m.display,0,1.74,0,1.72,1.58,.26);
    for (const s of sides)
      box(bay,m.oak,.871*s,1.744,.063,.054,1.633,.249);
    box(bay,m.walnut,0,2.531,.097,1.767,.096,.292);
    for (const s of sides) {
      const r=.169;
      const corner: Point[]=[[.857*s,2.511],[.857*s,2.31]];
      for (let j=1;j<=5;j++) {
        const a=pi*j/10;
        corner.push([s*(.688+r*Math.cos(a)),2.31+r*Math.sin(a)]);
      }
      k.profile(bay,m.oak,corner,.148,.061);
    }
    for (let row=0;row<3;row++) {
      const h = .963+.489*row;
      box(bay,m.oak,0,h-.029,.141,1.738,.056,.334);
      box(bay,m.silver,0,h-.013,.308,1.703,.014,.022);
      for (let j=0;j<10;j++) {
        const index = j+(i+1)*13+row*19;
        bottle(k,frame(bay,(j-4.5)*.163+.014*Math.cos(index),h,
          .174+.018*Math.sin(j*5+row),.179*Math.sin(index)),index);
      }
      light(bay(0,h+.382,.269),.182);
    }
  }
  // The centre advances by one shallow return on each side, leaving a
  // service entrance at either end. Rails follow both steps of the front.
  for (const [x,w,z] of [[-2.973,1.697,2.13],[0,4.269,2.37],[2.986,1.725,2.13]]) {
    const f=frame(bar,x,0,z);
    box(f,m.oak,0,.508,-.368,w-.04,.956,.674);
    box(f,m.walnut,0,.213,-.018,w-.048,.149,.041);
    box(f,m.satin,0,.883,-.029,w-.039,.186,.056);
    add(f,m.satin,new RoundedBoxGeometry(w,.104,.783,1,.026),0,1.018,-.338);
    box(f,m.piano,0,1.071,-.322,w-.016,.025,.738);
    for (const h of [.328,.943,1.019,1.05])
      box(f,m.bronze,0,h,.046,w-.028,.023,.029);
    box(f,m.satin,0,.097,-.017,w-.024,.117,.117);
    box(f,m.bronze,0,.161,-.007,w-.025,.022,.133);
    const cols = Math.round(w/.844);
    for (let i=0;i<cols;i++) {
      const cx=w*((i+.5)/cols-.5);
      box(f,m.walnut,cx,.558,-.024,w/cols-.087,.427,.048);
      line(f,m.silver,[[cx-.061,.883,.013],[cx-.038,.859,.043],[cx+.038,.859,.043],[cx+.061,.883,.013]],.006,6);
    }
    beam(f,m.silver,[-w/2,.152,.138],[w/2,.152,.138],.036);
    for (const sign of sides)
      box(f,m.silver,sign*(w/2-.169),.152,.061,.024,.023,.19);
  }
  // Nickelled rails, glass shelves and rows of upside-down glasses.
  for (const s of sides) for (const v of sides)
    cyl(bar,m.silver,s*2.184,3.096,1.915+.274*v,.017,1.686,7);
  for (const y of [2.274,2.842]) {
    box(bar,m.glass,0,y,1.915,4.359,.023,.524);
    for (const s of sides) {
      box(bar,m.silver,0,y,1.915+.269*s,4.396,.033,.021);
      box(bar,m.silver,2.185*s,y,1.915,.021,.046,.534);
      box(bar,m.silver,0,y+.151,1.915+.269*s,4.372,.017,.019);
    }
    for (let i=0;i<7;i++) bottle(k,frame(bar,(i-3)*.602,y+.014,1.934),i*3+Math.round(y*10));
  }
  for (const s of sides) {
    const d = 1.915+.12*s;
    for (const offset of sides) box(bar,m.silver,0,2.24,d+.035*offset,4.32,.01,.023);
    for (let j=0;j<25;j++)
      stemware(k,frame(bar,(j-12)*.169,2.254,d),true,s===1);
    for (const x of [-1.75,-.75,.75,1.75]) light(bar(x,2.294,d),.132);
  }
  for (let i=0;i<11;i++) {
    const x=(i-5)*.672;
    const at=frame(bar,x,0,Math.abs(x)<2.075 ? 2.874 : 2.638,.078*Math.sin(i*14.73));
    for (const s of sides) {
      box(at,m.walnut,0,.275,.138*s,.291,.026,.025);
      box(at,m.walnut,.145*s,.307,0,.025,.027,.277);
      for (const u of sides) turn(at,m.walnut,.145*s,0,.138*u,
        [[.023,0],[.022,.359],[.036,.404],[.021,.454],[.04,.548],[.025,.581],[.029,.72]],6);
    }
    box(at,m.walnut,0,.677,0,.343,.088,.318);
    const top=new RoundedBoxGeometry(.405,.068,.357,1,.03);
    const p=top.attributes.position;
    for (let j=0;j<p.count;j++) p.setY(j,p.getY(j)+.482*p.getX(j)**2);
    add(at,m.leather,top,0,.739,0);
  }
  // Sink, hand-pull and two conical shakers on the service ledge.
  box(bar,m.silver,2.803,1.088,1.719,.483,.021,.354);
  box(bar,m.piano,2.803,1.106,1.719,.449,.018,.306);
  line(bar,m.silver,[[2.514,1.071,1.697],[2.514,1.346,1.697],[2.654,1.401,1.697],[2.717,1.311,1.697]],.021,10,7);
  for (const x of [-2.929,-2.773])
    turn(bar,m.silver,x,1.081,1.84,[[.031,0],[.048,.141],[.031,.176],[.022,.191],[.023,.225],[.001,.225]],10);
  for (let i=0;i<5;i++) stemware(k,frame(bar,-1.64+i*.21,1.084,2.003),false,i%2===0);
}

// Tenons terminate inside solid rails, seats or the floor. Keep only
// the longitudinal faces of the repeated legs and spindles.
function struts(k: JazzKit, f: Face, mat: THREE.Material) {
  return (x:number,y:number,z:number,h:number,w:number,d:number,tilt=0) => {
    const geo=new THREE.BoxGeometry(w,h,d);
    geo.setIndex(Array.from(geo.index!.array).filter((_,i)=>i<12 || i>=24));
    k.add(f,mat,geo.rotateX(tilt),x,y,z);
  };
}

function chair(k: JazzKit, f: Face) {
  const { m, box, profile } = k;
  const strut=struts(k,f,m.redwood);
  for (const s of sides) {
    const x=.176*s;
    strut(x,.432,-.21,.868,.042,.041,-.072);
    strut(x,.211,.171,.423,.048,.045,-.064);
    box(f,m.walnut,x,.174,-.016,.03,.034,.359);
  }
  box(f,m.walnut,0,.399,0,.414,.064,.393);
  box(f,m.redwood,0,.443,.016,.421,.032,.412);
  box(f,m.walnut,0,.191,-.19,.369,.032,.031);
  for (let i=-2;i<=2;i++)
    strut(.061*i,.646,-.221,.396,.022,.021,-.109);
  profile(f,m.redwood,[[-.213,.801],[.213,.801],[.215,.879],[.144,.872],[0,.893],[-.145,.872],[-.215,.879]],-.258,.038);
}

function table(k: JazzKit, f: Face, number: number) {
  const { m, box, add, turn, light } = k;
  const leg=struts(k,f,m.walnut);
  for (const a of sides) for (const b of sides)
    leg(.244*a,.3125,.244*b,.625,.052,.052);
  for (const [y, h, r, mat] of [[.644,.127,.424,m.redwood],[.718,.04,.447,m.satin]] as const)
    add(f,mat,new THREE.CylinderGeometry(r,r-.008,h,8,1,mat===m.redwood).rotateY(pi/8),0,y,0);
  const lamp=frame(f,.041*Math.sin(number),.738,.073*Math.cos(number*6.62));
  turn(lamp,m.bronze,0,0,0,[[.056,0],[.061,.025],[.044,.054]],8);
  turn(lamp,m.glass,0,0,0,[[.047,.045],[.068,.08],[.061,.118],[.029,.15],[.032,.184]],8);
  turn(lamp,m.candle,0,0,0,[[.006,.046],[.023,.076],[.016,.106],[.001,.137]],5);
  light(lamp(0,.138),.064);
  if (number%3===1) {
    const menu=frame(f,-.215,.738,-.062,.18);
    box(menu,m.bronze,0,.009,0,.148,.017,.058);
    box(menu,m.ivory,0,.098,0,.123,.179,.007);
    for (let i=0;i<3;i++) box(menu,m.walnut,0,.107+i*.021,.005,.079-i*.012,.006,.005);
  }
  if (number%4===1 || number%6===2)
    stemware(k, frame(f,.181,.739,.159),false,number%2===0);
}

export function audience(k: JazzKit) {
  // Forty small tables, with two unbroken passages. The offset side aisle
  // meets the entrance at X = -5.4, the middle aisle faces the band.
  let count=0;
  const cell=(x: number,z: number,across=false) => {
    const i=count++;
    const f=frame(room,x+.026*Math.sin(7.6*i),0,z+.031*Math.cos(i*16.34),.027*Math.sin(i*3.22));
    table(k,f,i);
    const chairs=frame(f,0,0,0,across ? pi/2 : 0);
    for (const s of sides) {
      const yaw=(s===1 ? pi : 0)+.127*Math.sin(i*14.1+s);
      chair(k,frame(chairs,.052*Math.sin(i*8+s),0,s*(.555+.036*Math.cos(i*5+s)),yaw));
    }
    if (Math.abs(x)>8 && i%2===0)
      chair(k,frame(f,Math.sign(x)*.553,0,0,Math.sign(x)*pi/2));
  };
  for (const s of sides) {
    for (const z of [1.528,3.532,5.59,7.586,9.583])
      for (const x of [4.452,6.49,8.456]) cell(s*x,x<5 && z>9 ? z-.19 : z);
    for (const x of [6.839,8.649]) cell(s*x,11.758);
    for (const z of [4.75,6.691,8.611]) cell(s*(z<5 ? 2.375 : 1.709),z,true);
  }
}
